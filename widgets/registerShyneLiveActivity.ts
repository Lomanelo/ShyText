import { Platform } from 'react-native';
import type { ShyneLiveActivityProps } from './shyneLiveActivityTypes';

/** Minimal surface used by services/shyneLiveActivity — avoid importing expo-widgets types at load. */
type Factory = {
  start: (
    props: ShyneLiveActivityProps,
    url?: string,
    staleDate?: Date
  ) => { update: (...args: unknown[]) => Promise<void>; end: (...args: unknown[]) => Promise<void> };
  getInstances: () => Array<{
    update: (...args: unknown[]) => Promise<void>;
    end: (...args: unknown[]) => Promise<void>;
  }>;
};

let factory: Factory | null = null;
let attempted = false;

/**
 * Lazily register the Live Activity factory on iOS only.
 * Never import widgets/ShyneLiveActivity (or expo-widgets) at module top-level —
 * requireNativeModule('ExpoWidgets') throws and kills launch when the extension
 * target / native module is missing or mislinked.
 */
export function getShyneLiveActivityFactory(): Factory | null {
  if (Platform.OS !== 'ios') return null;
  if (attempted) return factory;
  attempted = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    factory = require('./ShyneLiveActivity').default as Factory;
  } catch (error) {
    if (__DEV__) {
      console.warn('[ShyneLiveActivity] factory registration failed', error);
    }
    factory = null;
  }
  return factory;
}

/** Side-effect registration for root layout — safe if native widgets are absent. */
export function registerShyneLiveActivity(): void {
  getShyneLiveActivityFactory();
}
