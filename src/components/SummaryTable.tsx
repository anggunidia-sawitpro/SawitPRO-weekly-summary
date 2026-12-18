import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { EngagementSummaryRow, LeadsMappingSummaryRow, ReportMode } from '../types/summary';
import { ENGAGEMENT_HEADERS, LEADS_MAPPING_HEADERS } from '../utils/tsvExporter';

export type LeadsEditableField =
  | 'wilayahTargetMill'
  | 'profilLeadsKapasitas'
  | 'statusSuplaiKompetitor'
  | 'kelayakanLogistikDO'
  | 'highPotentialAnalisisDO'
  | 'catatanDataHygiene';

export type EngagementEditableField =
  | 'wilayah'
  | 'highlightUtamaLeadsMapping'
  | 'potensiBisnisGmv'
  | 'kendalaMills'
  | 'priceUpdateIsuLapangan'
  | 'catatanData';

interface SummaryTableProps {
  mode: ReportMode;
  leadsRows: LeadsMappingSummaryRow[];
  engagementRows: EngagementSummaryRow[];
  weekLabelsMap?: Record<string, string>;
  editable?: boolean;
  onUpdateLeadsField?: (rowId: string, field: LeadsEditableField, value: string) => void;
  onUpdateEngagementField?: (rowId: string, field: EngagementEditableField, value: string) => void;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

function FormattedCell({
  text,
  boldFirstLine = false,
  emptyFallback = '-',
}: {
  text: string;
  boldFirstLine?: boolean;
  emptyFallback?: string;
}) {
  const lines = (text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return <span className="text-[12px] text-slate-400">{emptyFallback}</span>;
  }

  return (
    <div className="space-y-1 text-[12px] leading-snug text-slate-700 break-words">
      {lines.map((trimmed, i) => {
        if (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.length > 4) {
          return (
            <p key={i} className="font-semibold text-slate-900 text-[12px] leading-snug">
              {trimmed.slice(2, -2)}
            </p>
          );
        }

        if (boldFirstLine && i === 0 && !trimmed.startsWith('•')) {
          return (
            <p key={i} className="font-semibold text-slate-900 text-[12px] leading-snug">
              {trimmed}
            </p>
          );
        }

        if (trimmed === 'Belum Ada GMV' || trimmed === 'Belum Ada GMV Tercatat') {
          return (
            <p key={i} className="font-semibold text-amber-800">
              {trimmed}
            </p>
          );
        }

        const colonIdx = trimmed.indexOf(':');
        if (!trimmed.startsWith('•') && colonIdx > 0 && colonIdx < 36) {
          const label = trimmed.slice(0, colonIdx + 1);
          const rest = trimmed.slice(colonIdx + 1);
          return (
            <p key={i} className="text-slate-700">
              <span className="font-semibold text-slate-900">{label}</span>
              <span>{rest}</span>
            </p>
          );
        }

        if (trimmed.startsWith('•')) {
          return (
            <p key={i} className="pl-2.5 relative text-slate-700">
              <span className="absolute left-0 text-emerald-800 font-semibold">•</span>
              <span>{trimmed.slice(1).trim()}</span>
            </p>
          );
        }

        return <p key={i}>{trimmed}</p>;
      })}
    </div>
  );
}

const COLUMN_WIDTH_CLASSES = [
  'w-[120px] xl:w-[8.5%]',
  'w-[76px] xl:w-[5.5%] text-right',
  'w-[130px] xl:w-[8.5%]',
  'w-[240px] xl:w-[19%]',
  'w-[200px] xl:w-[14.5%]',
  'w-[230px] xl:w-[18%]',
  'w-[200px] xl:w-[14.5%]',
  'w-[175px] xl:w-[11.5%]',
];

export function SummaryTable({
  mode,
  leadsRows,
  engagementRows,
  weekLabelsMap,
  editable = false,
  onUpdateLeadsField,
  onUpdateEngagementField,
  emptyActionLabel,
  onEmptyAction,
}: SummaryTableProps) {
  const [selectedDetail, setSelectedDetail] = useState<{
    title: string;
    subtitle: string;
    fields: { label: string; value: string; boldFirstLine?: boolean }[];
  } | null>(null);

  const headers = mode === 'leads_mapping' ? LEADS_MAPPING_HEADERS : ENGAGEMENT_HEADERS;
  const rowCount = mode === 'leads_mapping' ? leadsRows.length : engagementRows.length;

  if (rowCount === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-base font-semibold text-slate-900">
          Tidak ada data ringkasan yang cocok dengan filter saat ini
        </p>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
          Coba ubah filter Week, PIC, atau kata kunci pencarian, atau input data mingguan baru di halaman Admin.
        </p>
        {onEmptyAction && emptyActionLabel && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-5 inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg bg-[#064E3B] text-white hover:bg-emerald-900 transition-colors"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse text-left xl:table-fixed min-w-[1340px] xl:min-w-full">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200">
                {headers.map((header, idx) => (
                  <th
                    key={header}
                    scope="col"
                    className={`py-3 px-2.5 text-[11px] font-semibold text-slate-800 tracking-tight align-top ${
                      COLUMN_WIDTH_CLASSES[idx]
                    } ${idx === 0 ? 'border-r border-slate-200' : ''}`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {mode === 'leads_mapping'
                ? leadsRows.map((row) => {
                    const weekBadge = weekLabelsMap?.[row.id];
                    const leadFields: { key: LeadsEditableField; value: string; highlight?: boolean }[] = [
                      { key: 'wilayahTargetMill', value: row.wilayahTargetMill },
                      { key: 'profilLeadsKapasitas', value: row.profilLeadsKapasitas },
                      { key: 'statusSuplaiKompetitor', value: row.statusSuplaiKompetitor },
                      { key: 'kelayakanLogistikDO', value: row.kelayakanLogistikDO },
                      { key: 'highPotentialAnalisisDO', value: row.highPotentialAnalisisDO, highlight: true },
                      { key: 'catatanDataHygiene', value: row.catatanDataHygiene },
                    ];

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors align-top">
                        <td className="py-3.5 px-2.5 border-r border-slate-200 align-top break-words">
                          <div className="font-semibold text-slate-900 text-xs sm:text-[13px]">
                            {row.pic}
                          </div>
                          {weekBadge && (
                            <div className="mt-1 text-[11px] text-slate-500 font-medium">{weekBadge}</div>
                          )}
                          {!editable && (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedDetail({
                                  title: row.pic,
                                  subtitle: `${weekBadge ? `${weekBadge} · ` : ''}Leads Mapping · ${row.totalLeads} Total Leads`,
                                  fields: [
                                    { label: headers[2], value: row.wilayahTargetMill },
                                    { label: headers[3], value: row.profilLeadsKapasitas },
                                    { label: headers[4], value: row.statusSuplaiKompetitor },
                                    { label: headers[5], value: row.kelayakanLogistikDO },
                                    { label: headers[6], value: row.highPotentialAnalisisDO },
                                    { label: headers[7], value: row.catatanDataHygiene },
                                  ],
                                })
                              }
                              className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#064E3B] hover:underline whitespace-nowrap"
                            >
                              <Maximize2 className="w-3 h-3" />
                              <span>Baca Lengkap</span>
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-2.5 text-right align-top">
                          <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                            {row.totalLeads}
                          </span>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {row.metrics.uniqueLeads} unik
                          </div>
                        </td>
                        {leadFields.map((col) => (
                          <td
                            key={col.key}
                            className={`py-3.5 px-2.5 align-top ${
                              col.highlight ? 'bg-emerald-50/25' : ''
                            }`}
                          >
                            {editable && onUpdateLeadsField ? (
                              <textarea
                                value={col.value}
                                onChange={(e) => onUpdateLeadsField(row.id, col.key, e.target.value)}
                                rows={8}
                                className="w-full p-2 text-[12px] leading-snug text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#064E3B] resize-y"
                              />
                            ) : (
                              <FormattedCell
                                text={col.value}
                                emptyFallback={
                                  col.key === 'catatanDataHygiene' ? 'Tidak ada temuan' : '-'
                                }
                              />
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })
                : engagementRows.map((row) => {
                    const weekBadge = weekLabelsMap?.[row.id];
                    const engFields: {
                      key: EngagementEditableField;
                      value: string;
                      boldFirstLine?: boolean;
                      highlight?: boolean;
                    }[] = [
                      { key: 'wilayah', value: row.wilayah },
                      {
                        key: 'highlightUtamaLeadsMapping',
                        value: row.highlightUtamaLeadsMapping,
                        boldFirstLine: true,
                      },
                      { key: 'potensiBisnisGmv', value: row.potensiBisnisGmv },
                      { key: 'kendalaMills', value: row.kendalaMills, boldFirstLine: true },
                      {
                        key: 'priceUpdateIsuLapangan',
                        value: row.priceUpdateIsuLapangan,
                        boldFirstLine: true,
                        highlight: true,
                      },
                      { key: 'catatanData', value: row.catatanData },
                    ];

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors align-top">
                        <td className="py-3.5 px-2.5 border-r border-slate-200 align-top break-words">
                          <div className="font-semibold text-slate-900 text-xs sm:text-[13px]">
                            {row.createdBy}
                          </div>
                          {weekBadge && (
                            <div className="mt-1 text-[11px] text-slate-500 font-medium">{weekBadge}</div>
                          )}
                          {!editable && (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedDetail({
                                  title: row.createdBy,
                                  subtitle: `${weekBadge ? `${weekBadge} · ` : ''}Engagement · ${row.jumlahEngagement} Aktivitas`,
                                  fields: [
                                    { label: headers[2], value: row.wilayah },
                                    { label: headers[3], value: row.highlightUtamaLeadsMapping, boldFirstLine: true },
                                    { label: headers[4], value: row.potensiBisnisGmv },
                                    { label: headers[5], value: row.kendalaMills, boldFirstLine: true },
                                    { label: headers[6], value: row.priceUpdateIsuLapangan, boldFirstLine: true },
                                    { label: headers[7], value: row.catatanData },
                                  ],
                                })
                              }
                              className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#064E3B] hover:underline whitespace-nowrap"
                            >
                              <Maximize2 className="w-3 h-3" />
                              <span>Baca Lengkap</span>
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-2.5 text-right align-top">
                          <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                            {row.jumlahEngagement}
                          </span>
                        </td>
                        {engFields.map((col) => (
                          <td
                            key={col.key}
                            className={`py-3.5 px-2.5 align-top ${
                              col.highlight ? 'bg-emerald-50/25' : ''
                            }`}
                          >
                            {editable && onUpdateEngagementField ? (
                              <textarea
                                value={col.value}
                                onChange={(e) => onUpdateEngagementField(row.id, col.key, e.target.value)}
                                rows={8}
                                placeholder={col.key === 'catatanData' ? 'Opsional (kosongkan jika tidak ada yang urgent)' : ''}
                                className="w-full p-2 text-[12px] leading-snug text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#064E3B] resize-y"
                              />
                            ) : (
                              <FormattedCell
                                text={col.value}
                                boldFirstLine={col.boldFirstLine}
                                emptyFallback={col.key === 'catatanData' ? '—' : '-'}
                              />
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Baca Lengkap Modal Reader for Long Narratives */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedDetail.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{selectedDetail.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Tutup baca lengkap"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 divide-y divide-slate-100">
              {selectedDetail.fields.map((field, index) => (
                <div key={field.label} className={index > 0 ? 'pt-5' : ''}>
                  <h4 className="text-xs font-semibold text-[#064E3B] mb-2">{field.label}</h4>
                  <FormattedCell
                    text={field.value}
                    boldFirstLine={field.boldFirstLine}
                    emptyFallback="Tidak ada catatan"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
