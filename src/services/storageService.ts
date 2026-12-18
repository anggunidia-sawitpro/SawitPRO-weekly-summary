import { SEED_WEEKLY_REPORTS } from '../data/seedReports';
import type { WeeklyReport } from '../types/summary';

const REPORTS_STORAGE_KEY = 'sawitpro_weekly_reports_v2';

export function loadLocalReports(): WeeklyReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(SEED_WEEKLY_REPORTS));
      return SEED_WEEKLY_REPORTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(SEED_WEEKLY_REPORTS));
      return SEED_WEEKLY_REPORTS;
    }
    return parsed as WeeklyReport[];
  } catch {
    return SEED_WEEKLY_REPORTS;
  }
}

export function saveLocalReports(reports: WeeklyReport[]): void {
  try {
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertReportLocal(newReport: WeeklyReport): WeeklyReport[] {
  const current = loadLocalReports();
  const existingIdx = current.findIndex(
    (r) =>
      r.id === newReport.id ||
      (r.weekLabel.toLowerCase() === newReport.weekLabel.toLowerCase() && r.mode === newReport.mode)
  );

  let updated: WeeklyReport[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = newReport;
  } else {
    updated = [newReport, ...current];
  }

  saveLocalReports(updated);
  return updated;
}

export function resetSeedReports(): WeeklyReport[] {
  saveLocalReports(SEED_WEEKLY_REPORTS);
  return SEED_WEEKLY_REPORTS;
}
