import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { PublicUser } from '../types';

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (name: string, email: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  completePasswordRecovery: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapSupabaseUser(sbUser: User, profileName?: string): PublicUser {
  const metaName =
    typeof sbUser.user_metadata?.full_name === 'string' ? sbUser.user_metadata.full_name : '';
  return {
    id: sbUser.id,
    name: profileName || metaName || sbUser.email?.split('@')[0] || 'User',
    email: sbUser.email ?? '',
    createdAt: sbUser.created_at,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const hydrateUserProfile = async (sbUser: User) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', sbUser.id)
      .maybeSingle();

    const fallbackName =
      typeof sbUser.user_metadata?.full_name === 'string'
        ? sbUser.user_metadata.full_name
        : sbUser.email?.split('@')[0] ?? 'User';

    if (!profile) {
      await supabase.from('profiles').upsert({
        id: sbUser.id,
        full_name: fallbackName,
      });
    }

    setUser(mapSupabaseUser(sbUser, profile?.full_name || fallbackName));
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (mounted) {
        if (session?.user) {
          await hydrateUserProfile(session.user);
        } else {
          setUser(null);
        }
        setIsLoading(false);
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (session?.user) {
        void hydrateUserProfile(session.user);
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) {
      await hydrateUserProfile(data.user);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: name.trim(),
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw new Error(error.message);

    if (data.session?.user) {
      await hydrateUserProfile(data.session.user);
      return { needsEmailConfirmation: false };
    }
    return { needsEmailConfirmation: true };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsPasswordRecovery(false);
  };

  const updateProfile = async (name: string, email: string) => {
    if (!user) throw new Error('Not authenticated');
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: trimmedName,
        updated_at: new Date().toISOString(),
      });
    if (profileError) throw new Error(profileError.message);

    if (trimmedEmail !== user.email) {
      const { error: authError } = await supabase.auth.updateUser({
        email: trimmedEmail,
        data: { full_name: trimmedName },
      });
      if (authError) throw new Error(authError.message);
    } else {
      await supabase.auth.updateUser({ data: { full_name: trimmedName } });
    }

    setUser((prev) => (prev ? { ...prev, name: trimmedName, email: trimmedEmail } : null));
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) throw new Error('Not authenticated');
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (verifyError) throw new Error('Current password is incorrect.');

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  };

  const sendPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/forgot-password`,
    });
    if (error) throw new Error(error.message);
  };

  const completePasswordRecovery = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    setIsPasswordRecovery(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isPasswordRecovery,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        sendPasswordReset,
        completePasswordRecovery,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
