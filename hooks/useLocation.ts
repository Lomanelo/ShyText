import { useCallback, useState } from 'react';
import * as Location from 'expo-location';
import i18n from '../i18n';

export type LocationOptions = { force?: boolean; prompt?: boolean };

/** Take one fix per action, without a continuous watch or a cross-session GPS cache. */
async function currentPosition() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), 8_000);
    });
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** A return to the app may check distance, but must never prompt for access. */
export async function readForegroundPosition() {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== 'granted') return null;
    const position = await currentPosition();
    if (!position) return null;
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy ?? null,
    };
  } catch {
    return null;
  }
}

export function useLocation() {
  const [status, setStatus] = useState<Location.PermissionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async ({ force, prompt = true }: LocationOptions = {}) => {
    setBusy(true);
    setError(null);
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (prompt && permission.status !== 'granted' && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      setStatus(permission.status);
      if (permission.status !== 'granted') {
        if (prompt) setError(i18n.t('location.needed'));
        return null;
      }

      const recent = force ? null : await Location.getLastKnownPositionAsync({
        maxAge: 15_000,
        requiredAccuracy: 100,
      }).catch(() => null);
      const position = recent ?? await currentPosition();
      if (!position) {
        setError(i18n.t('location.unavailable'));
        return null;
      }
      const { latitude, longitude } = position.coords;
      return { latitude, longitude };
    } catch {
      setError(i18n.t('location.unavailable'));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  return { status, error, busy, refresh };
}
