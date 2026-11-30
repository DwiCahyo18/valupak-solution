'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '@/lib/firebase';
import {
  ActivityLog,
  AuthorizedUser,
  MaterialCategory,
  MaterialItem,
  ProgressNote,
  SolutionProject,
  TargetAccount,
  deriveOpportunityType,
} from '@/types';
import {
  SEED_ACCOUNTS,
  SEED_ACTIVITIES,
  SEED_AUTHORIZED_USERS,
  SEED_MATERIALS,
  SEED_PROJECTS,
} from '@/data/seedData';
import { useAuth } from './AuthContext';

const LS_KEYS = {
  accounts: 'valupak_accounts_v4',
  projects: 'valupak_projects_v4',
  materials: 'valupak_materials_v4',
  users: 'valupak_authorized_users_v4',
  activities: 'valupak_activities_v4',
};

function normalizeTimestamp(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

interface AppDataContextValue {
  accounts: TargetAccount[];
  projects: SolutionProject[];
  materials: MaterialItem[];
  authorizedUsers: AuthorizedUser[];
  activities: ActivityLog[];
  dataLoading: boolean;
  // Accounts CRUD
  addAccount: (
    payload: Omit<TargetAccount, 'id' | 'no' | 'opportunityType' | 'progressNotes' | 'updatedAt' | 'updatedBy'>
  ) => Promise<TargetAccount>;
  updateAccount: (id: string, updates: Partial<TargetAccount>, logAction?: string) => Promise<void>;
  addProgressNote: (accountId: string, text: string) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  // Projects CRUD
  addProject: (
    payload: Omit<SolutionProject, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<SolutionProject>;
  updateProject: (id: string, updates: Partial<SolutionProject>, logAction?: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  // Materials CRUD
  uploadMaterial: (params: {
    file: File;
    title: string;
    description: string;
    category: MaterialCategory;
  }) => Promise<MaterialItem>;
  deleteMaterial: (material: MaterialItem) => Promise<void>;
  // Whitelist Management (Admin)
  upsertAuthorizedUser: (
    member: Omit<AuthorizedUser, 'createdAt' | 'addedBy' | 'lastLoginAt'> & {
      createdAt?: string;
      lastLoginAt?: string | null;
    }
  ) => Promise<void>;
  updateAuthorizedUser: (
    email: string,
    updates: Partial<Pick<AuthorizedUser, 'name' | 'role' | 'active' | 'title'>>
  ) => Promise<void>;
  removeAuthorizedUser: (email: string) => Promise<void>;
  // Local Reset (Demo mode convenience)
  resetDemoData: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

function saveLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { user, getUserStamp } = useAuth();
  const [accounts, setAccounts] = useState<TargetAccount[]>(SEED_ACCOUNTS);
  const [projects, setProjects] = useState<SolutionProject[]>(SEED_PROJECTS);
  const [materials, setMaterials] = useState<MaterialItem[]>(SEED_MATERIALS);
  const [authorizedUsers, setAuthorizedUsers] = useState<AuthorizedUser[]>(SEED_AUTHORIZED_USERS);
  const [activities, setActivities] = useState<ActivityLog[]>(SEED_ACTIVITIES);
  const [dataLoading, setDataLoading] = useState(true);

  const isLiveFirebase = isFirebaseConfigured && Boolean(db) && Boolean(user) && !user?.isDemo;

  useEffect(() => {
    if (!user) {
      setDataLoading(false);
      return;
    }

    if (!isLiveFirebase || !db) {
      setAccounts(loadLocal(LS_KEYS.accounts, SEED_ACCOUNTS));
      setProjects(loadLocal(LS_KEYS.projects, SEED_PROJECTS));
      setMaterials(loadLocal(LS_KEYS.materials, SEED_MATERIALS));
      setAuthorizedUsers(loadLocal(LS_KEYS.users, SEED_AUTHORIZED_USERS));
      setActivities(loadLocal(LS_KEYS.activities, SEED_ACTIVITIES));
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(query(collection(db, 'accounts'), orderBy('no', 'asc')), (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as TargetAccount), id: d.id }));
        setAccounts(list.length > 0 ? list : SEED_ACCOUNTS);
        setDataLoading(false);
      })
    );

    unsubs.push(
      onSnapshot(query(collection(db, 'projects'), orderBy('updatedAt', 'desc')), (snap) => {
        setProjects(snap.docs.map((d) => ({ ...(d.data() as SolutionProject), id: d.id })));
      })
    );

    unsubs.push(
      onSnapshot(query(collection(db, 'materials'), orderBy('uploadedAt', 'desc')), (snap) => {
        setMaterials(snap.docs.map((d) => ({ ...(d.data() as MaterialItem), id: d.id })));
      })
    );

    // Only admins have Firestore list permission on authorized_users
    if (user.role === 'admin') {
      unsubs.push(
        onSnapshot(collection(db, 'authorized_users'), (snap) => {
          const list: AuthorizedUser[] = snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              email: String(raw.email || d.id).toLowerCase(),
              name: String(raw.name || raw.displayName || d.id.split('@')[0]),
              role:
                raw.role === 'admin' || raw.role === 'advisor' || raw.role === 'member'
                  ? raw.role
                  : 'member',
              active: raw.active !== false,
              addedBy: String(raw.addedBy || 'System'),
              createdAt: normalizeTimestamp(raw.createdAt) || new Date().toISOString(),
              lastLoginAt: normalizeTimestamp(raw.lastLoginAt),
              title: raw.title ? String(raw.title) : undefined,
              photoURL: raw.photoURL ? String(raw.photoURL) : undefined,
            };
          });
          setAuthorizedUsers(list);
        })
      );
    } else {
      setAuthorizedUsers([]);
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(25)),
        (snap) => {
          setActivities(snap.docs.map((d) => ({ ...(d.data() as ActivityLog), id: d.id })));
        }
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [user, isLiveFirebase]);

  const recordActivity = useCallback(
    async (
      entityType: ActivityLog['entityType'],
      entityId: string,
      entityName: string,
      action: string
    ) => {
      const log: ActivityLog = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        entityType,
        entityId,
        entityName,
        action,
        actor: getUserStamp(),
        createdAt: new Date().toISOString(),
      };

      if (isLiveFirebase && db) {
        await setDoc(doc(db, 'activity_logs', log.id), log);
      } else {
        setActivities((prev) => {
          const next = [log, ...prev].slice(0, 40);
          saveLocal(LS_KEYS.activities, next);
          return next;
        });
      }
    },
    [getUserStamp, isLiveFirebase]
  );

  const addAccount: AppDataContextValue['addAccount'] = async (payload) => {
    const nextNo = accounts.reduce((max, a) => Math.max(max, a.no || 0), 0) + 1;
    const id = `acc-${String(nextNo).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`;
    const now = new Date().toISOString();
    const newAccount: TargetAccount = {
      ...payload,
      id,
      no: nextNo,
      opportunityType: deriveOpportunityType(payload.consultantTrack, payload.packagingTrack),
      progressNotes: payload.nextStep
        ? [
            {
              id: `note-${Date.now()}`,
              text: `Account created with initial next step: ${payload.nextStep}`,
              authorName: getUserStamp().name,
              authorEmail: getUserStamp().email,
              authorAvatar: getUserStamp().avatar,
              createdAt: now,
            },
          ]
        : [],
      updatedAt: now,
      updatedBy: getUserStamp(),
    };

    if (isLiveFirebase && db) {
      await setDoc(doc(db, 'accounts', id), newAccount);
    } else {
      setAccounts((prev) => {
        const next = [...prev, newAccount];
        saveLocal(LS_KEYS.accounts, next);
        return next;
      });
    }
    await recordActivity('account', id, newAccount.companyName, 'Added new target account');
    return newAccount;
  };

  const updateAccount: AppDataContextValue['updateAccount'] = async (id, updates, logAction) => {
    const existing = accounts.find((a) => a.id === id);
    if (!existing) return;

    const mergedConsultant =
      updates.consultantTrack !== undefined ? updates.consultantTrack : existing.consultantTrack;
    const mergedPackaging =
      updates.packagingTrack !== undefined ? updates.packagingTrack : existing.packagingTrack;

    const patched: Partial<TargetAccount> = {
      ...updates,
      opportunityType: deriveOpportunityType(mergedConsultant, mergedPackaging),
      updatedAt: new Date().toISOString(),
      updatedBy: getUserStamp(),
    };

    if (isLiveFirebase && db) {
      await updateDoc(doc(db, 'accounts', id), patched as Record<string, unknown>);
    } else {
      setAccounts((prev) => {
        const next = prev.map((a) => (a.id === id ? { ...a, ...patched } : a));
        saveLocal(LS_KEYS.accounts, next);
        return next;
      });
    }

    await recordActivity(
      'account',
      id,
      updates.companyName || existing.companyName,
      logAction || 'Updated target account details'
    );
  };

  const addProgressNote: AppDataContextValue['addProgressNote'] = async (accountId, text) => {
    const existing = accounts.find((a) => a.id === accountId);
    if (!existing || !text.trim()) return;

    const stamp = getUserStamp();
    const note: ProgressNote = {
      id: `note-${Date.now()}`,
      text: text.trim(),
      authorName: stamp.name,
      authorEmail: stamp.email,
      authorAvatar: stamp.avatar,
      createdAt: new Date().toISOString(),
    };

    const updatedNotes = [...(existing.progressNotes || []), note];
    await updateAccount(
      accountId,
      { progressNotes: updatedNotes },
      `Logged progress note: "${text.trim().slice(0, 68)}${text.trim().length > 68 ? '...' : ''}"`
    );
  };

  const deleteAccount = async (id: string) => {
    const existing = accounts.find((a) => a.id === id);
    if (!existing) return;

    if (isLiveFirebase && db) {
      await deleteDoc(doc(db, 'accounts', id));
    } else {
      setAccounts((prev) => {
        const next = prev.filter((a) => a.id !== id);
        saveLocal(LS_KEYS.accounts, next);
        return next;
      });
    }
    await recordActivity('account', id, existing.companyName, 'Removed target account');
  };

  const addProject: AppDataContextValue['addProject'] = async (payload) => {
    const id = `proj-${Date.now().toString(36)}`;
    const project: SolutionProject = {
      ...payload,
      id,
      updatedAt: new Date().toISOString(),
      updatedBy: getUserStamp(),
    };

    if (isLiveFirebase && db) {
      await setDoc(doc(db, 'projects', id), project);
    } else {
      setProjects((prev) => {
        const next = [project, ...prev];
        saveLocal(LS_KEYS.projects, next);
        return next;
      });
    }
    await recordActivity(
      'project',
      id,
      project.projectName,
      `Created ${project.category} solution project for ${project.clientCompanyName}`
    );
    return project;
  };

  const updateProject: AppDataContextValue['updateProject'] = async (id, updates, logAction) => {
    const existing = projects.find((p) => p.id === id);
    if (!existing) return;

    const patched: Partial<SolutionProject> = {
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: getUserStamp(),
    };

    if (isLiveFirebase && db) {
      await updateDoc(doc(db, 'projects', id), patched as Record<string, unknown>);
    } else {
      setProjects((prev) => {
        const next = prev.map((p) => (p.id === id ? { ...p, ...patched } : p));
        saveLocal(LS_KEYS.projects, next);
        return next;
      });
    }
    await recordActivity(
      'project',
      id,
      updates.projectName || existing.projectName,
      logAction || 'Updated solution project'
    );
  };

  const deleteProject = async (id: string) => {
    const existing = projects.find((p) => p.id === id);
    if (!existing) return;

    if (isLiveFirebase && db) {
      await deleteDoc(doc(db, 'projects', id));
    } else {
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        saveLocal(LS_KEYS.projects, next);
        return next;
      });
    }
    await recordActivity('project', id, existing.projectName, 'Deleted solution project');
  };

  const uploadMaterial: AppDataContextValue['uploadMaterial'] = async ({
    file,
    title,
    description,
    category,
  }) => {
    const id = `mat-${Date.now().toString(36)}`;
    const ext = file.name.split('.').pop()?.toLowerCase() || 'other';
    const fileType: MaterialItem['fileType'] =
      ext === 'pdf'
        ? 'pdf'
        : ext === 'pptx' || ext === 'ppt'
          ? 'pptx'
          : ext === 'docx' || ext === 'doc'
            ? 'docx'
            : ext === 'xlsx' || ext === 'xls'
              ? 'xlsx'
              : ext === 'png'
                ? 'png'
                : ext === 'jpg' || ext === 'jpeg'
                  ? 'jpg'
                  : 'other';

    let downloadUrl = '';
    const storagePath = `materials/${Date.now()}_${file.name}`;

    if (isLiveFirebase && storage && db) {
      const fileRef = ref(storage, storagePath);
      await uploadBytes(fileRef, file, { contentType: file.type });
      downloadUrl = await getDownloadURL(fileRef);
    } else {
      // Local preview fallback: Object URL (supports inline PDF & image previews immediately)
      downloadUrl = URL.createObjectURL(file);
    }

    const material: MaterialItem = {
      id,
      title: title.trim() || file.name,
      description: description.trim(),
      category,
      fileName: file.name,
      fileType,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
      downloadUrl,
      storagePath,
      uploadedAt: new Date().toISOString(),
      uploadedBy: getUserStamp(),
    };

    if (isLiveFirebase && db) {
      await setDoc(doc(db, 'materials', id), material);
    } else {
      setMaterials((prev) => {
        const next = [material, ...prev];
        saveLocal(LS_KEYS.materials, next);
        return next;
      });
    }

    await recordActivity('material', id, material.title, `Uploaded ${material.category} (${file.name})`);
    return material;
  };

  const deleteMaterial = async (material: MaterialItem) => {
    if (isLiveFirebase && db) {
      await deleteDoc(doc(db, 'materials', material.id));
      if (storage && material.storagePath) {
        try {
          await deleteObject(ref(storage, material.storagePath));
        } catch {
          // ignore if file already removed or placeholder
        }
      }
    } else {
      setMaterials((prev) => {
        const next = prev.filter((m) => m.id !== material.id);
        saveLocal(LS_KEYS.materials, next);
        return next;
      });
    }
    await recordActivity('material', material.id, material.title, 'Removed material from library');
  };

  const upsertAuthorizedUser: AppDataContextValue['upsertAuthorizedUser'] = async (member) => {
    const normalizedEmail = member.email.trim().toLowerCase();
    const now = new Date().toISOString();
    const record: AuthorizedUser = {
      email: normalizedEmail,
      name: member.name.trim(),
      role: member.role,
      active: member.active,
      title: member.title?.trim() || undefined,
      photoURL: member.photoURL,
      addedBy: getUserStamp().email,
      createdAt: member.createdAt || now,
      lastLoginAt: member.lastLoginAt ?? null,
    };

    if (isLiveFirebase && db) {
      await setDoc(
        doc(db, 'authorized_users', normalizedEmail),
        {
          email: record.email,
          name: record.name,
          role: record.role,
          active: record.active,
          ...(record.title ? { title: record.title } : {}),
          addedBy: record.addedBy,
          createdAt: serverTimestamp(),
          lastLoginAt: null,
        },
        { merge: true }
      );
    } else {
      setAuthorizedUsers((prev) => {
        const exists = prev.some((u) => u.email.toLowerCase() === normalizedEmail);
        const next = exists
          ? prev.map((u) => (u.email.toLowerCase() === normalizedEmail ? { ...u, ...record } : u))
          : [...prev, record];
        saveLocal(LS_KEYS.users, next);
        return next;
      });
    }
    await recordActivity(
      'user',
      normalizedEmail,
      record.name,
      `Added/updated team whitelist access (${record.role})`
    );
  };

  const updateAuthorizedUser: AppDataContextValue['updateAuthorizedUser'] = async (
    email,
    updates
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (isLiveFirebase && db) {
      await updateDoc(
        doc(db, 'authorized_users', normalizedEmail),
        updates as Record<string, unknown>
      );
    } else {
      setAuthorizedUsers((prev) => {
        const next = prev.map((u) =>
          u.email.toLowerCase() === normalizedEmail ? { ...u, ...updates } : u
        );
        saveLocal(LS_KEYS.users, next);
        return next;
      });
    }
    const summary =
      updates.active !== undefined
        ? updates.active
          ? 'Activated team member'
          : 'Deactivated team member'
        : updates.role
          ? `Changed role to ${updates.role}`
          : 'Updated team member profile';
    await recordActivity('user', normalizedEmail, normalizedEmail, summary);
  };

  const removeAuthorizedUser = async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (isLiveFirebase && db) {
      await deleteDoc(doc(db, 'authorized_users', normalizedEmail));
    } else {
      setAuthorizedUsers((prev) => {
        const next = prev.filter((u) => u.email.toLowerCase() !== normalizedEmail);
        saveLocal(LS_KEYS.users, next);
        return next;
      });
    }
    await recordActivity('user', normalizedEmail, normalizedEmail, 'Revoked team whitelist access');
  };

  const resetDemoData = () => {
    setAccounts(SEED_ACCOUNTS);
    setProjects(SEED_PROJECTS);
    setMaterials(SEED_MATERIALS);
    setAuthorizedUsers(SEED_AUTHORIZED_USERS);
    setActivities(SEED_ACTIVITIES);
    saveLocal(LS_KEYS.accounts, SEED_ACCOUNTS);
    saveLocal(LS_KEYS.projects, SEED_PROJECTS);
    saveLocal(LS_KEYS.materials, SEED_MATERIALS);
    saveLocal(LS_KEYS.users, SEED_AUTHORIZED_USERS);
    saveLocal(LS_KEYS.activities, SEED_ACTIVITIES);
  };

  return (
    <AppDataContext.Provider
      value={{
        accounts,
        projects,
        materials,
        authorizedUsers,
        activities,
        dataLoading,
        addAccount,
        updateAccount,
        addProgressNote,
        deleteAccount,
        addProject,
        updateProject,
        deleteProject,
        uploadMaterial,
        deleteMaterial,
        upsertAuthorizedUser,
        updateAuthorizedUser,
        removeAuthorizedUser,
        resetDemoData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
