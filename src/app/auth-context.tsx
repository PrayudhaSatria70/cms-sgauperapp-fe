import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AuthUser, SessionData } from "@/contracts/auth";
import { services } from "@/services";
import { resetMockDb } from "@/services/mock/mock-db";

interface AuthContextValue {
  session: SessionData | null;
  user: AuthUser | null;
  loading: boolean;
  demoAccounts: AuthUser[];
  isAdmin: boolean;
  hasAccess: (abacServiceKey: string | null, resource?: string, action?: string) => boolean;
  canAccessService: (abacServiceKey: string | null) => boolean;
  signIn: (email: string, password: string) => Promise<SessionData>;
  switchPersona: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  resetDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<SessionData | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const [current, accounts] = await Promise.all([
        services.auth.getSession(),
        services.auth.listDemoAccounts(),
      ]);
      setSession(current);
      setDemoAccounts(accounts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signIn = async (email: string, password: string) => {
    const next = await services.auth.signIn(email, password);
    setSession(next);
    setDemoAccounts(await services.auth.listDemoAccounts());
    queryClient.clear();
    return next;
  };

  const switchPersona = async (userId: string) => {
    const next = await services.auth.switchPersona(userId);
    setSession(next);
    queryClient.clear();
  };

  const signOut = async () => {
    await services.auth.signOut();
    setSession(null);
    queryClient.clear();
  };

  const resetDemo = async () => {
    resetMockDb();
    await refreshSession();
    queryClient.clear();
  };

  const user = session?.user ?? null;
  const isAdmin = user?.role === "admin" || user?.role === "service account";

  const hasAccess = useCallback(
    (abacServiceKey: string | null, resource?: string, action = "read"): boolean => {
      if (!user || !session) return false;
      if (abacServiceKey === null) return user.role === "admin" || user.role === "service account";
      if (!resource) return true;
      const servicePerms = session.session.servicesAccess?.[abacServiceKey];
      const actions = servicePerms?.[resource];
      return Boolean(actions?.includes(action));
    },
    [user, session],
  );

  const canAccessService = useCallback(
    (abacServiceKey: string | null): boolean => {
      if (!user || !session) return false;
      if (abacServiceKey === null) return user.role === "admin" || user.role === "service account";
      const servicePerms = session.session.servicesAccess?.[abacServiceKey];
      return Boolean(servicePerms && Object.keys(servicePerms).length > 0);
    },
    [user, session],
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        demoAccounts,
        isAdmin,
        hasAccess,
        canAccessService,
        signIn,
        switchPersona,
        signOut,
        refreshSession,
        resetDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipanggil di dalam AuthProvider");
  return ctx;
}
