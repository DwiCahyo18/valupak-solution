'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Package,
  Briefcase,
  Layers,
  ListChecks,
  ArrowRight,
  Sparkles,
  Clock,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { AccountDetailDrawer } from '@/components/AccountDetailDrawer';
import { Avatar } from '@/components/Avatar';
import { useAppData } from '@/context/AppDataContext';
import { useGemini } from '@/context/GeminiContext';
import { ACCOUNT_STATUSES, INDUSTRIES } from '@/types';
import {
  formatDateTime,
  getOpportunityBadgeClasses,
  getStatusBadgeClasses,
} from '@/lib/utils';
import { GEMINI_ENABLED } from '@/lib/features';

const STAGE_COLORS: Record<string, string> = {
  Prospect: '#94A3B8',
  Contacted: '#F59E0B',
  'Meeting Scheduled': '#6366F1',
  'Proposal Sent': '#0EA5E9',
  Negotiation: '#0D9488',
  Won: '#059669',
  'On Hold': '#F43F5E',
};

const SHORT_INDUSTRY_LABELS: Record<string, string> = {
  'Cosmetics and Personal Care': 'Cosmetics',
  'Automotive and Lubricants': 'Automotive',
  'Pharma and Healthcare': 'Pharma',
  'Snack and Biscuits': 'Snack & Biscuits',
  Beverage: 'Beverage',
  'Dairy / Ice Cream': 'Dairy / Ice Cream',
};

function DashboardContent() {
  const { accounts, projects, activities } = useAppData();
  const { openDrawer, askAboutAccount } = useGemini();

  const [selectedPic, setSelectedPic] = useState<string>('All');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  // Dynamically compute exact Pipeline Summary KPIs matching the Excel workbook
  const kpis = useMemo(() => {
    const total = accounts.length;
    const trading = accounts.filter((a) => Boolean(a.packagingTrack?.trim())).length;
    const consulting = accounts.filter((a) => Boolean(a.consultantTrack?.trim())).length;
    const dual = accounts.filter(
      (a) => Boolean(a.packagingTrack?.trim()) && Boolean(a.consultantTrack?.trim())
    ).length;
    const activeNextSteps = accounts.filter((a) => Boolean(a.nextStep?.trim())).length;
    return { total, trading, consulting, dual, activeNextSteps };
  }, [accounts]);

  // Industry Breakdown Matrix (mirrors Pipeline Summary sheet)
  const industryMatrix = useMemo(() => {
    const allIndustries = Array.from(
      new Set([...INDUSTRIES, ...accounts.map((a) => a.industry)])
    );
    return allIndustries.map((ind) => {
      const subset = accounts.filter((a) => a.industry === ind);
      return {
        industry: ind,
        shortLabel: SHORT_INDUSTRY_LABELS[ind] || ind,
        total: subset.length,
        trading: subset.filter((a) => Boolean(a.packagingTrack?.trim())).length,
        consulting: subset.filter((a) => Boolean(a.consultantTrack?.trim())).length,
        dual: subset.filter(
          (a) => Boolean(a.packagingTrack?.trim()) && Boolean(a.consultantTrack?.trim())
        ).length,
      };
    });
  }, [accounts]);

  // Pipeline Stage Breakdown for Donut Chart
  const stageBreakdown = useMemo(() => {
    return ACCOUNT_STATUSES.map((status) => ({
      name: status,
      value: accounts.filter((a) => a.status === status).length,
      color: STAGE_COLORS[status] || '#64748B',
    })).filter((item) => item.value > 0);
  }, [accounts]);

  // Upcoming Next Steps filtered by PIC
  const picList = useMemo(() => {
    const pics = new Set<string>();
    accounts.forEach((a) => {
      if (a.nextStep?.trim() && a.assignedPIC) pics.add(a.assignedPIC);
    });
    return ['All', ...Array.from(pics).sort()];
  }, [accounts]);

  const upcomingNextSteps = useMemo(() => {
    return accounts
      .filter((a) => Boolean(a.nextStep?.trim()))
      .filter((a) => (selectedPic === 'All' ? true : a.assignedPIC === selectedPic))
      .sort((a, b) => a.no - b.no);
  }, [accounts, selectedPic]);

  return (
    <div className="space-y-6">
      {/* Executive Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Executive Pipeline Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            PT Valupak Reka Tama • Strategic B2B Target Accounts &amp; Value-Engineering Overview
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/accounts"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition"
          >
            Open Target Directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/materials?section=packaging-costing"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-xs transition"
          >
            Packaging Data Repository
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {GEMINI_ENABLED && (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold shadow-xs transition"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Launch Gemini Strategist
            </button>
          )}
        </div>
      </div>

      {/* 5 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Target Accounts
            </span>
            <div className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 tracking-tight">
            {kpis.total}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Across 6 strategic FMCG verticals</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Trading Opportunities
            </span>
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-teal-700 tracking-tight">
            {kpis.trading}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Packaging supply &amp; cost-saving track
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Consulting Opportunities
            </span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 tracking-tight">
            {kpis.consulting}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Advisory, expansion &amp; M&amp;A transitions
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-soft bg-gradient-to-br from-white to-emerald-50/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Dual Track (Both)
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-emerald-700 tracking-tight">
            {kpis.dual}
          </div>
          <div className="mt-1.5 text-xs text-emerald-800/80">
            Combined Trading &amp; Consulting accounts
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Next Steps
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
              <ListChecks className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 tracking-tight">
            {kpis.activeNextSteps}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {projects.length} active solution projects
          </div>
        </div>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Industry Breakdown Grouped Bar Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pipeline Opportunities by Industry
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live comparison of Target Companies vs. Trading, Consulting &amp; Dual tracks
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={industryMatrix}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px -4px rgba(15,23,42,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="total" name="Target Accounts" fill="#0F172A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="trading" name="Trading" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="consulting" name="Consulting" fill="#6366F1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dual" name="Dual (Both)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pipeline Stage Donut Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-soft flex flex-col">
          <div>
            <h2 className="text-base font-bold text-slate-900">Accounts by Pipeline Stage</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribution across active CRM lifecycle stages
            </p>
          </div>
          <div className="h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stageBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {stageBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={46}
                  wrapperStyle={{ fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pipeline Summary Table (Direct Mirror of Excel Sheet) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Pipeline Summary Matrix (By Market Focus Industry)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dynamically synchronized with Target Accounts directory — click any vertical to drill
              down
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Market Focus Industry</th>
                <th className="px-4 py-3 text-center">Target Companies</th>
                <th className="px-4 py-3 text-center">Trading</th>
                <th className="px-4 py-3 text-center">Consulting</th>
                <th className="px-4 py-3 text-center">Trading &amp; Consulting</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {industryMatrix.map((row) => (
                <tr key={row.industry} className="hover:bg-slate-50/80 transition">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">{row.industry}</td>
                  <td className="px-4 py-3.5 text-center font-bold text-slate-800">{row.total}</td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700">
                      {row.trading}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                      {row.consulting}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {row.dual}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      href={`/accounts?industry=${encodeURIComponent(row.industry)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      View Accounts <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-900 text-white font-bold">
                <td className="px-6 py-3.5">Total Target Accounts</td>
                <td className="px-4 py-3.5 text-center">{kpis.total}</td>
                <td className="px-4 py-3.5 text-center text-teal-300">{kpis.trading}</td>
                <td className="px-4 py-3.5 text-center text-indigo-300">{kpis.consulting}</td>
                <td className="px-4 py-3.5 text-center text-emerald-300">{kpis.dual}</td>
                <td className="px-6 py-3.5 text-right text-xs font-normal text-slate-300">
                  100% Live
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Row: Upcoming Next Steps (Filtered by PIC) + Recent Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Upcoming Next Steps */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-soft flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Upcoming Next Steps ({upcomingNextSteps.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active commercial &amp; executive actions across target accounts
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <div className="flex flex-wrap gap-1">
                {picList.map((pic) => (
                  <button
                    key={pic}
                    type="button"
                    onClick={() => setSelectedPic(pic)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      selectedPic === pic
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {pic}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
            {upcomingNextSteps.map((acc) => (
              <div
                key={acc.id}
                onClick={() => setSelectedAccountId(acc.id)}
                className="px-6 py-3.5 hover:bg-slate-50/90 cursor-pointer transition flex items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {acc.companyName}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadgeClasses(
                        acc.status
                      )}`}
                    >
                      {acc.status}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getOpportunityBadgeClasses(
                        acc.opportunityType
                      )}`}
                    >
                      {acc.opportunityType}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 font-medium">{acc.nextStep}</p>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {acc.industry} • PIC:{' '}
                    <span className="text-slate-600 font-semibold">{acc.assignedPIC}</span>
                  </div>
                </div>
                {GEMINI_ENABLED && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      askAboutAccount(acc, 'Draft Procurement Outreach Email');
                    }}
                    title="Draft outreach with Gemini"
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition shrink-0"
                  >
                    <Sparkles className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {upcomingNextSteps.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-400">
                No active next steps for the selected PIC.
              </div>
            )}
          </div>
        </div>

        {/* Recent Team Activity */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Recent Team Activity</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit trail stamped with active team members
            </p>
          </div>
          <div className="p-4 space-y-3 max-h-[440px] overflow-y-auto">
            {activities.slice(0, 12).map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition"
              >
                <Avatar name={act.actor.name} src={act.actor.avatar} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-slate-800 leading-snug">
                    <span className="font-semibold text-slate-900">{act.actor.name}</span>{' '}
                    <span className="text-slate-600">{act.action}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-medium text-emerald-700 truncate">{act.entityName}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Clock className="h-3 w-3" />
                      {formatDateTime(act.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Account Detail Slide-Over Drawer */}
      <AccountDetailDrawer
        accountId={selectedAccountId}
        onClose={() => setSelectedAccountId(null)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
