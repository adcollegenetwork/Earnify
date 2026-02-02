import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "super_admin" | "reseller" | "finance" | "support";

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  kyc_status: string;
  created_at: string;
}

interface ImpersonationData {
  adminUserId: string;
  adminSession: Session;
  impersonatedUserName: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, referredByCode?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isReseller: boolean;
  isFinance: boolean;
  isSupport: boolean;
  // Impersonation
  isImpersonating: boolean;
  impersonatedUserName: string | null;
  impersonateUser: (targetUserId: string, targetUserName: string) => Promise<{ error: Error | null }>;
  stopImpersonating: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const IMPERSONATION_KEY = "admin_impersonation_data";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [impersonatedUserName, setImpersonatedUserName] = useState<string | null>(null);

  const fetchUserData = async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      
      if (profileData) {
        setProfile(profileData as Profile);
      }

      // Fetch role
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();
      
      if (roleData) {
        setRole(roleData.role as AppRole);
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  // Check for impersonation state on mount
  useEffect(() => {
    const storedData = localStorage.getItem(IMPERSONATION_KEY);
    if (storedData) {
      try {
        const data: ImpersonationData = JSON.parse(storedData);
        setIsImpersonating(true);
        setImpersonatedUserName(data.impersonatedUserName);
      } catch (e) {
        localStorage.removeItem(IMPERSONATION_KEY);
      }
    }
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer data fetching with setTimeout to prevent deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchUserData(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setRole(null);
        }
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchUserData(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string, referredByCode?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          referred_by_code: referredByCode || null,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    // Clear impersonation data if exists
    localStorage.removeItem(IMPERSONATION_KEY);
    setIsImpersonating(false);
    setImpersonatedUserName(null);
    
    await supabase.auth.signOut();
    setProfile(null);
    setRole(null);
  };

  const impersonateUser = async (targetUserId: string, targetUserName: string) => {
    try {
      // Store current admin session before impersonation
      const currentSession = session;
      if (!currentSession) {
        return { error: new Error("No current session") };
      }

      // Store admin session data for later restoration
      const impersonationData: ImpersonationData = {
        adminUserId: user!.id,
        adminSession: currentSession,
        impersonatedUserName: targetUserName,
      };
      localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(impersonationData));

      // Call edge function to get impersonation session
      const { data, error } = await supabase.functions.invoke("impersonate-user", {
        body: { targetUserId },
      });

      if (error) {
        localStorage.removeItem(IMPERSONATION_KEY);
        return { error };
      }

      if (!data.session) {
        localStorage.removeItem(IMPERSONATION_KEY);
        return { error: new Error("Failed to create impersonation session") };
      }

      // Set the new session
      await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      setIsImpersonating(true);
      setImpersonatedUserName(targetUserName);

      return { error: null };
    } catch (error) {
      localStorage.removeItem(IMPERSONATION_KEY);
      return { error: error as Error };
    }
  };

  const stopImpersonating = async () => {
    const storedData = localStorage.getItem(IMPERSONATION_KEY);
    if (!storedData) {
      return;
    }

    try {
      const data: ImpersonationData = JSON.parse(storedData);
      
      // Restore admin session
      await supabase.auth.setSession({
        access_token: data.adminSession.access_token,
        refresh_token: data.adminSession.refresh_token,
      });

      localStorage.removeItem(IMPERSONATION_KEY);
      setIsImpersonating(false);
      setImpersonatedUserName(null);
    } catch (error) {
      console.error("Error restoring admin session:", error);
      // If restoration fails, sign out completely
      await signOut();
    }
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    role,
    loading,
    signIn,
    signUp,
    signOut,
    isAdmin: role === "super_admin",
    isReseller: role === "reseller",
    isFinance: role === "finance",
    isSupport: role === "support",
    isImpersonating,
    impersonatedUserName,
    impersonateUser,
    stopImpersonating,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
