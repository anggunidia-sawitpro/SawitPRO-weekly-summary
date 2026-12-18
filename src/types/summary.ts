export type ReportMode = 'leads_mapping' | 'engagement';
export type AnalysisEngine = 'rule_based' | 'hybrid_gemini';

export interface LeadsMappingSummaryRow {
  id: string;
  pic: string;
  totalLeads: number;
  wilayahTargetMill: string;
  profilLeadsKapasitas: string;
  statusSuplaiKompetitor: string;
  kelayakanLogistikDO: string;
  catatanDataHygiene: string;
  highPotentialAnalisisDO: string;
  metrics: {
    totalLeads: number;
    uniqueLeads: number;
    repetitiveCount: number;
    repetitiveNames: string[];
    totalCapacityTon: number;
    highPotentialCount: number;
    regions: string[];
    mills: string[];
    leadNames: string[];
  };
}

export interface EngagementSummaryRow {
  id: string;
  createdBy: string;
  jumlahEngagement: number;
  wilayah: string;
  highlightUtamaLeadsMapping: string;
  potensiBisnisGmv: string;
  kendalaMills: string;
  priceUpdateIsuLapangan: string;
  catatanData: string;
  metrics: {
    jumlahEngagement: number;
    setujuCount: number;
    pikirPikirCount: number;
    tidakSetujuCount: number;
    lostCapacityTon: number;
    totalGmvIdr: number;
    opportunityCount: number;
    regions: string[];
    suppliers: string[];
    mills: string[];
  };
}

export interface WeeklyReport {
  id: string;
  weekLabel: string;
  dateRange?: string;
  mode: ReportMode;
  engine: AnalysisEngine;
  createdAt: string;
  updatedAt: string;
  sourceRowCount: number;
  leadsRows?: LeadsMappingSummaryRow[];
  engagementRows?: EngagementSummaryRow[];
}

export interface ParsedTsvResult {
  headers: string[];
  rows: Record<string, string>[];
  rawRowCount: number;
  multilineCellCount: number;
}
