'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Plus,
  Download,
  Table2,
  Kanban,
  Sparkles,
  MapPin,
  FilterX,
  FileSpreadsheet,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AccountDetailDrawer } from '@/components/AccountDetailDrawer';
import { AddAccountModal } from '@/components/AddAccountModal';
import { Avatar } from '@/components/Avatar';
import { useAppData } from '@/context/AppDataContext';
import { useGemini } from '@/context/GeminiContext';
import {
  ACCOUNT_STATUSES,
  AccountStatus,
  INDUSTRIES,
  OpportunityType,
} from '@/types';
import {
  exportAccountsToCsv,
  exportAccountsToExcel,
  getOpportunityBadgeClasses,
  getStatusBadgeClasses,
} from '@/lib/utils';
import { GEMINI_ENABLED } from '@/lib/features';

function AccountsDirectoryInner() {
  const searchParams = useSearchParams();
  const initialIndustry = searchParams.get('industry') || 'All';

  const { accounts, updateAccount } = useAppData();
  const { askAboutAccount } = useGemini();

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>(initialIndustry);
  const [trackFilter, setTrackFilter] = useState<'All' | OpportunityType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AccountStatus>('All');
  const [picFilter, setPicFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [draggedAccountId, setDraggedAccountId] = useState<string | null>(null);

  const picOptions = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach((a) => {
      if (a.assignedPIC) set.add(a.assignedPIC);
    });
    return ['All', ...Array.from(set).sort()];
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (industryFilter !== 'All' && a.industry !== industryFilter) return false;
      if (trackFilter !== 'All') {
        if (trackFilter === 'Trading' && !a.packagingTrack?.trim()) return false;
        if (trackFilter === 'Consulting' && !a.consultantTrack?.trim()) return false;
        if (trackFilter === 'Both' && a.opportunityType !== 'Both') return false;
        if (trackFilter === 'Prospect' && a.opportunityType !== 'Prospect') return false;
      }
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (picFilter !== 'All' && a.assignedPIC !== picFilter) return false;

      if (!q) return true;
      const haystack = [
        a.companyName,
        a.industry,
        a.affiliationGroup,
        a.officeLocation,
        a.packagingOpportunity,
        a.nextStep,
        a.consultantTrack,
        a.packagingTrack,
        a.assignedPIC,
        a.contacts.management,
        a.contacts.supplyChainProcurementRnD,
        a.contacts.commercial,
        a.contacts.regulatory,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [accounts, search, industryFilter, trackFilter, statusFilter, picFilter]);

  const hasActiveFilters =
    Boolean(search) ||
    industryFilter !== 'All' ||
    trackFilter !== 'All' ||
    statusFilter !== 'All' ||
    picFilter !== 'All';

  const resetFilters = () => {
    setSearch('');
    setIndustryFilter('All');
    setTrackFilter('All');
    setStatusFilter('All');
    setPicFilter('All');
  };

  const handleKanbanDrop = async (targetStatus: AccountStatus) => {
    if (!draggedAccountId) return;
    const acc = accounts.find((a) => a.id === draggedAccountId);
    setDraggedAccountId(null);
    if (acc && acc.status !== targetStatus) {
      await updateAccount(
        acc.id,
        { status: targetStatus },
        `Moved pipeline card from ${acc.status} to ${targetStatus}`
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Target Accounts Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage, qualify, and expand PT Valupak Reka Tama’s B2B customer pipeline across core
            Indonesian industries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Toggle */}
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'kanban'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition"
            >
              <Download className="h-3.5 w-3.5 text-emerald-600" />
              Export
            </button>
            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-20">
                  <button
                    type="button"
                    onClick={() => {
                      exportAccountsToExcel(filteredAccounts);
                      setExportMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    Export Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportAccountsToCsv(filteredAccounts);
                      setExportMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Download className="h-4 w-4 text-slate-500" />
                    Export CSV (.csv)
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Add New Account CTA */}
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            Add New Account
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
          <div className="xl:col-span-2 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, contact, opportunity, plant..."
              className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="All">All Industries (6)</option>
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as 'All' | OpportunityType)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="All">All Opportunity Tracks</option>
            <option value="Trading">Trading (incl. Dual)</option>
            <option value="Consulting">Consulting (incl. Dual)</option>
            <option value="Both">Dual (Trading &amp; Consulting)</option>
            <option value="Prospect">Prospect Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AccountStatus)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="All">All Pipeline Statuses</option>
            {ACCOUNT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={picFilter}
            onChange={(e) => setPicFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            {picOptions.map((pic) => (
              <option key={pic} value={pic}>
                {pic === 'All' ? 'All Assigned PICs' : `PIC: ${pic}`}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-500">
              Active filters applied • {filteredAccounts.length} matching accounts
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* TABLE VIEW */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 w-12">#</th>
                  <th className="px-4 py-3.5 min-w-[230px]">Target Company &amp; Industry</th>
                  <th className="px-4 py-3.5">Track</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">PIC</th>
                  <th className="px-4 py-3.5 min-w-[220px]">Packaging Opportunity</th>
                  <th className="px-4 py-3.5 min-w-[210px]">Next Step</th>
                  {GEMINI_ENABLED && <th className="px-4 py-3.5 text-right">AI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAccounts.map((acc) => (
                  <tr
                    key={acc.id}
                    onClick={() => setSelectedAccountId(acc.id)}
                    className="hover:bg-emerald-50/35 cursor-pointer transition group"
                  >
                    <td className="px-4 py-3.5 font-mono text-slate-400 font-semibold">
                      {String(acc.no).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 group-hover:text-emerald-800 text-[13px]">
                        {acc.companyName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{acc.industry}</span>
                        {acc.affiliationGroup && (
                          <>
                            <span>•</span>
                            <span className="font-medium text-slate-600">
                              {acc.affiliationGroup}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getOpportunityBadgeClasses(
                          acc.opportunityType
                        )}`}
                      >
                        {acc.opportunityType === 'Both' ? 'Dual' : acc.opportunityType}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeClasses(
                          acc.status
                        )}`}
                      >
                        {acc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Avatar name={acc.assignedPIC} size="xs" />
                        <span className="font-medium text-slate-700">{acc.assignedPIC}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 max-w-xs">
                      <p className="line-clamp-2 leading-relaxed">
                        {acc.packagingOpportunity || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      {acc.nextStep ? (
                        <p className="line-clamp-2 text-slate-800 font-medium leading-relaxed">
                          {acc.nextStep}
                        </p>
                      ) : (
                        <span className="text-slate-400 italic">No step logged</span>
                      )}
                    </td>
                    {GEMINI_ENABLED && (
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            askAboutAccount(acc);
                          }}
                          title={`Ask Gemini about ${acc.companyName}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-100/70 transition"
                        >
                          <Sparkles className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAccounts.length === 0 && (
              <div className="py-16 text-center text-sm text-slate-500">
                No target accounts match your current search &amp; filter criteria.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* KANBAN PIPELINE VIEW */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {ACCOUNT_STATUSES.map((status) => {
            const colAccounts = filteredAccounts.filter((a) => a.status === status);
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleKanbanDrop(status)}
                className="w-80 shrink-0 rounded-2xl bg-slate-100/85 border border-slate-200/80 flex flex-col max-h-[72vh]"
              >
                <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between bg-white/80 rounded-t-2xl">
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClasses(
                      status
                    )}`}
                  >
                    {status}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{colAccounts.length}</span>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                  {colAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      draggable
                      onDragStart={() => setDraggedAccountId(acc.id)}
                      onClick={() => setSelectedAccountId(acc.id)}
                      className="rounded-xl bg-white border border-slate-200 hover:border-emerald-400 p-3.5 shadow-xs cursor-pointer transition space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-bold text-slate-900 leading-snug">
                          {acc.companyName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getOpportunityBadgeClasses(
                            acc.opportunityType
                          )}`}
                        >
                          {acc.opportunityType === 'Both' ? 'Dual' : acc.opportunityType}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{acc.industry}</span>
                      </div>

                      {acc.packagingOpportunity && (
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 rounded-lg p-2">
                          {acc.packagingOpportunity}
                        </p>
                      )}

                      {acc.nextStep && (
                        <div className="text-[11px] font-medium text-emerald-800 bg-emerald-50/70 border border-emerald-200/60 rounded-lg px-2.5 py-1.5 line-clamp-2">
                          Next: {acc.nextStep}
                        </div>
                      )}

                      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Avatar name={acc.assignedPIC} size="xs" />
                          <span className="text-[11px] font-medium text-slate-600">
                            {acc.assignedPIC}
                          </span>
                        </div>
                        {GEMINI_ENABLED && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              askAboutAccount(acc);
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 hover:text-emerald-800"
                          >
                            <Sparkles className="h-3 w-3" /> Gemini
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {colAccounts.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">
                      Drag cards here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      <AccountDetailDrawer
        accountId={selectedAccountId}
        onClose={() => setSelectedAccountId(null)}
      />

      {/* Add New Account Modal */}
      <AddAccountModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={(id) => setSelectedAccountId(id)}
      />
    </div>
  );
}

export default function AccountsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading directory...</div>}>
        <AccountsDirectoryInner />
      </Suspense>
    </AppShell>
  );
}
