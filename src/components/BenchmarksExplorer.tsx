'use client';

import React, { useState } from 'react';
import {
  Download,
  Layers,
  Box,
  Droplets,
  Package,
  Calculator,
  Sparkles,
} from 'lucide-react';
import benchmarksData from '@/data/technicalBenchmarks.json';
import { useGemini } from '@/context/GeminiContext';
import { GEMINI_ENABLED } from '@/lib/features';

export type BenchmarkTab =
  | 'unilever'
  | 'flexible'
  | 'paperboard'
  | 'petPreforms'
  | 'metalCans';

interface BenchmarksExplorerProps {
  initialTab?: BenchmarkTab;
  compact?: boolean;
}

export function BenchmarksExplorer({
  initialTab = 'unilever',
  compact = false,
}: BenchmarksExplorerProps) {
  const { openDrawer } = useGemini();
  const [activeTab, setActiveTab] = useState<BenchmarkTab>(initialTab);
  const [unileverDiv, setUnileverDiv] = useState<'All' | 'Home Care' | 'Foods & UFS'>('All');

  // Interactive Flexible Pouch Costing Estimator (matches Valupak Excel model)
  const [outerLayerIdx, setOuterLayerIdx] = useState(0); // OPP 20 um (720 IDR/m2)
  const [innerLayerIdx, setInnerLayerIdx] = useState(2); // VMCPP 25 um (900 IDR/m2)
  const [midLayerIdx, setMidLayerIdx] = useState<number>(-1); // Optional 3rd layer

  const costRows = benchmarksData.flexCosting;
  const rawFilmBase =
    costRows[outerLayerIdx].idrPerM2 +
    (midLayerIdx >= 0 ? costRows[midLayerIdx].idrPerM2 : 0) +
    costRows[innerLayerIdx].idrPerM2;
  const printingCost = Math.round(rawFilmBase * 0.08 * 10) / 10;
  const laminationCost = Math.round(rawFilmBase * 0.05 * 10) / 10;
  const bagMakingCost = Math.round(rawFilmBase * 0.07 * 10) / 10;
  const overheadProfit = Math.round(rawFilmBase * 0.15 * 10) / 10;
  const totalFinished = Math.round((rawFilmBase + printingCost + laminationCost + bagMakingCost + overheadProfit) * 10) / 10;

  const tabs: { id: BenchmarkTab; label: string; icon: React.ComponentType<{ className?: string }>; file: string }[] = [
    {
      id: 'unilever',
      label: 'Unilever 17-SKU Matrix',
      icon: Sparkles,
      file: '/materials/Unilever_Indonesia_Packaging_Cost_Optimisation_Matrix.xlsx',
    },
    {
      id: 'flexible',
      label: 'Flexible Laminates & Costing',
      icon: Layers,
      file: '/materials/Valupak_Benchmark_Flexible_Laminates_Costing.xlsx',
    },
    {
      id: 'paperboard',
      label: 'Paperboard (FBB / Duplex)',
      icon: Box,
      file: '/materials/Valupak_Benchmark_Paperboard_FBB_Duplex.xlsx',
    },
    {
      id: 'petPreforms',
      label: 'PET Preforms & Closures',
      icon: Droplets,
      file: '/materials/Valupak_Benchmark_PET_Preforms_Closures.xlsx',
    },
    {
      id: 'metalCans',
      label: 'Metal Cans & Aerosols',
      icon: Package,
      file: '/materials/Valupak_Benchmark_Metal_Cans_Aerosols.xlsx',
    },
  ];

  const currentTabMeta = tabs.find((t) => t.id === activeTab)!;

  return (
    <div className="space-y-4">
      {/* Tab Strip + Download */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && GEMINI_ENABLED && (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 px-3 py-2 text-xs font-semibold transition"
            >
              <Sparkles className="h-3.5 w-3.5" /> Analyze with Gemini
            </button>
          )}
          <a
            href={currentTabMeta.file}
            download
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-2 text-xs font-semibold transition"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Download .xlsx
          </a>
        </div>
      </div>

      {/* 1. UNILEVER 17-SKU COST OPTIMIZATION MATRIX */}
      {activeTab === 'unilever' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Unilever Indonesia — Packaging Cost Optimisation Matrix
              </h3>
              <p className="text-xs text-slate-500">
                17 high-impact value-engineering opportunities across Home Care &amp; Foods/UFS
              </p>
            </div>
            <div className="flex gap-1">
              {(['All', 'Home Care', 'Foods & UFS'] as const).map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setUnileverDiv(div)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    unileverDiv === div
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Brand &amp; Division</th>
                  <th className="px-4 py-3">Category &amp; SKUs</th>
                  <th className="px-4 py-3">Format &amp; Primary Substrate</th>
                  <th className="px-4 py-3">Secondary / Tertiary</th>
                  <th className="px-4 py-3 min-w-[280px]">Value Engineering Opportunity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarksData.unilever
                  .filter((r) => unileverDiv === 'All' || r.division === unileverDiv)
                  .map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-bold text-slate-900">{row.brand}</div>
                        <span
                          className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            row.division === 'Home Care'
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {row.division}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-semibold text-slate-800">{row.category}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{row.skus}</div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="text-slate-800 font-medium">{row.format}</div>
                        <div className="text-[11px] text-teal-700 mt-0.5">{row.primaryMaterial}</div>
                      </td>
                      <td className="px-4 py-3 align-top text-slate-600">{row.secondaryPackaging}</td>
                      <td className="px-4 py-3 align-top text-slate-700 leading-relaxed bg-emerald-50/25">
                        {row.opportunity}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. FLEXIBLE LAMINATES + LIVE COST ESTIMATOR */}
      {activeTab === 'flexible' && (
        <div className="space-y-4">
          {/* Interactive Pouch Costing Calculator */}
          <div className="bg-gradient-to-br from-[#0B162C] to-[#0D3B38] text-white rounded-2xl p-5 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300 mb-3">
              <Calculator className="h-4 w-4" />
              Valupak Live Flexible Pouch Costing Estimator (IDR / m²)
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-slate-300 mb-1">
                    Outer Print Layer
                  </label>
                  <select
                    value={outerLayerIdx}
                    onChange={(e) => setOuterLayerIdx(Number(e.target.value))}
                    className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs text-white"
                  >
                    {costRows.map((c, i) => (
                      <option key={c.substrate} value={i} className="text-slate-900">
                        {c.substrate} (IDR {c.idrPerM2}/m²)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-slate-300 mb-1">
                    Middle Barrier (Optional)
                  </label>
                  <select
                    value={midLayerIdx}
                    onChange={(e) => setMidLayerIdx(Number(e.target.value))}
                    className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs text-white"
                  >
                    <option value={-1} className="text-slate-900">
                      None (2-Ply Structure)
                    </option>
                    {costRows.map((c, i) => (
                      <option key={c.substrate} value={i} className="text-slate-900">
                        {c.substrate} (IDR {c.idrPerM2}/m²)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-slate-300 mb-1">
                    Inner Sealant Layer
                  </label>
                  <select
                    value={innerLayerIdx}
                    onChange={(e) => setInnerLayerIdx(Number(e.target.value))}
                    className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs text-white"
                  >
                    {costRows.map((c, i) => (
                      <option key={c.substrate} value={i} className="text-slate-900">
                        {c.substrate} (IDR {c.idrPerM2}/m²)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <div className="text-[10px] text-slate-300">Raw Film</div>
                  <div className="text-sm font-bold">IDR {rawFilmBase.toLocaleString()}</div>
                </div>
                <div className="rounded-xl bg-white/10 p-2.5">
                  <div className="text-[10px] text-slate-300">Conv. (20%)</div>
                  <div className="text-sm font-bold">
                    IDR {(printingCost + laminationCost + bagMakingCost).toFixed(1)}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-500/25 border border-emerald-400/40 p-2.5">
                  <div className="text-[10px] text-emerald-200">Total / m²</div>
                  <div className="text-sm font-extrabold text-emerald-300">
                    IDR {totalFinished.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Lamination Structures */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 font-bold text-xs uppercase tracking-wider text-slate-600">
              Standard FMCG Lamination Structures (Types 1–5)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Barrier Tier</th>
                    <th className="px-4 py-2.5">Lamination Combination</th>
                    <th className="px-4 py-2.5">OTR</th>
                    <th className="px-4 py-2.5">WVTR</th>
                    <th className="px-4 py-2.5">Typical Applications</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {benchmarksData.flexStructures.map((s) => (
                    <tr key={s.type} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">Type {s.type}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-semibold text-[11px]">
                          {s.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.combination}</td>
                      <td className="px-4 py-3 text-slate-600">{s.otr}</td>
                      <td className="px-4 py-3 text-slate-600">{s.wvtr}</td>
                      <td className="px-4 py-3 text-slate-600">{s.applications}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 9 Film Substrates Reference */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 font-bold text-xs uppercase tracking-wider text-slate-600">
              Flexible Film Substrates Barrier Properties (OTR / WVTR)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Substrate</th>
                    <th className="px-4 py-2.5">Density</th>
                    <th className="px-4 py-2.5">Thickness</th>
                    <th className="px-4 py-2.5">OTR</th>
                    <th className="px-4 py-2.5">WVTR</th>
                    <th className="px-4 py-2.5">Key Packaging Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {benchmarksData.flexSubstrates.map((sub) => (
                    <tr key={sub.substrate} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-bold text-slate-900">{sub.substrate}</td>
                      <td className="px-4 py-2.5 text-slate-600">{sub.density}</td>
                      <td className="px-4 py-2.5 text-slate-600">{sub.thicknessUm} µm</td>
                      <td className="px-4 py-2.5 text-slate-600">{sub.otr}</td>
                      <td className="px-4 py-2.5 text-slate-600">{sub.wvtr}</td>
                      <td className="px-4 py-2.5 text-slate-700">{sub.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. PAPERBOARD (FBB & DUPLEX) */}
      {activeTab === 'paperboard' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h3 className="text-sm font-bold text-slate-900">
              Paperboard &amp; Folding Carton Grades Benchmark
            </h3>
            <p className="text-xs text-slate-500">
              Grammage, bulk, Taber stiffness, USD/tonne pricing &amp; downgauging playbook
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Paper Type / Grade</th>
                  <th className="px-4 py-3">Grammage &amp; Bulk</th>
                  <th className="px-4 py-3">Taber Stiffness</th>
                  <th className="px-4 py-3">Est. Price / Tonne</th>
                  <th className="px-4 py-3 min-w-[260px]">Cost Saving &amp; Spec Strategy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarksData.paperboard.map((p) => (
                  <tr key={p.grade} className="hover:bg-slate-50">
                    <td className="px-4 py-3 align-top">
                      <div className="font-bold text-slate-900">{p.grade}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{p.usage}</div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-slate-800">{p.grammage}</div>
                      <div className="text-[11px] text-teal-700 mt-0.5">{p.bulk}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-slate-600">{p.stiffness}</td>
                    <td className="px-4 py-3 align-top font-bold text-emerald-700 whitespace-nowrap">
                      {p.pricePerTonneUsd}
                    </td>
                    <td className="px-4 py-3 align-top text-slate-700 bg-emerald-50/25 leading-relaxed">
                      {p.costSavingStrategy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. PET PREFORMS & CLOSURES */}
      {activeTab === 'petPreforms' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h3 className="text-sm font-bold text-slate-900">
              PET Bottle Preform &amp; Closure Engineering Benchmarks
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Beverage Category</th>
                  <th className="px-4 py-3">Target Volumes</th>
                  <th className="px-4 py-3">Neck Finish</th>
                  <th className="px-4 py-3">Common Preform Weight</th>
                  <th className="px-4 py-3">Closure Weight</th>
                  <th className="px-4 py-3">Filling &amp; Process Window</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarksData.petPreforms.map((row) => (
                  <tr key={row.productType} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{row.productType}</td>
                    <td className="px-4 py-3 text-slate-700">{row.targetVolumes}</td>
                    <td className="px-4 py-3 font-semibold text-teal-700">{row.neckFinish}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{row.preformWeight}</td>
                    <td className="px-4 py-3 text-slate-700">{row.closureWeight}</td>
                    <td className="px-4 py-3 text-slate-600 leading-relaxed">{row.fillingWindow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. METAL CANS & AEROSOLS */}
      {activeTab === 'metalCans' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h3 className="text-sm font-bold text-slate-900">
              Metal Cans &amp; Aerosols Technical Spec &amp; Unit Pricing (USD)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Category &amp; Construction</th>
                  <th className="px-4 py-3">Material &amp; Process</th>
                  <th className="px-4 py-3">Gauges (Sheet / Wall / End)</th>
                  <th className="px-4 py-3">Standard Sizes &amp; Closure</th>
                  <th className="px-4 py-3">Est. Price (USD / Unit)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarksData.metalCans.map((c, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 align-top">
                      <div className="font-bold text-slate-900">{c.category}</div>
                      <div className="text-[11px] text-teal-700 font-semibold mt-0.5">
                        {c.construction}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-slate-700">{c.material}</td>
                    <td className="px-4 py-3 align-top text-slate-600">
                      <div>Sheet: {c.sheetGauge} mm</div>
                      <div>Wall: {c.wallThickness} mm</div>
                      <div>End: {c.endGauge}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-slate-600">
                      <div>{c.sizes}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{c.closure}</div>
                    </td>
                    <td className="px-4 py-3 align-top font-bold text-emerald-700 bg-emerald-50/25">
                      {c.estimatedPriceUsd}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
