import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";

interface AuthValue {
  user: User | null;
  /** False until the saved session has been read on this device. */
  ready: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

const PRIVATE_KEYS = new Set(["favorites", "is-admin", "admin"]);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  const userId = user?.id;
  const adminQuery = useQuery({
    queryKey: ["is-admin", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return false;
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });

  const signOut = useCallback(async () => {
    const isPrivate = { predicate: (q: { queryKey: readonly unknown[] }) => PRIVATE_KEYS.has(String(q.queryKey[0])) };
    await queryClient.cancelQueries(isPrivate);
    queryClient.removeQueries(isPrivate);
    await supabase.auth.signOut();
    await router.navigate({ to: "/", replace: true });
  }, [queryClient, router]);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, isAdmin: Boolean(user) && adminQuery.data === true, signOut }),
    [user, ready, adminQuery.data, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
