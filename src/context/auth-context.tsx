'use client';

import { createContext, useCallback, useContext, useMemo } from 'react';

import { authClient } from '@/lib/auth/client';

import type { AuthUser } from '@/types';

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  signInWithGoogle: () => Promise<{ error: unknown }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();

  const user: AuthUser | null = useMemo(
    () =>
      data?.user
        ? {
            id: data.user.id,
            email: data.user.email,
            emailVerified: data.user.emailVerified,
            createdAt: new Date(data.user.createdAt).toISOString(),
          }
        : null,
    [data?.user],
  );

  const signInWithGoogle = useCallback(async () => {
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/',
      errorCallbackURL: '/login?error=1',
    });
    return { error };
  }, []);

  const signOut = useCallback(async () => {
    await authClient.signOut();
  }, []);

  const value: AuthContextType = useMemo(
    () => ({
      user,
      isLoading: isPending,
      isAuthenticated: user !== null,
      signInWithGoogle,
      signOut,
    }),
    [user, isPending, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
