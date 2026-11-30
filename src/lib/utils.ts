import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';
import { AccountStatus, OpportunityType, TargetAccount } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  if (!name) return 'VP';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRelativeDate(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getStatusBadgeClasses(status: AccountStatus): string {
  switch (status) {
    case 'Won':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Negotiation':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'Proposal Sent':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Meeting Scheduled':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Contacted':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'On Hold':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Prospect':
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getOpportunityBadgeClasses(type: OpportunityType): string {
  switch (type) {
    case 'Both':
      return 'bg-emerald-600 text-white border-emerald-600';
    case 'Trading':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'Consulting':
      return 'bg-navy-50 bg-slate-900 text-white border-slate-900';
    case 'Prospect':
    default:
      return 'bg-slate-100 text-slate-500 border-slate-200';
  }
}

export function buildAccountExportRows(accounts: TargetAccount[]) {
  return accounts.map((a) => ({
    No: a.no,
    'Industry / Market Focus': a.industry,
    'Target Company': a.companyName,
    'Opportunity Track': a.opportunityType,
    Status: a.status,
    'Assigned PIC': a.assignedPIC,
    Consultant: a.consultantTrack,
    Packaging: a.packagingTrack,
    'Customer Affiliation / Group': a.affiliationGroup,
    Office: a.officeLocation,
    'Key Contact (Management)': a.contacts.management,
    'Key Contact (SC / Procurement / R&D)': a.contacts.supplyChainProcurementRnD,
    'Commercial (Marketing / Sales)': a.contacts.commercial,
    Regulatory: a.contacts.regulatory,
    'Packaging Opportunity': a.packagingOpportunity,
    'Next Step': a.nextStep,
    'Last Updated By': a.updatedBy?.name || '',
    'Last Updated At': a.updatedAt,
  }));
}

export function exportAccountsToExcel(
  accounts: TargetAccount[],
  filename = 'Valupak_Target_Accounts_Export.xlsx'
) {
  const rows = buildAccountExportRows(accounts);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Target Accounts');
  XLSX.writeFile(workbook, filename);
}

export function exportAccountsToCsv(
  accounts: TargetAccount[],
  filename = 'Valupak_Target_Accounts_Export.csv'
) {
  const rows = buildAccountExportRows(accounts);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
