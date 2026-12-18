import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '10mb' }));

function compactObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === '' || v === null || v === undefined || v === false || v === 0) continue;
    out[k] = v;
  }
  return out;
}

function parseJsonSafe(rawText: string): Record<string, unknown> {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  let code = 500;
  let apiMessage = rawMessage;
  let apiStatus = '';

  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error) {
      code = Number(parsed.error.code || 500);
      apiMessage = parsed.error.message || rawMessage;
      apiStatus = parsed.error.status || '';
    }
  } catch {
    // rawMessage is not JSON
  }

  const upper = `${apiStatus} ${apiMessage}`.toUpperCase();
  if (upper.includes('API_KEY_INVALID') || upper.includes('PERMISSION_DENIED') || code === 403) {
    return {
      status: 403,
      message:
        'GEMINI_API_KEY tidak valid atau belum memiliki izin. Periksa kembali nilai GEMINI_API_KEY di panel Settings > Secrets AI Studio.',
    };
  }
  if (code === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Kuota permintaan Gemini API sementara penuh (429). Tunggu beberapa detik lalu coba lagi, atau gunakan mode Rule-Based Murni.',
    };
  }
  if (code === 503 || upper.includes('UNAVAILABLE') || upper.includes('HIGH DEMAND')) {
    return {
      status: 503,
      message:
        'Server Gemini AI sedang mengalami lonjakan permintaan sementara (503). Silakan coba lagi sebentar lagi, atau gunakan mode Rule-Based Murni.',
    };
  }
  if (code === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Model Gemini tidak ditemukan: ${apiMessage}`,
    };
  }

  return {
    status: code >= 400 && code < 600 ? code : 500,
    message: `Gagal memproses ringkasan Gemini AI: ${apiMessage}`,
  };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

app.post('/api/summarize', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(400).json({
        error:
          'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets AI Studio. Gunakan Mode Rule-Based Murni atau atur Secrets terlebih dahulu.',
      });
    }

    const { mode, weekLabel, ruleBasedRows, rawFactsByPic } = req.body as {
      mode: 'leads_mapping' | 'engagement';
      weekLabel: string;
      ruleBasedRows: Record<string, unknown>[];
      rawFactsByPic?: Record<string, Record<string, unknown>[]>;
    };

    if (!Array.isArray(ruleBasedRows) || ruleBasedRows.length === 0) {
      return res.status(400).json({ error: 'Data hasil parsing tidak boleh kosong.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const isLeads = mode === 'leads_mapping';
    const systemInstruction = isLeads
      ? `Anda adalah Analis Operasional Eksekutif SawitPRO. Tugas Anda memperhalus narasi ringkasan mingguan (${weekLabel}) untuk 1 PIC pada laporan Leads Mapping.
ATURAN KETAT:
1. JANGAN mengubah angka matematis (totalLeads, kapasitas ton/bln, jumlah repetitive, jarak km). Pertahankan id persis sama.
2. Pertahankan struktur 8 kolom baku:
   - wilayahTargetMill: Daftar Provinsi/Kabupaten & Target Mill rapi.
   - profilLeadsKapasitas: Baris 1 "Total Potensi Kapasitas: X ton/bln", lalu rincian bullet tiap leads beserta tipe, luas Ha, kapasitas, dan catatan duplikat.
   - statusSuplaiKompetitor: Kelompokkan Sudah Suplai, Sebagian Suplai %, Belum Suplai 0% + pabrik kompetitor tujuan.
   - kelayakanLogistikDO: Rentang jarak km, progres survei/sampel OER/New DO, dan hambatan antrian/sortasi/ikatan hutang loading.
   - highPotentialAnalisisDO: (Kolom 4) Pilih 1-3 leads terbaik per PIC dengan label "Prioritas Utama (Hot Lead)", "High Potential", atau "Potensial" beserta alasan & langkah tindak lanjut konkret.
   - catatanDataHygiene: (Kolom 5) Sebutkan jumlah & nama leads 🚫repetitive, kontak #ERROR!/kurang digit, koordinat 0, dan kolom kosong.
3. Gunakan bahasa Indonesia bisnis yang ringkas, padat, tanpa pengulangan kata atau spasi/baris kosong berlebih (pakai newline \\n dan bullet •). Jaga agar setiap field tetap padat dan tidak bertele-tele.`
      : `Anda adalah Analis Operasional Eksekutif SawitPRO. Tugas Anda menyusun ringkasan eksekutif mingguan (${weekLabel}) untuk 1 PIC pada laporan Engagement berdasarkan fakta lapangan.
ATURAN KETAT:
1. JANGAN mengubah id atau angka matematis (jumlahEngagement, GMV IDR).
2. Jangan menyalin-tempel kalimat mentah dengan typo atau mengulang kalimat yang sama di beberapa kolom. Parafrase menjadi kalimat bisnis yang padat, elegan, dan terstruktur.
3. Gabungkan supplier dengan kendala/pabrik sama ke dalam satu bullet ringkas (contoh: "• SKA (Fernando, Lamhot, Syarifah, Rinaldo): incremental turun karena harga kalah dengan non-partner (KCN Rp3.040).").
4. Format wajib per kolom:
   - wilayah: Ringkas hanya Kabupaten, Provinsi (contoh: "Rokan Hulu, Riau").
   - highlightUtamaLeadsMapping: Baris 1 judul tema utama singkat tanpa tanda bintang, diikuti bullet temuan utama per supplier/pabrik secara padat (DO distop/kawasan/buah kawan/pindah pabrik).
   - potensiBisnisGmv: Baris 1 tulis "Belum Ada GMV" jika total GMV = 0, atau "Total GMV: RpX" jika ada transaksi, lalu bullet peluang KebunPRO, pupuk, onboarding DO baru, PROTim, dan replanting/tonase.
   - kendalaMills: Baris 1 judul tema utama singkat tanpa tanda bintang, lalu bullet kendala pabrik/lapangan yang dikelompokkan (kalah harga non-partner, kekhawatiran pajak surat notaris, hujan, ramp).
   - priceUpdateIsuLapangan: Baris 1 judul singkat (contoh: "Loyalty & Price"), lalu bullet terkait target loyalty/diskon pupuk/voucher TimPRO-PROTim, ditutup 1 bullet rekap harga ringkas ("• Harga: FAA Rp2.935-2.990, SKA Rp3.040...").
   - catatanData: Isi HANYA jika ada temuan penting untuk manajemen: duplikat data (misal nama ganda), format No HP error/kurang digit, eskalasi komplain customer yang butuh solusi segera, atau irisan kunjungan antar PIC (Assignee berbeda). Kosongkan ("") jika tidak ada yang urgent.
5. Gunakan newline \\n dan bullet •. Jaga agar setiap field tetap padat dan tidak melebihi ~1.500 karakter.`;

    const jsonSchema = isLeads
      ? {
          type: 'object',
          properties: {
            id: { type: 'string' },
            wilayahTargetMill: { type: 'string' },
            profilLeadsKapasitas: { type: 'string' },
            statusSuplaiKompetitor: { type: 'string' },
            kelayakanLogistikDO: { type: 'string' },
            catatanDataHygiene: { type: 'string' },
            highPotentialAnalisisDO: { type: 'string' },
          },
          required: [
            'id',
            'wilayahTargetMill',
            'profilLeadsKapasitas',
            'statusSuplaiKompetitor',
            'kelayakanLogistikDO',
            'catatanDataHygiene',
            'highPotentialAnalisisDO',
          ],
        }
      : {
          type: 'object',
          properties: {
            id: { type: 'string' },
            wilayah: { type: 'string' },
            highlightUtamaLeadsMapping: { type: 'string' },
            potensiBisnisGmv: { type: 'string' },
            kendalaMills: { type: 'string' },
            priceUpdateIsuLapangan: { type: 'string' },
            catatanData: { type: 'string' },
          },
          required: [
            'id',
            'wilayah',
            'highlightUtamaLeadsMapping',
            'potensiBisnisGmv',
            'kendalaMills',
            'priceUpdateIsuLapangan',
            'catatanData',
          ],
        };

    const modelChain: Array<{ model: string; thinkingLevel?: 'low' }> = [
      { model: 'gemini-4-hydrogen', thinkingLevel: 'low' },
      { model: 'gemini-4-hydrogen', thinkingLevel: 'low' },
      { model: 'gemini-3.5-flash-lite' },
    ];

    const refined = await runWithConcurrency(ruleBasedRows, 2, async (row) => {
      const { metrics: _omitMetrics, ...rowWithoutMetrics } = row;
      const picKey = String(row.createdBy ?? row.pic ?? '');
      const picFacts =
        !isLeads && rawFactsByPic && Array.isArray(rawFactsByPic[picKey])
          ? rawFactsByPic[picKey].map(compactObject)
          : undefined;

      const contents = picFacts
        ? `Ringkasan awal PIC:\n${JSON.stringify(rowWithoutMetrics)}\n\nFakta kunjungan (${picFacts.length} baris):\n${JSON.stringify(picFacts)}`
        : `Rapikan narasi baris PIC berikut tanpa mengubah angka:\n${JSON.stringify(rowWithoutMetrics)}`;

      let lastErr: unknown;
      for (let attempt = 0; attempt < modelChain.length; attempt++) {
        const candidate = modelChain[attempt];
        try {
          if (attempt > 0) {
            await delay(attempt === 1 ? 650 : 1200);
          }

          const interaction = await ai.interactions.create({
            model: candidate.model,
            input: contents,
            system_instruction: systemInstruction,
            ...(candidate.thinkingLevel
              ? { generation_config: { thinking_level: candidate.thinkingLevel } }
              : {}),
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: jsonSchema,
            },
            store: false,
          });

          const rawText = (interaction.output_text ?? '{}').trim();
          const parsed = parseJsonSafe(rawText);
          if (!parsed.id) parsed.id = row.id;
          return parsed;
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr;
    });

    return res.json({ refined });
  } catch (err: unknown) {
    const formatted = formatGeminiError(err);
    console.error('[Gemini Summarize Error]', err instanceof Error ? err.message : err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SawitPRO Weekly Summary Dashboard running at http://localhost:${PORT}`);
  });
}

startServer();
