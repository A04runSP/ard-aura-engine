import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "../../infrastructure/supabase/client";
import { shouldApplyInitialSession } from "./authSession.mjs";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: AuthError | null; needsEmailConfirmation: boolean }>;
  signInWithGoogle: () => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let active = true;
    const client = getSupabaseClient();
    let authEventVersion = 0;
    const initialVersion = authEventVersion;
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      authEventVersion += 1;
      if (active) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    void client.auth.getSession()
      .then(({ data, error }) => {
        if (!active || !shouldApplyInitialSession(initialVersion, authEventVersion)) return;
        setSession(error ? null : data.session);
        setLoading(false);
      })
      .catch(() => {
        if (!active || !shouldApplyInitialSession(initialVersion, authEventVersion)) return;
        setSession(null);
        setLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [configured]);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    loading,
    configured,
    signIn: async (email, password) => {
      if (!configured) throw new Error("Supabase is not configured.");
      const { error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
      return { error };
    },
    signUp: async (email, password, displayName) => {
      if (!configured) throw new Error("Supabase is not configured.");
      const { data, error } = await getSupabaseClient().auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName.trim() } },
      });
      return { error, needsEmailConfirmation: !error && !data.session };
    },
    signInWithGoogle: async () => {
      if (!configured) throw new Error("Supabase is not configured.");
      const { error } = await getSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: new URL("/", window.location.origin).toString(),
        },
      });
      return { error };
    },
    signOut: async () => {
      if (!configured) throw new Error("Supabase is not configured.");
      const { error } = await getSupabaseClient().auth.signOut();
      return { error };
    },
  }), [configured, loading, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
