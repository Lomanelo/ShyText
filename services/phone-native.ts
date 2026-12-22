import { Platform } from 'react-native';
import type { ApplicationVerifier } from 'firebase/auth';
import { createBrowserRecaptchaVerifier } from './phone-recaptcha';
import { sendPhoneVerification as sendJsPhoneVerification } from './auth';

/** Stop waiting for a native response. A timeout is not proof that no SMS was sent. */
const NATIVE_PHONE_TIMEOUT_MS = 45_000;

function canUseBrowserVerifier(err: unknown): boolean {
  const code = (err as { code?: string })?.code;
  if (code?.startsWith('auth/')) {
    return (
      code === 'auth/invalid-app-credential' ||
      code === 'auth/missing-app-credential' ||
      code === 'auth/missing-client-identifier'
    );
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('Native module') ||
    msg.includes('not installed') ||
    msg.includes('Cannot find module') ||
    msg.includes('RNFirebase') ||
    /TurboModuleRegistry|Invariant Violation/i.test(msg)
  );
}

/** Sign out @react-native-firebase/auth so JS logout and re-login stay in sync. */
export async function clearNativePhoneAuth(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const { getAuth, signOut } = await import('@react-native-firebase/auth');
    const nativeAuth = getAuth();
    if (nativeAuth.currentUser) {
      await signOut(nativeAuth);
    }
  } catch (err) {
    if (__DEV__) {
      console.warn('[phone] Native signOut skipped', err);
    }
  }
}

/**
 * Native Firebase Auth phone verification (APNs on iOS / Play Integrity on Android).
 * Returns a verificationId that the JS SDK can confirm with PhoneAuthProvider.credential.
 */
export async function sendPhoneCodeNativeFirst(
  phoneNumber: string,
  browserVerifier: ApplicationVerifier = createBrowserRecaptchaVerifier()
): Promise<string> {
  if (Platform.OS === 'web') {
    return sendJsPhoneVerification(phoneNumber, browserVerifier);
  }

  if (Platform.OS === 'ios') {
    // Silent verification doesn't require permission for visible alerts. Don't block
    // the SDK's own verification / reCAPTCHA flow on APNs registration.
    void import('expo-notifications')
      .then(({ getDevicePushTokenAsync }) => getDevicePushTokenAsync())
      .catch(() => undefined);
  }

  try {
    // Stale native sessions after JS-only logout break the next verifyPhoneNumber.
    await clearNativePhoneAuth();
    const { getAuth, verifyPhoneNumber } = await import('@react-native-firebase/auth');
    const listener = verifyPhoneNumber(getAuth(), phoneNumber);
    const verificationId = await new Promise<string>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        reject(error);
      };
      const ok = (id: string) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(id);
      };
      timer = setTimeout(() => {
        fail(new Error('phone-verify-timeout'));
      }, NATIVE_PHONE_TIMEOUT_MS);
      listener.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.error) {
            fail(snapshot.error);
            return;
          }
          if (snapshot.verificationId) {
            ok(snapshot.verificationId);
          }
        },
        (error) => fail(error)
      );
    });
    if (!verificationId) {
      throw new Error('native-phone-no-verification-id');
    }
    // Android auto-retrieval can leave a native session; keep JS Auth as the source of truth.
    await clearNativePhoneAuth();
    return verificationId;
  } catch (err) {
    await clearNativePhoneAuth().catch(() => undefined);
    // Only retry known pre-send failures. A late native reply must not trigger a
    // second SMS or replace a valid verification session with a second one.
    if (canUseBrowserVerifier(err)) {
      return sendJsPhoneVerification(phoneNumber, browserVerifier);
    }
    throw err;
  }
}
