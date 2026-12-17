import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { clearOfflineData } from "../services/apiClient";
import { lockService } from "../services/lockService";
import { isSupabaseConfigured, supabase } from "../services/supabase";
import {
  buildEmailRedirectTo,
  consumeInitialAuthCallback,
  type AuthVerificationStatus,
} from "../utils/authCallback";
import { clearComparisonCache } from "./useComparison";
import { clearRecurringPreviewCache } from "./useRecurringPreview";
import type { AuthCredentialsDTO, AuthUserDTO } from "../types/auth";

export interface AuthViewModel {
  user: AuthUserDTO | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  verificationStatus: AuthVerificationStatus;
  canResendVerification: boolean;
  isConfigured: boolean;
  signIn: (creds: AuthCredentialsDTO) => Promise<void>;
  signUp: (creds: AuthCredentialsDTO) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  dismissVerification: () => void;
  signOut: () => Promise<void>;
  clearMessages: () => void;
}

export function useAuthViewModel(): AuthViewModel {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] =
    useState<AuthVerificationStatus>("idle");
  const [canResendVerification, setCanResendVerification] = useState(false);

  useEffect(() => {
    let mounted = true;
    const initialCb =
      Platform.OS === "web" ? consumeInitialAuthCallback() : null;
    if (initialCb?.status === "verified") {
      setVerificationStatus("verified");
      setNotice("Email verified! You can sign in now.");
    } else if (initialCb?.status === "error") {
      setVerificationStatus("error");
      setCanResendVerification(true);
      setError(
        initialCb.errorDescription ||
          "Verification link expired or invalid. Please resend below.",
      );
    }

    supabase.auth.getSession().then(({ data, error: sessionErr }) => {
      if (!mounted) return;
      if (sessionErr && !error) {
        setError(sessionErr.message);
      }
      const u = data.session?.user;
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (event === "SIGNED_OUT") {
        clearComparisonCache();
        clearRecurringPreviewCache();
        void clearOfflineData();
        void lockService.clearPin();
      }
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Restart Supabase auto-refresh on foreground so backgrounded PWA/mobile tabs don't hold stale JWTs.
  useEffect(() => {
    if (Platform.OS === "web") {
      if (typeof document === "undefined") return;
      const syncVisibility = () => {
        if (document.visibilityState === "visible") {
          void supabase.auth.startAutoRefresh?.();
        } else {
          void supabase.auth.stopAutoRefresh?.();
        }
      };
      syncVisibility();
      document.addEventListener("visibilitychange", syncVisibility);
      return () =>
        document.removeEventListener("visibilitychange", syncVisibility);
    }

    const appSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void supabase.auth.startAutoRefresh?.();
      } else {
        void supabase.auth.stopAutoRefresh?.();
      }
    });
    return () => appSub.remove();
  }, []);

  const signIn = useCallback(
    async ({ email, password }: AuthCredentialsDTO) => {
      setSubmitting(true);
      setError(null);
      setNotice(null);
      try {
        setCanResendVerification(false);
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Sign in failed";
        if (/not confirmed|confirm your email/i.test(msg)) {
          setCanResendVerification(true);
        }
        setError(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const signUp = useCallback(
    async ({ email, password }: AuthCredentialsDTO) => {
      setSubmitting(true);
      setError(null);
      setNotice(null);
      try {
        const emailRedirectTo =
          Platform.OS === "web" ? buildEmailRedirectTo() : undefined;
        const { data, error: authErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: emailRedirectTo ? { emailRedirectTo } : undefined,
        });
        if (authErr) throw authErr;
        if (!data.session) {
          setCanResendVerification(true);
          setNotice(
            "Account created. Check your email to confirm, then sign in.",
          );
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Sign up failed");
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const resendVerification = useCallback(async (rawEmail: string) => {
    const trimmed = rawEmail.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Please enter your email address first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const emailRedirectTo =
        Platform.OS === "web" ? buildEmailRedirectTo() : undefined;
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: trimmed,
        options: emailRedirectTo ? { emailRedirectTo } : undefined,
      });
      if (resendErr) throw resendErr;
      setNotice("Verification email sent. Check your inbox and spam folder.");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to resend verification email",
      );
    } finally {
      setSubmitting(false);
    }
  }, []);

  const dismissVerification = useCallback(() => {
    setVerificationStatus("idle");
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    setNotice(null);
    clearComparisonCache();
    clearRecurringPreviewCache();
    await lockService.clearPin();
    await clearOfflineData();
    await supabase.auth.signOut();
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
    setNotice(null);
    setVerificationStatus("idle");
  }, []);

  return {
    user,
    loading,
    submitting,
    error,
    notice,
    verificationStatus,
    canResendVerification,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    resendVerification,
    dismissVerification,
    signOut,
    clearMessages,
  };
}
