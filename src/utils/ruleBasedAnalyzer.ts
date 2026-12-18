import type {
  EngagementSummaryRow,
  LeadsMappingSummaryRow,
  ParsedTsvResult,
} from '../types/summary';
import { getField, parseIndonesianNumber } from './tsvParser';

export function formatTon(val: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(val);
}

export function formatIDR(val: number): string {
  return 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(val);
}

function cleanUnique(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed || trimmed === '-' || trimmed.toLowerCase() === 'n/a') continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

function isInvalidPhone(phone: string): boolean {
  if (!phone) return false;
  const upper = phone.toUpperCase();
  if (upper.includes('#ERROR!') || upper.includes('#N/A') || upper.includes('#REF!')) return true;
  if (phone.includes(',')) return true;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 0) return false;
  const normalized = digits.startsWith('0')
    ? digits
    : digits.startsWith('62')
    ? '0' + digits.slice(2)
    : '0' + digits;
  return normalized.length < 10 || normalized.length > 14 || /000000$/.test(digits);
}

function isZeroCoord(coord: string): boolean {
  if (!coord) return false;
  const trimmed = coord.trim();
  return trimmed === '0' || trimmed === '0,0' || trimmed === '0.0' || trimmed === '0, 0';
}

function extractKabupatenProvinsi(rawLoc: string): string {
  if (!rawLoc) return '';
  const parts = rawLoc
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && !/^indonesia$/i.test(p));

  if (parts.length >= 2) {
    return `${parts[parts.length - 2]}, ${parts[parts.length - 1]}`;
  }
  return parts[0] || '';
}

function normalizeIndonesianProse(raw: string): string {
  return raw
    .replace(/\bsupplai\b/gi, 'suplai')
    .replace(/\bdi karenakan\b/gi, 'karena')
    .replace(/\bdikarenakan\b/gi, 'karena')
    .replace(/\bdi notariskan\b/gi, 'dinotariskan')
    .replace(/\bdi stop\b/gi, 'distop')
    .replace(/\bdi survei\b/gi, 'disurvei')
    .replace(/\bdi serahkan\b/gi, 'diserahkan')
    .replace(/\bdi tercapai\b/gi, 'tercapai')
    .replace(/\bgak\b/gi, 'tidak')
    .replace(/\bbahwasanya\b/gi, 'bahwa')
    .replace(/\bnantik\s*nya\b/gi, 'nantinya')
    .replace(/\bnantik\b/gi, 'nanti')
    .replace(/\bvocer\b/gi, 'voucher')
    .replace(/\bterget\b/gi, 'target')
    .replace(/\btreak\b/gi, 'trek')
    .replace(/\bOnbordkan\b/gi, 'Onboarding')
    .replace(/\bNonPartner\b/gi, 'non-partner')
    .replace(/\bke\s*pabrik\b/gi, 'ke pabrik')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanFieldAppFindings(raw: string): string {
  if (!raw) return '';
  let text = raw.replace(/\r/g, '').trim();

  text = text.replace(
    /^(?:Tertarik|Pikir-pikir|Tidak Tertarik|Menolak)?\s*·\s*Tujuan:[^·\n]+·\s*Ditemui:[^·\n]+(?:·\s*Produk:[^·\n]+)?\s*·\s*/i,
    ''
  );
  text = text.replace(/·\s*Diisi belakangan:[\s\S]*$/i, '');
  text = text.replace(/·\s*Harga TBS non-mitra:[\s\S]*$/i, '');
  text = text.replace(/·\s*Field App ID:[\s\S]*$/i, '');
  text = text.replace(/^Topik:\s*[^·\n]+·\s*/i, '');
  text = text.replace(/^(?:Incremental|Loyalty)\s*:\s*/i, '');

  return normalizeIndonesianProse(text);
}

function splitIntoClauses(text: string): string[] {
  if (!text) return [];
  const rawLines = text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z-])|(?:\s+-\s+)/))
    .map((s) => s.replace(/^[-•]\s*/, '').trim())
    .filter((s) => s.length > 3);
  return rawLines;
}

function cleanClauseText(clause: string): string {
  return clause
    .replace(/^(?:saat komunikasi\s+|menginformasikan ke\s+|menyampaikan\s+)/i, '')
    .trim();
}

function extractSupplierName(row: Record<string, string>): {
  name: string;
  hasDuplicateName: boolean;
  extractedPhone: string;
} {
  const agentName = getField(row, ['Agent Name', 'Supplier Name', 'Nama Supplier', 'Nama Agen']);
  const namaTableLeads = getField(row, ['Nama di Table Leads', 'Leads Profile']);
  const leadsCol = getField(row, ['Leads']);

  let rawName = agentName || namaTableLeads || '';
  let extractedPhone = '';

  if (leadsCol) {
    const dashMatch = leadsCol.match(/^([\d\s+,-]+)\s*-\s*(.+)$/);
    if (dashMatch) {
      extractedPhone = dashMatch[1].trim();
      if (!rawName) rawName = dashMatch[2].trim();
    } else if (!rawName) {
      rawName = leadsCol;
    }
  }

  let hasDuplicateName = false;
  if (rawName.includes(',')) {
    const parts = rawName
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 1 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
      hasDuplicateName = true;
    }
    rawName = parts[0] || rawName;
  }

  const formatted = rawName
    ? rawName
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Supplier';

  return {
    name: formatted,
    hasDuplicateName,
    extractedPhone,
  };
}

function extractMillCodes(text: string): string[] {
  const mills: string[] = [];
  const codeRegex = /\b(FAA|SKA|BMK|KCN|SMM|IJM|SBR|BNI|MKA|BST)\b/g;
  let m: RegExpExecArray | null;
  while ((m = codeRegex.exec(text)) !== null) {
    mills.push(m[1]);
  }
  const namedRegex =
    /\b(?:pabrik|PKS|Mill)\s+(?:NonPartner\s+|non-partner\s+)?([A-Z][A-Za-z0-9\s()]{2,28}?)(?=\s+(?:dengan|harga|rp|mengalami|tidak|wajib|di|karena|,|\.|$))/gi;
  while ((m = namedRegex.exec(text)) !== null) {
    const candidate = m[1].trim();
    if (
      candidate &&
      candidate.length > 2 &&
      !/^(lain|ini|tersebut|tetapi|sekarang|mengalami)$/i.test(candidate)
    ) {
      mills.push(candidate);
    }
  }
  return cleanUnique(mills);
}

export function analyzeLeadsMappingRuleBased(
  parsed: ParsedTsvResult,
  weekLabel: string
): LeadsMappingSummaryRow[] {
  const groups = new Map<string, Record<string, string>[]>();

  for (const row of parsed.rows) {
    const pic =
      getField(row, ['PIC', 'Nama PIC', 'Assigned PIC', 'Created By', 'EM']) || 'Unassigned';
    if (!groups.has(pic)) groups.set(pic, []);
    groups.get(pic)!.push(row);
  }

  const results: LeadsMappingSummaryRow[] = [];
  let idx = 0;

  for (const [pic, rows] of groups.entries()) {
    idx++;
    const totalLeads = rows.length;

    const provinces: string[] = [];
    const kabupatens: string[] = [];
    const targetMills: string[] = [];

    let totalCapacityTon = 0;
    const leadNamesRaw: string[] = [];
    const leadNameCounts = new Map<string, number>();

    interface LeadDetail {
      name: string;
      userType: string;
      lahanHa: number;
      kapasitasTon: number;
      jarakKm: number;
      statusSuplai: string;
      kompetitor: string;
      progresDO: string;
      hambatan: string;
      isRepetitive: boolean;
      notes: string;
    }

    const details: LeadDetail[] = [];
    const sudahSuplai: string[] = [];
    const sebagianSuplai: string[] = [];
    const belumSuplai: string[] = [];
    const distances: number[] = [];
    const doProgressItems: string[] = [];
    const obstacles: string[] = [];

    const repetitiveNames: string[] = [];
    const phoneErrors: string[] = [];
    const zeroCoords: string[] = [];
    const missingFieldsSummary: string[] = [];

    for (const row of rows) {
      const leadName =
        getField(row, [
          'Nama Leads',
          'Nama Supplier',
          'Nama',
          'Lead Name',
          'Supplier Name',
          'Nama Agen',
        ]) || 'Unnamed Lead';

      const statusFlag = getField(row, ['Status', 'Flag', 'Keterangan', 'Remarks', 'Notes', 'Catatan']);
      const allRowText = Object.values(row).join(' ');
      const isRepetitive =
        allRowText.includes('🚫') || /\brepetitive\b/i.test(allRowText) || /\bduplikat\b/i.test(allRowText);

      const cleanName = leadName.replace(/🚫\s*repetitive/gi, '').trim() || leadName;
      leadNamesRaw.push(cleanName);
      leadNameCounts.set(cleanName.toLowerCase(), (leadNameCounts.get(cleanName.toLowerCase()) || 0) + 1);

      if (isRepetitive) {
        repetitiveNames.push(cleanName);
      }

      const prov = getField(row, ['Provinsi', 'Province']);
      const kab = getField(row, ['Kabupaten', 'Kota/Kabupaten', 'Kab', 'Regency', 'Wilayah', 'Location']);
      const targetMill = getField(row, [
        'Partner Mill Terdekat',
        'Target Mill',
        'Partner Mill',
        'Mill Tujuan',
        'PKS Tujuan',
      ]);

      if (prov) provinces.push(prov);
      if (kab) kabupatens.push(kab);
      if (targetMill) targetMills.push(targetMill);

      const userType = getField(row, ['User Type', 'Tipe User', 'Tipe', 'Kategori', 'Jenis Supplier']) || 'Agen/Supplier';
      const lahanRaw = getField(row, ['Luas Lahan', 'Luas (Ha)', 'Luas Lahan (Ha)', 'Lahan']);
      const lahanHa = parseIndonesianNumber(lahanRaw);

      const capRaw = getField(row, [
        'Potensi Kapasitas',
        'Kapasitas',
        'Kapasitas (Ton/Bln)',
        'Kapasitas Ton/Bulan',
        'Estimasi Tonase',
        'Volume',
      ]);
      const kapasitasTon = parseIndonesianNumber(capRaw);
      totalCapacityTon += kapasitasTon;

      const statusSuplai =
        getField(row, ['Status Suplai', 'Suplai ke SawitPRO', 'Persentase Suplai', 'Suplai']) || '';
      const kompetitor = getField(row, [
        'Pabrik Kompetitor',
        'Kompetitor',
        'Tujuan Suplai Saat Ini',
        'PKS Saat Ini',
        'Mill Eksisting',
      ]);

      const normSuplai = statusSuplai.toLowerCase();
      const compText = kompetitor ? ` (Tujuan: ${kompetitor})` : '';
      if (normSuplai.includes('sudah') && !normSuplai.includes('belum') && !normSuplai.includes('sebagian')) {
        sudahSuplai.push(`${cleanName}${compText}`);
      } else if (normSuplai.includes('sebagian') || /\b[1-9]\d?\s*%/.test(normSuplai)) {
        const pctMatch = statusSuplai.match(/\d+\s*%/);
        const pctLabel = pctMatch ? ` [${pctMatch[0]}]` : '';
        sebagianSuplai.push(`${cleanName}${pctLabel}${compText}`);
      } else {
        belumSuplai.push(`${cleanName} [0%]${compText}`);
      }

      const jarakRaw = getField(row, ['Jarak ke Mill', 'Jarak (km)', 'Jarak', 'Distance']);
      const jarakKm = parseIndonesianNumber(jarakRaw);
      if (jarakKm > 0) distances.push(jarakKm);

      const progresDO = getField(row, ['Progres DO', 'Status DO', 'Progres', 'Follow Up', 'Tahap']);
      if (progresDO) {
        doProgressItems.push(`${cleanName}: ${progresDO}`);
      }

      const hambatan = getField(row, ['Hambatan', 'Kendala', 'Issue', 'Blocker', 'Catatan Lapangan', 'Notes', 'Catatan']);
      if (hambatan) {
        obstacles.push(`${cleanName}: ${hambatan}`);
      }

      const phone = getField(row, ['No HP', 'Nomor HP', 'Kontak', 'Telepon', 'Phone', 'WhatsApp', 'No. HP']);
      if (!phone) {
        missingFieldsSummary.push(`${cleanName} (No HP kosong)`);
      } else if (isInvalidPhone(phone)) {
        phoneErrors.push(`${cleanName} (${phone})`);
      }

      const coord = getField(row, ['Koordinat', 'Coordinate', 'Lat/Long', 'Lokasi GPS']);
      if (isZeroCoord(coord)) {
        zeroCoords.push(cleanName);
      }

      if (!kapasitasTon && !capRaw) {
        missingFieldsSummary.push(`${cleanName} (kapasitas kosong)`);
      }
      if (!targetMill) {
        missingFieldsSummary.push(`${cleanName} (Partner Mill kosong)`);
      }

      details.push({
        name: cleanName,
        userType,
        lahanHa,
        kapasitasTon,
        jarakKm,
        statusSuplai: statusSuplai || 'Belum Suplai (0%)',
        kompetitor,
        progresDO,
        hambatan,
        isRepetitive,
        notes: statusFlag,
      });
    }

    const uniqueRegions = cleanUnique([...kabupatens, ...provinces]);
    const uniqueMills = cleanUnique(targetMills);

    const col3WilayahTargetMill = [
      `Wilayah: ${uniqueRegions.length > 0 ? uniqueRegions.join(', ') : 'Belum tercatat'}`,
      `Target Mill: ${uniqueMills.length > 0 ? uniqueMills.join(', ') : 'Belum ditentukan'}`,
    ].join('\n');

    const duplicateNamesInGroup = Array.from(leadNameCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([name, count]) => `${name} (${count}x)`);

    const leadProfileLines = details.map((d) => {
      const count = leadNameCounts.get(d.name.toLowerCase()) || 1;
      const dupTag = d.isRepetitive
        ? ' [🚫repetitive]'
        : count > 1
        ? ` [tercatat ${count}x]`
        : '';
      const lahanPart = d.lahanHa > 0 ? `, Lahan ${formatTon(d.lahanHa)} Ha` : '';
      const capPart = d.kapasitasTon > 0 ? `${formatTon(d.kapasitasTon)} ton/bln` : 'Kapasitas N/A';
      return `• ${d.name} (${d.userType}${lahanPart}) — ${capPart}${dupTag}`;
    });

    const col4ProfilLeads = [
      `Total Potensi Kapasitas: ${formatTon(totalCapacityTon)} ton/bln`,
      ...leadProfileLines,
    ].join('\n');

    const col5StatusSuplai = [
      `• Sudah Suplai (${sudahSuplai.length}): ${sudahSuplai.length > 0 ? sudahSuplai.join('; ') : 'Tidak ada'}`,
      `• Sebagian Suplai (${sebagianSuplai.length}): ${sebagianSuplai.length > 0 ? sebagianSuplai.join('; ') : 'Tidak ada'}`,
      `• Belum Suplai 0% (${belumSuplai.length}): ${belumSuplai.length > 0 ? belumSuplai.join('; ') : 'Tidak ada'}`,
    ].join('\n');

    const minKm = distances.length > 0 ? Math.min(...distances) : 0;
    const maxKm = distances.length > 0 ? Math.max(...distances) : 0;
    const jarakSummary =
      distances.length > 0
        ? minKm === maxKm
          ? `${formatTon(minKm)} km ke Partner Mill`
          : `${formatTon(minKm)}–${formatTon(maxKm)} km ke Partner Mill`
        : 'Data jarak belum lengkap';

    const col6KelayakanLogistik = [
      `Rentang Jarak: ${jarakSummary}`,
      `Progres DO/Sampel: ${doProgressItems.length > 0 ? doProgressItems.join(' | ') : 'Belum ada update progres survei/sampel OER'}`,
      `Hambatan Lapangan: ${obstacles.length > 0 ? obstacles.join(' | ') : 'Tidak ada kendala antrian/sortasi/ikatan hutang tercatat'}`,
    ].join('\n');

    const uniqueRepetitiveNames = cleanUnique(repetitiveNames);
    const col7Hygiene = [
      `• Leads Repetitive (🚫repetitive): ${repetitiveNames.length} leads${uniqueRepetitiveNames.length > 0 ? ` (${uniqueRepetitiveNames.join(', ')})` : ''}`,
      ...(duplicateNamesInGroup.length > 0
        ? [`• Duplikat Nama di Sheet: ${duplicateNamesInGroup.join(', ')}`]
        : []),
      `• Kontak #ERROR!/Kurang Digit: ${phoneErrors.length > 0 ? phoneErrors.join(', ') : 'Valid semua'}`,
      `• Koordinat 0: ${zeroCoords.length > 0 ? zeroCoords.join(', ') : 'Tidak ada'}`,
      `• Kolom Kosong: ${missingFieldsSummary.length > 0 ? missingFieldsSummary.join('; ') : 'Lengkap'}`,
    ].join('\n');

    const scored = [...details]
      .filter((d) => !d.isRepetitive)
      .sort((a, b) => {
        const scoreA = a.kapasitasTon - (a.jarakKm > 0 ? a.jarakKm * 3 : 20);
        const scoreB = b.kapasitasTon - (b.jarakKm > 0 ? b.jarakKm * 3 : 20);
        return scoreB - scoreA;
      });

    const topLeads = (scored.length > 0 ? scored : details).slice(0, 3);
    let highPotentialCount = 0;

    const col8Lines = topLeads.map((lead, rank) => {
      let tier = 'Potensial';
      if (lead.kapasitasTon >= 400 || (rank === 0 && lead.kapasitasTon >= 250)) {
        tier = 'Prioritas Utama (Hot Lead)';
        highPotentialCount++;
      } else if (lead.kapasitasTon >= 180 || rank === 0) {
        tier = 'High Potential';
        highPotentialCount++;
      }
      const distText = lead.jarakKm > 0 ? `jarak ${formatTon(lead.jarakKm)} km` : 'jarak masih diverifikasi';
      const compNote = lead.kompetitor ? ` saat ini suplai ke ${lead.kompetitor}` : '';
      const nextAction = lead.progresDO
        ? `Tindak lanjut: lanjutkan ${lead.progresDO}.`
        : 'Tindak lanjut: jadwalkan survei lokasi, ambil sampel OER, & ajukan New DO.';
      return `• ${lead.name} [${tier}] — Kapasitas ${formatTon(lead.kapasitasTon)} ton/bln, ${distText}${compNote}. ${nextAction}`;
    });

    const uniqueLeadsCount = Math.max(0, totalLeads - repetitiveNames.length);

    results.push({
      id: `${weekLabel.toLowerCase().replace(/\s+/g, '-')}-leads-${idx}`,
      pic,
      totalLeads,
      wilayahTargetMill: col3WilayahTargetMill,
      profilLeadsKapasitas: col4ProfilLeads,
      statusSuplaiKompetitor: col5StatusSuplai,
      kelayakanLogistikDO: col6KelayakanLogistik,
      catatanDataHygiene: col7Hygiene,
      highPotentialAnalisisDO:
        col8Lines.length > 0 ? col8Lines.join('\n') : 'Belum ada prospek prioritas.',
      metrics: {
        totalLeads,
        uniqueLeads: uniqueLeadsCount,
        repetitiveCount: repetitiveNames.length,
        repetitiveNames: uniqueRepetitiveNames,
        totalCapacityTon,
        highPotentialCount,
        regions: uniqueRegions,
        mills: uniqueMills,
        leadNames: cleanUnique(leadNamesRaw),
      },
    });
  }

  return results;
}

export interface CompactEngagementFact {
  supplier: string;
  mill: string;
  price: string;
  location: string;
  engagementType: string;
  findings: string;
  competitorInsight: string;
  solusiGmv: string;
  alasanFfb: string;
  orderIdr: number;
  assigneeLeads: string;
  phoneIssue: string;
  hasDuplicateName: boolean;
}

export function extractEngagementFactsByPic(
  parsed: ParsedTsvResult
): Map<string, CompactEngagementFact[]> {
  const map = new Map<string, CompactEngagementFact[]>();
  for (const row of parsed.rows) {
    const createdBy =
      getField(row, ['Created By', 'Assigned EM Supplier', 'PIC', 'Nama PIC', 'Created_By']) ||
      'Unassigned';
    if (!map.has(createdBy)) map.set(createdBy, []);

    const { name: supplier, hasDuplicateName, extractedPhone } = extractSupplierName(row);
    const rawFindings = getField(row, ['Findings', 'Temuan', 'Catatan', 'Summary', 'Notes', 'Hasil']);
    const findings = cleanFieldAppFindings(rawFindings);
    const competitorInsight = normalizeIndonesianProse(getField(row, ['Competitor Insights']));
    const solusiGmv = normalizeIndonesianProse(getField(row, ['Solusi poin GMV']));
    const alasanFfb = normalizeIndonesianProse(getField(row, ['Alasan pembahasan FFB']));
    const millExplicit = getField(row, ['Mill', 'Partner Mill', 'Target Mill', 'Kode Pabrik', 'PKS']);
    const detectedMills = extractMillCodes(`${millExplicit} ${findings} ${competitorInsight} ${alasanFfb}`);
    const mill = millExplicit || detectedMills[0] || '';
    const hargaVal = parseIndonesianNumber(
      getField(row, ['Harga Supplier Hari Ini', 'Harga Hari Ini', 'Harga TBS', 'Harga'])
    );
    const price = hargaVal > 0 ? formatIDR(hargaVal) : '';
    const location = extractKabupatenProvinsi(
      getField(row, ['Location', 'Wilayah', 'Kabupaten', 'Provinsi', 'Area'])
    );
    const engagementType = getField(row, ['Engagement Type', 'Activity Type', 'Jenis Aktivitas']);
    const orderIdr = parseIndonesianNumber(
      getField(row, ['Jumlah Order in IDR', 'Order IDR', 'GMV', 'Total Order'])
    );
    const assigneeLeads = getField(row, ['Assignee di Table Leads', 'Assignee EM']);
    const phoneRaw =
      getField(row, ['No HP di Table Leads', 'Agent Phone', 'No HP', 'Nomor HP', 'Phone']) ||
      extractedPhone;
    const phoneIssue = phoneRaw && isInvalidPhone(phoneRaw) ? phoneRaw : '';

    map.get(createdBy)!.push({
      supplier,
      mill,
      price,
      location,
      engagementType,
      findings,
      competitorInsight,
      solusiGmv,
      alasanFfb,
      orderIdr,
      assigneeLeads,
      phoneIssue,
      hasDuplicateName,
    });
  }
  return map;
}

export function analyzeEngagementRuleBased(
  parsed: ParsedTsvResult,
  weekLabel: string
): EngagementSummaryRow[] {
  const groups = new Map<string, Record<string, string>[]>();

  for (const row of parsed.rows) {
    const createdBy =
      getField(row, ['Created By', 'Assigned EM Supplier', 'PIC', 'Nama PIC', 'Created_By']) ||
      'Unassigned';
    if (!groups.has(createdBy)) groups.set(createdBy, []);
    groups.get(createdBy)!.push(row);
  }

  const results: EngagementSummaryRow[] = [];
  let idx = 0;

  for (const [createdBy, rows] of groups.entries()) {
    idx++;
    const jumlahEngagement = rows.length;

    const cleanLocations: string[] = [];
    const millsMentioned: string[] = [];
    const suppliersMentioned: string[] = [];

    const highlightBullets: string[] = [];
    const gmvBullets: string[] = [];
    const loyaltyBullets: string[] = [];

    // Group mill/price obstacles cleanly so multiple suppliers at same mill don't create bloat
    const millPriceLossSuppliers = new Map<string, { names: string[]; compNote: string }>();
    const otherKendalaBullets: string[] = [];
    const millPrices = new Map<string, Set<number>>();

    let totalGmvIdr = 0;
    let opportunityCount = 0;
    let setujuCount = 0;
    let pikirPikirCount = 0;
    let tidakSetujuCount = 0;
    let lostCapacityTon = 0;

    const supplierVisits = new Map<string, number>();
    const duplicateRecords: string[] = [];
    const phoneIssues: string[] = [];
    const escalations: string[] = [];
    const crossPicAssignees = new Set<string>();

    for (const row of rows) {
      const { name: supplierName, hasDuplicateName, extractedPhone } = extractSupplierName(row);
      suppliersMentioned.push(supplierName);
      supplierVisits.set(
        supplierName.toLowerCase(),
        (supplierVisits.get(supplierName.toLowerCase()) || 0) + 1
      );

      const cleanLoc = extractKabupatenProvinsi(
        getField(row, ['Location', 'Wilayah', 'Kabupaten', 'Provinsi', 'Area'])
      );
      if (cleanLoc) cleanLocations.push(cleanLoc);

      const findings = cleanFieldAppFindings(
        getField(row, ['Findings', 'Temuan', 'Catatan', 'Summary', 'Notes', 'Hasil'])
      );
      const competitorInsight = normalizeIndonesianProse(getField(row, ['Competitor Insights']));
      const alasanFFB = normalizeIndonesianProse(getField(row, ['Alasan pembahasan FFB']));
      const solusiGMV = normalizeIndonesianProse(getField(row, ['Solusi poin GMV']));
      const potentialGmv = normalizeIndonesianProse(
        getField(row, ['Potential GMV Program', 'Potential GMV', 'Peluang Program'])
      );
      const orderIdr = parseIndonesianNumber(
        getField(row, ['Jumlah Order in IDR', 'Order IDR', 'GMV', 'Total Order'])
      );
      totalGmvIdr += orderIdr;
      const orderAtauLost = getField(row, ['Order Atau Lost', 'Status Order', 'Order/Lost']);

      const hargaVal = parseIndonesianNumber(
        getField(row, ['Harga Supplier Hari Ini', 'Harga Hari Ini', 'Harga TBS', 'Harga'])
      );
      const hargaTag = hargaVal > 0 ? ` (${formatIDR(hargaVal)})` : '';

      const millExplicit = getField(row, ['Mill', 'Partner Mill', 'Target Mill', 'Kode Pabrik', 'PKS']);
      const detectedMills = extractMillCodes(`${millExplicit} ${findings} ${competitorInsight} ${alasanFFB}`);
      detectedMills.forEach((m) => millsMentioned.push(m));
      const primaryMill = millExplicit || detectedMills[0] || '';
      const millTag = primaryMill ? ` - ${primaryMill}` : '';

      if (hargaVal > 0 && primaryMill) {
        if (!millPrices.has(primaryMill)) millPrices.set(primaryMill, new Set());
        millPrices.get(primaryMill)!.add(hargaVal);
      }

      // Response counts (internal metrics)
      const responseStatus = getField(row, [
        'Bagaimana tanggapan supplier?',
        'Status Tanggapan',
        'Tanggapan',
        'Response',
        'Status Respon',
      ]).toLowerCase();
      const capRow = parseIndonesianNumber(
        getField(row, ['Kapasitas Basket', 'Kapasitas', 'Potensi Kapasitas', 'Total Inc FFB (Ton)'])
      );
      if (responseStatus.includes('tidak setuju') || responseStatus.includes('tolak') || responseStatus.includes('lost')) {
        tidakSetujuCount++;
        lostCapacityTon += capRow;
      } else if (responseStatus.includes('setuju') || responseStatus.includes('deal') || responseStatus.includes('closing')) {
        setujuCount++;
      } else if (responseStatus.includes('pikir') || responseStatus.includes('pending')) {
        pikirPikirCount++;
      }

      // Catatan Data anomalies
      if (hasDuplicateName) {
        duplicateRecords.push(supplierName);
      }
      const phoneRaw =
        getField(row, ['No HP di Table Leads', 'Agent Phone', 'No HP', 'Nomor HP', 'Phone']) ||
        extractedPhone;
      if (phoneRaw && isInvalidPhone(phoneRaw)) {
        phoneIssues.push(`${supplierName} (${phoneRaw.includes(',') ? 'format No HP error/tergabung' : phoneRaw})`);
      }
      const assigneeLeads = getField(row, ['Assignee di Table Leads', 'Assignee EM']);
      if (assigneeLeads && assigneeLeads.toLowerCase() !== createdBy.toLowerCase()) {
        assigneeLeads
          .split('@')
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((picName) => crossPicAssignees.add(`@${picName}`));
      }

      // Clause-by-clause routing (prevents dumping identical raw text into multiple columns)
      const clauses = splitIntoClauses(findings);
      const highlightClauses: string[] = [];
      const gmvClauses: string[] = [];
      const kendalaClauses: string[] = [];
      const loyaltyClauses: string[] = [];

      for (const clause of clauses) {
        if (/voucher|timpro|indomaret|hadiah|diskon pupuk|target.*desember.*tercapai|panen emas/i.test(clause)) {
          loyaltyClauses.push(clause);
        } else if (/onboarding|limit|daftarkan protim|replanting|tonase.*100 ton|kebunpro/i.test(clause)) {
          gmvClauses.push(clause);
        } else if (/tidak bersaing|kalah|pajak|konsultasi|hujan|diskusi dengan notaris|ramp|500 ton/i.test(clause)) {
          kendalaClauses.push(clause);
        } else if (/stop|kawasan|survei ulang|buah kawan|surat pernyataan|14 do|padasa|berpindah|tidak suplai/i.test(clause)) {
          highlightClauses.push(clause);
        } else {
          kendalaClauses.push(clause);
        }
      }

      // 1. Highlight Utama
      if (highlightClauses.length > 0) {
        const summaryText = highlightClauses.map((c) => cleanClauseText(c)).join('; ');
        highlightBullets.push(`• ${supplierName}${millTag}${hargaTag}: ${summaryText}.`);
      }

      // 2. Potensi Bisnis & GMV
      if (orderIdr > 0) {
        opportunityCount++;
        gmvBullets.push(
          `• ${supplierName}${millTag}: Closing ${formatIDR(orderIdr)} (${orderAtauLost || 'Order'}).`
        );
      } else if (solusiGMV || potentialGmv || gmvClauses.length > 0) {
        opportunityCount++;
        const gmvText = [solusiGMV, potentialGmv, ...gmvClauses]
          .filter(Boolean)
          .map((c) => cleanClauseText(c))
          .join('; ');
        gmvBullets.push(`• ${supplierName}${millTag}${hargaTag}: ${gmvText}.`);
      }

      // 3. Kendala di Mills (group price competition by mill!)
      const isCompetitorPriceRow =
        /tidak bersaing|kalah/i.test(`${findings} ${alasanFFB}`) || Boolean(competitorInsight);
      if (isCompetitorPriceRow && primaryMill) {
        const key = primaryMill;
        if (!millPriceLossSuppliers.has(key)) {
          millPriceLossSuppliers.set(key, {
            names: [],
            compNote: competitorInsight || '',
          });
        }
        const entry = millPriceLossSuppliers.get(key)!;
        entry.names.push(supplierName);
        if (!entry.compNote && competitorInsight) entry.compNote = competitorInsight;
      } else if (kendalaClauses.length > 0 || alasanFFB) {
        const kendalaText = [alasanFFB, ...kendalaClauses]
          .filter(Boolean)
          .map((c) => cleanClauseText(c))
          .join('; ');
        if (kendalaText) {
          otherKendalaBullets.push(`• ${supplierName}${millTag}: ${kendalaText}.`);
        }
      }

      // 4. Loyalty & App
      if (loyaltyClauses.length > 0) {
        loyaltyBullets.push(
          `• ${supplierName}: ${loyaltyClauses.map((c) => cleanClauseText(c)).join('; ')}.`
        );
      }

      // Urgent customer escalations
      if (/minta solusi|belum ada info|14 do/i.test(findings)) {
        const shortEsc = clauses.find((c) => /minta solusi|belum ada info|14 do/i.test(c)) || findings;
        escalations.push(`${supplierName}${millTag}: ${cleanClauseText(shortEsc)}`);
      }
    }

    const uniqueRegions = cleanUnique(cleanLocations);
    const uniqueMills = cleanUnique(millsMentioned);
    const uniqueSuppliers = cleanUnique(suppliersMentioned);

    const allText = rows.map((r) => Object.values(r).join(' ')).join(' ');
    const millListStr = uniqueMills.slice(0, 3).join(', ');
    const highlightTheme = /surat pernyataan|bebas.*kawasan|kawasan/i.test(allText)
      ? `Surat Pernyataan Bebas Kawasan Wajib Notaris Turunkan Suplai${millListStr ? ` ${millListStr}` : ''}`
      : `Highlight Aktivitas & Suplai Lapangan${millListStr ? ` (${millListStr})` : ''}`;

    const finalHighlights =
      highlightBullets.length > 0
        ? highlightBullets
        : rows.map((r) => {
            const s = extractSupplierName(r).name;
            const f = cleanClauseText(cleanFieldAppFindings(getField(r, ['Findings', 'Temuan'])));
            return `• ${s}: ${f || 'Follow up rutin.'}`;
          });

    const col4Highlight = [highlightTheme, ...finalHighlights].join('\n');

    const col5PotensiGmv = [
      totalGmvIdr > 0 ? `Total GMV: ${formatIDR(totalGmvIdr)}` : 'Belum Ada GMV',
      ...gmvBullets,
    ].join('\n');

    // Merge grouped mill price competition bullets + other kendala bullets
    const groupedKendalaBullets: string[] = [];
    for (const [mill, info] of millPriceLossSuppliers.entries()) {
      const uniqueNames = cleanUnique(info.names);
      const compSuffix = info.compNote ? ` (${info.compNote})` : '';
      groupedKendalaBullets.push(
        `• ${mill} (${uniqueNames.join(', ')}): suplai turun karena harga ${mill} tidak bersaing dengan non-partner${compSuffix}.`
      );
    }
    const finalKendalaBullets = [...groupedKendalaBullets, ...otherKendalaBullets];

    const kendalaTheme =
      /pajak/i.test(allText) && millPriceLossSuppliers.size > 0
        ? `Harga ${Array.from(millPriceLossSuppliers.keys())[0]} Kalah & Kekhawatiran Pajak`
        : millPriceLossSuppliers.size > 0
        ? `Persaingan Harga Pabrik & Kendala Lapangan`
        : finalKendalaBullets.length > 0
        ? `Kendala Operasional Pabrik & Cuaca Lapangan`
        : `Operasional Pabrik Relatif Kondusif`;

    const col6Kendala = [
      kendalaTheme,
      ...(finalKendalaBullets.length > 0
        ? finalKendalaBullets
        : ['• Tidak ada kendala besar di mills partner maupun non-partner.']),
    ].join('\n');

    const pricePairs: string[] = [];
    for (const [mill, vals] of millPrices.entries()) {
      const sorted = Array.from(vals).sort((a, b) => a - b);
      if (sorted.length === 1) {
        pricePairs.push(`${mill} ${formatIDR(sorted[0])}`);
      } else if (sorted.length > 1) {
        pricePairs.push(`${mill} ${formatIDR(sorted[0])}-${formatIDR(sorted[sorted.length - 1])}`);
      }
    }

    const col7PriceApp = [
      loyaltyBullets.length > 0 ? 'Loyalty & Price' : 'Price Update',
      ...cleanUnique(loyaltyBullets),
      ...(pricePairs.length > 0 ? [`• Harga: ${pricePairs.join(', ')}.`] : []),
    ].join('\n');

    // Concise Catatan Data (only urgent items)
    const catatanParts: string[] = [];
    if (duplicateRecords.length > 0 || phoneIssues.length > 0) {
      const items = [
        ...cleanUnique(duplicateRecords).map((n) => `${n} tercatat ganda`),
        ...cleanUnique(phoneIssues),
      ];
      catatanParts.push(`• Data & No HP: ${items.join('; ')}.`);
    }
    const duplicateVisits = Array.from(supplierVisits.entries())
      .filter(([, count]) => count > 1)
      .map(([name, count]) => `${name} (${count}x)`);
    if (duplicateVisits.length > 0) {
      catatanParts.push(`• Duplikasi kunjungan: ${duplicateVisits.join(', ')}.`);
    }
    if (escalations.length > 0) {
      catatanParts.push(`• Eskalasi manajemen: ${cleanUnique(escalations).join('; ')}.`);
    }
    if (crossPicAssignees.size > 0) {
      catatanParts.push(
        `• Irisan PIC: terdapat kunjungan ke leads milik ${Array.from(crossPicAssignees).join(', ')}.`
      );
    }

    const col8CatatanData = catatanParts.join('\n');

    results.push({
      id: `${weekLabel.toLowerCase().replace(/\s+/g, '-')}-eng-${idx}`,
      createdBy,
      jumlahEngagement,
      wilayah: uniqueRegions.length > 0 ? uniqueRegions.join(' · ') : 'Wilayah belum tercatat',
      highlightUtamaLeadsMapping: col4Highlight,
      potensiBisnisGmv: col5PotensiGmv,
      kendalaMills: col6Kendala,
      priceUpdateIsuLapangan: col7PriceApp,
      catatanData: col8CatatanData,
      metrics: {
        jumlahEngagement,
        setujuCount,
        pikirPikirCount,
        tidakSetujuCount,
        lostCapacityTon,
        totalGmvIdr,
        opportunityCount,
        regions: uniqueRegions,
        suppliers: uniqueSuppliers,
        mills: uniqueMills,
      },
    });
  }

  return results;
}
