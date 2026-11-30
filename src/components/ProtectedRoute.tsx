'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, LogOut, PackageCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, loading, accessDeniedEmail, accessDeniedReason, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !user && !accessDeniedEmail) {
      router.replace('/login');
    }
  }, [loading, user, accessDeniedEmail, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-4">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center animate-pulse">
          <PackageCheck className="h-7 w-7 text-white" />
        </div>
        <div className="text-sm font-medium text-slate-300">
          Verifying Valupak Solution authorization...
        </div>
      </div>
    );
  }

  // Authenticated user is NOT in authorized_users or has active === false
  if (accessDeniedEmail) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-slate-200 p-8 text-center">
          <div className="mx-auto mb-5 inline-flex bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/valupak-logo.png" alt="Valupak Reka Tama" className="h-7 w-auto" />
          </div>

          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4">
            <AlertTriangle className="h-7 w-7 text-rose-600" />
          </div>

          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="mt-2.5 text-sm text-slate-700 leading-relaxed font-medium">
            Your account is not authorized to access Valupak Solution. Please contact the
            Administrator.
          </p>

          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            <div>
              Signed in as: <strong className="text-slate-900">{accessDeniedEmail}</strong>
            </div>
            <div className="mt-1 text-[11px] text-rose-700">
              {accessDeniedReason === 'inactive'
                ? 'Status: Account deactivated in authorized_users whitelist.'
                : 'Status: Email not found in authorized_users whitelist.'}
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.replace('/login');
            }}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Redirecting unauthenticated visitor to /login
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300 text-sm">
        Redirecting to sign in...
      </div>
    );
  }

  // Admin-only route guard (e.g. /settings/team)
  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-soft p-8 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-4">
            <ShieldAlert className="h-6 w-6 text-amber-600" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Administrator Access Required</h1>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Team Access management is restricted to users with the{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold">admin</code> role.
            Your current role is{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold">{user.role}</code>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
