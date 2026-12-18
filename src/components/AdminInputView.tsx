import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_TSV_ENGAGEMENT, SAMPLE_TSV_LEADS_MAPPING } from '../data/seedReports';
import type {
  AnalysisEngine,
  EngagementSummaryRow,
  LeadsMappingSummaryRow,
  ReportMode,
  WeeklyReport,
} from '../types/summary';
import {
  analyzeEngagementRuleBased,
  analyzeLeadsMappingRuleBased,
  extractEngagementFactsByPic,
} from '../utils/ruleBasedAnalyzer';
import { downloadSummaryFile } from '../utils/tsvExporter';
import { parseMultilineTSV } from '../utils/tsvParser';
import {
  SummaryTable,
  type EngagementEditableField,
  type LeadsEditableField,
} from './SummaryTable';

interface AdminInputViewProps {
  onPublishReport: (report: WeeklyReport) => Promise<void>;
  onResetSeed: () => void;
  onGoToDashboard: (mode: ReportMode, weekLabel: string) => void;
}

export function AdminInputView({
  onPublishReport,
  onResetSeed,
  onGoToDashboard,
}: AdminInputViewProps) {
  const [mode, setMode] = useState<ReportMode>('leads_mapping');
  const [weekLabel, setWeekLabel] = useState<string>('Week 51');
  const [dateRange, setDateRange] = useState<string>('14 - 19 Desember 2026');
  const [engine, setEngine] = useState<AnalysisEngine>('rule_based');
  const [rawTsv, setRawTsv] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [parseStats, setParseStats] = useState<{
    rawRowCount: number;
    multilineCellCount: number;
    groupCount: number;
  } | null>(null);

  const [previewLeads, setPreviewLeads] = useState<LeadsMappingSummaryRow[]>([]);
  const [previewEngagement, setPreviewEngagement] = useState<EngagementSummaryRow[]>([]);
  const [isEditingPreview, setIsEditingPreview] = useState<boolean>(false);
  const [publishedInfo, setPublishedInfo] = useState<{
    weekLabel: string;
    mode: ReportMode;
  } | null>(null);

  const handleLoadSample = () => {
    setRawTsv(mode === 'leads_mapping' ? SAMPLE_TSV_LEADS_MAPPING : SAMPLE_TSV_ENGAGEMENT);
    setErrorMsg('');
    setPublishedInfo(null);
  };

  const handleGenerateSummary = async () => {
    setErrorMsg('');
    setPublishedInfo(null);

    const cleanWeek = weekLabel.trim();
    if (!cleanWeek) {
      setErrorMsg('Isi Label Week terlebih dahulu (contoh: Week 51).');
      return;
    }

    if (!rawTsv.trim()) {
      setErrorMsg('Tempel data TSV dari Google Sheets terlebih dahulu.');
      return;
    }

    const parsed = parseMultilineTSV(rawTsv);
    if (parsed.rawRowCount === 0) {
      setErrorMsg(
        'Data TSV tidak terbaca atau tidak memiliki baris isi. Pastikan header dan data dipisahkan oleh tab (TSV).'
      );
      return;
    }

    setIsGenerating(true);
    setIsEditingPreview(false);

    try {
      const summarizeWithAI = async (
        targetMode: ReportMode,
        targetWeek: string,
        rows: Record<string, unknown>[],
        rawFactsByPic?: Record<string, object[]>
      ): Promise<Map<string, Record<string, string>>> => {
        const refinedMap = new Map<string, Record<string, string>>();
        const CHUNK_SIZE = 4;
        for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
          const chunk = rows.slice(i, i + CHUNK_SIZE);
          const chunkFacts: Record<string, object[]> | undefined = rawFactsByPic
            ? Object.fromEntries(
                chunk
                  .map((r) => String(r.createdBy ?? r.pic ?? ''))
                  .filter((k) => Boolean(k && rawFactsByPic[k]))
                  .map((k) => [k, rawFactsByPic[k]])
              )
            : undefined;

          const resp = await fetch('/api/summarize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: targetMode,
              weekLabel: targetWeek,
              ruleBasedRows: chunk,
              ...(chunkFacts ? { rawFactsByPic: chunkFacts } : {}),
            }),
          });

          const rawText = await resp.text();
          let data: { error?: string; refined?: Array<Record<string, string>> } = {};
          try {
            data = JSON.parse(rawText) as { error?: string; refined?: Array<Record<string, string>> };
          } catch {
            if (!resp.ok) {
              throw new Error(
                `Server AI mengembalikan respons HTTP ${resp.status}. Coba ulangi atau gunakan mode Rule-Based Murni.`
              );
            }
          }

          if (!resp.ok) {
            throw new Error(data.error || `Gagal memproses narasi melalui Gemini AI (HTTP ${resp.status}).`);
          }

          if (Array.isArray(data.refined)) {
            for (const item of data.refined) {
              if (item && typeof item.id === 'string') {
                refinedMap.set(item.id, item);
              }
            }
          }
        }
        return refinedMap;
      };

      // 1. Deterministic mathematical grouping & calculations FIRST (never delegated to LLM)
      if (mode === 'leads_mapping') {
        let rows = analyzeLeadsMappingRuleBased(parsed, cleanWeek);

        if (engine === 'hybrid_gemini') {
          const refinedMap = await summarizeWithAI(
            mode,
            cleanWeek,
            rows as unknown as Record<string, unknown>[]
          );
          rows = rows.map((r) => {
            const ref = refinedMap.get(r.id);
            if (!ref) return r;
            return {
              ...r,
              wilayahTargetMill: ref.wilayahTargetMill || r.wilayahTargetMill,
              profilLeadsKapasitas: ref.profilLeadsKapasitas || r.profilLeadsKapasitas,
              statusSuplaiKompetitor: ref.statusSuplaiKompetitor || r.statusSuplaiKompetitor,
              kelayakanLogistikDO: ref.kelayakanLogistikDO || r.kelayakanLogistikDO,
              catatanDataHygiene: ref.catatanDataHygiene || r.catatanDataHygiene,
              highPotentialAnalisisDO: ref.highPotentialAnalisisDO || r.highPotentialAnalisisDO,
            };
          });
        }

        setPreviewLeads(rows);
        setPreviewEngagement([]);
        setParseStats({
          rawRowCount: parsed.rawRowCount,
          multilineCellCount: parsed.multilineCellCount,
          groupCount: rows.length,
        });
      } else {
        let rows = analyzeEngagementRuleBased(parsed, cleanWeek);

        if (engine === 'hybrid_gemini') {
          const factsMap = extractEngagementFactsByPic(parsed);
          const rawFactsByPic = Object.fromEntries(factsMap.entries());
          const refinedMap = await summarizeWithAI(
            mode,
            cleanWeek,
            rows as unknown as Record<string, unknown>[],
            rawFactsByPic
          );
          rows = rows.map((r) => {
            const ref = refinedMap.get(r.id);
            if (!ref) return r;
            return {
              ...r,
              wilayah: ref.wilayah || r.wilayah,
              highlightUtamaLeadsMapping:
                ref.highlightUtamaLeadsMapping || r.highlightUtamaLeadsMapping,
              potensiBisnisGmv: ref.potensiBisnisGmv || r.potensiBisnisGmv,
              kendalaMills: ref.kendalaMills || r.kendalaMills,
              priceUpdateIsuLapangan:
                ref.priceUpdateIsuLapangan || r.priceUpdateIsuLapangan,
              catatanData: ref.catatanData || r.catatanData,
            };
          });
        }

        setPreviewEngagement(rows);
        setPreviewLeads([]);
        setParseStats({
          rawRowCount: parsed.rawRowCount,
          multilineCellCount: parsed.multilineCellCount,
          groupCount: rows.length,
        });
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghasilkan summary.');
    } finally {
      setIsGenerating(false);
    }
  };

  const hasPreview =
    (mode === 'leads_mapping' && previewLeads.length > 0) ||
    (mode === 'engagement' && previewEngagement.length > 0);

  const handlePublish = async () => {
    if (!hasPreview) return;
    setIsPublishing(true);
    setErrorMsg('');

    const cleanWeek = weekLabel.trim();
    const now = new Date().toISOString();
    const report: WeeklyReport = {
      id: `${cleanWeek.toLowerCase().replace(/\s+/g, '-')}-${mode}`,
      weekLabel: cleanWeek,
      dateRange: dateRange.trim() || undefined,
      mode,
      engine,
      createdAt: now,
      updatedAt: now,
      sourceRowCount: parseStats?.rawRowCount || 0,
      ...(mode === 'leads_mapping'
        ? { leadsRows: previewLeads }
        : { engagementRows: previewEngagement }),
    };

    try {
      await onPublishReport(report);
      setPublishedInfo({
        weekLabel: cleanWeek,
        mode,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mempublikasikan laporan.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleUpdateLeadsField = (rowId: string, field: LeadsEditableField, value: string) => {
    setPreviewLeads((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
    setPublishedInfo(null);
  };

  const handleUpdateEngagementField = (
    rowId: string,
    field: EngagementEditableField,
    value: string
  ) => {
    setPreviewEngagement((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
    setPublishedInfo(null);
  };

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Admin Top Action Bar */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#064E3B] tracking-wide">
            Workspace Admin &amp; Pengolahan Data TSV
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Input &amp; Generate Weekly Summary
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Parser TSV mendukung sel multiline bertanda kutip ganda dari Google Sheets tanpa memecah baris.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onResetSeed();
              setPublishedInfo(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data Contoh</span>
          </button>

          <button
            type="button"
            onClick={() => onGoToDashboard(mode, weekLabel)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg text-slate-700 hover:bg-slate-200/60 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Executive Dashboard</span>
          </button>
        </div>
      </section>

      {/* Input Form Container */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Mode Laporan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              1. Mode Laporan
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMode('leads_mapping');
                  setPreviewLeads([]);
                  setPreviewEngagement([]);
                  setParseStats(null);
                  setPublishedInfo(null);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'leads_mapping'
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Leads Mapping
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('engagement');
                  setPreviewLeads([]);
                  setPreviewEngagement([]);
                  setParseStats(null);
                  setPublishedInfo(null);
                }}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'engagement'
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Engagement
              </button>
            </div>
          </div>

          {/* Label Week */}
          <div>
            <label htmlFor="week-label-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. Label Week
            </label>
            <input
              id="week-label-input"
              type="text"
              value={weekLabel}
              onChange={(e) => setWeekLabel(e.target.value)}
              placeholder="Contoh: Week 51"
              className="w-full h-[42px] px-3.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
            />
          </div>

          {/* Periode Tanggal */}
          <div>
            <label htmlFor="date-range-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              3. Periode Tanggal
            </label>
            <input
              id="date-range-input"
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              placeholder="Contoh: 14 - 19 Desember 2026"
              className="w-full h-[42px] px-3.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
            />
          </div>

          {/* Engine Analisis */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              4. Engine Analisis
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setEngine('rule_based')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold rounded-md transition-colors ${
                  engine === 'rule_based'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Rule-Based Murni</span>
              </button>
              <button
                type="button"
                onClick={() => setEngine('hybrid_gemini')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold rounded-md transition-colors ${
                  engine === 'hybrid_gemini'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Hybrid + Gemini AI</span>
              </button>
            </div>
          </div>
        </div>

        {engine === 'hybrid_gemini' && (
          <div className="px-4 py-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
            <strong>Mode Hybrid Aktif:</strong> Seluruh hitungan baris, kapasitas, dan status tetap dihitung 100% matematis oleh parser kode terlebih dahulu, lalu narasi analitis disempurnakan menggunakan Gemini AI melalui endpoint server (<code className="font-mono">GEMINI_API_KEY</code> pada Secrets panel).
          </div>
        )}

        {/* Raw TSV Textarea */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="raw-tsv-input" className="text-xs font-semibold text-slate-700">
              4. Paste Data Mentah (TSV) Langsung dari Google Sheets
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>
                Muat Contoh TSV ({mode === 'leads_mapping' ? 'Leads Mapping' : 'Engagement'})
              </span>
            </button>
          </div>
          <textarea
            id="raw-tsv-input"
            rows={9}
            value={rawTsv}
            onChange={(e) => setRawTsv(e.target.value)}
            placeholder={`Tempel (Ctrl+V) langsung dari Google Sheets di sini (baris pertama wajib berisi nama kolom header, misal ${
              mode === 'leads_mapping'
                ? 'PIC\\tNama Leads\\tProvinsi\\tKabupaten\\tPartner Mill Terdekat\\tPotensi Kapasitas...'
                : 'Created By\\tSupplier Name\\tLocation\\tActivity Type\\tHarga Supplier Hari Ini\\tFindings...'
            })`}
            className="w-full p-3.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B] leading-relaxed"
          />
        </div>

        {errorMsg && (
          <div className="px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Hasil summary tidak akan mengubah Executive Dashboard sebelum Anda menekan tombol{' '}
            <strong className="text-slate-700">Publish ke Executive Dashboard</strong>.
          </p>
          <button
            type="button"
            onClick={handleGenerateSummary}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#064E3B] text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <span>{isGenerating ? 'Memproses Data...' : 'Generate Summary'}</span>
          </button>
        </div>
      </section>

      {/* Preview Section */}
      {hasPreview && parseStats && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Preview Hasil Ringkasan 8 Kolom ({weekLabel.trim()})
              </h2>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                Terbaca <strong className="text-slate-900">{parseStats.rawRowCount} baris data</strong>{' '}
                (termasuk {parseStats.multilineCellCount} baris internal di dalam sel multiline) &middot; Dikelompokkan menjadi{' '}
                <strong className="text-slate-900">{parseStats.groupCount} grup PIC</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadSummaryFile(
                    'csv',
                    mode,
                    weekLabel.trim() || 'Summary',
                    previewLeads,
                    previewEngagement
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#064E3B]" />
                <span>Download CSV</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadSummaryFile(
                    'tsv',
                    mode,
                    weekLabel.trim() || 'Summary',
                    previewLeads,
                    previewEngagement
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#064E3B]" />
                <span>Download TSV</span>
              </button>

              <button
                type="button"
                onClick={() => setIsEditingPreview((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  isEditingPreview
                    ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isEditingPreview ? (
                  <>
                    <Eye className="w-4 h-4" />
                    <span>Selesai Edit (Lihat Preview)</span>
                  </>
                ) : (
                  <>
                    <Pencil className="w-4 h-4" />
                    <span>Edit Manual</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#064E3B] text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isPublishing ? 'Menyimpan...' : 'Publish ke Executive Dashboard'}
                </span>
              </button>
            </div>
          </div>

          {isEditingPreview && (
            <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
              <strong>Mode Edit Manual Aktif:</strong> Anda dapat mengubah teks di setiap kolom secara langsung. Klik <strong>Selesai Edit</strong> untuk meninjau hasil terformat, atau langsung klik <strong>Publish ke Executive Dashboard</strong>.
            </div>
          )}

          {publishedInfo && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#064E3B]">
                  Berhasil dipublikasikan untuk {publishedInfo.weekLabel} (
                  {publishedInfo.mode === 'leads_mapping' ? 'Leads Mapping' : 'Engagement'})
                </p>
                <p className="text-xs text-emerald-900">
                  Data tersimpan otomatis di penyimpanan lokal browser dan siap diunduh sebagai CSV/TSV di Executive Dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGoToDashboard(publishedInfo.mode, publishedInfo.weekLabel)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#064E3B] text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Lihat di Executive Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <SummaryTable
            mode={mode}
            leadsRows={previewLeads}
            engagementRows={previewEngagement}
            editable={isEditingPreview}
            onUpdateLeadsField={handleUpdateLeadsField}
            onUpdateEngagementField={handleUpdateEngagementField}
          />
        </section>
      )}
    </main>
  );
}
