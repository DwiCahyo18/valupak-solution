'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  Sparkles,
  MapPin,
  Building2,
  Users,
  Package,
  Briefcase,
  ShieldCheck,
  TrendingUp,
  Send,
  Pencil,
  Save,
  Trash2,
  Clock,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import {
  ACCOUNT_STATUSES,
  AccountStatus,
  INDUSTRIES,
  TargetAccount,
} from '@/types';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useGemini } from '@/context/GeminiContext';
import { Avatar } from './Avatar';
import {
  formatDateTime,
  getOpportunityBadgeClasses,
  getStatusBadgeClasses,
} from '@/lib/utils';
import { GEMINI_ENABLED } from '@/lib/features';

interface AccountDetailDrawerProps {
  accountId: string | null;
  onClose: () => void;
}

export function AccountDetailDrawer({ accountId, onClose }: AccountDetailDrawerProps) {
  const { accounts, projects, authorizedUsers, updateAccount, addProgressNote, deleteAccount } =
    useAppData();
  const { user } = useAuth();
  const { askAboutAccount } = useGemini();

  const account = accounts.find((a) => a.id === accountId) || null;

  const [isEditing, setIsEditing] = useState(false);
  const [nextStepDraft, setNextStepDraft] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [savingNextStep, setSavingNextStep] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Full edit form state
  const [form, setForm] = useState<Partial<TargetAccount>>({});

  useEffect(() => {
    if (account) {
      setNextStepDraft(account.nextStep || '');
      setForm({
        companyName: account.companyName,
        industry: account.industry,
        affiliationGroup: account.affiliationGroup,
        officeLocation: account.officeLocation,
        consultantTrack: account.consultantTrack,
        packagingTrack: account.packagingTrack,
        packagingOpportunity: account.packagingOpportunity,
        nextStep: account.nextStep,
        contacts: { ...account.contacts },
      });
      setIsEditing(false);
      setConfirmDelete(false);
    }
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!account) return null;

  const linkedProjects = projects.filter((p) => p.clientAccountId === account.id);
  const isAdmin = user?.role === 'admin';

  const picOptions = Array.from(
    new Set([
      'Dwi',
      'Pawan',
      'Setiawan',
      'Arifiyansa',
      ...authorizedUsers.map((u) => u.name.split(' ')[0]),
      account.assignedPIC,
      'Unassigned',
    ])
  ).filter(Boolean);

  const handleStatusChange = async (newStatus: AccountStatus) => {
    await updateAccount(
      account.id,
      { status: newStatus },
      `Changed pipeline status to ${newStatus}`
    );
  };

  const handlePicChange = async (newPic: string) => {
    await updateAccount(account.id, { assignedPIC: newPic }, `Assigned PIC to ${newPic}`);
  };

  const handleSaveNextStep = async () => {
    setSavingNextStep(true);
    await updateAccount(
      account.id,
      { nextStep: nextStepDraft.trim() },
      nextStepDraft.trim()
        ? `Updated next step: ${nextStepDraft.trim().slice(0, 75)}`
        : 'Cleared next step'
    );
    setSavingNextStep(false);
  };

  const handleSaveFullEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateAccount(account.id, form, 'Edited account profile & contacts');
    if (form.nextStep !== undefined) setNextStepDraft(form.nextStep);
    setIsEditing(false);
  };

  const handlePostNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await addProgressNote(account.id, noteInput);
    setNoteInput('');
  };

  const handleDelete = async () => {
    await deleteAccount(account.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl bg-white h-full shadow-drawer border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                  #{String(account.no).padStart(2, '0')}
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-900/5 text-slate-700 border border-slate-200">
                  {account.industry}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getOpportunityBadgeClasses(
                    account.opportunityType
                  )}`}
                >
                  {account.opportunityType === 'Both'
                    ? 'Trading & Consulting'
                    : account.opportunityType}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {account.companyName}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {account.affiliationGroup && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    Group: <strong className="text-slate-700">{account.affiliationGroup}</strong>
                  </span>
                )}
                {account.officeLocation && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{account.officeLocation}</span>
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Actions Row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            {GEMINI_ENABLED ? (
              <button
                type="button"
                onClick={() => askAboutAccount(account)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition"
              >
                <Sparkles className="h-4 w-4" />
                Ask Gemini about this account
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                {isEditing ? 'Cancel Edit' : 'Edit Profile'}
              </button>

              {isAdmin &&
                (confirmDelete ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white transition"
                  >
                    Confirm Delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    title="Delete account (Admin only)"
                    className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* CRM Tracking Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Pipeline Status
              </label>
              <select
                value={account.status}
                onChange={(e) => handleStatusChange(e.target.value as AccountStatus)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none ${getStatusBadgeClasses(
                  account.status
                )}`}
              >
                {ACCOUNT_STATUSES.map((s) => (
                  <option key={s} value={s} className="bg-white text-slate-900">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Assigned PIC
              </label>
              <select
                value={account.assignedPIC}
                onChange={(e) => handlePicChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
              >
                {picOptions.map((pic) => (
                  <option key={pic} value={pic}>
                    {pic}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Last Updated By
              </label>
              <div className="flex items-center gap-2 pt-0.5">
                <Avatar
                  name={account.updatedBy?.name || 'Valupak'}
                  src={account.updatedBy?.avatar}
                  size="xs"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {account.updatedBy?.name || 'Valupak Team'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {formatDateTime(account.updatedAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isEditing ? (
            /* Full Edit Mode Form */
            <form onSubmit={handleSaveFullEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.companyName || ''}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Industry
                  </label>
                  <select
                    value={form.industry || INDUSTRIES[0]}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Affiliation / Group
                  </label>
                  <input
                    type="text"
                    value={form.affiliationGroup || ''}
                    onChange={(e) => setForm({ ...form, affiliationGroup: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Office / Plant Location
                  </label>
                  <input
                    type="text"
                    value={form.officeLocation || ''}
                    onChange={(e) => setForm({ ...form, officeLocation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Consultant Track Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.consultantTrack || ''}
                    onChange={(e) => setForm({ ...form, consultantTrack: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Packaging Track Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.packagingTrack || ''}
                    onChange={(e) => setForm({ ...form, packagingTrack: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Packaging Opportunity
                </label>
                <textarea
                  rows={2}
                  value={form.packagingOpportunity || ''}
                  onChange={(e) => setForm({ ...form, packagingOpportunity: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Management Contact
                  </label>
                  <input
                    type="text"
                    value={form.contacts?.management || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contacts: { ...form.contacts!, management: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supply Chain / Procurement / R&amp;D
                  </label>
                  <input
                    type="text"
                    value={form.contacts?.supplyChainProcurementRnD || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contacts: { ...form.contacts!, supplyChainProcurementRnD: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Commercial (Marketing / Sales)
                  </label>
                  <input
                    type="text"
                    value={form.contacts?.commercial || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contacts: { ...form.contacts!, commercial: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Regulatory Contact
                  </label>
                  <input
                    type="text"
                    value={form.contacts?.regulatory || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contacts: { ...form.contacts!, regulatory: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Opportunity & Next Step Card */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Opportunity &amp; Commercial Tracks
                </h3>

                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5" /> Packaging Opportunity
                    </div>
                    <p className="mt-1 text-sm text-slate-800 font-medium leading-relaxed">
                      {account.packagingOpportunity || 'Not yet scoped.'}
                    </p>
                  </div>

                  {(account.consultantTrack || account.packagingTrack) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                      <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Consulting Track
                        </div>
                        <p className="mt-1 text-xs text-slate-700">
                          {account.consultantTrack || 'No active consulting note'}
                        </p>
                      </div>
                      <div className="rounded-lg bg-teal-50/60 p-3 border border-teal-200/60">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          Packaging / Trading Track
                        </div>
                        <p className="mt-1 text-xs text-slate-700">
                          {account.packagingTrack || 'No active trading note'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Editable Next Step */}
                  <div className="pt-3 border-t border-slate-100">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Current Next Step
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={nextStepDraft}
                        onChange={(e) => setNextStepDraft(e.target.value)}
                        placeholder="Define concrete next step (e.g. Dwi to schedule technical audit)..."
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingNextStep || nextStepDraft === account.nextStep}
                        onClick={handleSaveNextStep}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white px-3.5 py-2 text-xs font-semibold transition shrink-0"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* 4-Group Contacts Matrix */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Key Contacts Matrix (4 Functions)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Users className="h-4 w-4 text-slate-600" />
                      Management / Executive
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {account.contacts.management || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 p-3.5 bg-emerald-50/30">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                      <Package className="h-4 w-4 text-emerald-600" />
                      Supply Chain / Procurement / R&amp;D
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                      {account.contacts.supplyChainProcurementRnD || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <TrendingUp className="h-4 w-4 text-teal-600" />
                      Commercial (Marketing / Sales)
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {account.contacts.commercial || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-sky-600" />
                      Regulatory &amp; QA Compliance
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {account.contacts.regulatory || '—'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Linked Solution Projects */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Linked Solution Projects ({linkedProjects.length})
                  </h3>
                  <Link
                    href={`/projects?account=${account.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Manage Projects <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {linkedProjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                    No active solution projects linked to {account.companyName} yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {linkedProjects.map((proj) => (
                      <Link
                        key={proj.id}
                        href={`/projects?highlight=${proj.id}`}
                        onClick={onClose}
                        className="block rounded-xl border border-slate-200 hover:border-emerald-400 bg-white p-3.5 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Briefcase className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {proj.projectName}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            {proj.stage}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                          <span>{proj.category}</span>
                          <span>•</span>
                          <span className="font-medium text-slate-700">
                            {proj.estimatedSavingsOrValue}
                          </span>
                          <span>•</span>
                          <span>Owner: {proj.owner}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              {/* Progress Notes Timeline */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Progress Notes &amp; Activity Log ({account.progressNotes?.length || 0})
                </h3>

                <form onSubmit={handlePostNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Log a call summary, meeting outcome, or sample request..."
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!noteInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-4 py-2 text-xs font-semibold transition shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" /> Log Note
                  </button>
                </form>

                <div className="space-y-2.5">
                  {(!account.progressNotes || account.progressNotes.length === 0) && (
                    <p className="text-xs text-slate-400 italic">No progress notes logged yet.</p>
                  )}
                  {[...(account.progressNotes || [])].reverse().map((note) => (
                    <div
                      key={note.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex gap-3"
                    >
                      <Avatar name={note.authorName} src={note.authorAvatar} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {note.authorName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(note.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700 leading-relaxed">{note.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
