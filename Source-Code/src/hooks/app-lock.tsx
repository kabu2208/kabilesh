import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';

const STORAGE_KEYS = {
  pinHash: 'slate_signal_pin_hash',
  lockEnabled: 'slate_signal_lock_enabled',
  biometricsEnabled: 'slate_signal_biometrics_enabled',
} as const;

const memoryFallback = new Map<string, string>();

async function readSecret(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return memoryFallback.get(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function writeSecret(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    memoryFallback.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteSecret(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    memoryFallback.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `slate-signal-v1:${pin}`
  );
}

type AppLockContextValue = {
  isReady: boolean;
  isEnabled: boolean;
  hasPin: boolean;
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  isLocked: boolean;
  emergencyBypass: boolean;
  setPin: (pin: string) => Promise<void>;
  clearPin: () => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  authenticateWithBiometrics: () => Promise<boolean>;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  lockNow: () => void;
  enterEmergencyBypass: () => void;
  exitEmergencyBypass: () => void;
};

const AppLockContext = createContext<AppLockContextValue | null>(null);

export function AppLockProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabledState] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [emergencyBypass, setEmergencyBypass] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storedHash, storedEnabled, storedBio] = await Promise.all([
          readSecret(STORAGE_KEYS.pinHash),
          readSecret(STORAGE_KEYS.lockEnabled),
          readSecret(STORAGE_KEYS.biometricsEnabled),
        ]);

        let canUseBio = false;
        if (Platform.OS !== 'web') {
          const [hasHardware, isEnrolled] = await Promise.all([
            LocalAuthentication.hasHardwareAsync(),
            LocalAuthentication.isEnrolledAsync(),
          ]);
          canUseBio = hasHardware && isEnrolled;
        }

        if (!active) return;

        const enabled =
          storedEnabled === 'true' && (!!storedHash || (storedBio === 'true' && canUseBio));

        setPinHash(storedHash);
        setBiometricsAvailable(canUseBio);
        setBiometricsEnabledState(storedBio === 'true');
        setIsEnabled(enabled);
        setIsLocked(enabled);
      } finally {
        if (active) setIsReady(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' && isEnabled) {
        setIsLocked(true);
        setEmergencyBypass(false);
      }
    });
    return () => sub.remove();
  }, [isEnabled]);

  const setPin = useCallback(async (pin: string) => {
    const digest = await hashPin(pin);
    await writeSecret(STORAGE_KEYS.pinHash, digest);
    setPinHash(digest);
  }, []);

  const clearPin = useCallback(async () => {
    await deleteSecret(STORAGE_KEYS.pinHash);
    setPinHash(null);
    if (!biometricsEnabled) {
      await writeSecret(STORAGE_KEYS.lockEnabled, 'false');
      setIsEnabled(false);
      setIsLocked(false);
      setEmergencyBypass(false);
    }
  }, [biometricsEnabled]);

  const verifyPin = useCallback(
    async (pin: string) => {
      if (!pinHash) return false;
      const digest = await hashPin(pin);
      if (digest === pinHash) {
        setIsLocked(false);
        setEmergencyBypass(false);
        return true;
      }
      return false;
    },
    [pinHash]
  );

  const authenticateWithBiometrics = useCallback(async () => {
    if (Platform.OS === 'web' || !biometricsAvailable) return false;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Slate Signal',
      fallbackLabel: 'Use PIN',
      cancelLabel: 'Safety Access',
      disableDeviceFallback: false,
    });
    if (result.success) {
      setIsLocked(false);
      setEmergencyBypass(false);
      return true;
    }
    return false;
  }, [biometricsAvailable]);

  const setBiometricsEnabled = useCallback(async (enabled: boolean) => {
    await writeSecret(STORAGE_KEYS.biometricsEnabled, enabled ? 'true' : 'false');
    setBiometricsEnabledState(enabled);
  }, []);

  const setLockEnabled = useCallback(async (enabled: boolean) => {
    await writeSecret(STORAGE_KEYS.lockEnabled, enabled ? 'true' : 'false');
    setIsEnabled(enabled);
    if (!enabled) {
      setIsLocked(false);
      setEmergencyBypass(false);
    }
  }, []);

  const lockNow = useCallback(() => {
    if (!isEnabled) return;
    setIsLocked(true);
    setEmergencyBypass(false);
  }, [isEnabled]);

  const enterEmergencyBypass = useCallback(() => {
    setEmergencyBypass(true);
  }, []);

  const exitEmergencyBypass = useCallback(() => {
    setEmergencyBypass(false);
    if (isEnabled) {
      setIsLocked(true);
    }
  }, [isEnabled]);

  const value = useMemo<AppLockContextValue>(
    () => ({
      isReady,
      isEnabled,
      hasPin: !!pinHash,
      biometricsAvailable,
      biometricsEnabled,
      isLocked,
      emergencyBypass,
      setPin,
      clearPin,
      verifyPin,
      authenticateWithBiometrics,
      setBiometricsEnabled,
      setLockEnabled,
      lockNow,
      enterEmergencyBypass,
      exitEmergencyBypass,
    }),
    [
      isReady,
      isEnabled,
      pinHash,
      biometricsAvailable,
      biometricsEnabled,
      isLocked,
      emergencyBypass,
      setPin,
      clearPin,
      verifyPin,
      authenticateWithBiometrics,
      setBiometricsEnabled,
      setLockEnabled,
      lockNow,
      enterEmergencyBypass,
      exitEmergencyBypass,
    ]
  );

  return (
    <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>
  );
}

export function useAppLock(): AppLockContextValue {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error('useAppLock must be used inside AppLockProvider');
  }
  return ctx;
}
