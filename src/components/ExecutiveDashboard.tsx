import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, Search } from 'lucide-react';
import { getWeekDateRange } from '../data/seedReports';
import type {
  EngagementSummaryRow,
  LeadsMappingSummaryRow,
  ReportMode,
  WeeklyReport,
} from '../types/summary';
import { formatIDR, formatTon } from '../utils/ruleBasedAnalyzer';
import { downloadSummaryFile, exportSummaryToTSV } from '../utils/tsvExporter';
import { SummaryTable } from './SummaryTable';

interface ExecutiveDashboardProps {
  reports: WeeklyReport[];
  mode: ReportMode;
  onModeChange: (mode: ReportMode) => void;
  selectedWeek: string;
  onWeekChange: (week: string) => void;
  onOpenAdmin: () => void;
}

export function ExecutiveDashboard({
  reports,
  mode,
  onModeChange,
  selectedWeek,
  onWeekChange,
  onOpenAdmin,
}: ExecutiveDashboardProps) {
  const [selectedPic, setSelectedPic] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedTsv, setCopiedTsv] = useState<boolean>(false);

  const reportsForMode = useMemo(() => {
    return reports
      .filter((r) => r.mode === mode)
      .sort((a, b) => b.weekLabel.localeCompare(a.weekLabel, 'id', { numeric: true }));
  }, [reports, mode]);

  const availableWeeks = useMemo(() => {
    const weeks = Array.from(new Set(reportsForMode.map((r) => r.weekLabel)));
    return weeks.sort((a, b) => b.localeCompare(a, 'id', { numeric: true }));
  }, [reportsForMode]);

  const activeWeekValue = useMemo(() => {
    if (selectedWeek === 'ALL') return 'ALL';
    if (availableWeeks.includes(selectedWeek)) return selectedWeek;
    return availableWeeks[0] ?? 'ALL';
  }, [selectedWeek, availableWeeks]);

  const weekFilteredReports = useMemo(() => {
    if (activeWeekValue === 'ALL') return reportsForMode;
    return reportsForMode.filter((r) => r.weekLabel === activeWeekValue);
  }, [reportsForMode, activeWeekValue]);

  const activeDateRange = useMemo(() => {
    if (activeWeekValue === 'ALL') return '';
    const matched = weekFilteredReports.find((r) => r.weekLabel === activeWeekValue);
    return getWeekDateRange(activeWeekValue, matched?.dateRange);
  }, [activeWeekValue, weekFilteredReports]);

  const weekLabelsMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of weekFilteredReports) {
      if (r.mode === 'leads_mapping' && r.leadsRows) {
        for (const row of r.leadsRows) map[row.id] = r.weekLabel;
      }
      if (r.mode === 'engagement' && r.engagementRows) {
        for (const row of r.engagementRows) map[row.id] = r.weekLabel;
      }
    }
    return map;
  }, [weekFilteredReports]);

  const allLeadsRows = useMemo<LeadsMappingSummaryRow[]>(() => {
    if (mode !== 'leads_mapping') return [];
    return weekFilteredReports.flatMap((r) => r.leadsRows ?? []);
  }, [mode, weekFilteredReports]);

  const allEngagementRows = useMemo<EngagementSummaryRow[]>(() => {
    if (mode !== 'engagement') return [];
    return weekFilteredReports.flatMap((r) => r.engagementRows ?? []);
  }, [mode, weekFilteredReports]);

  const availablePics = useMemo(() => {
    if (mode === 'leads_mapping') {
      return Array.from(new Set(allLeadsRows.map((r) => r.pic))).sort();
    }
    return Array.from(new Set(allEngagementRows.map((r) => r.createdBy))).sort();
  }, [mode, allLeadsRows, allEngagementRows]);

  const effectivePic = availablePics.includes(selectedPic) ? selectedPic : 'ALL';

  const filteredLeadsRows = useMemo(() => {
    if (mode !== 'leads_mapping') return [];
    const q = searchQuery.trim().toLowerCase();
    return allLeadsRows.filter((row) => {
      if (effectivePic !== 'ALL' && row.pic !== effectivePic) return false;
      if (!q) return true;
      const searchable = [
        row.pic,
        row.wilayahTargetMill,
        row.profilLeadsKapasitas,
        row.statusSuplaiKompetitor,
        row.highPotentialAnalisisDO,
        row.catatanDataHygiene,
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [mode, allLeadsRows, effectivePic, searchQuery]);

  const filteredEngagementRows = useMemo(() => {
    if (mode !== 'engagement') return [];
    const q = searchQuery.trim().toLowerCase();
    return allEngagementRows.filter((row) => {
      if (effectivePic !== 'ALL' && row.createdBy !== effectivePic) return false;
      if (!q) return true;
      const searchable = [
        row.createdBy,
        row.wilayah,
        row.highlightUtamaLeadsMapping,
        row.potensiBisnisGmv,
        row.kendalaMills,
        row.priceUpdateIsuLapangan,
        row.catatanData,
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [mode, allEngagementRows, effectivePic, searchQuery]);

  const leadsKpis = useMemo(() => {
    const totalLeads = filteredLeadsRows.reduce((sum, r) => sum + r.totalLeads, 0);
    const uniqueLeads = filteredLeadsRows.reduce((sum, r) => sum + r.metrics.uniqueLeads, 0);
    const totalCapacity = filteredLeadsRows.reduce((sum, r) => sum + r.metrics.totalCapacityTon, 0);
    const highPotential = filteredLeadsRows.reduce((sum, r) => sum + r.metrics.highPotentialCount, 0);
    const repetitive = filteredLeadsRows.reduce((sum, r) => sum + r.metrics.repetitiveCount, 0);
    return { totalLeads, uniqueLeads, totalCapacity, highPotential, repetitive };
  }, [filteredLeadsRows]);

  const engagementKpis = useMemo(() => {
    const totalActivities = filteredEngagementRows.reduce((sum, r) => sum + r.jumlahEngagement, 0);
    const activePics = new Set(filteredEngagementRows.map((r) => r.createdBy)).size;
    const totalGmv = filteredEngagementRows.reduce((sum, r) => sum + r.metrics.totalGmvIdr, 0);
    const opportunities = filteredEngagementRows.reduce((sum, r) => sum + r.metrics.opportunityCount, 0);
    return { totalActivities, activePics, totalGmv, opportunities };
  }, [filteredEngagementRows]);

  const hasVisibleRows =
    mode === 'leads_mapping' ? filteredLeadsRows.length > 0 : filteredEngagementRows.length > 0;

  const handleCopyTsv = async () => {
    const tsv = exportSummaryToTSV(mode, filteredLeadsRows, filteredEngagementRows);
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2500);
    } catch {
      const el = document.createElement('textarea');
      el.value = tsv;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2500);
    }
  };

  const handleDownload = (format: 'csv' | 'tsv') => {
    if (!hasVisibleRows) return;
    downloadSummaryFile(
      format,
      mode,
      activeWeekValue === 'ALL' ? 'All_Weeks' : activeWeekValue,
      filteredLeadsRows,
      filteredEngagementRows
    );
  };

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Page Title & Mode Switcher Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#064E3B] tracking-wide">
            Ringkasan Operasional Mingguan
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
            {mode === 'leads_mapping'
              ? 'Executive Summary — Leads Mapping'
              : 'Executive Summary — Engagement'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeWeekValue === 'ALL'
              ? `Menampilkan gabungan ${availableWeeks.length} minggu laporan tersimpan`
              : `Laporan ${activeWeekValue}${activeDateRange ? ` (${activeDateRange})` : ''} · Dikelompokkan per ${
                  mode === 'leads_mapping' ? 'PIC' : 'Created By'
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => {
                onModeChange('leads_mapping');
                setSelectedPic('ALL');
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'leads_mapping'
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Leads Mapping
            </button>
            <button
              type="button"
              onClick={() => {
                onModeChange('engagement');
                setSelectedPic('ALL');
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'engagement'
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Engagement
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleDownload('csv')}
            disabled={!hasVisibleRows}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-[#064E3B]" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload('tsv')}
            disabled={!hasVisibleRows}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#064E3B]" />
            <span>Download TSV</span>
          </button>

          <button
            type="button"
            onClick={handleCopyTsv}
            disabled={!hasVisibleRows}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-emerald-800 bg-emerald-50 text-[#064E3B] hover:bg-emerald-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedTsv ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span>TSV Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy as TSV</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Filter Controls Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="sm:w-44">
            <label htmlFor="filter-week" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Filter Week
            </label>
            <select
              id="filter-week"
              value={activeWeekValue}
              onChange={(e) => onWeekChange(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
            >
              {availableWeeks.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
              <option value="ALL">All Weeks ({availableWeeks.length})</option>
            </select>
          </div>

          <div className="sm:w-52">
            <label htmlFor="filter-pic" className="block text-[11px] font-semibold text-slate-500 mb-1">
              {mode === 'leads_mapping' ? 'Filter PIC' : 'Filter Created By'}
            </label>
            <select
              id="filter-pic"
              value={effectivePic}
              onChange={(e) => setSelectedPic(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
            >
              <option value="ALL">Semua PIC ({availablePics.length})</option>
              {availablePics.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label htmlFor="search-summary" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Pencarian Cepat
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-summary"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama leads/supplier, target mill, atau wilayah..."
                className="w-full h-10 pl-9 pr-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic KPI Cards */}
      {mode === 'leads_mapping' ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Total Leads</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {leadsKpis.totalLeads}
            </p>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              {leadsKpis.uniqueLeads} leads unik / non-repetitive
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Total Potensi Kapasitas</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#064E3B] font-mono tabular-nums">
              {formatTon(leadsKpis.totalCapacity)}{' '}
              <span className="text-base font-semibold text-slate-500 font-sans">ton/bln</span>
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Akumulasi estimasi suplai TBS bulanan
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">High Potential Leads</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {leadsKpis.highPotential}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Prospek prioritas utama &amp; siap tindak lanjut DO
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Leads Repetitive / Duplikat</p>
            <p
              className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                leadsKpis.repetitive > 0 ? 'text-amber-700' : 'text-slate-900'
              }`}
            >
              {leadsKpis.repetitive}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Ditandai 🚫repetitive (tetap dihitung di total)
            </p>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Total Aktivitas Engagement</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {engagementKpis.totalActivities}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Total baris aktivitas engagement terverifikasi
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Total PIC Aktif</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
              {engagementKpis.activePics}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Personel lapangan yang melaporkan aktivitas
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-500">Total GMV / Peluang Bisnis</p>
            <p className="mt-2 text-xl sm:text-2xl font-bold text-[#064E3B] font-mono tabular-nums truncate">
              {engagementKpis.totalGmv > 0 ? formatIDR(engagementKpis.totalGmv) : 'Rp 0'}
            </p>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              {engagementKpis.opportunities} peluang pupuk / KebunPRO / New DO-S
            </p>
          </div>
        </section>
      )}

      {/* 8-Column Executive Summary Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Tabel Executive Summary 8 Kolom Baku
          </span>
          <span className="tabular-nums font-mono">
            {mode === 'leads_mapping' ? filteredLeadsRows.length : filteredEngagementRows.length} baris PIC
          </span>
        </div>

        <SummaryTable
          mode={mode}
          leadsRows={filteredLeadsRows}
          engagementRows={filteredEngagementRows}
          weekLabelsMap={weekLabelsMap}
          emptyActionLabel="Input Data di Halaman Admin"
          onEmptyAction={onOpenAdmin}
        />
      </section>
    </main>
  );
}
