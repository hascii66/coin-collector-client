import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as LocalAuth from "expo-local-authentication";
import { LockProvider, useAppLock, type AppLockViewModel } from "../useAppLock";
import { lockService } from "../../services/lockService";
import { LOCK_SETTINGS_KEY } from "../../utils/lockConstants";

const mockedAuth = LocalAuth as jest.Mocked<typeof LocalAuth>;

function mountLockProvider(initialAuthed: boolean): {
  current: () => AppLockViewModel;
  rerender: (authed: boolean) => void;
  unmount: () => void;
} {
  let latest: AppLockViewModel;
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root;

  function Consumer() {
    latest = useAppLock();
    return null;
  }

  function Wrapper({ authed }: { authed: boolean }) {
    return React.createElement(
      LockProvider,
      { authed },
      React.createElement(Consumer),
    );
  }

  act(() => {
    root = createRoot(container);
    root.render(React.createElement(Wrapper, { authed: initialAuthed }));
  });

  return {
    current: () => latest,
    rerender: (nextAuthed: boolean) => {
      act(() => {
        root.render(React.createElement(Wrapper, { authed: nextAuthed }));
      });
    },
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("useAppLock + LockProvider", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    window.localStorage.clear();
    mockedAuth.hasHardwareAsync.mockResolvedValue(true);
    mockedAuth.isEnrolledAsync.mockResolvedValue(true);
    mockedAuth.supportedAuthenticationTypesAsync.mockResolvedValue([
      LocalAuth.AuthenticationType.FINGERPRINT,
    ]);
    mockedAuth.authenticateAsync.mockResolvedValue({ success: true } as never);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("supports enable, lockNow, unlockWithPin, changePin, disableLock, and guards invalid inputs", async () => {
    const h = mountLockProvider(true);
    await act(async () => {
      await Promise.resolve();
    });

    expect(h.current().ready).toBe(true);
    expect(h.current().lockState).toBe("unlocked");

    // Rejects invalid PIN or biometric without PIN fallback
    await act(async () => {
      expect(await h.current().enableLock("pin", "12")).toBe(false);
    });
    expect(h.current().error).toBe("invalid_pin");

    await act(async () => {
      expect(await h.current().enableLock("biometric")).toBe(false);
    });
    expect(h.current().error).toBe("pin_required");

    // Enable PIN mode
    await act(async () => {
      expect(await h.current().enableLock("pin", "123456")).toBe(true);
    });
    expect(h.current().lockSettings.mode).toBe("pin");

    // Lock now -> unlockWithPin
    act(() => h.current().lockNow());
    expect(h.current().lockState).toBe("locked");

    await act(async () => {
      expect(await h.current().unlockWithPin("123456")).toBe(true);
    });
    expect(h.current().lockState).toBe("unlocked");

    // changePin rejects wrong old PIN, accepts correct old PIN
    await act(async () => {
      expect(await h.current().changePin("000000", "654321")).toBe(false);
      expect(await h.current().changePin("123456", "654321")).toBe(true);
    });

    // disableLock rejects wrong PIN, succeeds with new PIN
    await act(async () => {
      expect(await h.current().disableLock("123456")).toBe(false);
      expect(await h.current().disableLock("654321")).toBe(true);
    });
    expect(h.current().lockSettings.mode).toBe("off");
    h.unmount();
  });

  it("enforces exponential cooldown backoff (30s -> 60s -> 300s) after 5 failed PIN attempts", async () => {
    const h = mountLockProvider(true);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      await h.current().enableLock("pin", "112233");
    });
    act(() => h.current().lockNow());

    for (let i = 1; i <= 4; i++) {
      await act(async () => {
        expect(await h.current().unlockWithPin("999999")).toBe(false);
      });
      expect(h.current().failedAttempts).toBe(i);
      expect(h.current().cooldownRemainingSec).toBe(0);
    }

    // 5th fail -> 30s cooldown
    await act(async () => {
      expect(await h.current().unlockWithPin("999999")).toBe(false);
    });
    expect(h.current().failedAttempts).toBe(5);
    expect(h.current().cooldownRemainingSec).toBe(30);

    // Even valid PIN blocked while cooldown active
    await act(async () => {
      expect(await h.current().unlockWithPin("112233")).toBe(false);
    });

    // Wait 30s -> 6th fail -> 60s cooldown
    act(() => jest.advanceTimersByTime(31_000));
    expect(h.current().cooldownRemainingSec).toBe(0);
    await act(async () => {
      expect(await h.current().unlockWithPin("999999")).toBe(false);
    });
    expect(h.current().cooldownRemainingSec).toBe(60);

    // Wait 60s -> 7th fail -> 300s capped cooldown
    act(() => jest.advanceTimersByTime(61_000));
    await act(async () => {
      expect(await h.current().unlockWithPin("999999")).toBe(false);
    });
    expect(h.current().cooldownRemainingSec).toBe(300);

    h.unmount();
  });

  it("auto-locks on foreground visibilitychange after lockAfterMinutes, boots locked, clears on sign-out, and falls back when biometric unavailable", async () => {
    // Seed biometric-only mode with unavailable hardware before boot
    const seeded = await lockService.setPin("445566");
    await lockService.saveLockSettings({
      ...seeded,
      mode: "biometric",
      lockAfterMinutes: 1,
      biometricEnabled: true,
    });
    mockedAuth.hasHardwareAsync.mockResolvedValue(false);

    const h = mountLockProvider(true);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Boot-into-locked when mode != off & biometricFallbackWarning active
    expect(h.current().lockState).toBe("locked");
    expect(h.current().biometricFallbackWarning).toBe(true);

    // Falls back cleanly to PIN unlock
    await act(async () => {
      expect(await h.current().unlockWithPin("445566")).toBe(true);
    });
    expect(h.current().lockState).toBe("unlocked");

    // Hide tab -> stay hidden 70s (> 1 min) -> return visible -> auto-locks
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    act(() => jest.advanceTimersByTime(70_000));
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });
    expect(h.current().lockState).toBe("locked");

    // Sign out (authed: true -> false) clears lock settings
    await act(async () => {
      h.rerender(false);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(h.current().lockState).toBe("unlocked");
    expect(h.current().lockSettings.mode).toBe("off");
    expect(window.localStorage.getItem(LOCK_SETTINGS_KEY)).toBeNull();

    h.unmount();
  });

  it("blocks enabling biometric on Web without hardware/WebAuthn and allows PIN fallback + clearLockOnSignOut", async () => {
    mockedAuth.hasHardwareAsync.mockResolvedValue(false);
    const h = mountLockProvider(true);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(h.current().biometricAvailable).toBe(false);

    // Attempting to enable biometric on Web without hardware fails safely while preserving PIN fallback
    await act(async () => {
      expect(await h.current().enableLock("biometric", "246810")).toBe(false);
    });
    expect(h.current().error).toBe("biometric_unavailable");

    // Enabling PIN fallback succeeds on Web and unlocks cleanly
    await act(async () => {
      expect(await h.current().enableLock("pin", "246810")).toBe(true);
    });
    act(() => h.current().lockNow());
    expect(h.current().lockState).toBe("locked");
    await act(async () => {
      expect(await h.current().unlockWithPin("246810")).toBe(true);
    });
    expect(h.current().lockState).toBe("unlocked");

    // Forgot PIN -> clearLockOnSignOut clears local lock storage
    await act(async () => {
      await h.current().clearLockOnSignOut();
    });
    expect(h.current().lockSettings.mode).toBe("off");
    expect(window.localStorage.getItem(LOCK_SETTINGS_KEY)).toBeNull();

    h.unmount();
  });
});
