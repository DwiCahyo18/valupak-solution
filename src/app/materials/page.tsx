'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  UploadCloud,
  FileText,
  Presentation,
  Image as ImageIcon,
  FileSpreadsheet,
  Eye,
  Download,
  Link2,
  Check,
  Trash2,
  X,
  Search,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  TableProperties,
  CheckCircle2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Avatar } from '@/components/Avatar';
import { BenchmarksExplorer } from '@/components/BenchmarksExplorer';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { MaterialCategory, MaterialItem } from '@/types';
import { formatFileSize, formatRelativeDate } from '@/lib/utils';
import benchmarksData from '@/data/technicalBenchmarks.json';

type LibrarySection = 'slides-proposals' | 'packaging-costing';

const SLIDES_PROPOSALS_CATEGORIES: MaterialCategory[] = [
  'Sales Pitch Deck',
  'Proposal Template',
  'Company Profile',
  'Case Study',
];

const PACKAGING_DATA_CATEGORIES: MaterialCategory[] = ['Product Flyer', 'Case Study'];

function isPackagingDataItem(item: MaterialItem): boolean {
  if (item.previewKind === 'benchmark') return true;
  if (item.fileType === 'xlsx') return true;
  if (item.category === 'Product Flyer') return true;
  return false;
}

function MaterialsContentInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get('section');
  const initialSection: LibrarySection =
    sectionParam === 'packaging-costing' ? 'packaging-costing' : 'slides-proposals';

  const { materials, uploadMaterial, deleteMaterial } = useAppData();
  const { user } = useAuth();

  const [activeSection, setActiveSection] = useState<LibrarySection>(initialSection);
  const [categoryFilter, setCategoryFilter] = useState<'All' | MaterialCategory>('All');
  const [search, setSearch] = useState('');
  const [previewItem, setPreviewItem] = useState<MaterialItem | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadCategory, setUploadCategory] = useState<MaterialCategory>('Sales Pitch Deck');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const nextSec: LibrarySection =
      sectionParam === 'packaging-costing' ? 'packaging-costing' : 'slides-proposals';
    setActiveSection(nextSec);
    setCategoryFilter('All');
    setUploadCategory(nextSec === 'packaging-costing' ? 'Product Flyer' : 'Sales Pitch Deck');
  }, [sectionParam]);

  const switchSection = (sec: LibrarySection) => {
    setActiveSection(sec);
    setCategoryFilter('All');
    setSearch('');
    setUploadCategory(sec === 'packaging-costing' ? 'Product Flyer' : 'Sales Pitch Deck');
    router.replace(`/materials?section=${sec}`, { scroll: false });
  };

  const isAdmin = user?.role === 'admin';

  const slidesProposalsMaterials = useMemo(
    () => materials.filter((m) => !isPackagingDataItem(m)),
    [materials]
  );

  const packagingCostingMaterials = useMemo(
    () => materials.filter((m) => isPackagingDataItem(m)),
    [materials]
  );

  const activeItems =
    activeSection === 'slides-proposals' ? slidesProposalsMaterials : packagingCostingMaterials;

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeItems.filter((m) => {
      if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
      if (!q) return true;
      return [m.title, m.description, m.fileName, m.category, m.uploadedBy?.name]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activeItems, categoryFilter, search]);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    setPendingFile(file);
    setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingFile) return;
    setUploading(true);
    try {
      await uploadMaterial({
        file: pendingFile,
        title: uploadTitle,
        description: uploadDescription,
        category: uploadCategory,
      });
      setPendingFile(null);
      setUploadTitle('');
      setUploadDescription('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setUploading(false);
    }
  };

  const handleCopyLink = (item: MaterialItem) => {
    const fullUrl = item.downloadUrl.startsWith('http')
      ? item.downloadUrl
      : `${window.location.origin}${item.downloadUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openPreview = (item: MaterialItem) => {
    setSlideIndex(0);
    setPreviewItem(item);
  };

  const getFileIcon = (type: MaterialItem['fileType']) => {
    switch (type) {
      case 'pdf':
        return <FileText className="h-5 w-5 text-rose-600" />;
      case 'pptx':
        return <Presentation className="h-5 w-5 text-amber-600" />;
      case 'docx':
        return <FileText className="h-5 w-5 text-sky-600" />;
      case 'xlsx':
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
      case 'png':
      case 'jpg':
        return <ImageIcon className="h-5 w-5 text-teal-600" />;
      default:
        return <FolderOpen className="h-5 w-5 text-slate-600" />;
    }
  };

  const ptm = benchmarksData.pertaminaProposal;
  const sectionCategories =
    activeSection === 'slides-proposals' ? SLIDES_PROPOSALS_CATEGORIES : PACKAGING_DATA_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Header + 2-Section Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Materials Library</h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeSection === 'slides-proposals'
              ? 'Slide and Proposal — Client pitch decks, commercial proposals, and company profiles'
              : 'Product, Packaging Data and Costing — Technical spec matrices, substrate costing models, and benchmarks'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-300 bg-white p-1 shadow-xs gap-1">
            <button
              type="button"
              onClick={() => switchSection('slides-proposals')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                activeSection === 'slides-proposals'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Presentation
                className={`h-3.5 w-3.5 ${
                  activeSection === 'slides-proposals' ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              Slide and Proposal ({slidesProposalsMaterials.length})
            </button>
            <button
              type="button"
              onClick={() => switchSection('packaging-costing')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                activeSection === 'packaging-costing'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <TableProperties
                className={`h-3.5 w-3.5 ${
                  activeSection === 'packaging-costing' ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              Product, Packaging Data and Costing ({packagingCostingMaterials.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition"
          >
            <UploadCloud className="h-4 w-4" />
            Upload File
          </button>
        </div>
      </div>

      {/* SECTION 2 TOP: Interactive Product, Packaging Data & Costing Benchmarks */}
      {activeSection === 'packaging-costing' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Interactive Engineering Matrices &amp; Live Costing Estimator
            </h2>
          </div>
          <BenchmarksExplorer />
        </div>
      )}

      {/* Drag-and-Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 transition ${
          isDragging
            ? 'border-emerald-500 bg-emerald-50/70'
            : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          onChange={(e) => handleFileSelected(e.target.files?.[0])}
          className="hidden"
        />

        {!pendingFile ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 cursor-pointer text-center sm:text-left"
          >
            <div className="h-11 w-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {activeSection === 'slides-proposals'
                  ? 'Drag & drop presentations, pitch decks, or client proposals here'
                  : 'Drag & drop packaging spec sheets, costing models (.xlsx), or product flyers here'}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports PDF, PPTX, DOCX, XLSX, PNG, and JPG (up to 25 MB) • Click to browse
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <UploadCloud className="h-5 w-5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {pendingFile.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {formatFileSize(pendingFile.size)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingFile(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Document Title"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as MaterialCategory)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {sectionCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
                placeholder="Brief summary for the team..."
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingFile(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
              >
                {uploading ? 'Uploading...' : 'Publish to Library'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Section Files Header + Filter Pills & Search */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeSection === 'packaging-costing' && (
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-2">
                Source Files &amp; Datasheets:
              </span>
            )}
            {(['All', ...sectionCategories] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeSection === 'slides-proposals'
                  ? 'Search slides & proposals...'
                  : 'Search packaging data & costing files...'
              }
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Materials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredMaterials.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft flex flex-col justify-between gap-4 hover:border-emerald-400 transition"
            >
              <div className="space-y-3">
                {/* Visual Cover Thumbnail for Slide Decks */}
                {item.previewSlides && item.previewSlides[0] && (
                  <div
                    onClick={() => openPreview(item)}
                    className="rounded-xl overflow-hidden border border-slate-200 cursor-pointer relative group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewSlides[0]}
                      alt={item.title}
                      className="w-full h-36 object-cover group-hover:scale-[1.02] transition"
                    />
                    <span className="absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900/85 text-white">
                      {item.previewSlides.length} Slides
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                    {getFileIcon(item.fileType)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {item.category}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {item.fileType}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {item.description || item.fileName}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar
                      name={item.uploadedBy?.name || 'Valupak'}
                      src={item.uploadedBy?.avatar}
                      size="xs"
                    />
                    <span className="truncate font-medium text-slate-700">
                      {item.uploadedBy?.name}
                    </span>
                  </div>
                  <span className="shrink-0">
                    {formatFileSize(item.fileSize)} • {formatRelativeDate(item.uploadedAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openPreview(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-xs font-semibold transition"
                  >
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    {item.previewKind === 'slides'
                      ? 'View Deck'
                      : item.previewKind === 'benchmark'
                        ? 'Open Matrix'
                        : 'Preview'}
                  </button>
                  <a
                    href={item.downloadUrl}
                    download={item.fileName}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold transition"
                    title="Download original file"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(item)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold transition"
                    title="Copy shareable link"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteMaterial(item)}
                      title="Delete material (Admin only)"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 px-2.5 py-2 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredMaterials.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            No files match your filter in this section yet.
          </div>
        )}
      </div>

      {/* RICH INLINE PREVIEW MODAL (SLIDES / PROPOSAL / BENCHMARK / PDF / IMAGE) */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 truncate">{previewItem.title}</h2>
                <p className="text-[11px] text-slate-500 truncate">
                  {previewItem.fileName} • {previewItem.category} •{' '}
                  {formatFileSize(previewItem.fileSize)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewItem.downloadUrl}
                  download={previewItem.fileName}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
                <button
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 overflow-y-auto flex flex-col">
              {/* 1. Interactive PPTX Slide Carousel */}
              {previewItem.previewKind === 'slides' && previewItem.previewSlides ? (
                <div className="flex-1 flex flex-col items-center justify-between p-4 gap-4">
                  <div className="flex-1 w-full flex items-center justify-center relative min-h-0">
                    <button
                      type="button"
                      disabled={slideIndex === 0}
                      onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                      className="p-2.5 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-30 mr-3"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewItem.previewSlides[slideIndex]}
                      alt={`Slide ${slideIndex + 1}`}
                      className="max-h-[66vh] max-w-[82%] object-contain rounded-xl shadow-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      disabled={slideIndex === previewItem.previewSlides.length - 1}
                      onClick={() =>
                        setSlideIndex((i) =>
                          Math.min(previewItem.previewSlides!.length - 1, i + 1)
                        )
                      }
                      className="p-2.5 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-30 ml-3"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
                    {previewItem.previewSlides.map((src, idx) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        className={`rounded-lg overflow-hidden border-2 shrink-0 transition ${
                          idx === slideIndex
                            ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Thumb ${idx + 1}`}
                          className="h-12 w-20 object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ) : previewItem.previewKind === 'proposal' ? (
                /* 2. Pertamina Commercial & Technical Proposal Executive View */
                <div className="p-6 max-w-4xl mx-auto w-full space-y-5">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/brand/valupak-logo.png" alt="Valupak Reka Tama" className="h-9" />
                      <div className="text-right text-xs text-slate-600">
                        <div className="font-bold text-slate-900">Ref: {ptm.ref}</div>
                        <div>{ptm.date}</div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        Commercial &amp; Technical Proposal — 4L &amp; 20L Bag-in-Box System
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Prepared for <strong>{ptm.client}</strong> (LOBP Jakarta, Cilacap &amp;
                        Gresik) by Consortium: {ptm.consortium.join(' • ')}.
                      </p>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-900 text-white text-[10px] uppercase">
                          <tr>
                            <th className="px-3.5 py-2.5">Parameter</th>
                            <th className="px-3.5 py-2.5">Baseline 20×1L HDPE</th>
                            <th className="px-3.5 py-2.5 text-emerald-300">Proposed 20L BIB</th>
                            <th className="px-3.5 py-2.5">Baseline 4×1L HDPE</th>
                            <th className="px-3.5 py-2.5 text-emerald-300">Proposed 4L BIB</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ptm.comparison.map((row) => (
                            <tr key={row.parameter} className="hover:bg-slate-50">
                              <td className="px-3.5 py-2.5 font-bold text-slate-900">
                                {row.parameter}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-600">{row.base20L}</td>
                              <td className="px-3.5 py-2.5 font-semibold text-emerald-800 bg-emerald-50/40">
                                {row.bib20L}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-600">{row.base4L}</td>
                              <td className="px-3.5 py-2.5 font-semibold text-emerald-800 bg-emerald-50/40">
                                {row.bib4L}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 20L BIB MOQ
                        </div>
                        <p className="mt-1 text-slate-600">{ptm.moq20L}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 4L BIB MOQ
                        </div>
                        <p className="mt-1 text-slate-600">{ptm.moq4L}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Lead Time &amp;
                          DDP
                        </div>
                        <p className="mt-1 text-slate-600">{ptm.leadTime}</p>
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                      Signatory: <strong className="text-slate-800">{ptm.signatory}</strong>
                    </div>
                  </div>
                </div>
              ) : previewItem.previewKind === 'benchmark' ? (
                /* 3. Interactive Technical Benchmark Table Preview */
                <div className="p-5">
                  <BenchmarksExplorer
                    initialTab={previewItem.benchmarkTab || 'unilever'}
                    compact
                  />
                </div>
              ) : previewItem.fileType === 'png' || previewItem.fileType === 'jpg' ? (
                /* 4. Image Preview */
                <div className="flex-1 flex items-center justify-center p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewItem.downloadUrl}
                    alt={previewItem.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                /* 5. Inline PDF Preview */
                <iframe
                  src={previewItem.downloadUrl}
                  title={previewItem.title}
                  className="w-full h-full border-0 flex-1"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MaterialsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading Materials Library...</div>}>
        <MaterialsContentInner />
      </Suspense>
    </AppShell>
  );
}
