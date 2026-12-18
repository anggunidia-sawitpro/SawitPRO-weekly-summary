import type { WeeklyReport } from '../types/summary';

export const DEFAULT_WEEK_DATE_RANGES: Record<string, string> = {
  'week 50': '7 - 12 Desember 2026',
  'week 49': '30 November - 5 Desember 2026',
};

export function getWeekDateRange(weekLabel: string, explicitDateRange?: string): string {
  if (explicitDateRange && explicitDateRange.trim()) return explicitDateRange.trim();
  const key = weekLabel.trim().toLowerCase();
  return DEFAULT_WEEK_DATE_RANGES[key] || '';
}

export const SEED_WEEKLY_REPORTS: WeeklyReport[] = [
  {
    id: 'week-50-leads_mapping',
    weekLabel: 'Week 50',
    dateRange: '7 - 12 Desember 2026',
    mode: 'leads_mapping',
    engine: 'rule_based',
    createdAt: '2026-12-11T09:30:00.000Z',
    updatedAt: '2026-12-11T09:30:00.000Z',
    sourceRowCount: 14,
    leadsRows: [
      {
        id: 'w50-leads-andi',
        pic: 'Andi Pratama',
        totalLeads: 5,
        wilayahTargetMill: 'Wilayah: Kab. Kampar, Kab. Siak (Riau)\nTarget Mill: PKS Inti Jaya (IJM), PKS Sinar Agro Lestari',
        profilLeadsKapasitas:
          'Total Potensi Kapasitas: 1.480 ton/bln\n• RAM Berkah Tani (Agen Besar, Lahan 180 Ha) — 480 ton/bln\n• UD Karya Sawit Mandiri (Supplier/Ramp, Lahan 140 Ha) — 360 ton/bln\n• KUD Tunas Harapan (Koperasi, Lahan 210 Ha) — 420 ton/bln\n• CV Mitra Sejati (Agen, Lahan 65 Ha) — 220 ton/bln\n• RAM Berkah Tani (Agen Besar) — tercatat 2x [🚫repetitive]',
        statusSuplaiKompetitor:
          '• Sudah Suplai (1): CV Mitra Sejati (Tujuan: PKS Inti Jaya)\n• Sebagian Suplai (2): RAM Berkah Tani [35%] (Tujuan: PT Sawit Nusantara), KUD Tunas Harapan [20%] (Tujuan: PKS Meranti Jaya)\n• Belum Suplai 0% (2): UD Karya Sawit Mandiri [0%] (Tujuan: PKS Surya Makmur), RAM Berkah Tani [🚫repetitive]',
        kelayakanLogistikDO:
          'Rentang Jarak: 12–34 km ke Partner Mill\nProgres DO/Sampel: RAM Berkah Tani sudah ambil sampel OER (21,4%) & pengajuan New DO ke PKS Inti Jaya; UD Karya Sawit Mandiri dijadwalkan survei timbang.\nHambatan Lapangan: Antrian bongkar di PKS Surya Makmur hingga 6 jam dan keterikatan uang muka loading di kompetitor pada CV Mitra Sejati.',
        catatanDataHygiene:
          '• Leads Repetitive (🚫repetitive): 1 leads (RAM Berkah Tani)\n• Kontak #ERROR!/Kurang Digit: UD Karya Sawit Mandiri (#ERROR!)\n• Koordinat 0: CV Mitra Sejati\n• Kolom Kosong: KUD Tunas Harapan (nomor NPWP belum terisi)',
        highPotentialAnalisisDO:
          '• RAM Berkah Tani [Prioritas Utama (Hot Lead)] — Kapasitas 480 ton/bln, jarak 12 km ke PKS Inti Jaya, sampel OER 21,4% lolos standar. Tindak lanjut: finalisasi aktivasi New DO minggu depan.\n• KUD Tunas Harapan [High Potential] — Kapasitas 420 ton/bln, jarak 19 km ke PKS Sinar Agro Lestari. Tindak lanjut: jadwalkan pertemuan pengurus koperasi untuk kuota suplai 50%.\n• UD Karya Sawit Mandiri [Potensial] — Kapasitas 360 ton/bln, jarak 34 km. Tindak lanjut: perbaiki nomor kontak & lakukan survei awal.',
        metrics: {
          totalLeads: 5,
          uniqueLeads: 4,
          repetitiveCount: 1,
          repetitiveNames: ['RAM Berkah Tani'],
          totalCapacityTon: 1480,
          highPotentialCount: 2,
          regions: ['Kab. Kampar', 'Kab. Siak', 'Riau'],
          mills: ['PKS Inti Jaya (IJM)', 'PKS Sinar Agro Lestari'],
          leadNames: ['RAM Berkah Tani', 'UD Karya Sawit Mandiri', 'KUD Tunas Harapan', 'CV Mitra Sejati'],
        },
      },
      {
        id: 'w50-leads-budi',
        pic: 'Budi Santoso',
        totalLeads: 5,
        wilayahTargetMill: 'Wilayah: Kab. Labuhanbatu, Kab. Asahan (Sumut)\nTarget Mill: PKS Sumber Makmur (SMM), Mill Kencana Abadi',
        profilLeadsKapasitas:
          'Total Potensi Kapasitas: 1.310 ton/bln\n• RAM Jaya Abadi (Supplier/Ramp, Lahan 160 Ha) — 450 ton/bln\n• Pak Hendra Wijaya (Petani Besar, Lahan 95 Ha) — 260 ton/bln\n• KUD Bina Sawit (Koperasi, Lahan 190 Ha) — 380 ton/bln\n• Agen Putra Mandiri (Agen, Lahan 70 Ha) — 220 ton/bln\n• Agen Putra Mandiri — tercatat 2x [🚫repetitive]',
        statusSuplaiKompetitor:
          '• Sudah Suplai (1): Pak Hendra Wijaya (Tujuan: PKS Sumber Makmur)\n• Sebagian Suplai (1): KUD Bina Sawit [40%] (Tujuan: PT Perkebunan Timur)\n• Belum Suplai 0% (3): RAM Jaya Abadi [0%] (Tujuan: PKS Sentosa Jaya), Agen Putra Mandiri [0%] (Tujuan: PKS Sentosa Jaya), Agen Putra Mandiri [🚫repetitive]',
        kelayakanLogistikDO:
          'Rentang Jarak: 8–27 km ke Partner Mill\nProgres DO/Sampel: RAM Jaya Abadi sedang proses pemberkasan surat pernyataan bebas kawasan & pengajuan New DO; KUD Bina Sawit menunggu jadwal uji sortasi.\nHambatan Lapangan: Sortasi ketat (potongan wajib 4–5%) di PKS Sentosa Jaya membuat agen tertarik alih suplai jika selisih harga terjaga.',
        catatanDataHygiene:
          '• Leads Repetitive (🚫repetitive): 1 leads (Agen Putra Mandiri)\n• Kontak #ERROR!/Kurang Digit: Valid semua\n• Koordinat 0: Tidak ada\n• Kolom Kosong: Pak Hendra Wijaya (foto lokasi belum diunggah)',
        highPotentialAnalisisDO:
          '• RAM Jaya Abadi [Prioritas Utama (Hot Lead)] — Kapasitas 450 ton/bln, jarak sangat dekat 8 km ke PKS Sumber Makmur. Tindak lanjut: kejar kelengkapan surat bebas kawasan agar New DO terbit.\n• KUD Bina Sawit [High Potential] — Kapasitas 380 ton/bln, sudah suplai 40%. Tindak lanjut: dorong peningkatan alokasi suplai menjadi 70% pada kontrak Desember.',
        metrics: {
          totalLeads: 5,
          uniqueLeads: 4,
          repetitiveCount: 1,
          repetitiveNames: ['Agen Putra Mandiri'],
          totalCapacityTon: 1310,
          highPotentialCount: 2,
          regions: ['Kab. Labuhanbatu', 'Kab. Asahan', 'Sumut'],
          mills: ['PKS Sumber Makmur (SMM)', 'Mill Kencana Abadi'],
          leadNames: ['RAM Jaya Abadi', 'Pak Hendra Wijaya', 'KUD Bina Sawit', 'Agen Putra Mandiri'],
        },
      },
      {
        id: 'w50-leads-citra',
        pic: 'Citra Lestari',
        totalLeads: 4,
        wilayahTargetMill: 'Wilayah: Kab. Muaro Jambi (Jambi)\nTarget Mill: PKS Sungai Bahar (SBR), PKS Bumi Sentosa',
        profilLeadsKapasitas:
          'Total Potensi Kapasitas: 920 ton/bln\n• CV Bumi Hijau (Ramp/Agen, Lahan 130 Ha) — 350 ton/bln\n• UD Rukun Makmur (Agen, Lahan 80 Ha) — 240 ton/bln\n• Pak Suherman (Petani Swadaya, Lahan 55 Ha) — 180 ton/bln\n• Agen Lestari Jaya (Agen, Lahan 50 Ha) — 150 ton/bln',
        statusSuplaiKompetitor:
          '• Sudah Suplai (0): Tidak ada\n• Sebagian Suplai (2): CV Bumi Hijau [25%] (Tujuan: PT Jambi Sawit Lestari), UD Rukun Makmur [15%] (Tujuan: PKS Harapan Baru)\n• Belum Suplai 0% (2): Pak Suherman [0%] (Tujuan: PKS Harapan Baru), Agen Lestari Jaya [0%] (Tujuan: PT Jambi Sawit Lestari)',
        kelayakanLogistikDO:
          'Rentang Jarak: 15–41 km ke Partner Mill\nProgres DO/Sampel: CV Bumi Hijau sudah survei timbang dan siap kirim uji coba 2 truk minggu depan.\nHambatan Lapangan: Musim hujan membuat akses jalan tanah di beberapa titik Jambi melambat dan kapasitas turun ~15%.',
        catatanDataHygiene:
          '• Leads Repetitive (🚫repetitive): 0 leads\n• Kontak #ERROR!/Kurang Digit: Pak Suherman (0812734 - kurang digit)\n• Koordinat 0: Agen Lestari Jaya\n• Kolom Kosong: Lengkap',
        highPotentialAnalisisDO:
          '• CV Bumi Hijau [Prioritas Utama (Hot Lead)] — Kapasitas 350 ton/bln, jarak 15 km ke PKS Sungai Bahar, siap kirim uji coba 2 truk. Tindak lanjut: kawal pengiriman perdana dan validasi hasil sortasi.\n• UD Rukun Makmur [High Potential] — Kapasitas 240 ton/bln, jarak 22 km. Tindak lanjut: negosiasi harga kompetitif untuk penambahan DO.',
        metrics: {
          totalLeads: 4,
          uniqueLeads: 4,
          repetitiveCount: 0,
          repetitiveNames: [],
          totalCapacityTon: 920,
          highPotentialCount: 2,
          regions: ['Kab. Muaro Jambi', 'Jambi'],
          mills: ['PKS Sungai Bahar (SBR)', 'PKS Bumi Sentosa'],
          leadNames: ['CV Bumi Hijau', 'UD Rukun Makmur', 'Pak Suherman', 'Agen Lestari Jaya'],
        },
      },
    ],
  },
  {
    id: 'week-49-leads_mapping',
    weekLabel: 'Week 49',
    dateRange: '30 November - 5 Desember 2026',
    mode: 'leads_mapping',
    engine: 'rule_based',
    createdAt: '2026-12-04T10:15:00.000Z',
    updatedAt: '2026-12-04T10:15:00.000Z',
    sourceRowCount: 11,
    leadsRows: [
      {
        id: 'w49-leads-andi',
        pic: 'Andi Pratama',
        totalLeads: 4,
        wilayahTargetMill: 'Wilayah: Kab. Pelalawan, Kab. Kampar (Riau)\nTarget Mill: PKS Inti Jaya (IJM)',
        profilLeadsKapasitas:
          'Total Potensi Kapasitas: 1.090 ton/bln\n• RAM Sumber Rezeki (Agen Besar, Lahan 150 Ha) — 410 ton/bln\n• KUD Maju Bersama (Koperasi, Lahan 120 Ha) — 320 ton/bln\n• UD Sejahtera (Agen, Lahan 90 Ha) — 210 ton/bln\n• Pak Darwis (Petani, Lahan 45 Ha) — 150 ton/bln',
        statusSuplaiKompetitor:
          '• Sudah Suplai (1): UD Sejahtera (Tujuan: PKS Inti Jaya)\n• Sebagian Suplai (1): RAM Sumber Rezeki [50%] (Tujuan: PT Pelalawan Sawit)\n• Belum Suplai 0% (2): KUD Maju Bersama [0%] (Tujuan: PKS Surya Makmur), Pak Darwis [0%] (Tujuan: PKS Surya Makmur)',
        kelayakanLogistikDO:
          'Rentang Jarak: 14–38 km ke Partner Mill\nProgres DO/Sampel: RAM Sumber Rezeki selesai ambil sampel OER (20,8%); KUD Maju Bersama tahap verifikasi dokumen DO.\nHambatan Lapangan: Selisih harga kompetitor Rp 35/kg di PKS Surya Makmur dan antrian truk sore hari.',
        catatanDataHygiene:
          '• Leads Repetitive (🚫repetitive): 0 leads\n• Kontak #ERROR!/Kurang Digit: Valid semua\n• Koordinat 0: Pak Darwis\n• Kolom Kosong: Lengkap',
        highPotentialAnalisisDO:
          '• RAM Sumber Rezeki [Prioritas Utama (Hot Lead)] — Kapasitas 410 ton/bln, jarak 14 km ke PKS Inti Jaya. Tindak lanjut: dorong peningkatan suplai ke 80% dengan skema insentif PROTim.\n• KUD Maju Bersama [High Potential] — Kapasitas 320 ton/bln, jarak 21 km. Tindak lanjut: selesaikan verifikasi dokumen New DO.',
        metrics: {
          totalLeads: 4,
          uniqueLeads: 4,
          repetitiveCount: 0,
          repetitiveNames: [],
          totalCapacityTon: 1090,
          highPotentialCount: 2,
          regions: ['Kab. Pelalawan', 'Kab. Kampar', 'Riau'],
          mills: ['PKS Inti Jaya (IJM)'],
          leadNames: ['RAM Sumber Rezeki', 'KUD Maju Bersama', 'UD Sejahtera', 'Pak Darwis'],
        },
      },
      {
        id: 'w49-leads-dimas',
        pic: 'Dimas Wijaya',
        totalLeads: 7,
        wilayahTargetMill: 'Wilayah: Kab. Kotawaringin Timur (Kalteng)\nTarget Mill: PKS Borneo Indah (BNI), Mill Kalteng Permai',
        profilLeadsKapasitas:
          'Total Potensi Kapasitas: 1.780 ton/bln\n• PT Sampit Agro Mandiri (Ramp, Lahan 220 Ha) — 540 ton/bln\n• CV Mentaya Sawit (Agen, Lahan 140 Ha) — 380 ton/bln\n• KUD Harapan Mulia (Koperasi, Lahan 160 Ha) — 340 ton/bln\n• UD Karya Borneo (Agen, Lahan 95 Ha) — 260 ton/bln\n• Pak Zainal Arifin (Petani, Lahan 60 Ha) — 140 ton/bln\n• Agen Sinar Mentaya (Agen, Lahan 40 Ha) — 120 ton/bln\n• CV Mentaya Sawit — tercatat 2x [🚫repetitive]',
        statusSuplaiKompetitor:
          '• Sudah Suplai (2): PT Sampit Agro Mandiri (Tujuan: PKS Borneo Indah), UD Karya Borneo (Tujuan: Mill Kalteng Permai)\n• Sebagian Suplai (2): KUD Harapan Mulia [30%] (Tujuan: PT Sawit Tengah), Pak Zainal Arifin [20%] (Tujuan: PT Sawit Tengah)\n• Belum Suplai 0% (3): CV Mentaya Sawit [0%] (Tujuan: PKS Sampit Jaya), Agen Sinar Mentaya [0%] (Tujuan: PKS Sampit Jaya), CV Mentaya Sawit [🚫repetitive]',
        kelayakanLogistikDO:
          'Rentang Jarak: 11–44 km ke Partner Mill\nProgres DO/Sampel: Pengajuan New DO untuk CV Mentaya Sawit dan KUD Harapan Mulia dalam review tim mill.\nHambatan Lapangan: Kewajiban surat pernyataan bebas kawasan berstempel notaris memperlambat proses onboarding 1 minggu.',
        catatanDataHygiene:
          '• Leads Repetitive (🚫repetitive): 1 leads (CV Mentaya Sawit)\n• Kontak #ERROR!/Kurang Digit: Agen Sinar Mentaya (#ERROR!)\n• Koordinat 0: Tidak ada\n• Kolom Kosong: Pak Zainal Arifin (estimasi buah trek belum diisi)',
        highPotentialAnalisisDO:
          '• PT Sampit Agro Mandiri [Prioritas Utama (Hot Lead)] — Kapasitas 540 ton/bln, jarak 11 km ke PKS Borneo Indah. Tindak lanjut: jaga konsistensi pengiriman mingguan & tawarkan bundling pupuk.\n• CV Mentaya Sawit [High Potential] — Kapasitas 380 ton/bln, jarak 18 km. Tindak lanjut: percepat verifikasi surat pernyataan bebas kawasan.',
        metrics: {
          totalLeads: 7,
          uniqueLeads: 6,
          repetitiveCount: 1,
          repetitiveNames: ['CV Mentaya Sawit'],
          totalCapacityTon: 1780,
          highPotentialCount: 2,
          regions: ['Kab. Kotawaringin Timur', 'Kalteng'],
          mills: ['PKS Borneo Indah (BNI)', 'Mill Kalteng Permai'],
          leadNames: ['PT Sampit Agro Mandiri', 'CV Mentaya Sawit', 'KUD Harapan Mulia', 'UD Karya Borneo', 'Pak Zainal Arifin', 'Agen Sinar Mentaya'],
        },
      },
    ],
  },
  {
    id: 'week-50-engagement',
    weekLabel: 'Week 50',
    dateRange: '7 - 12 Desember 2026',
    mode: 'engagement',
    engine: 'rule_based',
    createdAt: '2026-12-11T16:45:00.000Z',
    updatedAt: '2026-12-11T16:45:00.000Z',
    sourceRowCount: 25,
    engagementRows: [
      {
        id: 'w50-eng-pajri',
        createdBy: '@Pajri Irfan',
        jumlahEngagement: 14,
        wilayah: 'Rokan Hulu, Riau',
        highlightUtamaLeadsMapping:
          'Surat Pernyataan Bebas Kawasan Wajib Notaris Turunkan Suplai FAA, SKA & BMK\n• Tugimin - FAA (Rp2.990): DO distop pabrik sejak 28 Nov karena beberapa lahan masuk kawasan dan akan disurvei ulang. Belum ada kabar, ia meminta solusi. Kini suplai ke pabrik Padasa Enam Utama (Kalda) dengan harga DO kebun Rp2.990.\n• Mitra Raja Persada - FAA (Akrimul): suplai turun karena harga tidak bersaing dan banyak sumber buah pindah. Sekitar 14 DO distop karena lahan masuk kawasan.\n• Anton (BMK) tidak suplai lagi ke BMK, dan Rudianto menyebut suplainya distop sementara. Keduanya terkait kewajiban surat pernyataan yang dinotariskan.\n• Pak Rudi dan Bu Fe (Sungai Salak): pabrik tidak lagi menerima buah kawan; TBS dan sopir wajib membawa surat pernyataan.',
        potensiBisnisGmv:
          'Belum Ada GMV\n• Abd Wahab (FAA, Rp2.935): ditawari KebunPRO untuk membantu manajemen kebun.\n• Teguh - FAA: DO baru perlu di-onboard karena DO lama (Mega Salsyabila-Dara) sudah limit, dan PROTim (Aini) didaftarkan. Kebun ada yang direplanting, tonase ke FAA rata-rata 100 ton.',
        kendalaMills:
          'Harga SKA Kalah & Kekhawatiran Pajak\n• SKA (Fernando, Pak Supra, Syarifah Putri Adila, Rinaldo): incremental turun karena harga SKA tidak bersaing dengan non partner (KCN Rp3.040). Fernando: target Desember tidak tercapai karena tinggi; suplai rata-rata ke SKA 500 ton/bulan.\n• Syarifah dan Rinaldo awalnya enggan membuat surat karena khawatir berimplikasi pajak; Rinaldo berkonsultasi ke notaris dan kini bersedia.\n• Sudiaman: surat sudah dinotariskan dan diserahkan, TBS stabil tetapi terkendala hujan. Leny: masih berdiskusi dengan notaris, sebagian TBS dibawa ke ramp.',
        priceUpdateIsuLapangan:
          'Loyalty & Price\n• Leny: target Desember tidak tercapai; ia usul hadiah diganti diskon pupuk.\n• Tugimin diinfokan voucher Indomaret TimPRO sudah bisa dipakai.\n• Harga: FAA Rp2.935-2.990, SKA Rp3.040, Padasa Enam Utama Rp2.935, Rudianto Rp2.940.',
        catatanData:
          '• Duplikat & format No HP: Rudianto tercatat ganda pada tabel Leads (Rudianto,Rudianto) dengan nomor HP tergabung; Syarifah Putri Adila format No HP kurang digit (0812188080).\n• Eskalasi manajemen: Tugimin (DO stop sejak 28 Nov belum ada info survei ulang, minta solusi) & 14 DO FAA distop terkait lahan kawasan.\n• Irisan PIC: Kunjungan juga mencakup leads milik @Fiqi Dwi Anugri Putri, @Ridho Ceri Satria, @Dinda Putri Maisyaroh, dan @Rudi Nirwana.',
        metrics: {
          jumlahEngagement: 14,
          setujuCount: 14,
          pikirPikirCount: 0,
          tidakSetujuCount: 0,
          lostCapacityTon: 0,
          totalGmvIdr: 0,
          opportunityCount: 2,
          regions: ['Rokan Hulu, Riau'],
          suppliers: ['Teguh', 'Tugimin', 'MITRA RAJA PERSADA', 'Fernando Cornelius Sitohang', 'Rinaldo', 'Rudianto'],
          mills: ['FAA', 'SKA', 'BMK', 'KCN', 'Padasa Enam Utama'],
        },
      },
      {
        id: 'w50-eng-budi',
        createdBy: 'Budi Santoso',
        jumlahEngagement: 6,
        wilayah: 'Labuhanbatu & Asahan, Sumut',
        highlightUtamaLeadsMapping:
          'Optimalisasi Suplai Mill Partner & Penawaran KebunPRO Sumut\n• RAM Jaya Abadi - SMM (Rp2.960): proses finalisasi dokumen New DO-S 450 ton/bln.\n• KUD Bina Sawit - MKA (Rp2.930): menanyakan skema potongan sortasi & jadwal timbang prioritas.\n• Pak Hendra Wijaya - SMM (Rp2.960): komitmen penuh suplai dan siap uji coba pupuk PROTim.',
        potensiBisnisGmv:
          'Belum Ada GMV\n• RAM Jaya Abadi: prospek New DO-S 450 ton/bln & ketertarikan paket pupuk KebunPRO Rp35 jt (negosiasi termin).\n• Pak Hendra Wijaya: penawaran pupuk PROTim 3 ton menunggu panen raya Januari.',
        kendalaMills:
          'Sortasi Ketat, Pabrik Non-Partner Disita & Musim Trek\n• Pabrik non-partner di Labuhanbatu Selatan dilaporkan berhenti operasi/disita sehingga pasokan buah melimpah ke ramp lokal.\n• Musim trek menurunkan bobot tandan dan menaikkan potongan sortasi di mill 1,5%.\n• Persaingan harga tipis Rp20/kg dengan PT Perkebunan Timur.',
        priceUpdateIsuLapangan:
          'Loyalty & Price\n• Target Loyalty: 2 agen di Asahan kesulitan login OTP saat cek pencairan Panen Emas.\n• Harga: SMM Rp2.960, MKA Rp2.930, PT Perkebunan Timur Rp2.980.',
        catatanData: '',
        metrics: {
          jumlahEngagement: 6,
          setujuCount: 2,
          pikirPikirCount: 3,
          tidakSetujuCount: 1,
          lostCapacityTon: 120,
          totalGmvIdr: 0,
          opportunityCount: 2,
          regions: ['Labuhanbatu, Sumut', 'Asahan, Sumut'],
          suppliers: ['RAM Jaya Abadi', 'KUD Bina Sawit', 'Pak Hendra Wijaya'],
          mills: ['SMM', 'MKA'],
        },
      },
      {
        id: 'w50-eng-citra',
        createdBy: 'Citra Lestari',
        jumlahEngagement: 5,
        wilayah: 'Muaro Jambi, Jambi',
        highlightUtamaLeadsMapping:
          'Kawal Uji Kirim Agen Jambi & Edukasi Program Loyalty\n• CV Bumi Hijau - SBR (Rp2.890): jadwal kirim perdana 2 truk (30 ton) terkonfirmasi.\n• UD Rukun Makmur - BST (Rp2.870): mengajukan evaluasi selisih harga papan vs kompetitor.\n• Agen Lestari Jaya - SBR: prospek Leads Mapping baru potensi 150 ton/bln.',
        potensiBisnisGmv:
          'Total GMV: Rp31.200.000\n• Closing CV Bumi Hijau: Rp31.200.000 (Order Pupuk KebunPRO + Adjuvant).\n• Peluang Agen Lestari Jaya: penawaran New DO-S & paket starter PROTim.',
        kendalaMills:
          'Cuaca Hujan & Hambatan Akses Jalan Kebun\n• Curah hujan tinggi di Muaro Jambi merusak akses jalan tanah sehingga jadwal angkut mundur 1 hari.\n• Antrian bongkar di SBR meningkat saat sore hari karena kiriman serentak.',
        priceUpdateIsuLapangan:
          'Loyalty & Price\n• CV Bumi Hijau aktif memakai catatan transaksi harian di aplikasi & diingatkan klaim Panen Emas.\n• Harga: SBR Rp2.890, BST Rp2.870, PKS Harapan Baru Rp2.910.',
        catatanData:
          '• Format No HP kurang digit pada Pak Suherman (0812734).',
        metrics: {
          jumlahEngagement: 5,
          setujuCount: 2,
          pikirPikirCount: 2,
          tidakSetujuCount: 1,
          lostCapacityTon: 80,
          totalGmvIdr: 31200000,
          opportunityCount: 2,
          regions: ['Muaro Jambi, Jambi'],
          suppliers: ['CV Bumi Hijau', 'UD Rukun Makmur', 'Agen Lestari Jaya'],
          mills: ['SBR', 'BST'],
        },
      },
    ],
  },
  {
    id: 'week-49-engagement',
    weekLabel: 'Week 49',
    dateRange: '30 November - 5 Desember 2026',
    mode: 'engagement',
    engine: 'rule_based',
    createdAt: '2026-12-04T17:10:00.000Z',
    updatedAt: '2026-12-04T17:10:00.000Z',
    sourceRowCount: 10,
    engagementRows: [
      {
        id: 'w49-eng-andi',
        createdBy: 'Andi Pratama',
        jumlahEngagement: 5,
        wilayah: 'Pelalawan & Kampar, Riau',
        highlightUtamaLeadsMapping:
          'Retensi Agen Aktif & Penetrasi Pupuk KebunPRO Pelalawan\n• RAM Sumber Rezeki - IJM (Rp3.020): sepakat tambah suplai 50% mulai minggu depan.\n• UD Sejahtera - IJM (Rp3.020): follow up pengiriman rutin dan penawaran KebunPRO.',
        potensiBisnisGmv:
          'Total GMV: Rp54.000.000\n• Closing RAM Sumber Rezeki: Rp54.000.000 (Order Pupuk KebunPRO 6 ton).\n• Peluang KUD Maju Bersama: prospek New DO-S 320 ton/bln.',
        kendalaMills:
          'Selisih Harga Kompetitor & Antrian Pabrik\n• PKS Surya Makmur unggul Rp35/kg pada pembelian buah luar sehingga KUD masih membagi suplai.',
        priceUpdateIsuLapangan:
          'Loyalty & Price\n• Edukasi klaim poin Panen Emas kepada 2 agen Pelalawan.\n• Harga: IJM Rp3.020, PKS Surya Makmur Rp3.055.',
        catatanData: '',
        metrics: {
          jumlahEngagement: 5,
          setujuCount: 2,
          pikirPikirCount: 2,
          tidakSetujuCount: 1,
          lostCapacityTon: 65,
          totalGmvIdr: 54000000,
          opportunityCount: 2,
          regions: ['Pelalawan, Riau', 'Kampar, Riau'],
          suppliers: ['RAM Sumber Rezeki', 'UD Sejahtera', 'KUD Maju Bersama'],
          mills: ['IJM'],
        },
      },
      {
        id: 'w49-eng-dimas',
        createdBy: 'Dimas Wijaya',
        jumlahEngagement: 5,
        wilayah: 'Kotawaringin Timur, Kalteng',
        highlightUtamaLeadsMapping:
          'Onboarding Dokumen New DO-S & Mapping Wilayah Sampit\n• PT Sampit Agro Mandiri - BNI (Rp2.910): suplai lancar 120 ton/minggu.\n• CV Mentaya Sawit - BNI: proses legalisasi dokumen bebas kawasan untuk New DO-S.',
        potensiBisnisGmv:
          'Belum Ada GMV\n• PT Sampit Agro Mandiri: penawaran paket KebunPRO 10 ton dalam review manajemen ramp.\n• Peluang KUD Harapan Mulia: prospek New DO-S 340 ton/bln.',
        kendalaMills:
          'Persyaratan Surat Pernyataan Bebas Kawasan Notaris\n• Proses notaris surat pernyataan bebas kawasan di Kotawaringin Timur memakan waktu 5–7 hari kerja.',
        priceUpdateIsuLapangan:
          'Aplikasi & Price\n• Voucher PROTim belum ter-inject untuk akun baru PT Sampit Agro Mandiri (sudah eskalasi ke tim ops).\n• Harga: BNI Rp2.910, Mill Kalteng Permai Rp2.895.',
        catatanData:
          '• Error format No HP pada Agen Sinar Mentaya (#ERROR!).',
        metrics: {
          jumlahEngagement: 5,
          setujuCount: 1,
          pikirPikirCount: 3,
          tidakSetujuCount: 1,
          lostCapacityTon: 110,
          totalGmvIdr: 0,
          opportunityCount: 2,
          regions: ['Kotawaringin Timur, Kalteng'],
          suppliers: ['PT Sampit Agro Mandiri', 'CV Mentaya Sawit', 'KUD Harapan Mulia'],
          mills: ['BNI'],
        },
      },
    ],
  },
];

export const SAMPLE_TSV_LEADS_MAPPING = `PIC\tNama Leads\tUser Type\tProvinsi\tKabupaten\tPartner Mill Terdekat\tLuas Lahan (Ha)\tPotensi Kapasitas\tStatus Suplai\tPabrik Kompetitor\tJarak ke Mill\tProgres DO\tHambatan\tNo HP\tKoordinat
Andi Pratama\tRAM Berkah Tani\tAgen Besar\tRiau\tKab. Kampar\tPKS Inti Jaya (IJM)\t180\t480 ton/bln\tSebagian Suplai 35%\tPT Sawit Nusantara\t12 km\tSudah ambil sampel OER 21.4% & pengajuan New DO\t"Antrian bongkar sore hari hingga 5 jam\ndan selisih harga kompetitor Rp 25/kg"\t081234567890\t0.342, 101.021
Andi Pratama\tUD Karya Sawit Mandiri\tSupplier/Ramp\tRiau\tKab. Siak\tPKS Sinar Agro Lestari\t140\t360\tBelum Suplai\tPKS Surya Makmur\t34 km\tJadwal survei timbang minggu depan\tIkatan uang muka loading di pabrik lama\t#ERROR!\t0.751, 102.043
Andi Pratama\tRAM Berkah Tani 🚫repetitive\tAgen Besar\tRiau\tKab. Kampar\tPKS Inti Jaya (IJM)\t180\t0\tSebagian Suplai 35%\tPT Sawit Nusantara\t12 km\tDuplikat input minggu lalu\t-\t081234567890\t0
Budi Santoso\tRAM Jaya Abadi\tSupplier/Ramp\tSumatera Utara\tKab. Labuhanbatu\tPKS Sumber Makmur (SMM)\t160\t450\tBelum Suplai\tPKS Sentosa Jaya\t8 km\tPemberkasan surat pernyataan bebas kawasan\t"Sortasi ketat di kompetitor (potongan 5%)\nAgen butuh kepastian jadwal timbang"\t085261122334\t2.104, 99.832
Budi Santoso\tKUD Bina Sawit\tKoperasi\tSumatera Utara\tKab. Asahan\tMill Kencana Abadi\t190\t380\tSebagian Suplai 40%\tPT Perkebunan Timur\t24 km\tMenunggu jadwal uji sortasi\tMusim trek menurunkan bobot tandan\t081377889900\t2.981, 99.612`;

export const SAMPLE_TSV_ENGAGEMENT = `Engagement ID\tCreated By\tActivity Date\tActivity Week\tEngagement Type\tHarga Supplier Hari Ini\tFindings\tCompetitor Insights\tLocation\tBagaimana tanggapan supplier?\tSolusi poin GMV\tAlasan pembahasan FFB\tLeads\tNama di Table Leads\tNo HP di Table Leads\tAssignee di Table Leads
SUEN-10887\t@Pajri Irfan\t7/12/2026\t2026W50 (07 Dec - 13 Dec)\tOffline\tRp2,935\t"Tertarik · Tujuan: Incremental FFB, Loyalty / Gold redemption, Lainnya · Ditemui: Pemilik · Produk: PROTim · Onbordkan DO baru DO lama sudah limit (MEGA SALSYABILA-DARA)
Daftarkan PROTIM (Aini)
Kebun ada yang di replanting sehingga potensi tonase berkurang rata-rata sekarang tonase 100 ton yang masuk ke FAA · Diisi belakangan: Visit tanggal 07 Desember 2026 · Harga TBS non-mitra: 2935/kg · Field App ID: 53534171a3964472ac199530913bf85b"\t\tAliantan,Kabun,Rokan Hulu,Riau,Indonesia\tSetuju Membeli\t\t\t085271101010 - teguh\tteguh\t85271101010\t
SUEN-10888\t@Pajri Irfan\t07/12/2026\t2026W50 (07 Dec - 13 Dec)\tOffline\tRp2,990\t"Tertarik · Tujuan: Incremental FFB, Lainnya · Ditemui: Pemilik · Produk: PROTim · - Tanggal 28 November 2026 DO pak tugimin stop supplai dari pihak pabrik di karenakan ada beberapa lahan masuk kawasan dan akan di survei ulang oleh pihak pabrik tetapi sampai sekarang belum ada info dari pabrik, pak tugimin juga sudah Follow up ke pabrik tetapi respon dari pihak pabrik menyampaikan belum ada info lanjut dari pusat
- Pak tugimin minta solusi untuk hal ini
- Sekarang supplai ke pabrik padasa enam utama (Kalda) dengan harga DO kebun 2990 
- Menginformasikan ke pak tugimin untuk aplikasi TimPRO vocer indomaret sudah bisa digunakan · Diisi belakangan: Visit tanggal 07 Desember 2026 · Harga TBS non-mitra: 2990/kg · Field App ID: 88226067754f4bf4963dbac9912afeb6"\t\tAliantan,Kabun,Rokan Hulu,Riau,Indonesia\tSetuju Membeli\t\t\t082385951644 - Tugimin\tTugimin\t82385951644\t
SUEN-10946\t@Pajri Irfan\t10/12/2026\t2026W50 (07 Dec - 13 Dec)\tOffline\tRp2,935\tTertarik · Tujuan: Incremental FFB, Loyalty / Gold redemption, Lainnya · Ditemui: Pemilik · Produk: PROTim · Topik: Penurunan/Kenaikan FFB · Supplier menyampaikan adanya kebijakan terbaru dari pabrik perihal pembuatan surat pernyataan yang harus di notariskan, jika tidak ada surat tersebut tidak bisa supplai ke pabrik FAA, supplier sudah mengurusnya dan sudah di serahkan ada kekhawatiran supplier terhadap pajak juga · Diisi belakangan: Visit tanggal 09 Desember 2026 · Harga TBS non-mitra: 2935/kg · Field App ID: 6d40942423514f30978e1249249f6fab\tHarga pabrik Padasa enam utama kalda Rp. 2935\tAliantan,Kabun,Rokan Hulu,Riau,Indonesia\tSetuju Membeli\tPenawaran kebunpro untuk membantu dalam hal memanejemen kebun\tSupplier menyampaikan penurunan incremental di bulan Desember cukup banyak hal ini dikarenakan harga dan kondisi buah sudah masuk masa treak\t085254471644 - ABD WAHAB\tABD WAHAB\t85254471644\t@Dinda Putri Maisyaroh
SUEN-10958\t@Pajri Irfan\t11/12/2026\t2026W50 (07 Dec - 13 Dec)\tCall\tRp2,940\tTertarik · Tujuan: Incremental FFB, Loyalty / Gold redemption, Lainnya · Ditemui: Pemilik · Incremental : Pak rudianto menyampaikan untuk supplai ke pabrik di stop supplai terlebih dahulu belum tau sampai kapan baru bisa supplai lagi, pak rudianto juga menyampaikan sekarang buah yang masuk wajib melampirkan surat pernyataan dan sudah di notariskan · Diisi belakangan: Follow Up tanggal 11 Desember 2026 · Harga TBS non-mitra: 2940/kg · Field App ID: 7c23146dc1254685b4308cf892db9e51\t\t\tSetuju Membeli\t\t\t081362444433 - Rudianto\tRudianto,Rudianto\t81,362,444,433,081,300,000,000\t@Rudi Nirwana@Fakhrurrozi Al Huda`;
