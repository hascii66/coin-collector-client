import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";
import { lockService } from "../services/lockService";
import type {
  BiometricKind,
  LockMode,
  LockSettings,
  LockState,
} from "../types/lock";
import {
  ACTIVITY_THROTTLE_MS,
  DEFAULT_LOCK_SETTINGS,
  computeCooldownMs,
  isValidPinFormat,
} from "../utils/lockConstants";

export interface AppLockViewModel {
  ready: boolean;
  lockState: LockState;
  lockSettings: LockSettings;
  biometricAvailable: boolean;
  biometricKind: BiometricKind;
  biometricFallbackWarning: boolean;
  failedAttempts: number;
  cooldownUntil: number | null;
  cooldownRemainingSec: number;
  error: string | null;
  clearError: () => void;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithBiometric: (promptMessage?: string) => Promise<boolean>;
  enableLock: (mode: LockMode, pin?: string) => Promise<boolean>;
  disableLock: (currentPin: string) => Promise<boolean>;
  changePin: (oldPin: string, newPin: string) => Promise<boolean>;
  setLockAfterMinutes: (minutes: number) => Promise<void>;
  lockNow: () => void;
  recordActivity: () => void;
  clearLockOnSignOut: () => Promise<void>;
  refreshBiometric: () => Promise<boolean>;
  verifyBiometricPrompt: (promptMessage?: string) => Promise<boolean>;
}

const LockContext = createContext<AppLockViewModel | null>(null);

export function useAppLockController(authed: boolean): AppLockViewModel {
  const [ready, setReady] = useState(false);
  const [lockSettings, setLockSettings] = useState<LockSettings>({
    ...DEFAULT_LOCK_SETTINGS,
  });
  const [lockState, setLockState] = useState<LockState>("unlocked");
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricKind, setBiometricKind] =
    useState<BiometricKind>("biometric");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const settingsRef = useRef(lockSettings);
  settingsRef.current = lockSettings;
  const authedRef = useRef(authed);
  authedRef.current = authed;
  const prevAuthedRef = useRef(authed);
  const bootEvaluatedRef = useRef(false);
  const lastActivityAtRef = useRef<number>(Date.now());
  const lastPersistedActivityRef = useRef<number>(0);

  const refreshBiometric = useCallback(async (): Promise<boolean> => {
    const info = await lockService.getBiometricAvailability();
    setBiometricAvailable(info.available);
    setBiometricKind(info.kind);
    return info.available;
  }, []);

  // Load persisted settings & hardware availability once on mount.
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [loaded, bio] = await Promise.all([
        lockService.getLockSettings(),
        lockService.getBiometricAvailability(),
      ]);
      if (!mounted) return;
      setLockSettings(loaded);
      setFailedAttempts(loaded.failedAttempts ?? 0);
      setCooldownUntil(loaded.cooldownUntil ?? null);
      if (loaded.lastActivityAt) {
        lastActivityAtRef.current = loaded.lastActivityAt;
      }
      setBiometricAvailable(bio.available);
      setBiometricKind(bio.kind);
      if (authedRef.current && loaded.mode !== "off") {
        setLockState("locked");
        bootEvaluatedRef.current = true;
      }
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Evaluate boot lock as soon as authed turns true, and wipe lock settings on true -> false sign-out.
  useEffect(() => {
    const wasAuthed = prevAuthedRef.current;
    prevAuthedRef.current = authed;

    if (authed && ready && !bootEvaluatedRef.current) {
      bootEvaluatedRef.current = true;
      if (settingsRef.current.mode !== "off") {
        setLockState("locked");
      }
    }

    if (wasAuthed && !authed) {
      bootEvaluatedRef.current = false;
      void (async () => {
        const cleared = await lockService.clearPin();
        setLockSettings(cleared);
        setFailedAttempts(0);
        setCooldownUntil(null);
        setLockState("unlocked");
        setError(null);
      })();
    }
  }, [authed, ready]);

  // Keep cooldown countdown ticking while active.
  useEffect(() => {
    const updateRemaining = () => {
      if (!cooldownUntil) {
        setCooldownRemainingSec(0);
        return false;
      }
      const diffMs = cooldownUntil - Date.now();
      if (diffMs <= 0) {
        setCooldownUntil(null);
        setCooldownRemainingSec(0);
        return false;
      }
      setCooldownRemainingSec(Math.ceil(diffMs / 1000));
      return true;
    };

    if (!updateRemaining()) return;
    const id = setInterval(() => {
      if (!updateRemaining()) {
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownUntil]);

  const persistMerged = useCallback(
    async (patch: Partial<LockSettings>): Promise<LockSettings> => {
      const next: LockSettings = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setLockSettings(next);
      await lockService.saveLockSettings(next);
      return next;
    },
    [],
  );

  const recordActivity = useCallback(() => {
    if (!authedRef.current || settingsRef.current.mode === "off") return;
    const now = Date.now();
    lastActivityAtRef.current = now;
    if (now - lastPersistedActivityRef.current >= ACTIVITY_THROTTLE_MS) {
      lastPersistedActivityRef.current = now;
      void persistMerged({ lastActivityAt: now });
    }
  }, [persistMerged]);

  // Auto-lock on foreground when elapsed time since lastActivityAt >= lockAfterMinutes.
  useEffect(() => {
    if (!ready || !authed || lockSettings.mode === "off") return;

    const handleBackground = () => {
      const now = Date.now();
      lastActivityAtRef.current = now;
      lastPersistedActivityRef.current = now;
      void persistMerged({ lastActivityAt: now });
      if (settingsRef.current.lockAfterMinutes === 0) {
        setLockState("locked");
      }
    };

    const handleForeground = () => {
      void refreshBiometric();
      const s = settingsRef.current;
      if (!authedRef.current || s.mode === "off") return;
      const elapsedMs = Date.now() - lastActivityAtRef.current;
      if (
        s.lockAfterMinutes === 0 ||
        elapsedMs >= s.lockAfterMinutes * 60_000
      ) {
        setLockState("locked");
      }
    };

    if (
      Platform.OS === "web" &&
      typeof document !== "undefined" &&
      typeof document.addEventListener === "function"
    ) {
      const onVis = () => {
        if (document.visibilityState === "hidden") handleBackground();
        else handleForeground();
      };
      document.addEventListener("visibilitychange", onVis);
      return () => document.removeEventListener("visibilitychange", onVis);
    }

    if (AppState && typeof AppState.addEventListener === "function") {
      const sub = AppState.addEventListener("change", (nextState) => {
        if (nextState === "active") handleForeground();
        else handleBackground();
      });
      return () => sub.remove();
    }
    return undefined;
  }, [ready, authed, lockSettings.mode, persistMerged, refreshBiometric]);

  const unlockWithPin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (cooldownUntil && Date.now() < cooldownUntil) {
        return false;
      }
      const ok = await lockService.verifyPin(pin, settingsRef.current);
      if (ok) {
        const now = Date.now();
        lastActivityAtRef.current = now;
        lastPersistedActivityRef.current = now;
        setFailedAttempts(0);
        setCooldownUntil(null);
        setError(null);
        await persistMerged({
          failedAttempts: 0,
          cooldownUntil: null,
          lastActivityAt: now,
        });
        setLockState("unlocked");
        return true;
      }

      const nextFailed = failedAttempts + 1;
      const cdMs = computeCooldownMs(nextFailed);
      const nextCooldown = cdMs > 0 ? Date.now() + cdMs : null;
      setFailedAttempts(nextFailed);
      setCooldownUntil(nextCooldown);
      setError("wrong_pin");
      await persistMerged({
        failedAttempts: nextFailed,
        cooldownUntil: nextCooldown,
      });
      return false;
    },
    [cooldownUntil, failedAttempts, persistMerged],
  );

  const unlockWithBiometric = useCallback(
    async (promptMessage?: string): Promise<boolean> => {
      const available = await refreshBiometric();
      if (!available) return false;
      const ok = await lockService.authenticateBiometric(promptMessage);
      if (!ok) return false;
      const now = Date.now();
      lastActivityAtRef.current = now;
      lastPersistedActivityRef.current = now;
      setFailedAttempts(0);
      setCooldownUntil(null);
      setError(null);
      await persistMerged({
        failedAttempts: 0,
        cooldownUntil: null,
        lastActivityAt: now,
      });
      setLockState("unlocked");
      return true;
    },
    [persistMerged, refreshBiometric],
  );

  const enableLock = useCallback(
    async (mode: LockMode, pin?: string): Promise<boolean> => {
      setError(null);
      if (mode === "off") return false;

      if (pin !== undefined) {
        if (!isValidPinFormat(pin)) {
          setError("invalid_pin");
          return false;
        }
        const updated = await lockService.setPin(pin);
        settingsRef.current = updated;
        setLockSettings(updated);
      } else if (!settingsRef.current.pinHash || !settingsRef.current.pinSalt) {
        setError("pin_required");
        return false;
      }

      const wantsBio = mode === "biometric" || mode === "pin_or_biometric";
      if (wantsBio) {
        const bioOk = await refreshBiometric();
        if (!bioOk) {
          setError("biometric_unavailable");
          return false;
        }
      }

      const now = Date.now();
      lastActivityAtRef.current = now;
      lastPersistedActivityRef.current = now;
      bootEvaluatedRef.current = true;
      setFailedAttempts(0);
      setCooldownUntil(null);
      await persistMerged({
        mode,
        biometricEnabled: wantsBio,
        failedAttempts: 0,
        cooldownUntil: null,
        lastActivityAt: now,
      });
      setLockState("unlocked");
      return true;
    },
    [persistMerged, refreshBiometric],
  );

  const disableLock = useCallback(
    async (currentPin: string): Promise<boolean> => {
      setError(null);
      const ok = await lockService.verifyPin(currentPin, settingsRef.current);
      if (!ok) {
        setError("wrong_pin");
        return false;
      }
      const cleared = await lockService.clearPin();
      settingsRef.current = cleared;
      setLockSettings(cleared);
      setFailedAttempts(0);
      setCooldownUntil(null);
      setLockState("unlocked");
      return true;
    },
    [],
  );

  const changePin = useCallback(
    async (oldPin: string, newPin: string): Promise<boolean> => {
      setError(null);
      if (!isValidPinFormat(newPin)) {
        setError("invalid_pin");
        return false;
      }
      const ok = await lockService.verifyPin(oldPin, settingsRef.current);
      if (!ok) {
        setError("wrong_pin");
        return false;
      }
      const updated = await lockService.setPin(newPin);
      settingsRef.current = updated;
      setLockSettings(updated);
      setFailedAttempts(0);
      setCooldownUntil(null);
      return true;
    },
    [],
  );

  const setLockAfterMinutes = useCallback(
    async (minutes: number): Promise<void> => {
      await persistMerged({ lockAfterMinutes: Math.max(0, minutes) });
    },
    [persistMerged],
  );

  const lockNow = useCallback(() => {
    if (!authedRef.current || settingsRef.current.mode === "off") return;
    setError(null);
    setLockState("locked");
  }, []);

  const clearLockOnSignOut = useCallback(async (): Promise<void> => {
    bootEvaluatedRef.current = false;
    const cleared = await lockService.clearPin();
    settingsRef.current = cleared;
    setLockSettings(cleared);
    setFailedAttempts(0);
    setCooldownUntil(null);
    setError(null);
    setLockState("unlocked");
  }, []);

  const verifyBiometricPrompt = useCallback(
    async (promptMessage?: string): Promise<boolean> => {
      const available = await refreshBiometric();
      if (!available) return false;
      return lockService.authenticateBiometric(promptMessage);
    },
    [refreshBiometric],
  );

  const biometricFallbackWarning =
    lockSettings.mode === "biometric" && !biometricAvailable;

  return useMemo(
    () => ({
      ready,
      lockState: authed && lockSettings.mode !== "off" ? lockState : "unlocked",
      lockSettings,
      biometricAvailable,
      biometricKind,
      biometricFallbackWarning,
      failedAttempts,
      cooldownUntil,
      cooldownRemainingSec,
      error,
      clearError: () => setError(null),
      unlockWithPin,
      unlockWithBiometric,
      enableLock,
      disableLock,
      changePin,
      setLockAfterMinutes,
      lockNow,
      recordActivity,
      clearLockOnSignOut,
      refreshBiometric,
      verifyBiometricPrompt,
    }),
    [
      ready,
      authed,
      lockState,
      lockSettings,
      biometricAvailable,
      biometricKind,
      biometricFallbackWarning,
      failedAttempts,
      cooldownUntil,
      cooldownRemainingSec,
      error,
      unlockWithPin,
      unlockWithBiometric,
      enableLock,
      disableLock,
      changePin,
      setLockAfterMinutes,
      lockNow,
      recordActivity,
      clearLockOnSignOut,
      refreshBiometric,
      verifyBiometricPrompt,
    ],
  );
}

export function LockProvider({
  authed,
  children,
}: {
  authed: boolean;
  children: React.ReactNode;
}) {
  const vm = useAppLockController(authed);
  return <LockContext.Provider value={vm}>{children}</LockContext.Provider>;
}

export function useAppLock(): AppLockViewModel {
  const ctx = useContext(LockContext);
  if (!ctx) {
    throw new Error("useAppLock must be used inside LockProvider");
  }
  return ctx;
}
