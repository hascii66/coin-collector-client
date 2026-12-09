import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { clearOfflineData } from "../services/apiClient";
import { lockService } from "../services/lockService";
import { isSupabaseConfigured, supabase } from "../services/supabase";
import { clearComparisonCache } from "./useComparison";
import { clearRecurringPreviewCache } from "./useRecurringPreview";
import type { AuthCredentialsDTO, AuthUserDTO } from "../types/auth";

export interface AuthViewModel {
  user: AuthUserDTO | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  isConfigured: boolean;
  signIn: (creds: AuthCredentialsDTO) => Promise<void>;
  signUp: (creds: AuthCredentialsDTO) => Promise<void>;
  signOut: () => Promise<void>;
  clearMessages: () => void;
}

export function useAuthViewModel(): AuthViewModel {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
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
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Sign in failed");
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
          Platform.OS === "web" && typeof window !== "undefined"
            ? `${window.location.origin}${window.location.pathname}`
            : undefined;
        const { data, error: authErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: emailRedirectTo ? { emailRedirectTo } : undefined,
        });
        if (authErr) throw authErr;
        if (!data.session) {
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
  }, []);

  return {
    user,
    loading,
    submitting,
    error,
    notice,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    clearMessages,
  };
}
