"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User } from "firebase/auth";
import {
  subscribeToAuthChanges,
  signIn,
  signUp,
  signOut,
  resetPassword,
  updateUserProfile,
} from "@/lib/firebase/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateProfile: (data: { displayName?: string; photoURL?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const configured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [configured]);

  const login = async (email: string, password: string, rememberMe = true) => {
    await signIn(email, password, rememberMe);
  };

  const signup = async (email: string, password: string, displayName?: string) => {
    await signUp(email, password, displayName);
  };

  const logout = async () => {
    await signOut();
  };

  const sendPasswordReset = async (email: string) => {
    await resetPassword(email);
  };

  const updateProfile = async (data: { displayName?: string; photoURL?: string }) => {
    await updateUserProfile(data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: configured,
        login,
        signup,
        logout,
        sendPasswordReset,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
