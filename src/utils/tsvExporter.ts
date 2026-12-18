import type { EngagementSummaryRow, LeadsMappingSummaryRow, ReportMode } from '../types/summary';

function escapeTsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes('\n') || str.includes('\r') || str.includes('\t') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes('\n') || str.includes('\r') || str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const LEADS_MAPPING_HEADERS = [
  'PIC',
  'Total Leads',
  'Wilayah & Target Mill',
  '1. Profil Leads & Total Potensi Kapasitas',
  '2. Status Suplai & Peta Kompetitor',
  '3. Kelayakan Logistik & Progres DO',
  '4. High Potential Leads & Analisis DO',
  '5. Catatan Data & Data Hygiene',
];

export const ENGAGEMENT_HEADERS = [
  'Created By',
  'Jumlah Engagement',
  'Wilayah',
  '1. Highlight Utama & Leads Mapping',
  '2. Potensi Bisnis dan GMV',
  '3. Kendala di Mills Partner & Non-Partner',
  '4. Price Update & Isu Lapangan / Aplikasi',
  'Catatan Data',
];

function buildSummaryMatrix(
  mode: ReportMode,
  leadsRows: LeadsMappingSummaryRow[],
  engagementRows: EngagementSummaryRow[]
): { headers: string[]; rows: Array<Array<string | number>> } {
  if (mode === 'leads_mapping') {
    return {
      headers: LEADS_MAPPING_HEADERS,
      rows: leadsRows.map((row) => [
        row.pic,
        row.totalLeads,
        row.wilayahTargetMill,
        row.profilLeadsKapasitas,
        row.statusSuplaiKompetitor,
        row.kelayakanLogistikDO,
        row.highPotentialAnalisisDO,
        row.catatanDataHygiene,
      ]),
    };
  }

  return {
    headers: ENGAGEMENT_HEADERS,
    rows: engagementRows.map((row) => [
      row.createdBy,
      row.jumlahEngagement,
      row.wilayah,
      row.highlightUtamaLeadsMapping,
      row.potensiBisnisGmv,
      row.kendalaMills,
      row.priceUpdateIsuLapangan,
      row.catatanData,
    ]),
  };
}

export function exportSummaryToTSV(
  mode: ReportMode,
  leadsRows: LeadsMappingSummaryRow[],
  engagementRows: EngagementSummaryRow[]
): string {
  const { headers, rows } = buildSummaryMatrix(mode, leadsRows, engagementRows);
  const headerLine = headers.map(escapeTsvCell).join('\t');
  const bodyLines = rows.map((row) => row.map(escapeTsvCell).join('\t'));
  return [headerLine, ...bodyLines].join('\n');
}

export function exportSummaryToCSV(
  mode: ReportMode,
  leadsRows: LeadsMappingSummaryRow[],
  engagementRows: EngagementSummaryRow[]
): string {
  const { headers, rows } = buildSummaryMatrix(mode, leadsRows, engagementRows);
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

export function downloadSummaryFile(
  format: 'csv' | 'tsv',
  mode: ReportMode,
  weekLabel: string,
  leadsRows: LeadsMappingSummaryRow[],
  engagementRows: EngagementSummaryRow[]
): void {
  const modeSlug = mode === 'leads_mapping' ? 'Leads_Mapping' : 'Engagement';
  const weekSlug = (weekLabel || 'All_Weeks')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const filename = `SawitPRO_${modeSlug}_${weekSlug || 'Summary'}.${format}`;

  const rawContent =
    format === 'csv'
      ? exportSummaryToCSV(mode, leadsRows, engagementRows)
      : exportSummaryToTSV(mode, leadsRows, engagementRows);

  // Prefix UTF-8 BOM so Excel and Google Sheets preserve bullets and Indonesian text cleanly
  const blob = new Blob([`\uFEFF${rawContent}`], {
    type:
      format === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'text/tab-separated-values;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
