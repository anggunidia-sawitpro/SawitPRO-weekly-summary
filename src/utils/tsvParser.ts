import type { ParsedTsvResult } from '../types/summary';

/**
 * RFC-4180 compliant TSV parser supporting multiline quoted cells ("...\n...")
 * and escaped double-quotes (""). Essential for direct copy-paste from Google Sheets.
 */
export function parseMultilineTSV(rawInput: string): ParsedTsvResult {
  const cleaned = rawInput.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!cleaned.trim()) {
    return { headers: [], rows: [], rawRowCount: 0, multilineCellCount: 0 };
  }

  const matrix: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;
  let multilineCellCount = 0;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') {
          multilineCellCount++;
        }
        currentCell += ch;
      }
    } else {
      if (ch === '"' && currentCell.length === 0) {
        inQuotes = true;
      } else if (ch === '\t') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell !== '')) {
          matrix.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell !== '')) {
      matrix.push(currentRow);
    }
  }

  if (matrix.length === 0) {
    return { headers: [], rows: [], rawRowCount: 0, multilineCellCount: 0 };
  }

  const rawHeaders = matrix[0].map((h, idx) => (h.trim() ? h.trim() : `Column_${idx + 1}`));
  const dataRows: Record<string, string>[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rowArr = matrix[r];
    if (!rowArr.some((val) => val.trim() !== '')) continue;

    // Skip accidental pasted summary header row if user pastes both raw & summary together
    const firstCell = (rowArr[0] ?? '').trim();
    if (firstCell === 'Created By' && (rowArr[1] ?? '').trim() === 'Jumlah Engagement') {
      break;
    }

    const record: Record<string, string> = {};
    for (let c = 0; c < rawHeaders.length; c++) {
      record[rawHeaders[c]] = (rowArr[c] ?? '').trim();
    }
    dataRows.push(record);
  }

  return {
    headers: rawHeaders,
    rows: dataRows,
    rawRowCount: dataRows.length,
    multilineCellCount,
  };
}

/**
 * Helper to look up a cell value across flexible column aliases (case-insensitive).
 */
export function getField(row: Record<string, string>, aliases: string[]): string {
  const keys = Object.keys(row);
  for (const alias of aliases) {
    const normAlias = alias.toLowerCase().trim();
    const exact = keys.find((k) => k.toLowerCase().trim() === normAlias);
    if (exact && row[exact] !== undefined && row[exact] !== '') {
      return row[exact];
    }
  }
  for (const alias of aliases) {
    const normAlias = alias.toLowerCase().trim();
    const partial = keys.find((k) => k.toLowerCase().includes(normAlias));
    if (partial && row[partial] !== undefined && row[partial] !== '') {
      return row[partial];
    }
  }
  return '';
}

export function parseIndonesianNumber(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw
    .replace(/rp\.?/gi, '')
    .replace(/idr/gi, '')
    .replace(/\/kg/gi, '')
    .replace(/ton(\/bln|\/bulan)?/gi, '')
    .replace(/ha/gi, '')
    .replace(/km/gi, '')
    .trim();

  const match = cleaned.match(/-?[\d.,]+/);
  if (!match) return 0;
  let numStr = match[0];

  if (numStr.includes('.') && numStr.includes(',')) {
    // Decide based on which separator comes last
    if (numStr.lastIndexOf(',') > numStr.lastIndexOf('.')) {
      numStr = numStr.replace(/\./g, '').replace(',', '.');
    } else {
      numStr = numStr.replace(/,/g, '');
    }
  } else if (numStr.includes('.')) {
    const parts = numStr.split('.');
    if (parts[parts.length - 1].length === 3 && parts.length >= 2) {
      numStr = numStr.replace(/\./g, '');
    }
  } else if (numStr.includes(',')) {
    const parts = numStr.split(',');
    if (parts[parts.length - 1].length === 3 && parts.length >= 2) {
      numStr = numStr.replace(/,/g, '');
    } else {
      numStr = numStr.replace(',', '.');
    }
  }

  const parsed = Number(numStr);
  return Number.isFinite(parsed) ? parsed : 0;
}
