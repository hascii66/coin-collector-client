import * as LocalAuth from "expo-local-authentication";
import { lockService } from "../lockService";
import { LOCK_SETTINGS_KEY } from "../../utils/lockConstants";

const mockedAuth = LocalAuth as jest.Mocked<typeof LocalAuth>;

describe("lockService", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    window.localStorage.clear();
    await lockService.clearPin();
  });

  it("hashes PIN with random salt via SHA-256 and never stores raw PIN", async () => {
    const saved = await lockService.setPin("123456");
    expect(saved.pinHash).toBeTruthy();
    expect(saved.pinSalt).toBeTruthy();
    expect(saved.pinHash).not.toBe("123456");

    const raw = window.localStorage.getItem(LOCK_SETTINGS_KEY);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain("123456");

    expect(await lockService.verifyPin("123456", saved)).toBe(true);
    expect(await lockService.verifyPin("000000", saved)).toBe(false);
    expect(await lockService.verifyPin("123", saved)).toBe(false);
  });

  it("persists lock settings across reload and clears on clearPin()", async () => {
    const withPin = await lockService.setPin("246810");
    await lockService.saveLockSettings({
      ...withPin,
      mode: "pin_or_biometric",
      lockAfterMinutes: 15,
      biometricEnabled: true,
    });

    const reloaded = await lockService.getLockSettings();
    expect(reloaded.mode).toBe("pin_or_biometric");
    expect(reloaded.lockAfterMinutes).toBe(15);
    expect(reloaded.biometricEnabled).toBe(true);
    expect(await lockService.verifyPin("246810")).toBe(true);

    const cleared = await lockService.clearPin();
    expect(cleared.mode).toBe("off");
    expect(cleared.pinHash).toBeNull();
    expect(window.localStorage.getItem(LOCK_SETTINGS_KEY)).toBeNull();
  });

  it("detects biometric hardware and authenticates cleanly", async () => {
    mockedAuth.hasHardwareAsync.mockResolvedValue(true);
    mockedAuth.isEnrolledAsync.mockResolvedValue(true);
    mockedAuth.supportedAuthenticationTypesAsync.mockResolvedValue([
      LocalAuth.AuthenticationType.FACIAL_RECOGNITION,
    ]);
    mockedAuth.authenticateAsync.mockResolvedValue({ success: true } as never);

    const info = await lockService.getBiometricAvailability();
    expect(info).toEqual({ available: true, kind: "face" });
    expect(await lockService.isBiometricAvailable()).toBe(true);
    expect(await lockService.authenticateBiometric("Unlock")).toBe(true);

    mockedAuth.isEnrolledAsync.mockResolvedValue(false);
    expect(await lockService.isBiometricAvailable()).toBe(false);
    expect(await lockService.authenticateBiometric("Unlock")).toBe(false);
  });
});
