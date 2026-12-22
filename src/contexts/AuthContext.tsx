import { createContext, useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type UserProfile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "email" | "role" | "full_name" | "avatar_url" | "is_active"
>;

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: AppRole | null;
  isAdmin: boolean;
  isEmployee: boolean;
  employeeId: string | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUser(null);
    setProfile(null);
    setEmployeeId(null);
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    clearAuthState();
  }, [clearAuthState, queryClient]);

  const hydrateAccount = useCallback(
    async (nextSession: Session | null) => {
      if (!nextSession?.user) {
        clearAuthState();
        setLoading(false);
        return;
      }

      const authUser = nextSession.user;
      setSession(nextSession);
      setUser(authUser);

      try {
        const [profileRes, employeeRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, email, role, full_name, avatar_url, is_active")
            .eq("id", authUser.id)
            .maybeSingle(),
          supabase
            .from("employees")
            .select("id")
            .eq("user_id", authUser.id)
            .maybeSingle(),
        ]);

        if (profileRes.error) {
          console.error("Failed to fetch user profile:", profileRes.error.message);
        }

        const fetchedProfile = profileRes.data ?? null;

        if (fetchedProfile && fetchedProfile.is_active === false) {
          toast.error("Account disabled. Please contact your administrator.");
          await supabase.auth.signOut();
          queryClient.clear();
          clearAuthState();
          setLoading(false);
          return;
        }

        setProfile(fetchedProfile);
        setEmployeeId(!employeeRes.error && employeeRes.data ? employeeRes.data.id : null);
      } catch (err) {
        console.error("Unexpected auth hydration error:", err);
        setProfile(null);
        setEmployeeId(null);
      } finally {
        setLoading(false);
      }
    },
    [clearAuthState, queryClient],
  );

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        clearAuthState();
        setLoading(false);
        return;
      }
      void hydrateAccount(nextSession);
    });

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!mounted) return;
      void hydrateAccount(initialSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [clearAuthState, hydrateAccount, queryClient]);

  const role = profile?.role ?? null;
  const value: AuthContextValue = {
    user,
    session,
    profile,
    role,
    isAdmin: role === "admin",
    isEmployee: role === "employee",
    employeeId,
    loading,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
