export type LockMode = "off" | "pin" | "biometric" | "pin_or_biometric";

export type LockState = "unlocked" | "locked";

export type BiometricKind = "face" | "fingerprint" | "biometric";

export interface BiometricAvailability {
  available: boolean;
  kind: BiometricKind;
}

export interface LockSettings {
  mode: LockMode;
  pinHash: string | null;
  pinSalt: string | null;
  lockAfterMinutes: number;
  biometricEnabled: boolean;
  failedAttempts?: number;
  cooldownUntil?: number | null;
  lastActivityAt?: number | null;
}
