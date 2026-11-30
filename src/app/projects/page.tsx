'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Briefcase,
  Plus,
  Search,
  LayoutGrid,
  List,
  Sparkles,
  CheckCircle2,
  Circle,
  X,
  Building2,
  Paperclip,
  Trash2,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Avatar } from '@/components/Avatar';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useGemini } from '@/context/GeminiContext';
import {
  PROJECT_CATEGORIES,
  PROJECT_STAGES,
  ProjectCategory,
  ProjectStage,
  SolutionProject,
} from '@/types';
import { formatDateTime } from '@/lib/utils';
import { GEMINI_ENABLED } from '@/lib/features';

const STAGE_BADGE: Record<ProjectStage, string> = {
  Discovery: 'bg-slate-100 text-slate-700 border-slate-200',
  'Technical Audit': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Proposal & Costing': 'bg-sky-50 text-sky-700 border-sky-200',
  'Line Trial': 'bg-amber-50 text-amber-800 border-amber-200',
  Implementation: 'bg-teal-50 text-teal-700 border-teal-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Hold': 'bg-rose-50 text-rose-700 border-rose-200',
};

const CATEGORY_BADGE: Record<ProjectCategory, string> = {
  'PET/Rigid': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Corrugated/Carton': 'bg-amber-50 text-amber-900 border-amber-200',
  'Flexible Laminates': 'bg-violet-50 text-violet-800 border-violet-200',
  'Consulting/Audit': 'bg-slate-900 text-white border-slate-900',
  Trading: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

function ProjectsContentInner() {
  const searchParams = useSearchParams();
  const accountParam = searchParams.get('account');
  const highlightParam = searchParams.get('highlight');

  const { accounts, projects, addProject, updateProject, deleteProject } = useAppData();
  const { user } = useAuth();
  const { askAboutProject } = useGemini();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProjectCategory>('All');
  const [stageFilter, setStageFilter] = useState<'All' | ProjectStage>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(highlightParam);
  const [createOpen, setCreateOpen] = useState(Boolean(accountParam));

  // New project form state
  const [projectName, setProjectName] = useState('');
  const [clientAccountId, setClientAccountId] = useState(accountParam || accounts[0]?.id || '');
  const [category, setCategory] = useState<ProjectCategory>('Corrugated/Carton');
  const [objective, setObjective] = useState('');
  const [estimatedSavingsOrValue, setEstimatedSavingsOrValue] = useState('');
  const [stage, setStage] = useState<ProjectStage>('Discovery');
  const [owner, setOwner] = useState('Dwi');
  const [firstMilestone, setFirstMilestone] = useState('');

  // Detail modal milestone add
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('2026-12-20');
  const [newAttachmentName, setNewAttachmentName] = useState('');
  const [newAttachmentUrl, setNewAttachmentUrl] = useState('');

  useEffect(() => {
    if (highlightParam) setSelectedProjectId(highlightParam);
  }, [highlightParam]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;
  const isAdmin = user?.role === 'admin';

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stageFilter !== 'All' && p.stage !== stageFilter) return false;
      if (!q) return true;
      return [p.projectName, p.clientCompanyName, p.objective, p.owner, p.category]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [projects, search, categoryFilter, stageFilter]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    const acc = accounts.find((a) => a.id === clientAccountId);
    const created = await addProject({
      projectName: projectName.trim(),
      clientAccountId: acc?.id || '',
      clientCompanyName: acc?.companyName || 'Unlinked Client',
      category,
      objective: objective.trim(),
      estimatedSavingsOrValue: estimatedSavingsOrValue.trim() || 'TBD',
      stage,
      owner: owner.trim() || user?.name || 'Dwi',
      milestones: firstMilestone.trim()
        ? [
            {
              id: `ms-${Date.now()}`,
              title: firstMilestone.trim(),
              dueDate: '2026-12-30',
              completed: false,
            },
          ]
        : [],
      attachments: [],
    });
    setProjectName('');
    setObjective('');
    setEstimatedSavingsOrValue('');
    setFirstMilestone('');
    setCreateOpen(false);
    setSelectedProjectId(created.id);
  };

  const toggleMilestone = async (proj: SolutionProject, milestoneId: string) => {
    const updated = proj.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await updateProject(proj.id, { milestones: updated }, 'Updated project milestone status');
  };

  const addMilestone = async (e: React.FormEvent, proj: SolutionProject) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    const next = [
      ...proj.milestones,
      {
        id: `ms-${Date.now()}`,
        title: newMilestoneTitle.trim(),
        dueDate: newMilestoneDate || '2026-12-31',
        completed: false,
      },
    ];
    await updateProject(proj.id, { milestones: next }, `Added milestone: ${newMilestoneTitle}`);
    setNewMilestoneTitle('');
  };

  const addAttachmentLink = async (e: React.FormEvent, proj: SolutionProject) => {
    e.preventDefault();
    if (!newAttachmentName.trim()) return;
    const next = [
      ...proj.attachments,
      {
        id: `att-${Date.now()}`,
        name: newAttachmentName.trim(),
        url: newAttachmentUrl.trim() || '/materials/valupak-company-profile.pdf',
        size: 0,
        uploadedAt: new Date().toISOString(),
      },
    ];
    await updateProject(proj.id, { attachments: next }, `Attached file: ${newAttachmentName}`);
    setNewAttachmentName('');
    setNewAttachmentUrl('');
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setSelectedProjectId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Packaging &amp; Business Solution Projects
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Value-engineering, lightweighting, cost-saving, and advisory initiatives linked to
            Target Accounts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search project, client account, objective, or owner..."
            className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ProjectCategory)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
        >
          <option value="All">All Categories</option>
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as 'All' | ProjectStage)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
        >
          <option value="All">All Stages</option>
          {PROJECT_STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* GRID OR LIST VIEW */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((proj) => {
            const doneCount = proj.milestones.filter((m) => m.completed).length;
            const totalCount = proj.milestones.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

            return (
              <div
                key={proj.id}
                onClick={() => setSelectedProjectId(proj.id)}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-400 p-5 shadow-soft cursor-pointer transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${CATEGORY_BADGE[proj.category]}`}
                    >
                      {proj.category}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${STAGE_BADGE[proj.stage]}`}
                    >
                      {proj.stage}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {proj.projectName}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{proj.clientCompanyName}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {proj.objective}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Est. Savings / Value</span>
                    <span className="font-bold text-slate-900">
                      {proj.estimatedSavingsOrValue}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span>
                        Milestones ({doneCount}/{totalCount})
                      </span>
                      <span className="font-semibold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      <Avatar name={proj.owner} size="xs" />
                      <span className="text-xs font-medium text-slate-700">{proj.owner}</span>
                    </div>
                    {GEMINI_ENABLED && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          askAboutProject(proj);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Ask Gemini
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Project &amp; Client Account</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Stage</th>
                  <th className="px-4 py-3.5">Est. Value / Savings</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Milestones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map((proj) => {
                  const doneCount = proj.milestones.filter((m) => m.completed).length;
                  return (
                    <tr
                      key={proj.id}
                      onClick={() => setSelectedProjectId(proj.id)}
                      className="hover:bg-emerald-50/35 cursor-pointer transition"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900 text-sm">{proj.projectName}</div>
                        <div className="text-emerald-700 font-medium mt-0.5">
                          {proj.clientCompanyName}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold border ${CATEGORY_BADGE[proj.category]}`}
                        >
                          {proj.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold border ${STAGE_BADGE[proj.stage]}`}
                        >
                          {proj.stage}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {proj.estimatedSavingsOrValue}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Avatar name={proj.owner} size="xs" />
                          <span>{proj.owner}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-600">
                        {doneCount} / {proj.milestones.length} done
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filteredProjects.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No solution projects match the active filters.
        </div>
      )}

      {/* PROJECT DETAIL MODAL */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${CATEGORY_BADGE[selectedProject.category]}`}
                  >
                    {selectedProject.category}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {selectedProject.clientCompanyName}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{selectedProject.projectName}</h2>
              </div>
              <button
                onClick={() => setSelectedProjectId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Top Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Project Stage
                    </label>
                    <select
                      value={selectedProject.stage}
                      onChange={(e) =>
                        updateProject(
                          selectedProject.id,
                          { stage: e.target.value as ProjectStage },
                          `Changed project stage to ${e.target.value}`
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${STAGE_BADGE[selectedProject.stage]}`}
                    >
                      {PROJECT_STAGES.map((s) => (
                        <option key={s} value={s} className="bg-white text-slate-900">
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Est. Savings / Value
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-sm font-bold text-slate-900">
                      <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                      {selectedProject.estimatedSavingsOrValue}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {GEMINI_ENABLED && (
                    <button
                      type="button"
                      onClick={() => askAboutProject(selectedProject)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold transition"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Ask Gemini
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(selectedProject.id)}
                      title="Delete project (Admin only)"
                      className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Objective */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Engineering / Commercial Objective
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed bg-white rounded-xl border border-slate-200 p-4">
                  {selectedProject.objective || 'No objective description entered.'}
                </p>
              </div>

              {/* Interactive Milestones */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Milestones ({selectedProject.milestones.filter((m) => m.completed).length}/
                  {selectedProject.milestones.length})
                </h3>
                <div className="space-y-2">
                  {selectedProject.milestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMilestone(selectedProject, m.id)}
                      className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-left transition"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {m.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            m.completed ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {m.title}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                        <Calendar className="h-3 w-3" /> {m.dueDate}
                      </span>
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => addMilestone(e, selectedProject)}
                  className="flex flex-col sm:flex-row gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                    placeholder="Add new milestone (e.g. Lab drop-test validation)..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                  <input
                    type="date"
                    value={newMilestoneDate}
                    onChange={(e) => setNewMilestoneDate(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Attachments */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Attachments &amp; Specs ({selectedProject.attachments.length})
                </h3>
                <div className="space-y-1.5">
                  {selectedProject.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2 text-xs hover:border-emerald-400 transition"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <Paperclip className="h-3.5 w-3.5 text-emerald-600" />
                        {att.name}
                      </span>
                      <span className="text-[11px] text-emerald-700 font-semibold">Open</span>
                    </a>
                  ))}
                </div>
                <form
                  onSubmit={(e) => addAttachmentLink(e, selectedProject)}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={newAttachmentName}
                    onChange={(e) => setNewAttachmentName(e.target.value)}
                    placeholder="Document name (e.g. BCT Lab Spec Sheet.pdf)"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                  <input
                    type="url"
                    value={newAttachmentUrl}
                    onChange={(e) => setNewAttachmentUrl(e.target.value)}
                    placeholder="Document URL (optional)"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Attach
                  </button>
                </form>
              </div>

              {/* Last Updated By Stamp */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <Avatar
                    name={selectedProject.updatedBy?.name || selectedProject.owner}
                    src={selectedProject.updatedBy?.avatar}
                    size="xs"
                  />
                  <span>
                    Last updated by{' '}
                    <strong className="text-slate-700">
                      {selectedProject.updatedBy?.name || selectedProject.owner}
                    </strong>
                  </span>
                </div>
                <span>{formatDateTime(selectedProject.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW PROJECT MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Create Solution Project</h2>
                  <p className="text-xs text-slate-500">
                    Link a packaging engineering or consulting initiative to a Target Account
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. PET Bottle Lightweighting (24g -> 20g)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Linked Client Account *
                  </label>
                  <select
                    value={clientAccountId}
                    onChange={(e) => setClientAccountId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        #{a.no} {a.companyName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Est. Savings / Value
                  </label>
                  <input
                    type="text"
                    value={estimatedSavingsOrValue}
                    onChange={(e) => setEstimatedSavingsOrValue(e.target.value)}
                    placeholder="e.g. IDR 1.8B / yr"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stage</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as ProjectStage)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {PROJECT_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner</label>
                  <input
                    type="text"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Dwi / Pawan / Iwan"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Objective &amp; Technical Scope
                </label>
                <textarea
                  rows={3}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Describe packaging engineering objective, target KPIs, or commercial scope..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Milestone (Optional)
                </label>
                <input
                  type="text"
                  value={firstMilestone}
                  onChange={(e) => setFirstMilestone(e.target.value)}
                  placeholder="e.g. Plant packaging audit & sample collection"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading projects...</div>}>
        <ProjectsContentInner />
      </Suspense>
    </AppShell>
  );
}
