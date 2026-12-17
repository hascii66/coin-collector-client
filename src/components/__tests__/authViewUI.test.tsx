import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type { AuthViewModel } from "../../hooks/useAuthViewModel";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { AuthView } from "../../views/AuthView";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

function makeAuthVm(overrides: Partial<AuthViewModel> = {}): AuthViewModel {
  return {
    user: null,
    loading: false,
    submitting: false,
    error: null,
    notice: null,
    verificationStatus: "idle",
    canResendVerification: false,
    isConfigured: true,
    signIn: jest.fn(async () => {}),
    signUp: jest.fn(async () => {}),
    resendVerification: jest.fn(async () => {}),
    dismissVerification: jest.fn(),
    signOut: jest.fn(async () => {}),
    clearMessages: jest.fn(),
    ...overrides,
  };
}

function setInputValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("AuthView Landing -> Sign In / Create Account flow", () => {
  const t = getTranslations("en");

  it("opens on Landing screen, navigates to Sign In and Back, then validates Create Account", () => {
    const signIn = jest.fn(async () => {});
    const signUp = jest.fn(async () => {});
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(AuthView, {
          vm: makeAuthVm({ signIn, signUp }),
          theme: LIGHT_THEME,
          t,
          language: "en",
          onToggleLanguage: jest.fn(),
          onToggleTheme: jest.fn(),
        }),
      );
    });

    // Starts on Landing screen with live preview showcase, Sign In & Create Account choices, and no form inputs
    expect(container.textContent).toContain(t.authLandingHeadline);
    expect(container.textContent).toContain(t.authPreviewCycleLabel);
    expect(container.querySelector("input")).toBeNull();

    // Tapping a showcase highlight switches live preview card interactively
    const walletsHighlight = Array.from(
      container.querySelectorAll("button"),
    ).find((b) => b.textContent?.includes(t.authHighlightWallets));
    expect(walletsHighlight).toBeDefined();
    act(() => walletsHighlight?.click());
    expect(container.textContent).toContain(t.authPreviewTripLabel);

    // Go to Sign In screen
    const signInChoice = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.signIn),
    );
    expect(signInChoice).toBeDefined();
    act(() => signInChoice?.click());
    expect(container.textContent).toContain(t.authWelcomeTitle);
    expect(container.textContent).not.toContain(t.confirmPasswordLabel);

    // Back returns to Landing screen
    const backBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(t.backLabel),
    );
    expect(backBtn).toBeDefined();
    act(() => backBtn?.click());
    expect(container.textContent).toContain(t.authLandingHeadline);
    expect(container.querySelector("input")).toBeNull();

    // Go to Create Account screen
    const createChoice = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.createAccount),
    );
    expect(createChoice).toBeDefined();
    act(() => createChoice?.click());
    expect(container.textContent).toContain(t.authCreateTitle);
    expect(container.textContent).toContain(t.confirmPasswordLabel);

    const emailInput = container.querySelector(
      `input[placeholder="${t.emailPlaceholder}"]`,
    ) as HTMLInputElement;
    const passInput = container.querySelector(
      `input[placeholder="${t.passwordPlaceholder}"]`,
    ) as HTMLInputElement;
    const confirmInput = container.querySelector(
      `input[placeholder="${t.confirmPasswordPlaceholder}"]`,
    ) as HTMLInputElement;

    act(() => {
      setInputValue(emailInput, "user@example.com");
      setInputValue(passInput, "secret123");
      setInputValue(confirmInput, "different");
    });

    const submitBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.querySelector('[data-icon="user-plus"]'),
    );
    act(() => submitBtn?.click());
    expect(container.textContent).toContain(t.authErrPasswordMismatch);
    expect(signUp).not.toHaveBeenCalled();

    act(() => {
      setInputValue(confirmInput, "secret123");
    });
    act(() => submitBtn?.click());
    expect(signUp).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "secret123",
    });

    const th = getTranslations("th");
    expect(Object.keys(th).sort()).toEqual(Object.keys(t).sort());
    act(() => root.unmount());
  });

  it("opens directly to Sign In with Email Verified banner on verified callback, and supports Resend on expired link", () => {
    const resendVerification = jest.fn(async () => {});
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(AuthView, {
          vm: makeAuthVm({ verificationStatus: "verified" }),
          theme: LIGHT_THEME,
          t,
          language: "en",
          onToggleLanguage: jest.fn(),
          onToggleTheme: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.authWelcomeTitle);
    expect(container.textContent).toContain(t.emailVerifiedReadyToSignIn);

    act(() => {
      root.render(
        React.createElement(AuthView, {
          vm: makeAuthVm({
            verificationStatus: "error",
            error: "Email link is invalid or has expired",
            canResendVerification: true,
            resendVerification,
          }),
          theme: LIGHT_THEME,
          t,
          language: "en",
          onToggleLanguage: jest.fn(),
          onToggleTheme: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.emailVerifyLinkFailed);
    const emailInput = container.querySelector(
      `input[placeholder="${t.emailPlaceholder}"]`,
    ) as HTMLInputElement;
    act(() => {
      setInputValue(emailInput, "retry@example.com");
    });
    const resendBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.resendVerificationEmail),
    );
    expect(resendBtn).toBeDefined();
    act(() => resendBtn?.click());
    expect(resendVerification).toHaveBeenCalledWith("retry@example.com");
    act(() => root.unmount());
  });
});
