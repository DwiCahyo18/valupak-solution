'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Briefcase,
  FolderOpen,
  Presentation,
  TableProperties,
  ExternalLink,
  Sparkles,
  Users,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { useGemini } from '@/context/GeminiContext';
import { ProtectedRoute } from './ProtectedRoute';
import { Avatar } from './Avatar';
import { GeminiDrawer } from './GeminiDrawer';
import { cn } from '@/lib/utils';
import { GEMINI_ENABLED } from '@/lib/features';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/accounts', label: 'Target Accounts', icon: Building2 },
  { href: '/projects', label: 'Solution Projects', icon: Briefcase },
];

const MATERIALS_SECTIONS = [
  {
    href: '/materials?section=slides-proposals',
    section: 'slides-proposals',
    label: 'Slide and Proposal',
    icon: Presentation,
  },
  {
    href: '/materials?section=packaging-costing',
    section: 'packaging-costing',
    label: 'Product, Packaging Data and Costing',
    icon: TableProperties,
  },
];

interface AppShellProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

function MaterialsNavGroup({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onMaterials = pathname.startsWith('/materials');
  const currentSection = searchParams.get('section') || 'slides-proposals';

  return (
    <div className="pt-1 space-y-1">
      <Link
        href="/materials?section=slides-proposals"
        onClick={onNavigate}
        className={cn(
          'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition',
          onMaterials
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shadow-xs'
            : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
        )}
      >
        <FolderOpen
          className={cn('h-4 w-4 shrink-0', onMaterials ? 'text-emerald-400' : 'text-slate-400')}
        />
        <span>Materials Library</span>
      </Link>

      <div className="ml-4 pl-3 border-l border-white/10 space-y-1">
        {MATERIALS_SECTIONS.map((sub) => {
          const SubIcon = sub.icon;
          const subActive = onMaterials && currentSection === sub.section;
          return (
            <Link
              key={sub.section}
              href={sub.href}
              onClick={onNavigate}
              className={cn(
                'flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition leading-snug',
                subActive
                  ? 'bg-white/10 text-emerald-300'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
              )}
            >
              <SubIcon
                className={cn(
                  'h-3.5 w-3.5 shrink-0 mt-0.5',
                  subActive ? 'text-emerald-400' : 'text-slate-500'
                )}
              />
              <span>{sub.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isDemoMode, signOut } = useAuth();
  const { authorizedUsers, resetDemoData } = useAppData();
  const { toggleDrawer, contextPayload } = useGemini();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const activeSeatCount = authorizedUsers.filter((u) => u.active).length;

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B162C] text-slate-200 select-none">
      {/* Brand Logo */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex flex-col gap-2 group min-w-0 flex-1"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="bg-[#E8E8E8] rounded-xl px-3 py-2 shadow-md shadow-black/20 inline-flex items-center justify-center group-hover:bg-white transition">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/valupak-logo.png"
              alt="Valupak Reka Tama"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-bold text-white tracking-tight truncate">
              Valupak Solution
            </span>
            <span className="text-[9px] font-semibold text-emerald-400 uppercase tracking-wider shrink-0">
              B2B Portal
            </span>
          </div>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0 self-start"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 py-5 pb-8 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Workspace
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition',
                active
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shadow-xs'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
              )}
            >
              <Icon
                className={cn('h-4 w-4 shrink-0', active ? 'text-emerald-400' : 'text-slate-400')}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Materials Library (2 Sections) */}
        <React.Suspense fallback={null}>
          <MaterialsNavGroup onNavigate={() => setMobileMenuOpen(false)} />
        </React.Suspense>

        {/* External Launch Link to PakVantage.ID */}
        <div className="pt-3 mt-3 border-t border-white/10">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Ecosystem Portal
          </div>
          <a
            href="https://pakvantage.id"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 bg-gradient-to-r from-teal-900/50 to-emerald-900/40 border border-teal-500/30 hover:border-emerald-400/60 hover:text-white transition group"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="h-6 w-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px] font-extrabold shrink-0">
                PV
              </span>
              <span className="truncate">PakVantage.ID</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
              LIVE
              <ExternalLink className="h-3 w-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
            </span>
          </a>
        </div>

        {/* Admin-Only Team Access Link */}
        {isAdmin && (
          <div className="pt-3 mt-3 border-t border-white/10">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Administration
            </div>
            <Link
              href="/settings/team"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition border',
                pathname.startsWith('/settings/team')
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white border-transparent'
              )}
            >
              <span className="flex items-center gap-3">
                <Users
                  className={cn(
                    'h-4 w-4',
                    pathname.startsWith('/settings/team') ? 'text-emerald-400' : 'text-slate-400'
                  )}
                />
                <span>Team Access</span>
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                {activeSeatCount}/5
              </span>
            </Link>
          </div>
        )}
      </nav>

      {/* Sidebar Footer: Logged-in User */}
      <div className="p-3.5 border-t border-white/10 bg-[#081122]">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={user.name} src={user.photoURL} size="md" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={cn(
                    'text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded',
                    user.role === 'admin'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : user.role === 'advisor'
                        ? 'bg-indigo-500/25 text-indigo-200'
                        : 'bg-slate-700 text-slate-300'
                  )}
                >
                  {user.role}
                </span>
                <span className="text-[10px] text-slate-400 truncate">{user.email}</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30 border-r border-slate-900">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 overflow-hidden">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {isDemoMode ? (
              <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full min-w-0 max-w-full overflow-hidden">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <span className="font-medium truncate">
                  <span className="hidden md:inline">
                    Local Preview Mode — connect <code className="font-mono">.env.local</code> for
                    live Firebase
                  </span>
                  <span className="md:hidden">Local Preview Mode</span>
                </span>
                <button
                  onClick={resetDemoData}
                  title="Reset local preview data"
                  className="hidden sm:inline-flex items-center gap-1 ml-1 text-[11px] font-semibold text-amber-900 hover:underline shrink-0"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full truncate">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Firebase Cloud Sync Active</span>
              </div>
            )}
          </div>

          {GEMINI_ENABLED && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleDrawer}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 text-xs font-semibold transition shadow-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Gemini AI Assistant</span>
                <span className="sm:hidden">Gemini</span>
                {contextPayload.label && (
                  <span className="hidden md:inline-block max-w-[140px] truncate text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    {contextPayload.label}
                  </span>
                )}
              </button>
            </div>
          )}
        </header>

        {/* Active Page Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto pb-16">
          {children}
        </main>
      </div>

      {/* Persistent Bottom-Right Gemini AI Floating Toggle Button */}
      {GEMINI_ENABLED && (
        <>
          <button
            type="button"
            onClick={toggleDrawer}
            className="fixed bottom-5 right-5 z-30 hidden sm:inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#0B162C] to-[#0D5C54] hover:from-[#132548] hover:to-[#0F766E] text-white pl-4 pr-5 py-3 text-sm font-semibold shadow-xl shadow-slate-900/25 border border-emerald-400/30 transition hover:scale-[1.02]"
          >
            <span className="h-7 w-7 rounded-full bg-emerald-500/25 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-emerald-300" />
            </span>
            <span>Ask Gemini AI</span>
          </button>

          {/* Global Slide-Over Gemini Drawer */}
          <GeminiDrawer />
        </>
      )}
    </div>
  );
}

export function AppShell({ children, requireAdmin = false }: AppShellProps) {
  return (
    <ProtectedRoute requireAdmin={requireAdmin}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </ProtectedRoute>
  );
}
