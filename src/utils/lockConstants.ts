import type { LockSettings } from "../types/lock";

export const LOCK_AFTER_OPTIONS = [0, 1, 5, 15, 30, 60] as const;

export const PIN_LENGTH = 6;

export const LOCK_SETTINGS_KEY = "cc_lock_settings_v1";

export const LOCK_COOLDOWN_MS = [30_000, 60_000, 300_000] as const;

export const MAX_ATTEMPTS_BEFORE_COOLDOWN = 5;

export const ACTIVITY_THROTTLE_MS = 30_000;

export const DEFAULT_LOCK_SETTINGS: LockSettings = {
  mode: "off",
  pinHash: null,
  pinSalt: null,
  lockAfterMinutes: 5,
  biometricEnabled: false,
  failedAttempts: 0,
  cooldownUntil: null,
  lastActivityAt: null,
};

export function computeCooldownMs(failedAttempts: number): number {
  if (failedAttempts < MAX_ATTEMPTS_BEFORE_COOLDOWN) return 0;
  const idx = Math.min(
    failedAttempts - MAX_ATTEMPTS_BEFORE_COOLDOWN,
    LOCK_COOLDOWN_MS.length - 1,
  );
  return LOCK_COOLDOWN_MS[idx];
}

export function isValidPinFormat(pin: string): boolean {
  return pin.length === PIN_LENGTH && /^\d+$/.test(pin);
}
