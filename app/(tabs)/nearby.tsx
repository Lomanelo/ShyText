import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/Screen';
import { LocationPermission } from '../../components/LocationPermission';
import { VenueCard } from '../../components/VenueCard';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { HintBanner } from '../../components/HintBanner';
import { radius, space, type, useTheme } from '../../theme';
import { useLocation, type LocationOptions } from '../../hooks/useLocation';
import { useAuth } from '../../hooks/useAuth';
import { useCurrentVenue } from '../../hooks/useCurrentVenue';
import { ensureUserProfile } from '../../services/auth';
import { candidateListKey, getPlacesProvider, isPlacesConfigured } from '../../services/places';
import {
  ensureInternalVenue,
  findVenuesByProviderPlaceIds,
  toVenue,
} from '../../services/venues';
import { buildVenueImageUrl } from '../../services/venueImage';
import { rememberVenueImage } from '../../services/venueImageCache';
import { userFacingError } from '../../utils/userError';
import { prefetchVenueImages } from '../../services/warmAssets';
import { isPendingShyne, setPendingShyneError } from '../../services/pendingShyne';
import { HOW_IT_WORKS_SEEN_KEY } from '../../utils/walkthrough';
import { PlacesRequestError, Venue, VenueCandidate } from '../../types/venue';
import { useTranslation } from 'react-i18next';

const SHY_IN_HINT_KEY = 'shytext.hint.shyIn';

function stampVenueThumb(listVenue: Venue, internal: Venue) {
  const imageUrl = listVenue.imageUrl ?? internal.imageUrl;
  const merged = { ...internal, imageUrl: imageUrl ?? internal.imageUrl };
  // Remember the durable URL (direct Serper thumb when present) — never a tokenized proxy.
  const durable = buildVenueImageUrl(merged) ?? imageUrl ?? null;
  rememberVenueImage(
    [internal.id, internal.providerPlaceId, listVenue.id, listVenue.providerPlaceId],
    durable
  );
  return merged;
}

async function hydrate(candidates: VenueCandidate[]): Promise<Venue[]> {
  const existing = await findVenuesByProviderPlaceIds(candidates.map((item) => item.providerPlaceId));
  return candidates.map((candidate) => toVenue(candidate, existing.get(candidate.providerPlaceId)?.id));
}

export default function NearbyScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { status, error: locationError, busy, refresh } = useLocation();
  const { profile, refreshProfile, user } = useAuth();
  const current = useCurrentVenue();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [query, setQuery] = useState('');
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [shyInHint, setShyInHint] = useState(false);

  const liveCheckIn = current.checkIn && !current.expired ? current.checkIn : null;

  const load = useCallback(
    async (search?: string, options?: LocationOptions) => {
      setLoading(true);
      setError(null);
      setRateLimited(false);
      try {
        const next = await refresh(options);
        if (!next) {
          setVenues([]);
          setLoading(false);
          return;
        }
        const provider = getPlacesProvider();
        let candidates: VenueCandidate[] = [];
        try {
          candidates = search?.trim()
            ? (await provider.searchVenues?.(search.trim(), next.latitude, next.longitude)) ?? []
            : await provider.getNearbyVenues(next.latitude, next.longitude);
        } catch (err) {
          if (err instanceof PlacesRequestError && err.status === 429) {
            setRateLimited(true);
            setError(userFacingError(err, t('errors.couldNotLoadVenues')));
          } else {
            throw err;
          }
        }
        // Places are already ranked on device. Preview never needs other guests' check-ins.
        const listed = await hydrate(candidates);
        setVenues(listed);
        prefetchVenueImages(listed.map((v) => buildVenueImageUrl(v)));
        setLoading(false);
      } catch (err) {
        setError(userFacingError(err, t('errors.couldNotLoadVenues')));
        setLoading(false);
      }
    },
    [refresh, t]
  );

  useEffect(() => {
    // Let someone read the location disclosure before the system permission prompt.
    void load(undefined, { prompt: false });
  }, [load]);

  useEffect(() => {
    AsyncStorage.getItem(SHY_IN_HINT_KEY).then((seen) => {
      if (!seen) setShyInHint(true);
    });
  }, []);

  // One-time walkthrough for accounts that predate it (new users see it after setup).
  useEffect(() => {
    void AsyncStorage.getItem(HOW_IT_WORKS_SEEN_KEY).then((seen) => {
      if (seen) return;
      void AsyncStorage.setItem(HOW_IT_WORKS_SEEN_KEY, '1');
      router.push('/how-it-works');
    });
  }, []);

  const openVenue = async (venue: Venue) => {
    try {
      const internal = await ensureInternalVenue(venue);
      const withImage = stampVenueThumb(venue, internal);
      // Preview only — never begin a Shyne from a card tap.
      await current.rememberVenue(withImage);
      router.push({
        pathname: '/venue/[venueId]',
        params: { venueId: withImage.id, mode: 'preview' },
      });
    } catch (err) {
      setError(userFacingError(err, t('errors.couldNotOpenVenue')));
    }
  };

  const checkInAtVenue = async (venue: Venue) => {
    if (checkingInId) return;
    const key = candidateListKey(venue);
    try {
      setCheckingInId(key);
      setError(null);
      const internal = await ensureInternalVenue(venue);
      const withImage = stampVenueThumb(venue, internal);
      await current.rememberVenue(withImage);

      if (current.checkIn && !current.expired && current.checkIn.venueId === withImage.id) {
        router.push({
          pathname: '/venue/[venueId]',
          params: { venueId: withImage.id, mode: 'shyne' },
        });
        return;
      }
      const restored = await ensureUserProfile().catch(() => null);
      await refreshProfile();
      const liveProfile = restored ?? profile;
      if (!liveProfile?.displayName?.trim() && !user?.displayName?.trim()) {
        setError(t('errors.finishProfile'));
        return;
      }
      const displayName = liveProfile?.displayName?.trim() || user?.displayName?.trim() || '';
      const avatarUrl = liveProfile?.avatarUrl ?? user?.photoURL ?? undefined;
      const age = liveProfile?.age;

      const coords = await refresh();
      if (!coords) return;
      current.beginShyne(withImage, {
        displayName,
        avatarUrl,
        age,
      });
      router.push({
        pathname: '/venue/[venueId]',
        params: { venueId: withImage.id, mode: 'shyne' },
      });
      void current
        .checkInHere(withImage, coords.latitude, coords.longitude, {
          displayName,
          avatarUrl,
          age,
        })
        .catch((err) => {
          const message = userFacingError(err, t('errors.couldNotCheckIn'));
          setPendingShyneError(withImage.id, message);
          setError(message);
        });
    } catch (err) {
      setError(userFacingError(err, t('errors.couldNotCheckIn')));
    } finally {
      setCheckingInId(null);
    }
  };

  if (status !== 'granted') {
    return (
      <Screen theme={theme} inset={false}>
        <LocationPermission theme={theme} error={locationError} busy={busy} onAllow={() => load()} />
      </Screen>
    );
  }

  const placesReady = isPlacesConfigured();

  return (
    <Screen theme={theme} inset={false}>
      <ScrollView
        contentContainerStyle={[styles.content, !loading && venues.length === 0 ? styles.contentEmpty : null]}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load(query || undefined, { force: true })} tintColor={theme.accent} />}
      >
        <View style={[styles.searchWrap, { backgroundColor: theme.card }]}>
          <Ionicons name="search" size={18} color={theme.quiet} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('nearby.searchPlaceholder')}
            placeholderTextColor={theme.quiet}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            keyboardAppearance="default"
            onSubmitEditing={() => load(query)}
            style={[styles.search, { color: theme.text }]}
          />
          {query.trim() ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.search')}
              onPress={() => load(query)}
              hitSlop={8}
              style={styles.searchGo}
            >
              <Ionicons name="arrow-forward-circle" size={24} color={theme.accent} />
            </Pressable>
          ) : null}
        </View>

        {shyInHint && venues.length > 0 ? (
          <HintBanner
            theme={theme}
            title={t('nearby.flickHint')}
            onDismiss={() => {
              setShyInHint(false);
              void AsyncStorage.setItem(SHY_IN_HINT_KEY, '1');
            }}
          />
        ) : null}

        {error ? (
          <Text selectable style={[type.body, { color: theme.danger }]}>
            {error}
          </Text>
        ) : null}
        {locationError ? (
          <Text selectable style={[type.body, { color: theme.danger }]}>
            {locationError}
          </Text>
        ) : null}

        {loading && !venues.length ? <Skeleton theme={theme} /> : null}

        {!loading && venues.length === 0 ? (
          <EmptyState
            theme={theme}
            art={rateLimited || !placesReady ? undefined : 'venues'}
            fill={!(rateLimited || !placesReady)}
            icon={rateLimited || !placesReady ? 'location-outline' : undefined}
            title={rateLimited ? t('nearby.rateLimitedTitle') : placesReady ? t('nearby.emptyTitle') : t('nearby.searchOffline')}
            body={
              rateLimited
                ? t('nearby.rateLimitedBody')
                : placesReady
                  ? t('nearby.emptyBody')
                  : undefined
            }
            action={
              rateLimited || !placesReady
                ? { label: t('common.retry'), onPress: () => load(query || undefined, { force: true }) }
                : undefined
            }
          />
        ) : (
          venues.map((venue) => {
            const key = candidateListKey(venue);
            const pending = isPendingShyne(venue.id);
            const shynePlaceId = current.shyneVenue?.providerPlaceId;
            const isHere =
              checkingInId === key ||
              pending ||
              (!!liveCheckIn &&
                !current.expired &&
                (venue.id === liveCheckIn.venueId ||
                  (!!shynePlaceId && shynePlaceId === venue.providerPlaceId)));
            return (
              <VenueCard
                key={key}
                venue={venue}
                theme={theme}
                distance={venue.distanceMeters}
                lit={isHere}
                shyInLoading={checkingInId === key && !isHere}
                onPress={() => openVenue(venue)}
                onShyIn={isHere ? undefined : () => checkInAtVenue(venue)}
              />
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space[16], paddingBottom: space[32], gap: space[12] },
  contentEmpty: { flexGrow: 1, justifyContent: 'center' },
  searchWrap: {
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    minHeight: 48,
    paddingLeft: space[16],
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  search: { flex: 1, minHeight: 48, fontSize: 17 },
  searchGo: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
