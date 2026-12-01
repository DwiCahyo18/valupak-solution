'use client';

import React, { useState } from 'react';
import { X, Building2, Plus } from 'lucide-react';
import { ACCOUNT_STATUSES, AccountStatus, INDUSTRIES, Industry } from '@/types';
import { useAppData } from '@/context/AppDataContext';

interface AddAccountModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (accountId: string) => void;
}

export function AddAccountModal({ open, onClose, onCreated }: AddAccountModalProps) {
  const { addAccount, authorizedUsers } = useAppData();

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState<Industry>(INDUSTRIES[0]);
  const [affiliationGroup, setAffiliationGroup] = useState('');
  const [officeLocation, setOfficeLocation] = useState('');
  const [consultantTrack, setConsultantTrack] = useState('');
  const [packagingTrack, setPackagingTrack] = useState('');
  const [management, setManagement] = useState('');
  const [supplyChainProcurementRnD, setSupplyChainProcurementRnD] = useState('');
  const [commercial, setCommercial] = useState('');
  const [regulatory, setRegulatory] = useState('');
  const [packagingOpportunity, setPackagingOpportunity] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [status, setStatus] = useState<AccountStatus>('Prospect');
  const [assignedPIC, setAssignedPIC] = useState('Dwi');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const picOptions = Array.from(
    new Set([
      'Dwi',
      'Pawan',
      'Setiawan',
      'Arifiyansa',
      ...authorizedUsers.map((u) => u.name.split(' ')[0]),
      'Unassigned',
    ])
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    setSaving(true);
    const created = await addAccount({
      companyName: companyName.trim(),
      industry,
      affiliationGroup: affiliationGroup.trim(),
      officeLocation: officeLocation.trim(),
      consultantTrack: consultantTrack.trim(),
      packagingTrack: packagingTrack.trim(),
      contacts: {
        management: management.trim(),
        supplyChainProcurementRnD: supplyChainProcurementRnD.trim(),
        commercial: commercial.trim(),
        regulatory: regulatory.trim(),
      },
      packagingOpportunity: packagingOpportunity.trim(),
      nextStep: nextStep.trim(),
      status,
      assignedPIC,
    });
    setSaving(false);
    setCompanyName('');
    setAffiliationGroup('');
    setOfficeLocation('');
    setConsultantTrack('');
    setPackagingTrack('');
    setManagement('');
    setSupplyChainProcurementRnD('');
    setCommercial('');
    setRegulatory('');
    setPackagingOpportunity('');
    setNextStep('');
    onClose();
    if (onCreated) onCreated(created.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add New Target Account</h2>
              <p className="text-xs text-slate-500">
                Add a B2B company to the Valupak Solution CRM pipeline
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. PT Wings Surya"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Industry / Market Focus *
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as Industry)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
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
                value={affiliationGroup}
                onChange={(e) => setAffiliationGroup(e.target.value)}
                placeholder="e.g. Wings Group"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Office &amp; Plant Location
              </label>
              <input
                type="text"
                value={officeLocation}
                onChange={(e) => setOfficeLocation(e.target.value)}
                placeholder="e.g. Bekasi & Surabaya Plants"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Consultant Track (Leave blank if none)
              </label>
              <input
                type="text"
                value={consultantTrack}
                onChange={(e) => setConsultantTrack(e.target.value)}
                placeholder="e.g. FMCG expansion advisory / line audit"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Packaging / Trading Track (Leave blank if none)
              </label>
              <input
                type="text"
                value={packagingTrack}
                onChange={(e) => setPackagingTrack(e.target.value)}
                placeholder="e.g. Packaging Cost Saving / Rigid PET Supply"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Management Contact
              </label>
              <input
                type="text"
                value={management}
                onChange={(e) => setManagement(e.target.value)}
                placeholder="President Director / CEO"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supply Chain / Procurement / R&amp;D Packaging
              </label>
              <input
                type="text"
                value={supplyChainProcurementRnD}
                onChange={(e) => setSupplyChainProcurementRnD(e.target.value)}
                placeholder="Head of Procurement / PackDev"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Commercial (Marketing / Sales)
              </label>
              <input
                type="text"
                value={commercial}
                onChange={(e) => setCommercial(e.target.value)}
                placeholder="CMO / Commercial Director"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regulatory &amp; QA
              </label>
              <input
                type="text"
                value={regulatory}
                onChange={(e) => setRegulatory(e.target.value)}
                placeholder="Head of Regulatory Affairs / Halal"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Packaging Opportunity
            </label>
            <textarea
              rows={2}
              value={packagingOpportunity}
              onChange={(e) => setPackagingOpportunity(e.target.value)}
              placeholder="e.g. Corrugated carton BCT optimization, high-speed shrink bundler..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {ACCOUNT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned PIC
              </label>
              <select
                value={assignedPIC}
                onChange={(e) => setAssignedPIC(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {picOptions.map((pic) => (
                  <option key={pic} value={pic}>
                    {pic}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Next Step
              </label>
              <input
                type="text"
                value={nextStep}
                onChange={(e) => setNextStep(e.target.value)}
                placeholder="Next concrete action..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Adding...' : 'Add Target Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
