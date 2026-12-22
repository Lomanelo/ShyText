/**
 * THESIS: A ShyText is a directed note to one person checked in at the same venue — not a dating deck, people map, or paper-cream feed.
 * OWN-WORLD: Dim-bar / disposable-camera. System grouped surfaces, flame #D05927, ShyText wordmark, tabular TTL.
 * STORY: Invisible until you check in. Hold a place. Send a ShyText. Chat only if they accept.
 * FIRST VIEWPORT: Nearby large title, live venues, hold-to-check-in hint, live stamp if you’re visible.
 * FORM: Native Operate / HIG. Assigned BeReal disposable-camera world, seed 0441a7e4. Signature: hold-to-check-in.
 * FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
 */
import '../i18n';
import { useEffect, useState } from 'react';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View, useColorScheme } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useTranslation } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { persistUserLanguage } from '../services/auth';
import { listenNotificationTaps, registerPushToken } from '../services/notifications';
import { startAppCheck } from '../services/appCheck';
import { setCrashUser, startCrashReporting } from '../services/crashReporting';
import { brand, space, type, useTheme } from '../theme';
import { AwayCheckoutHost } from '../components/AwayCheckoutHost';
import { AnimatedSplash } from '../components/AnimatedSplash';
import { OfflineBanner } from '../components/OfflineBanner';
import { warmLocalAssets } from '../services/warmAssets';

import { registerShyneLiveActivity } from '../widgets/registerShyneLiveActivity';

// Hold the native splash until the animated handoff is on screen.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Decode stamps + flames during native splash so Nearby never paints blank thumbs.
void warmLocalAssets();
void startAppCheck();
void startCrashReporting();
// Safe: must not throw if ExpoWidgets native module is missing/mislinked.
registerShyneLiveActivity();

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: space[24],
        gap: space[16],
      }}
    >
      <Text style={[type.title, { color: theme.text, textAlign: 'center' }]}>{t('common.couldNotStart')}</Text>
      <Pressable
        onPress={() => {
          void retry();
        }}
        accessibilityRole="button"
        accessibilityLabel={t('common.retry')}
        style={{
          minHeight: 44,
          paddingHorizontal: space[24],
          borderRadius: 999,
          backgroundColor: theme.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={[type.headline, { color: theme.onAccent }]}>{t('common.retry')}</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const { t } = useTranslation();
  const { user, hasProfile } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (user && hasProfile) {
      registerPushToken();
      void persistUserLanguage();
    }
  }, [user, hasProfile]);

  useEffect(() => {
    setCrashUser(user?.uid);
  }, [user?.uid]);

  useEffect(() => {
    const sub = listenNotificationTaps();
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      <SafeAreaProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            headerTintColor: brand.accent,
            headerShadowVisible: false,
            headerBackTitle: t('common.back'),
            contentStyle: { backgroundColor: theme.bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="how-it-works" options={{ headerShown: false, presentation: 'modal' }} />
          <Stack.Screen name="venue/[venueId]" options={{ headerShown: true, title: t('common.venue') }} />
          <Stack.Screen name="shytext/create" options={{ headerShown: true, title: t('common.checkIn') }} />
          <Stack.Screen name="shytext/[shytextId]" options={{ headerShown: true, title: 'ShyText' }} />
          <Stack.Screen name="chat/[chatId]" options={{ headerShown: true, title: t('common.chat') }} />
          <Stack.Screen name="requests/index" options={{ headerShown: false }} />
          <Stack.Screen name="settings/index" options={{ headerShown: true, title: t('settings.title') }} />
          <Stack.Screen
            name="settings/edit-profile"
            options={{ headerShown: true, title: t('profile.edit'), headerBackButtonMenuEnabled: false }}
          />
          <Stack.Screen name="settings/notifications" options={{ headerShown: true, title: t('settings.notifications') }} />
          <Stack.Screen name="settings/privacy" options={{ headerShown: true, title: t('settings.privacy') }} />
          <Stack.Screen name="settings/blocked-users" options={{ headerShown: true, title: t('settings.blocked') }} />
          <Stack.Screen name="settings/delete-account" options={{ headerShown: true, title: t('settings.deleteAccount') }} />
          <Stack.Screen name="legal/privacy" options={{ headerShown: true, title: t('legal.privacy') }} />
          <Stack.Screen name="legal/terms" options={{ headerShown: true, title: t('legal.terms') }} />
          <Stack.Screen name="legal/guidelines" options={{ headerShown: true, title: t('legal.guidelines') }} />
          <Stack.Screen name="suspended" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack>
        <OfflineBanner />
        <AwayCheckoutHost />
        {!splashDone ? <AnimatedSplash onDone={() => setSplashDone(true)} /> : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
