import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { BiometricAvailability, LockSettings } from "../types/lock";
import {
  DEFAULT_LOCK_SETTINGS,
  LOCK_SETTINGS_KEY,
  isValidPinFormat,
} from "../utils/lockConstants";
import { platformOfflineStorage } from "../utils/offlineStorage";

async function readStoredString(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        // Fallback to platformOfflineStorage when localStorage is blocked
      }
    }
    return platformOfflineStorage.getItem(key);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return platformOfflineStorage.getItem(key);
  }
}

async function writeStoredString(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch {
        // Fallback
      }
    }
    await platformOfflineStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await platformOfflineStorage.setItem(key, value);
  }
}

async function deleteStoredString(key: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Fallback below
      }
    }
    await platformOfflineStorage.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    await platformOfflineStorage.removeItem(key);
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function generatePinSalt(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return bytesToHex(bytes);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`,
  );
}

export async function getLockSettings(): Promise<LockSettings> {
  const raw = await readStoredString(LOCK_SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_LOCK_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<LockSettings>;
    const mode =
      parsed.mode === "pin" ||
      parsed.mode === "biometric" ||
      parsed.mode === "pin_or_biometric"
        ? parsed.mode
        : "off";
    return {
      mode,
      pinHash: typeof parsed.pinHash === "string" ? parsed.pinHash : null,
      pinSalt: typeof parsed.pinSalt === "string" ? parsed.pinSalt : null,
      lockAfterMinutes:
        typeof parsed.lockAfterMinutes === "number" &&
        parsed.lockAfterMinutes >= 0
          ? parsed.lockAfterMinutes
          : DEFAULT_LOCK_SETTINGS.lockAfterMinutes,
      biometricEnabled: Boolean(parsed.biometricEnabled),
      failedAttempts:
        typeof parsed.failedAttempts === "number" && parsed.failedAttempts >= 0
          ? parsed.failedAttempts
          : 0,
      cooldownUntil:
        typeof parsed.cooldownUntil === "number" ? parsed.cooldownUntil : null,
      lastActivityAt:
        typeof parsed.lastActivityAt === "number"
          ? parsed.lastActivityAt
          : null,
    };
  } catch {
    return { ...DEFAULT_LOCK_SETTINGS };
  }
}

export async function saveLockSettings(settings: LockSettings): Promise<void> {
  await writeStoredString(LOCK_SETTINGS_KEY, JSON.stringify(settings));
}

export async function verifyPin(
  pin: string,
  settings?: LockSettings,
): Promise<boolean> {
  if (!isValidPinFormat(pin)) return false;
  const current = settings ?? (await getLockSettings());
  if (!current.pinHash || !current.pinSalt) return false;
  const computed = await hashPin(pin, current.pinSalt);
  return safeHexEqual(computed, current.pinHash);
}

export async function setPin(pin: string): Promise<LockSettings> {
  if (!isValidPinFormat(pin)) {
    throw new Error("PIN must be 6 digits");
  }
  const current = await getLockSettings();
  const salt = await generatePinSalt();
  const digest = await hashPin(pin, salt);
  const next: LockSettings = {
    ...current,
    pinHash: digest,
    pinSalt: salt,
    failedAttempts: 0,
    cooldownUntil: null,
  };
  await saveLockSettings(next);
  return next;
}

export async function clearPin(): Promise<LockSettings> {
  await deleteStoredString(LOCK_SETTINGS_KEY);
  return { ...DEFAULT_LOCK_SETTINGS };
}

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  try {
    if (Platform.OS === "web") {
      const hasWebAuthn =
        typeof window !== "undefined" &&
        typeof (window as unknown as { PublicKeyCredential?: unknown })
          .PublicKeyCredential === "function";
      if (!hasWebAuthn) return { available: false, kind: "biometric" };
    }
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return { available: false, kind: "biometric" };
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!isEnrolled) return { available: false, kind: "biometric" };
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    if (
      types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
    ) {
      return { available: true, kind: "face" };
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return { available: true, kind: "fingerprint" };
    }
    return { available: true, kind: "biometric" };
  } catch {
    return { available: false, kind: "biometric" };
  }
}

export async function isBiometricAvailable(): Promise<boolean> {
  const info = await getBiometricAvailability();
  return info.available;
}

export async function authenticateBiometric(
  promptMessage = "Unlock CoinCollector",
): Promise<boolean> {
  const available = await isBiometricAvailable();
  if (!available) return false;
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: "Cancel",
      disableDeviceFallback: true,
    });
    return Boolean(res.success);
  } catch {
    return false;
  }
}

export const lockService = {
  hashPin,
  generatePinSalt,
  verifyPin,
  setPin,
  clearPin,
  isBiometricAvailable,
  getBiometricAvailability,
  authenticateBiometric,
  getLockSettings,
  saveLockSettings,
};
