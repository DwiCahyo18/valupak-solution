'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { AuthorizedUser, UserRole, UserStamp } from '@/types';
import { SEED_AUTHORIZED_USERS } from '@/data/seedData';

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  title?: string;
  photoURL?: string;
  isDemo?: boolean;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  accessDeniedEmail: string | null;
  accessDeniedReason: 'not_whitelisted' | 'inactive' | null;
  authError: string | null;
  isDemoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInAsDemoUser: (email: string) => void;
  signOut: () => Promise<void>;
  clearError: () => void;
  getUserStamp: () => UserStamp;
}

const DEMO_USER_STORAGE_KEY = 'valupak_demo_active_user_v4';
const DEMO_USERS_LIST_KEY = 'valupak_authorized_users_v4';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDeniedEmail, setAccessDeniedEmail] = useState<string | null>(null);
  const [accessDeniedReason, setAccessDeniedReason] = useState<
    'not_whitelisted' | 'inactive' | null
  >(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Track which uid already stamped lastLoginAt in this session so onSnapshot doesn't loop
  const stampedSessionUidRef = useRef<string | null>(null);

  const isDemoMode = !isFirebaseConfigured;

  useEffect(() => {
    if (isDemoMode) {
      try {
        const stored = localStorage.getItem(DEMO_USER_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as AppUser;
          // Verify demo user is still active in local whitelist
          const listRaw = localStorage.getItem(DEMO_USERS_LIST_KEY);
          const list: AuthorizedUser[] = listRaw ? JSON.parse(listRaw) : SEED_AUTHORIZED_USERS;
          const record = list.find(
            (u) => u.email.toLowerCase() === parsed.email.toLowerCase()
          );
          if (record && record.active) {
            setUser({ ...parsed, name: record.name, role: record.role, title: record.title });
          } else {
            localStorage.removeItem(DEMO_USER_STORAGE_KEY);
          }
        }
      } catch {
        // ignore storage errors
      }
      setLoading(false);
      return;
    }

    if (!auth || !db) {
      setLoading(false);
      return;
    }

    let unsubscribeUserDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      // Tear down any prior real-time whitelist listener
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }

      setAuthError(null);

      if (!fbUser || !fbUser.email) {
        stampedSessionUidRef.current = null;
        setUser(null);
        setAccessDeniedEmail(null);
        setAccessDeniedReason(null);
        setLoading(false);
        return;
      }

      const normalizedEmail = fbUser.email.toLowerCase();
      const whitelistRef = doc(db!, 'authorized_users', normalizedEmail);
      setLoading(true);

      // Real-time verification against authorized_users/{email}
      unsubscribeUserDoc = onSnapshot(
        whitelistRef,
        async (snap) => {
          if (!snap.exists()) {
            setUser(null);
            setAccessDeniedEmail(normalizedEmail);
            setAccessDeniedReason('not_whitelisted');
            setLoading(false);
            return;
          }

          const data = snap.data() as Partial<AuthorizedUser> & { displayName?: string };
          if (data.active !== true) {
            setUser(null);
            setAccessDeniedEmail(normalizedEmail);
            setAccessDeniedReason('inactive');
            setLoading(false);
            return;
          }

          const resolvedName =
            data.name || data.displayName || fbUser.displayName || normalizedEmail.split('@')[0];
          const resolvedRole: UserRole =
            data.role === 'admin' || data.role === 'advisor' || data.role === 'member'
              ? data.role
              : 'member';

          setAccessDeniedEmail(null);
          setAccessDeniedReason(null);
          setUser({
            uid: fbUser.uid,
            email: normalizedEmail,
            name: resolvedName,
            role: resolvedRole,
            title: data.title,
            photoURL: fbUser.photoURL || data.photoURL,
            isDemo: false,
          });
          setLoading(false);

          // Stamp lastLoginAt once per authenticated session
          if (stampedSessionUidRef.current !== fbUser.uid) {
            stampedSessionUidRef.current = fbUser.uid;
            try {
              await updateDoc(whitelistRef, { lastLoginAt: serverTimestamp() });
            } catch (stampErr) {
              console.warn('Could not update lastLoginAt:', stampErr);
            }
          }
        },
        (err) => {
          console.error('Real-time whitelist verification failed:', err);
          setUser(null);
          setAccessDeniedEmail(normalizedEmail);
          setAccessDeniedReason('not_whitelisted');
          setAuthError(
            'Unable to verify your whitelist status in Firestore. Please contact the Administrator.'
          );
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
    };
  }, [isDemoMode]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (isDemoMode || !auth || !googleProvider) {
      setAuthError(
        'Firebase credentials are not configured in .env.local yet. Use a Local Preview account below or add your NEXT_PUBLIC_FIREBASE_* keys.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (isDemoMode || !auth) {
      const normalized = email.trim().toLowerCase();
      let usersList: AuthorizedUser[] = SEED_AUTHORIZED_USERS;
      try {
        const raw = localStorage.getItem(DEMO_USERS_LIST_KEY);
        if (raw) usersList = JSON.parse(raw);
      } catch {
        // fallback to seed
      }
      const match = usersList.find((u) => u.email.toLowerCase() === normalized);
      if (!match) {
        setAccessDeniedEmail(normalized);
        setAccessDeniedReason('not_whitelisted');
        return;
      }
      if (!match.active) {
        setAccessDeniedEmail(normalized);
        setAccessDeniedReason('inactive');
        return;
      }
      signInAsDemoUser(match.email);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password.';
      setAuthError(msg);
    }
  };

  const signInAsDemoUser = (email: string) => {
    setAuthError(null);
    setAccessDeniedEmail(null);
    setAccessDeniedReason(null);
    let usersList: AuthorizedUser[] = SEED_AUTHORIZED_USERS;
    try {
      const raw = localStorage.getItem(DEMO_USERS_LIST_KEY);
      if (raw) usersList = JSON.parse(raw);
    } catch {
      // fallback
    }
    const found =
      usersList.find((u) => u.email.toLowerCase() === email.toLowerCase()) ||
      SEED_AUTHORIZED_USERS[0];

    if (!found.active) {
      setAccessDeniedEmail(found.email);
      setAccessDeniedReason('inactive');
      return;
    }

    const now = new Date().toISOString();
    // Record lastLoginAt in local demo whitelist
    try {
      const updatedList = usersList.map((u) =>
        u.email.toLowerCase() === found.email.toLowerCase() ? { ...u, lastLoginAt: now } : u
      );
      localStorage.setItem(DEMO_USERS_LIST_KEY, JSON.stringify(updatedList));
    } catch {
      // ignore
    }

    const demoUser: AppUser = {
      uid: `demo-${found.email}`,
      email: found.email,
      name: found.name,
      role: found.role,
      title: found.title,
      photoURL: found.photoURL,
      isDemo: true,
    };
    setUser(demoUser);
    try {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoUser));
    } catch {
      // ignore
    }
  };

  const signOut = async () => {
    stampedSessionUidRef.current = null;
    setAccessDeniedEmail(null);
    setAccessDeniedReason(null);
    setAuthError(null);
    if (isDemoMode) {
      setUser(null);
      try {
        localStorage.removeItem(DEMO_USER_STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  const getUserStamp = (): UserStamp => ({
    name: user?.name || 'Valupak Team',
    email: user?.email || 'team@valupak.id',
    avatar: user?.photoURL,
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        accessDeniedEmail,
        accessDeniedReason,
        authError,
        isDemoMode,
        signInWithGoogle,
        signInWithEmail,
        signInAsDemoUser,
        signOut,
        clearError: () => setAuthError(null),
        getUserStamp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
