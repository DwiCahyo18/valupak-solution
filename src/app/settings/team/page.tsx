'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Trash2,
  X,
  Lock,
  Clock,
  AlertCircle,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Avatar } from '@/components/Avatar';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { USER_ROLES, UserRole } from '@/types';
import { formatDateTime } from '@/lib/utils';

const SOFT_SEAT_LIMIT = 10;

const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  advisor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  member: 'bg-slate-100 text-slate-700 border-slate-200',
};

function TeamAccessContent() {
  const { authorizedUsers, upsertAuthorizedUser, updateAuthorizedUser, removeAuthorizedUser } =
    useAppData();
  const { user } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(null);

  const sortedUsers = useMemo(() => {
    const order: Record<UserRole, number> = { admin: 0, advisor: 1, member: 2 };
    return [...authorizedUsers].sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      if (order[a.role] !== order[b.role]) return order[a.role] - order[b.role];
      return a.name.localeCompare(b.name);
    });
  }, [authorizedUsers]);

  const activeCount = authorizedUsers.filter((u) => u.active).length;
  const seatPct = Math.min(100, Math.round((activeCount / SOFT_SEAT_LIMIT) * 100));

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setFormError('Please enter a valid work email address.');
      return;
    }
    if (!name.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (authorizedUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      setFormError(`"${normalizedEmail}" is already in the authorized_users whitelist.`);
      return;
    }

    setSaving(true);
    try {
      await upsertAuthorizedUser({
        email: normalizedEmail,
        name: name.trim(),
        role,
        title: title.trim() || undefined,
        active: true,
      });
      setName('');
      setEmail('');
      setRole('member');
      setTitle('');
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (memberEmail: string, nextRole: UserRole) => {
    // Self-protection: prevent admin from demoting their own account
    if (memberEmail.toLowerCase() === user?.email.toLowerCase()) return;
    await updateAuthorizedUser(memberEmail, { role: nextRole });
  };

  const handleToggleActive = async (memberEmail: string, currentActive: boolean) => {
    // Self-protection: prevent admin from deactivating their own account
    if (memberEmail.toLowerCase() === user?.email.toLowerCase()) return;
    await updateAuthorizedUser(memberEmail, { active: !currentActive });
  };

  const handleDelete = async (memberEmail: string) => {
    if (memberEmail.toLowerCase() === user?.email.toLowerCase()) return;
    await removeAuthorizedUser(memberEmail);
    setConfirmDeleteEmail(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administrator Security Console
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Team Access &amp; Whitelist Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Control who can sign in to Valupak Solution via the Firestore{' '}
            <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-xs font-mono">
              authorized_users
            </code>{' '}
            whitelist.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          Add Team Member
        </button>
      </div>

      {/* Seat Capacity & Role Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-soft md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {activeCount} / {SOFT_SEAT_LIMIT} active users
                </div>
                <div className="text-xs text-slate-500">
                  Designed for 6–10 internal PT Valupak Reka Tama team members &amp; advisors
                </div>
              </div>
            </div>
            {activeCount >= SOFT_SEAT_LIMIT ? (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Soft limit reached
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {SOFT_SEAT_LIMIT - activeCount} seats available
              </span>
            )}
          </div>
          <div className="mt-4 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                activeCount >= SOFT_SEAT_LIMIT ? 'bg-amber-500' : 'bg-emerald-600'
              }`}
              style={{ width: `${seatPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-soft flex flex-col justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Role Breakdown
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {USER_ROLES.map((r) => (
              <div key={r} className="rounded-xl bg-slate-50 border border-slate-200/80 py-2 px-1">
                <div className="text-lg font-extrabold text-slate-900">
                  {authorizedUsers.filter((u) => u.active && u.role === r).length}
                </div>
                <div className="text-[10px] font-semibold uppercase text-slate-500">{r}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Whitelisted Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Whitelisted Accounts ({authorizedUsers.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes take effect immediately via real-time Firestore whitelist verification.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Team Member</th>
                <th className="px-4 py-3.5">Email (Doc ID)</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Last Login</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedUsers.map((member) => {
                const isSelf = member.email.toLowerCase() === user?.email.toLowerCase();
                return (
                  <tr
                    key={member.email}
                    className={`transition ${
                      member.active ? 'hover:bg-slate-50/80' : 'bg-slate-50/60 opacity-75'
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={member.name} src={member.photoURL} size="md" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 text-sm">
                              {member.name}
                            </span>
                            {isSelf && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Lock className="h-2.5 w-2.5" /> You
                              </span>
                            )}
                          </div>
                          {member.title && (
                            <div className="text-[11px] text-slate-500">{member.title}</div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-slate-700">{member.email}</td>

                    <td className="px-4 py-3.5">
                      {isSelf ? (
                        <span
                          title="Admins cannot demote their own account"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase border ${ROLE_BADGE[member.role]}`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {member.role}
                        </span>
                      ) : (
                        <select
                          value={member.role}
                          onChange={(e) =>
                            handleRoleChange(member.email, e.target.value as UserRole)
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase border cursor-pointer focus:outline-none ${ROLE_BADGE[member.role]}`}
                        >
                          {USER_ROLES.map((r) => (
                            <option key={r} value={r} className="bg-white text-slate-900">
                              {r}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleActive(member.email, member.active)}
                        title={
                          isSelf
                            ? 'You cannot deactivate your own admin account'
                            : member.active
                              ? 'Click to deactivate user immediately'
                              : 'Click to reactivate user'
                        }
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold border transition ${
                          member.active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        } ${isSelf ? 'opacity-70 cursor-not-allowed' : 'hover:opacity-85 cursor-pointer'}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            member.active ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {member.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                      {member.lastLoginAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {formatDateTime(member.lastLoginAt)}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Never signed in</span>
                      )}
                    </td>

                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="text-[11px] text-slate-400">Protected</span>
                      ) : confirmDeleteEmail === member.email ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(member.email)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEmail(null)}
                            className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEmail(member.email)}
                          title="Remove from whitelist"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Team Member Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Add Team Member</h2>
                  <p className="text-xs text-slate-500">
                    {activeCount} / {SOFT_SEAT_LIMIT} active users currently whitelisted
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="p-6 space-y-4">
              {activeCount >= SOFT_SEAT_LIMIT && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    You have reached the recommended 10 active users soft limit. You may deactivate an
                    unused account first or proceed if adding an additional advisor.
                  </span>
                </div>
              )}

              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Hendra Wijaya"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google / Work Email *
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@valupak.id"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Stored lowercase as the document ID in <code>authorized_users</code>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="member">Member — Edit accounts, projects &amp; materials</option>
                  <option value="advisor">Advisor — Consulting &amp; commercial collaborator</option>
                  <option value="admin">Admin — Full CRUD, delete &amp; Team Access control</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title / Function (Optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Packaging Engineer / Commercial Advisor"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {saving ? 'Adding...' : 'Whitelist Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamAccessPage() {
  return (
    <AppShell requireAdmin>
      <TeamAccessContent />
    </AppShell>
  );
}
