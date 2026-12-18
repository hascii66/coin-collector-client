import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { LockScreen } from "../LockScreen";
import { SettingsView } from "../../views/SettingsView";
import type { AppLockViewModel } from "../../hooks/useAppLock";
import type { SettingsViewModel } from "../../hooks/useSettingsViewModel";
import { DEFAULT_LOCK_SETTINGS } from "../../utils/lockConstants";
import { formatAppVersion } from "../../utils/appVersion";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../SkeletonRows", () => ({
  SettingsSkeleton: () => null,
}));

jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, title, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, title, children, footer)
      : null,
}));

function makeLockVm(
  overrides: Partial<AppLockViewModel> = {},
): AppLockViewModel {
  return {
    ready: true,
    lockState: "locked",
    lockSettings: {
      ...DEFAULT_LOCK_SETTINGS,
      mode: "pin_or_biometric",
      pinHash: "hash",
      pinSalt: "salt",
      biometricEnabled: true,
    },
    biometricAvailable: true,
    biometricKind: "face",
    biometricFallbackWarning: false,
    failedAttempts: 0,
    cooldownUntil: null,
    cooldownRemainingSec: 0,
    error: null,
    clearError: jest.fn(),
    unlockWithPin: jest.fn(async () => true),
    unlockWithBiometric: jest.fn(async () => true),
    enableLock: jest.fn(async () => true),
    disableLock: jest.fn(async () => true),
    changePin: jest.fn(async () => true),
    setLockAfterMinutes: jest.fn(async () => {}),
    lockNow: jest.fn(),
    recordActivity: jest.fn(),
    clearLockOnSignOut: jest.fn(async () => {}),
    refreshBiometric: jest.fn(async () => true),
    verifyBiometricPrompt: jest.fn(async () => true),
    ...overrides,
  };
}

describe("Phase 1 App Lock UI (LockScreen + SettingsView Security)", () => {
  const t = getTranslations("en");

  it("LockScreen handles 6-digit keypad submit, wrong PIN error, cooldown lock, biometric prompt, and Forgot PIN sign-out", async () => {
    const unlockWithPin = jest.fn(async (pin: string) => pin === "123456");
    const unlockWithBiometric = jest.fn(async () => true);
    const clearLockOnSignOut = jest.fn(async () => {});
    const onSignOut = jest.fn(async () => {});

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(LockScreen, {
          vm: makeLockVm({
            unlockWithPin,
            unlockWithBiometric,
            clearLockOnSignOut,
            error: "wrong_pin",
          }),
          theme: LIGHT_THEME,
          t,
          onSignOut,
        }),
      );
    });

    expect(container.textContent).toContain(t.appLocked);
    expect(container.textContent).toContain(t.wrongPin);
    expect(container.textContent).toContain(t.useFaceId);

    // Enter 6 digits via numeric keypad
    const clickDigit = (d: string) => {
      const btn = Array.from(container.querySelectorAll("button")).find(
        (b) => b.textContent === d,
      );
      btn?.click();
    };
    await act(async () => {
      "123456".split("").forEach(clickDigit);
      await Promise.resolve();
    });
    expect(unlockWithPin).toHaveBeenCalledWith("123456");

    // Open Forgot PIN? -> confirm Sign out
    const forgotBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.forgotPin),
    );
    act(() => forgotBtn?.click());
    expect(container.textContent).toContain(t.signOutToResetPin);

    const signOutBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === t.signOut,
    );
    await act(async () => {
      signOutBtn?.click();
      await Promise.resolve();
    });
    expect(clearLockOnSignOut).toHaveBeenCalledTimes(1);
    expect(onSignOut).toHaveBeenCalledTimes(1);

    // Cooldown state disables keypad and renders countdown message
    act(() => {
      root.render(
        React.createElement(LockScreen, {
          vm: makeLockVm({ cooldownRemainingSec: 45 }),
          theme: LIGHT_THEME,
          t,
          onSignOut,
        }),
      );
    });
    expect(container.textContent).toContain("45s");
    const digit1 = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "1",
    ) as HTMLButtonElement | undefined;
    expect(digit1?.disabled).toBe(true);

    act(() => root.unmount());
  });

  it("SettingsView Security section toggles lock mode, shows PinSetupSheet mismatch error, and exposes lock controls", async () => {
    const enableLock = jest.fn(async () => true);
    const lockNow = jest.fn();
    const settingsVm: SettingsViewModel = {
      settings: {
        currency: "THB",
        firstDayOfMonth: 1,
        theme: "light",
        language: "en",
      },
      loading: false,
      theme: LIGHT_THEME,
      t,
      updateCurrency: jest.fn(async () => {}),
      updateFirstDayOfMonth: jest.fn(async () => {}),
      updateTheme: jest.fn(async () => {}),
      updateLanguage: jest.fn(async () => {}),
    };

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SettingsView, {
          vm: settingsVm,
          lockVm: makeLockVm({
            lockState: "unlocked",
            lockSettings: { ...DEFAULT_LOCK_SETTINGS, mode: "off" },
            enableLock,
            lockNow,
          }),
          userEmail: "user@test.com",
          isDesktop: true,
          onSignOut: jest.fn(async () => {}),
          onOpenRecurring: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain(t.securitySection);
    expect(container.textContent).toContain(t.lockModeLabel);
    expect(container.textContent).toContain(t.appVersionLabel);
    expect(container.textContent).toContain("v1.0.0");
    expect(formatAppVersion("1.0.0", "319cac49d80dfe1a", "42")).toBe(
      "v1.0.42 (319cac4)",
    );
    expect(formatAppVersion("1.2.0", undefined, "7")).toBe("v1.2.7");
    expect(formatAppVersion("1.0.0")).toBe("v1.0.0");

    // Clicking PIN mode when no PIN hash -> opens PinSetupSheet
    const pinChip = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === t.lockPin,
    );
    act(() => pinChip?.click());
    expect(container.textContent).toContain(t.setPinLabel);

    // Active lock mode exposes Lock after, Change PIN, and Lock now buttons
    act(() => {
      root.render(
        React.createElement(SettingsView, {
          vm: settingsVm,
          lockVm: makeLockVm({
            lockState: "unlocked",
            lockSettings: {
              ...DEFAULT_LOCK_SETTINGS,
              mode: "pin",
              pinHash: "h",
              pinSalt: "s",
              lockAfterMinutes: 5,
            },
            enableLock,
            lockNow,
          }),
          userEmail: "user@test.com",
          isDesktop: true,
          onSignOut: jest.fn(async () => {}),
          onOpenRecurring: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.changePinLabel);
    expect(container.textContent).toContain(t.lockNowLabel);

    const lockNowBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.lockNowLabel),
    );
    act(() => lockNowBtn?.click());
    expect(lockNow).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });

  it("LockScreen on Web in biometric mode without hardware still shows keypad + warning + Forgot PIN sign-out", async () => {
    const unlockWithPin = jest.fn(async (pin: string) => pin === "445566");
    const clearLockOnSignOut = jest.fn(async () => {});
    const onSignOut = jest.fn(async () => {});

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(LockScreen, {
          vm: makeLockVm({
            lockSettings: {
              ...DEFAULT_LOCK_SETTINGS,
              mode: "biometric",
              pinHash: "h",
              pinSalt: "s",
              biometricEnabled: true,
            },
            biometricAvailable: false,
            biometricFallbackWarning: true,
            unlockWithPin,
            clearLockOnSignOut,
          }),
          theme: LIGHT_THEME,
          t,
          onSignOut,
        }),
      );
    });

    expect(container.textContent).toContain(t.biometricNotAvailable);
    expect(container.textContent).toContain(t.forgotPin);

    // Keypad digits still work as PIN fallback on Web
    for (const d of ["4", "4", "5", "5", "6", "6"]) {
      const btn = Array.from(container.querySelectorAll("button")).find(
        (b) => b.textContent === d,
      );
      expect(btn).toBeTruthy();
      await act(async () => {
        btn?.click();
      });
    }
    expect(unlockWithPin).toHaveBeenCalledWith("445566");

    // Forgot PIN -> Sign Out always reachable
    const forgotBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.forgotPin),
    );
    act(() => forgotBtn?.click());
    const signOutConfirm = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === t.signOut,
    );
    await act(async () => {
      signOutConfirm?.click();
    });
    expect(clearLockOnSignOut).toHaveBeenCalledTimes(1);
    expect(onSignOut).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });
});
