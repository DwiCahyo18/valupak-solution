'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SEED_AUTHORIZED_USERS } from '@/data/seedData';
import { Avatar } from './Avatar';

export function LoginScreen() {
  const {
    signInWithGoogle,
    signInWithEmail,
    signInAsDemoUser,
    signOut,
    accessDeniedEmail,
    authError,
    isDemoMode,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    await signInWithEmail(email, password);
    setSubmitting(false);
  };

  if (accessDeniedEmail) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-slate-200 p-8 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-5">
            <AlertTriangle className="h-7 w-7 text-rose-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-700 font-medium leading-relaxed">
            Your account is not authorized to access Valupak Solution. Please contact the
            Administrator.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Signed in as <span className="font-semibold text-slate-900">{accessDeniedEmail}</span>.
            Access is restricted to active accounts in the Firestore{' '}
            <code className="bg-slate-100 px-1 py-0.5 rounded">authorized_users</code> whitelist.
          </p>
          <button
            onClick={() => signOut()}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Executive Brand Column */}
      <div className="lg:w-[48%] bg-gradient-to-br from-[#0B162C] via-[#0F1E3A] to-[#082F2B] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3 bg-white/95 rounded-2xl px-4 py-2.5 shadow-xl shadow-black/25">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/valupak-logo.png"
              alt="PT Valupak Reka Tama"
              className="h-8 w-auto object-contain"
            />
          </div>

          <h1 className="mt-10 text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
            Valupak Solution - Progress and Internal Database Center
          </h1>
          <p className="mt-4 text-slate-300 text-sm lg:text-base leading-relaxed max-w-lg">
            Centralized pipeline intelligence for PT Valupak Reka Tama’s growing portfolio of
            Indonesian FMCG, Pharma, Automotive, and F&amp;B target accounts — backed by
            proprietary packaging costing matrices and Gemini AI.
          </p>

          <div className="mt-8 space-y-3 max-w-md">
            {[
              'Strategic Target Accounts Directory across 6 Core Verticals',
              'Bag-in-Box, Rigid PET, Metal Cans, Paperboard & Flexible Costing Models',
              'Trusted by Coca-Cola, Kalbe Pharma, Mayora, Nabati & Sinarmas Agro',
              'Global Partners: Amcor Packaging Asia, PT Kati Kartika Murni, Parata Asri & RDS Group',
            ].map((item) => (
              <div key={item} className="flex items-start gap-3 text-sm text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Internal Executive Workspace • Jakarta, Indonesia</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" /> Whitelist Enforced
          </span>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="flex-1 bg-slate-50 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-soft border border-slate-200/80 p-7 sm:p-9">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Sign in to workspace</h2>
              <p className="text-sm text-slate-500 mt-1">
                Authorized PT Valupak Reka Tama team members only
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center">
              <Lock className="h-5 w-5 text-slate-700" />
            </div>
          </div>

          {authError && (
            <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 leading-relaxed">
              {authError}
            </div>
          )}

          {/* Google Sign-In (Primary) */}
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition shadow-md"
          >
            <span className="h-5 w-5 rounded-full bg-white flex items-center justify-center">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.11A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.6H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.4l3.99-3.11z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.11c.95-2.84 3.6-4.95 6.72-4.95z"
                />
              </svg>
            </span>
            Sign in with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              or Email &amp; Password
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@valupak.co.id"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required={!isDemoMode}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
            >
              <span>{submitting ? 'Verifying whitelist...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Local Preview / Demo Sign-In Helper when Firebase is not yet configured */}
          {isDemoMode && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-2">
                <Sparkles className="h-3.5 w-3.5" />
                Local Preview Mode (Firebase .env.local not yet connected)
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Select a whitelisted PT Valupak team profile to explore the Target Accounts
                directory, RBAC roles, projects, and materials immediately:
              </p>
              <div className="grid grid-cols-1 gap-2">
                {SEED_AUTHORIZED_USERS.slice(0, 4).map((member) => (
                  <button
                    key={member.email}
                    type="button"
                    onClick={() => signInAsDemoUser(member.email)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left hover:border-emerald-500 hover:bg-emerald-50/50 transition group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={member.name} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {member.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{member.email}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                        member.role === 'admin'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : member.role === 'advisor'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {member.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
