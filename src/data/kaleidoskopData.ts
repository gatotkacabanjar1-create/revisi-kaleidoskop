export interface MacroIndicator {
  id: "ipm" | "kemiskinan" | "tpt" | "lpe";
  label: string;
  shortLabel: string;
  unit: string;
  value2025: number;
  value2026: number;
  deltaLabel: string;
  direction: "up-good" | "down-good" | "stable";
  note: string;
  accentHex: string;
  chartMin: number;
  chartMax: number;
}

export interface PillarActivity {
  no: number;
  title: string;
  volume: string;
  budgetRp: number;
  budgetFormatted: string;
}

export interface DistrictPin {
  id: "banjar" | "purwaharja" | "pataruman" | "langensari";
  name: string;
  xPct: number;
  yPct: number;
  color: string;
  note: string;
}

export interface PillarData {
  id: "pangan" | "lokal" | "pacu" | "didik" | "tahan" | "bantu";
  number: string;
  name: string;
  shortName: string;
  tagline: string;
  accentHex: string;
  accentSoft: string;
  accentName: string;
  photo: string;
  photoCaption: string;
  photoCropRightPct?: number;
  opd: string[];
  focusTags: string[];
  description: string;
  // Final 31 Desember 2026 (Primary reference)
  kinerjaFinal: number;
  realisasiPersenFinal: number;
  anggaranFinalRp: number;
  anggaranFinalFormatted: string;
  anggaranFinalShort: string;
  // Snapshot Video 24 November 2026
  kinerjaNov24: number;
  realisasiPersenNov24: number;
  anggaranNov24Short: string;
  anggaranNov24Rp: number;
  nov24Note?: string;
  // Discrepancy notes vs Naskah PDF / Grafik PDF
  naskahNote?: string;
  chartTypoNote?: string;
  // IKU
  ikuName: string;
  iku2025Target: string;
  iku2025Actual: string;
  iku2026Target: string;
  iku2026Actual: string;
  activities: PillarActivity[];
}

export interface SceneCue {
  id: string;
  label: string;
  startRatio: number; // 0..1 fallback within scene
  endRatio: number;
  targetKey: string;
  keyword?: string; // anchors animation precisely to the spoken phrase
}

export type SceneKind =
  | "opening"
  | "map-overview"
  | "macro"
  | "pillars-grid"
  | "summary-gauge"
  | "pillar-detail"
  | "closing";

export interface SceneItem {
  id: string;
  index: number;
  code: string;
  title: string;
  subtitle: string;
  kind: SceneKind;
  durationSec: number; // used for muted mode & initial estimate; audio mode waits until narration completes
  pillarId?: PillarData["id"];
  accentHex: string;
  photo: string;
  defaultNarration: string;
  cues: SceneCue[];
}

export interface ReconciliationItem {
  field: string;
  category: "Ringkasan" | "Pilar" | "Makro";
  finalDec31: string;
  videoNov24: string;
  naskahPdf: string;
  chartPdf: string;
  deltaNote: string;
  status: "sinkron" | "progres" | "koreksi";
}

export const ASSETS = {
  kantorHero: "/assets/banjar/kantor_walikota_bright.jpg",
  kantorClosing: "/assets/banjar/kantor_walikota_closing.jpg",
  walikota: "/assets/banjar/walikota_sudarsono.png",
  wakilWalikota: "/assets/banjar/wakil_supriana.png",
  lambangKota: "/assets/aistudio/logo_kota_banjar_922dcf74.webp",
  logoBerdaya: "/assets/banjar/logo_banjar_berdaya.png",
  mapJabar: "/assets/banjar/peta_jabar_clean.png",
  mapBanjar: "/assets/banjar/peta_kota_banjar_clean.png",
  mapJabarOriginal: "/assets/aistudio/peta_jawa_barat_yang_ada_banjarnya_d53785e9.png",
  mapBanjarOriginal: "/assets/aistudio/peta_kota_banjar_62c901c1.jpg",
  referenceVideo: "/assets/aistudio/Kaleidoskop_Capaian_Kinerja_Kota_Banjar_2026_5764feb5.mp4",
  finalReportPdf: "/assets/aistudio/LAPORAN_PROGRAM_BERDAYA_2026_31_DESEMBER_2026_Final_2afe942a.pdf",
  naskahPdf: "/assets/aistudio/Naskah_Video_BERDAYA_87bd3a94.pdf",
};

// Measured directly from magenta highlight pixels in peta_jawa_barat_yang_ada_banjarnya_d53785e9.png
export const JABAR_BANJAR_COORDS = {
  xPct: 83.45,
  yPct: 73.03,
};

// Measured directly from color regions in cropped peta_kota_banjar_clean.png (960x544)
export const BANJAR_DISTRICTS: DistrictPin[] = [
  {
    id: "banjar",
    name: "Kec. Banjar",
    xPct: 21.2,
    yPct: 42.3,
    color: "#eab308",
    note: "Wilayah barat, berbatasan dengan Kab. Ciamis",
  },
  {
    id: "purwaharja",
    name: "Kec. Purwaharja",
    xPct: 46.4,
    yPct: 20.5,
    color: "#fb7185",
    note: "Wilayah utara, lokasi pusat pemerintahan kota",
  },
  {
    id: "pataruman",
    name: "Kec. Pataruman",
    xPct: 51.9,
    yPct: 59.0,
    color: "#10b981",
    note: "Wilayah tengah-selatan Kota Banjar",
  },
  {
    id: "langensari",
    name: "Kec. Langensari",
    xPct: 82.3,
    yPct: 36.8,
    color: "#a78bfa",
    note: "Wilayah timur, berbatasan dengan Kab. Cilacap",
  },
];

export const SUMMARY_METRICS = {
  cutOffFinal: "31 Desember 2026",
  cutOffNov24: "24 November 2026",
  efektivitasFinal: 99.02,
  efektivitas2025: 98.94,
  efektivitasNov24: 95.6,
  realisasiFinalRp: 82900855332,
  realisasiFinalFormatted: "Rp 82.900.855.332",
  realisasiFinalShort: "Rp 82,90 M",
  realisasiNov24Rp: 51410000000,
  realisasiNov24Short: "Rp 51,41 M",
  deltaRealisasiRp: 31490855332,
  deltaRealisasiFormatted: "+Rp 31.490.855.332",
  deltaRealisasiShort: "+Rp 31,49 M",
  deltaEfektivitas: "+3,42 poin",
};

export const MACRO_INDICATORS: MacroIndicator[] = [
  {
    id: "ipm",
    label: "Indeks Pembangunan Manusia",
    shortLabel: "IPM",
    unit: "poin",
    value2025: 75.54,
    value2026: 76.25,
    deltaLabel: "+0,71 poin",
    direction: "up-good",
    note: "Naik dari 75,54 (2025) menjadi 76,25 (2026).",
    accentHex: "#d4a64a",
    chartMin: 74.5,
    chartMax: 77.0,
  },
  {
    id: "kemiskinan",
    label: "Angka Kemiskinan",
    shortLabel: "Kemiskinan",
    unit: "%",
    value2025: 5.73,
    value2026: 5.43,
    deltaLabel: "-0,30 poin",
    direction: "down-good",
    note: "Turun dari 5,73% (2025) menjadi 5,43% (2026). Target 2026: 5,14%.",
    accentHex: "#10b981",
    chartMin: 4.8,
    chartMax: 6.0,
  },
  {
    id: "tpt",
    label: "Tingkat Pengangguran Terbuka",
    shortLabel: "Tingkat Pengangguran Terbuka",
    unit: "%",
    value2025: 5.26,
    value2026: 5.13,
    deltaLabel: "-0,13 poin",
    direction: "down-good",
    note: "Turun dari 5,26% (2025) menjadi 5,13% (2026).",
    accentHex: "#38bdf8",
    chartMin: 4.8,
    chartMax: 5.5,
  },
  {
    id: "lpe",
    label: "Laju Pertumbuhan Ekonomi",
    shortLabel: "LPE",
    unit: "%",
    value2025: 5.13,
    value2026: 5.0,
    deltaLabel: "Stabil 5,00%",
    direction: "stable",
    note: "Laporan Final & Naskah PDF mencatat stabil di angka 5,00% pada 2026 (basis 2025: 5,13%).",
    accentHex: "#f59e0b",
    chartMin: 4.5,
    chartMax: 5.5,
  },
];

// Audited 100% against LAPORAN PROGRAM BERDAYA 2026 31 DESEMBER 2026 Final.pdf
export const PILLARS: PillarData[] = [
  {
    id: "pangan",
    number: "01",
    name: "Berdaya Pangan",
    shortName: "Pangan",
    tagline: "Kemandirian & ketahanan pangan lokal",
    accentHex: "#10b981",
    accentSoft: "rgba(16, 185, 129, 0.14)",
    accentName: "Emerald",
    photo: "/assets/aistudio/Berdaya_Pangan_10294ce9.jpg",
    photoCaption: "Tinjauan Wali Kota & Wakil Wali Kota pada budidaya pangan perkotaan Kota Banjar",
    photoCropRightPct: 8,
    opd: ["DKPPP"],
    focusTags: ["Pertanian", "Perikanan", "Vaksinasi", "Peternakan"],
    description:
      "Mencakup kemandirian pangan, ketahanan pangan lokal, serta pengelolaan pangan mulai dari produksi, distribusi, hingga konsumsi yang cukup, bergizi, aman, dan terjangkau.",
    kinerjaFinal: 99.5,
    realisasiPersenFinal: 99.59,
    anggaranFinalRp: 11647511628,
    anggaranFinalFormatted: "Rp 11.647.511.628",
    anggaranFinalShort: "Rp 11,65 M",
    kinerjaNov24: 97.43,
    realisasiPersenNov24: 98.13,
    anggaranNov24Short: "Rp 11,66 M",
    anggaranNov24Rp: 11660000000,
    ikuName: "Prevalensi Ketidakcukupan Konsumsi Pangan (PoU)",
    iku2025Target: "3,8%",
    iku2025Actual: "4,24%",
    iku2026Target: "3,66%",
    iku2026Actual: "—",
    activities: [
      { no: 1, title: "Perbanyakan Benih Bersertifikat Tanaman Pangan", volume: "20 Ton Biji/Benih", budgetRp: 80000000, budgetFormatted: "Rp 80.000.000" },
      { no: 2, title: "Pengendalian Organisme Pengganggu Tumbuhan", volume: "262,5 Hektar", budgetRp: 30000000, budgetFormatted: "Rp 30.000.000" },
      { no: 3, title: "Operasi & Pemeliharaan Jaringan Irigasi Permukaan", volume: "499 Meter", budgetRp: 79989250, budgetFormatted: "Rp 79.989.250" },
      { no: 4, title: "Serap Gabah oleh BULOG", volume: "1.554,5 Ton", budgetRp: 10104250000, budgetFormatted: "Rp 10.104.250.000" },
      { no: 5, title: "Gerakan Pangan Murah", volume: "2 Kegiatan", budgetRp: 21608800, budgetFormatted: "Rp 21.608.800" },
      { no: 6, title: "Bantuan Operasi & Pemeliharaan Jaringan Irigasi Tersier", volume: "11 Lokasi/unit", budgetRp: 1100000000, budgetFormatted: "Rp 1.100.000.000" },
      { no: 7, title: "Pengendalian Pengawasan Sertifikat Produksi Pangan", volume: "35 Penerima Manfaat", budgetRp: 55920400, budgetFormatted: "Rp 55.920.400" },
      { no: 8, title: "Penanganan Dampak Perubahan Iklim Tanaman Pangan", volume: "395 Hektar", budgetRp: 23580000, budgetFormatted: "Rp 23.580.000" },
    ],
  },
  {
    id: "lokal",
    number: "02",
    name: "Berdaya Lokal",
    shortName: "Lokal",
    tagline: "UMKM, wirausaha & lapangan kerja",
    accentHex: "#f59e0b",
    accentSoft: "rgba(245, 158, 11, 0.14)",
    accentName: "Amber",
    photo: "/assets/aistudio/Berdaya_Lokal_fe0a2e33.jpg",
    photoCaption: "Penguatan & promosi produk UMKM lokal Kota Banjar di ritel modern",
    opd: ["BAPPELITBANGDA", "DISNAKER", "DKUKMP", "KESBANGPOL", "DISKOMINFO"],
    focusTags: ["Pendampingan", "Entrepreneurship"],
    description:
      "Gerakan pemberdayaan Usaha Mikro, Kecil, dan Menengah (UMKM) berbasis potensi lokal serta penguatan kapasitas pencari kerja.",
    kinerjaFinal: 99.99,
    realisasiPersenFinal: 97.94,
    anggaranFinalRp: 4296350749,
    anggaranFinalFormatted: "Rp 4.296.350.749",
    anggaranFinalShort: "Rp 4,30 M",
    kinerjaNov24: 100.0,
    realisasiPersenNov24: 75.18,
    anggaranNov24Short: "Rp 3,14 M",
    anggaranNov24Rp: 3140000000,
    ikuName: "Rasio Kewirausahaan Daerah",
    iku2025Target: "4,48%",
    iku2025Actual: "6,95%",
    iku2026Target: "4,7%",
    iku2026Actual: "—",
    activities: [
      { no: 1, title: "Pelatihan Keterampilan Bagi Pencari Kerja", volume: "144 Orang", budgetRp: 737087689, budgetFormatted: "Rp 737.087.689" },
      { no: 2, title: "Penelitian & Pengembangan Teknologi & Inovasi", volume: "—", budgetRp: 14911400, budgetFormatted: "Rp 14.911.400" },
      { no: 3, title: "Pelaksanaan Job Fair", volume: "Secara Online", budgetRp: 14607500, budgetFormatted: "Rp 14.607.500" },
      { no: 4, title: "Pelayanan & Informasi Pasar Kerja Online", volume: "2.900 Orang", budgetRp: 9361400, budgetFormatted: "Rp 9.361.400" },
      { no: 5, title: "Pemberdayaan Potensi UMKM", volume: "525 Orang", budgetRp: 577500510, budgetFormatted: "Rp 577.500.510" },
      { no: 6, title: "Fasilitasi Pengelolaan Sarana Distribusi Perdagangan", volume: "—", budgetRp: 157042595, budgetFormatted: "Rp 157.042.595" },
    ],
  },
  {
    id: "pacu",
    number: "03",
    name: "Berdaya Pacu",
    shortName: "Pacu",
    tagline: "Infrastruktur dasar, sanitasi & wisata",
    accentHex: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.14)",
    accentName: "Sky Azure",
    photo: "/assets/aistudio/Berdaya_Pacu_352f83a6.jpg",
    photoCaption: "Peresmian Rumah Layak Huni BAZNAS Tahun 2026 di Kota Banjar",
    opd: ["DPMPTSP", "DKUKMP", "DISPORAPAR", "DISDIKBUD", "DPUTR", "DINAS LH", "DISHUB", "BPBD"],
    focusTags: ["Perizinan", "Infrastruktur", "Pariwisata"],
    description:
      "Mempercepat kemajuan infrastruktur dasar, konektivitas jalan dan jembatan, perizinan, serta pengembangan Zona KHAS.",
    kinerjaFinal: 99.31,
    realisasiPersenFinal: 96.94,
    anggaranFinalRp: 11392950645,
    anggaranFinalFormatted: "Rp 11.392.950.645",
    anggaranFinalShort: "Rp 11,39 M",
    kinerjaNov24: 89.87,
    realisasiPersenNov24: 51.76,
    anggaranNov24Short: "Rp 5,59 M",
    anggaranNov24Rp: 5590000000,
    ikuName: "Indeks Kualitas Infrastruktur Daerah (IKID)",
    iku2025Target: "83,34%",
    iku2025Actual: "82,42%",
    iku2026Target: "83,64%",
    iku2026Actual: "—",
    activities: [
      { no: 1, title: "Pembangunan Sarana & Prasarana Kelurahan", volume: "9 Kelurahan", budgetRp: 2667293600, budgetFormatted: "Rp 2.667.293.600" },
      { no: 2, title: "Pemeliharaan Rutin & Rekonstruksi Jalan", volume: "30 km & 0,75 km", budgetRp: 2803103202, budgetFormatted: "Rp 2.803.103.202" },
      { no: 3, title: "Penyediaan Perlengkapan Jalan Kab/Kota", volume: "3.500 Unit", budgetRp: 3832077233, budgetFormatted: "Rp 3.832.077.233" },
      { no: 4, title: "Pemeliharaan Rutin Jembatan", volume: "8 Jembatan", budgetRp: 139666000, budgetFormatted: "Rp 139.666.000" },
      { no: 5, title: "Rehabilitasi & Pemeliharaan Perlengkapan Jalan", volume: "116 Unit", budgetRp: 99578500, budgetFormatted: "Rp 99.578.500" },
      { no: 6, title: "Penanganan Sampah TPA/TPSD Kota", volume: "1 Unit", budgetRp: 89715769, budgetFormatted: "Rp 89.715.769" },
      { no: 7, title: "Operasi & Pemeliharaan SPAM", volume: "—", budgetRp: 79361050, budgetFormatted: "Rp 79.361.050" },
      { no: 8, title: "Pemeliharaan Sarana & Prasarana Olahraga", volume: "Sport Center, GOR, dll.", budgetRp: 85038187, budgetFormatted: "Rp 85.038.187" },
    ],
  },
  {
    id: "didik",
    number: "04",
    name: "Berdaya Didik",
    shortName: "Didik",
    tagline: "Pendidikan, PAUD, pesantren & karakter",
    accentHex: "#a78bfa",
    accentSoft: "rgba(167, 139, 250, 0.14)",
    accentName: "Violet",
    photo: "/assets/aistudio/Berdaya_Didik-Berdaya_Didik_Bantuan_Pendidikan_1_Juta_Per-Siswa_f5ece843.jpg",
    photoCaption: "Penyerahan bantuan pendidikan Rp 1 juta per siswa melalui SimPel Bank BJB",
    opd: ["DISDIKBUD", "SETDA", "DKP"],
    focusTags: ["Guru Sejahtera", "Beasiswa Murid/Santri", "Imam & Muazin", "Guru Ngaji"],
    description:
      "Meningkatkan mutu pendidikan formal dan keagamaan melalui dukungan guru sejahtera, imam & muazin, pesantren, PAUD, serta beasiswa.",
    kinerjaFinal: 98.44,
    realisasiPersenFinal: 96.98,
    anggaranFinalRp: 10766242978,
    anggaranFinalFormatted: "Rp 10.766.242.978",
    anggaranFinalShort: "Rp 10,77 M",
    kinerjaNov24: 23.46,
    realisasiPersenNov24: 47.65,
    anggaranNov24Short: "Rp 5,27 M",
    anggaranNov24Rp: 5270000000,
    nov24Note: "Snapshot video menampilkan data Semester I (23,46%)",
    naskahNote: "Naskah PDF menulis 90,22% · Rp 10,33 M; Laporan Final Hal. 15 mencatat 98,44% · Rp 10.766.242.978.",
    ikuName: "Indeks Pendidikan",
    iku2025Target: "66,32%",
    iku2025Actual: "67,22%",
    iku2026Target: "66,64%",
    iku2026Actual: "—",
    activities: [
      { no: 1, title: "Insentif Guru Diniyah", volume: "1.400 Orang / 12 bln", budgetRp: 1708000000, budgetFormatted: "Rp 1.708.000.000" },
      { no: 2, title: "Insentif Guru RA", volume: "3.060 Orang / 12 bln", budgetRp: 336600000, budgetFormatted: "Rp 336.600.000" },
      { no: 3, title: "Insentif Guru TPQ", volume: "2.820 Orang / 12 bln", budgetRp: 225600000, budgetFormatted: "Rp 225.600.000" },
      { no: 4, title: "Bantuan Operasional PAUD", volume: "189 PAUD (1.050 Tutor)", budgetRp: 3621223344, budgetFormatted: "Rp 3.621.223.344" },
      { no: 5, title: "Insentif Imam & Muazin", volume: "8.316 Orang / 12 bln", budgetRp: 828200000, budgetFormatted: "Rp 828.200.000" },
      { no: 6, title: "Beasiswa Murid & Santri Berdaya", volume: "SD s/d SMP", budgetRp: 1468000000, budgetFormatted: "Rp 1.468.000.000" },
      { no: 7, title: "Insentif Guru Ngaji", volume: "102 SD & 30 SMP", budgetRp: 691600000, budgetFormatted: "Rp 691.600.000" },
      { no: 8, title: "Bantuan Operasional Pesantren", volume: "50 Pondok Pesantren", budgetRp: 120000000, budgetFormatted: "Rp 120.000.000" },
    ],
  },
  {
    id: "tahan",
    number: "05",
    name: "Berdaya Tahan",
    shortName: "Tahan",
    tagline: "Kesehatan, gizi & perlindungan sosial",
    accentHex: "#fb7185",
    accentSoft: "rgba(251, 113, 133, 0.14)",
    accentName: "Rose Coral",
    photo: "/assets/banjar/pilar_05_tahan.jpg",
    photoCaption: "Kepesertaan BPJS Kesehatan / Kartu Indonesia Sehat bagi warga Kota Banjar",
    opd: ["DINKES", "DPMD", "DISNAKER"],
    focusTags: ["BPJS Kesehatan", "Insentif RT–RW", "BPJS Ketenagakerjaan"],
    description:
      "Membangun ketangguhan fisik, mental, sosial, dan ekonomi melalui jaminan kesehatan BPJS, layanan gizi, serta insentif RT/RW.",
    kinerjaFinal: 98.44,
    realisasiPersenFinal: 96.46,
    anggaranFinalRp: 33333612559,
    anggaranFinalFormatted: "Rp 33.333.612.559",
    anggaranFinalShort: "Rp 33,33 M",
    kinerjaNov24: 53.36,
    realisasiPersenNov24: 84.62,
    anggaranNov24Short: "Rp 22,41 M",
    anggaranNov24Rp: 22410000000,
    ikuName: "Indeks Kesehatan",
    iku2025Target: "84,6%",
    iku2025Actual: "85,2%",
    iku2026Target: "85,35%",
    iku2026Actual: "—",
    activities: [
      { no: 1, title: "Pengelolaan Jaminan Kesehatan Masyarakat", volume: "49.000 Orang", budgetRp: 22616447000, budgetFormatted: "Rp 22.616.447.000" },
      { no: 2, title: "Pengelolaan Pelayanan Kesehatan Gizi", volume: "2.032 Penerima", budgetRp: 1771099250, budgetFormatted: "Rp 1.771.099.250" },
      { no: 3, title: "Insentif RT – RW", volume: "1.143 RT & 297 RW", budgetRp: 3946740000, budgetFormatted: "Rp 3.946.740.000" },
      { no: 4, title: "Pengelolaan Pelayanan Kesehatan Lingkungan", volume: "10 Puskesmas", budgetRp: 431514758, budgetFormatted: "Rp 431.514.758" },
      { no: 5, title: "Pengelolaan Pelayanan Orang Terduga Tuberkulosis", volume: "6.219 Penerima", budgetRp: 671478237, budgetFormatted: "Rp 671.478.237" },
      { no: 6, title: "Pelayanan Penyakit Menular & Tidak Menular", volume: "10 Puskesmas", budgetRp: 766125000, budgetFormatted: "Rp 766.125.000" },
    ],
  },
  {
    id: "bantu",
    number: "06",
    name: "Berdaya Bantu",
    shortName: "Bantu",
    tagline: "Lansia, RTLH & kelompok rentan",
    accentHex: "#eab308",
    accentSoft: "rgba(234, 179, 8, 0.14)",
    accentName: "Gold",
    photo: "/assets/aistudio/Berdaya_Bantu_f7437a48.jpg",
    photoCaption: "Penyaluran langsung bantuan sosial bagi warga penerima manfaat Kota Banjar",
    photoCropRightPct: 8,
    opd: ["DPPKB", "DINSOSP3A", "DINAS LH"],
    focusTags: ["Lansia", "Fakir Miskin", "Orang Tidak Mampu"],
    description:
      "Memberikan bantuan, pendampingan, dan pemberdayaan bagi lansia, fakir miskin, serta warga tidak mampu agar hidup layak dan bermartabat.",
    kinerjaFinal: 98.43,
    realisasiPersenFinal: 94.93,
    anggaranFinalRp: 11464186773,
    anggaranFinalFormatted: "Rp 11.464.186.773",
    anggaranFinalShort: "Rp 11,46 M",
    kinerjaNov24: 63.7,
    realisasiPersenNov24: 25.4,
    anggaranNov24Short: "Rp 3,34 M",
    anggaranNov24Rp: 3340000000,
    chartTypoNote: "Grafik Hal. 4 PDF mencetak 99,43%; halaman detail resmi (Hal. 21) & Naskah mencatat 98,43% sehingga rata-rata 6 pilar tepat 99,02%.",
    ikuName: "Persentase Penduduk Miskin",
    iku2025Target: "5,85%",
    iku2025Actual: "5,73%",
    iku2026Target: "5,14%",
    iku2026Actual: "5,43%",
    activities: [
      { no: 1, title: "Peningkatan Kepesertaan KB Jangka Panjang", volume: "610 Aseptor", budgetRp: 616545000, budgetFormatted: "Rp 616.545.000" },
      { no: 2, title: "Bantuan Penyediaan Permakanan", volume: "1.564 Orang", budgetRp: 383266420, budgetFormatted: "Rp 383.266.420" },
      { no: 3, title: "Sarana dan Prasarana untuk Masjid", volume: "44 DKM", budgetRp: 252560000, budgetFormatted: "Rp 252.560.000" },
      { no: 4, title: "Bantuan Rumah Layak Huni", volume: "115 Rumah Diperbaiki", budgetRp: 1150000000, budgetFormatted: "Rp 1.150.000.000" },
      { no: 5, title: "Rehab Bangunan Pasca Bencana", volume: "59 Bangunan", budgetRp: 374300000, budgetFormatted: "Rp 374.300.000" },
      { no: 6, title: "BPJS Kesehatan untuk DKM dan Dhuafa", volume: "8.365 Penerima Manfaat", budgetRp: 290702500, budgetFormatted: "Rp 290.702.500" },
      { no: 7, title: "Fasilitasi Bantuan Sosial Kesejahteraan Keluarga", volume: "7.320 Penerima Manfaat", budgetRp: 4978523650, budgetFormatted: "Rp 4.978.523.650" },
      { no: 8, title: "Bantuan Modal Usaha Mikro", volume: "613 Penerima Manfaat", budgetRp: 613000000, budgetFormatted: "Rp 613.000.000" },
    ],
  },
];

export const RECONCILIATION_ITEMS: ReconciliationItem[] = [
  {
    field: "Efektivitas 6 Pilar",
    category: "Ringkasan",
    finalDec31: "99,02% (rata-rata eksak 99,018%)",
    videoNov24: "95,60% (sementara)",
    naskahPdf: "99,02% (dari 98,94% di 2025)",
    chartPdf: "99,02%",
    deltaNote: "+3,42 poin menuju penutupan tahun.",
    status: "progres",
  },
  {
    field: "Total Realisasi Anggaran",
    category: "Ringkasan",
    finalDec31: "Rp 82.900.855.332",
    videoNov24: "Rp 51,41 M",
    naskahPdf: "Rp 82,90 Miliar",
    chartPdf: "Rp 82.900.855.332,-",
    deltaNote: "+Rp 31.490.855.332 (+61,3% dari 24 Nov). Jumlah 6 pilar cocok Rp 0 selisih.",
    status: "progres",
  },
  {
    field: "Berdaya Pangan",
    category: "Pilar",
    finalDec31: "99,50% · Rp 11.647.511.628",
    videoNov24: "97,43% · Rp 11,66 M",
    naskahPdf: "99,50% · Rp 11,65 M",
    chartPdf: "99,50%",
    deltaNote: "Serapan anggaran final 99,59%.",
    status: "sinkron",
  },
  {
    field: "Berdaya Lokal",
    category: "Pilar",
    finalDec31: "99,99% · Rp 4.296.350.749",
    videoNov24: "100% · Rp 3,14 M",
    naskahPdf: "99,99% · Rp 4,30 M",
    chartPdf: "99,99%",
    deltaNote: "Serapan anggaran naik dari 75,18% ke 97,94% (+Rp 1,16 M).",
    status: "progres",
  },
  {
    field: "Berdaya Pacu",
    category: "Pilar",
    finalDec31: "99,31% · Rp 11.392.950.645",
    videoNov24: "89,87% · Rp 5,59 M",
    naskahPdf: "99,31% · Rp 11,39 M",
    chartPdf: "99,31%",
    deltaNote: "Serapan anggaran naik dari 51,76% ke 96,94% (+Rp 5,80 M).",
    status: "progres",
  },
  {
    field: "Berdaya Didik",
    category: "Pilar",
    finalDec31: "98,44% · Rp 10.766.242.978",
    videoNov24: "23,46% (Sem. I) · Rp 5,27 M",
    naskahPdf: "90,22% · Rp 10,33 M",
    chartPdf: "98,44%",
    deltaNote: "Naskah PDF memuat angka draf (90,22% · Rp 10,33 M). Dipakai Laporan Final Hal. 15.",
    status: "koreksi",
  },
  {
    field: "Berdaya Tahan",
    category: "Pilar",
    finalDec31: "98,44% · Rp 33.333.612.559",
    videoNov24: "53,36% · Rp 22,41 M",
    naskahPdf: "98,44% · Rp 33,33 M",
    chartPdf: "98,44%",
    deltaNote: "Porsi terbesar (40,2% total anggaran). Melonjak +Rp 10,92 M.",
    status: "progres",
  },
  {
    field: "Berdaya Bantu",
    category: "Pilar",
    finalDec31: "98,43% · Rp 11.464.186.773",
    videoNov24: "63,70% · Rp 3,34 M",
    naskahPdf: "98,43% · Rp 11,46 M",
    chartPdf: "99,43% (salah ketik)",
    deltaNote: "Grafik Hal. 4 menulis 99,43%, tetapi verifikasi rata-rata 6 pilar membuktikan 98,43% (Hal. 21) = 99,02%.",
    status: "koreksi",
  },
  {
    field: "Laju Pertumbuhan Ekonomi (LPE)",
    category: "Makro",
    finalDec31: "5,00% (Stabil)",
    videoNov24: "—",
    naskahPdf: "Stabil di 5,00%",
    chartPdf: "5,00% (Stabil)",
    deltaNote: "Basis tahun 2025 tercatat 5,13%, terjaga stabil di 5,00% pada tahun 2026.",
    status: "sinkron",
  },
];

// 12 direct, dignified, authoritative Indonesian scenes (~02:58 total) with intervention framing,
// strict ascending activity order, and zero bracketed headers read aloud
export const INITIAL_SCENES: SceneItem[] = [
  {
    id: "scene-01",
    index: 1,
    code: "01",
    title: "Banjar Berdaya Bangun Masagi",
    subtitle: "Kaleidoskop Capaian Kinerja Pemerintah Kota Banjar 2026",
    kind: "opening",
    durationSec: 16,
    accentHex: "#d4a64a",
    photo: ASSETS.kantorHero,
    defaultNarration:
      "Semangat Banjar Berdaya Bangun Masagi terus mendorong akselerasi pembangunan Kota Banjar secara nyata dan berkelanjutan. Komitmen ini tercermin jelas dari peningkatan indikator ekonomi makro tahun 2025 ke 2026.",
    cues: [
      { id: "c1-1", label: "Tajuk & Lambang", startRatio: 0.0, endRatio: 0.52, targetKey: "title", keyword: "semangat banjar berdaya" },
      { id: "c1-2", label: "Pimpinan Daerah", startRatio: 0.52, endRatio: 1.0, targetKey: "leaders", keyword: "komitmen ini" },
    ],
  },
  {
    id: "scene-02",
    index: 2,
    code: "02",
    title: "Kota Banjar di Jawa Barat",
    subtitle: "Letak wilayah di ujung tenggara Jawa Barat & 4 kecamatan administratif",
    kind: "map-overview",
    durationSec: 15,
    accentHex: "#ff3a82",
    photo: ASSETS.mapBanjar,
    defaultNarration:
      "Kota Banjar berada di ujung tenggara Provinsi Jawa Barat, berbatasan dengan Kabupaten Ciamis dan Cilacap. Wilayahnya mencakup empat kecamatan: Banjar, Purwaharja, Pataruman, dan Langensari.",
    cues: [
      { id: "c2m-1", label: "Peta Jawa Barat", startRatio: 0.0, endRatio: 0.56, targetKey: "jabar", keyword: "kota banjar" },
      { id: "c2m-2", label: "Kec. Banjar", startRatio: 0.56, endRatio: 0.68, targetKey: "banjar", keyword: "banjar, purwaharja" },
      { id: "c2m-3", label: "Kec. Purwaharja", startRatio: 0.68, endRatio: 0.79, targetKey: "purwaharja", keyword: "purwaharja" },
      { id: "c2m-4", label: "Kec. Pataruman", startRatio: 0.79, endRatio: 0.9, targetKey: "pataruman", keyword: "pataruman" },
      { id: "c2m-5", label: "Kec. Langensari", startRatio: 0.9, endRatio: 1.0, targetKey: "langensari", keyword: "langensari" },
    ],
  },
  {
    id: "scene-03",
    index: 3,
    code: "03",
    title: "Indikator Makro 2025 ke 2026",
    subtitle: "Empat tolok ukur utama kesejahteraan warga Kota Banjar",
    kind: "macro",
    durationSec: 27,
    accentHex: "#d4a64a",
    photo: ASSETS.kantorHero,
    defaultNarration:
      "Indeks Pembangunan Manusia meningkat dari 75,54 menjadi 76,25. Angka kemiskinan ditekan dari 5,73% menjadi 5,43%. Tingkat Pengangguran Terbuka turun dari 5,26% menjadi 5,13%, sementara Laju Pertumbuhan Ekonomi terjaga stabil di 5,00% pada 2026.",
    cues: [
      { id: "c3m-1", label: "IPM 76,25", startRatio: 0.0, endRatio: 0.25, targetKey: "ipm", keyword: "indeks pembangunan manusia" },
      { id: "c3m-2", label: "Kemiskinan 5,43%", startRatio: 0.25, endRatio: 0.48, targetKey: "kemiskinan", keyword: "angka kemiskinan" },
      { id: "c3m-3", label: "Tingkat Pengangguran Terbuka 5,13%", startRatio: 0.48, endRatio: 0.75, targetKey: "tpt", keyword: "tingkat pengangguran terbuka" },
      { id: "c3m-4", label: "LPE 5,00%", startRatio: 0.75, endRatio: 1.0, targetKey: "lpe", keyword: "laju pertumbuhan" },
    ],
  },
  {
    id: "scene-04",
    index: 4,
    code: "04",
    title: "Enam Pilar Program Berdaya",
    subtitle: "Intervensi terpadu yang menyentuh kebutuhan dasar masyarakat",
    kind: "pillars-grid",
    durationSec: 13,
    accentHex: "#d4a64a",
    photo: ASSETS.kantorHero,
    defaultNarration:
      "Keberhasilan pertumbuhan makro ini ditopang enam pilar utama: Berdaya Pangan, Berdaya Lokal, Berdaya Pacu, Berdaya Didik, Berdaya Tahan, serta Berdaya Bantu.",
    cues: [
      { id: "c4p-1", label: "Pangan", startRatio: 0.36, endRatio: 0.47, targetKey: "pangan", keyword: "berdaya pangan" },
      { id: "c4p-2", label: "Lokal", startRatio: 0.47, endRatio: 0.58, targetKey: "lokal", keyword: "berdaya lokal" },
      { id: "c4p-3", label: "Pacu", startRatio: 0.58, endRatio: 0.69, targetKey: "pacu", keyword: "berdaya pacu" },
      { id: "c4p-4", label: "Didik", startRatio: 0.69, endRatio: 0.79, targetKey: "didik", keyword: "berdaya didik" },
      { id: "c4p-5", label: "Tahan", startRatio: 0.79, endRatio: 0.9, targetKey: "tahan", keyword: "berdaya tahan" },
      { id: "c4p-6", label: "Bantu", startRatio: 0.9, endRatio: 1.0, targetKey: "bantu", keyword: "berdaya bantu" },
    ],
  },
  {
    id: "scene-05",
    index: 5,
    code: "05",
    title: "Rekonsiliasi Final 31 Desember 2026",
    subtitle: "Efektivitas pilar Berdaya & akumulasi realisasi anggaran final",
    kind: "summary-gauge",
    durationSec: 30,
    accentHex: "#d4a64a",
    photo: ASSETS.kantorHero,
    defaultNarration:
      "Efektivitas pilar Berdaya menopang capaian kinerja daerah dari 98,94% pada 2025, melesat dari catatan 24 November 95,60%, menjadi 99,02% pada akhir 2026. Akumulasi realisasi anggarannya bertambah 31,49 miliar hingga tepat 82,90 miliar rupiah.",
    cues: [
      { id: "c5g-0", label: "Capaian 2025", startRatio: 0.0, endRatio: 0.36, targetKey: "baseline", keyword: "efektivitas" },
      { id: "c5g-1", label: "24 Nov 95,60%", startRatio: 0.36, endRatio: 0.54, targetKey: "nov24", keyword: "catatan 24 november" },
      { id: "c5g-2", label: "Final 99,02%", startRatio: 0.54, endRatio: 0.72, targetKey: "final", keyword: "menjadi 99,02" },
      { id: "c5g-3", label: "Lonjakan +Rp 31,49 M", startRatio: 0.72, endRatio: 1.0, targetKey: "delta", keyword: "bertambah" },
    ],
  },
  {
    id: "scene-06",
    index: 6,
    code: "06",
    title: "Berdaya Pangan",
    subtitle: "Pilar 01 · Intervensi kemandirian & ketahanan pangan lokal",
    kind: "pillar-detail",
    pillarId: "pangan",
    durationSec: 41,
    accentHex: "#10b981",
    photo: "/assets/aistudio/Berdaya_Pangan_10294ce9.jpg",
    defaultNarration:
      "Pilar satu, Berdaya Pangan, mengintervensi kemandirian pangan lokal. Satu, perbanyakan benih 20 ton. Dua, pengendalian OPT 262,5 hektar. Tiga, irigasi permukaan 499 meter. Empat, serap gabah oleh BULOG 1.554,5 ton. Lima, Gerakan Pangan Murah. Enam, irigasi tersier 11 lokasi. Tujuh, pengawasan sertifikat pangan. Delapan, penanganan dampak iklim 395 hektar. Capaian 99,50%, anggaran 11,65 miliar rupiah.",
    cues: [
      { id: "c6-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.16, targetKey: "intervensi", keyword: "pilar satu" },
      { id: "c6-1", label: "1. Benih", startRatio: 0.16, endRatio: 0.25, targetKey: "act-0", keyword: "satu, perbanyakan" },
      { id: "c6-2", label: "2. OPT", startRatio: 0.25, endRatio: 0.35, targetKey: "act-1", keyword: "dua, pengendalian" },
      { id: "c6-3", label: "3. Irigasi Permukaan", startRatio: 0.35, endRatio: 0.46, targetKey: "act-2", keyword: "tiga, irigasi" },
      { id: "c6-4", label: "4. Serap Gabah", startRatio: 0.46, endRatio: 0.58, targetKey: "act-3", keyword: "empat, serap gabah" },
      { id: "c6-5", label: "5. Pangan Murah", startRatio: 0.58, endRatio: 0.66, targetKey: "act-4", keyword: "lima, gerakan" },
      { id: "c6-6", label: "6. Irigasi Tersier", startRatio: 0.66, endRatio: 0.74, targetKey: "act-5", keyword: "enam, irigasi" },
      { id: "c6-7", label: "7. Sertifikat Pangan", startRatio: 0.74, endRatio: 0.82, targetKey: "act-6", keyword: "tujuh, pengawasan" },
      { id: "c6-8", label: "8. Dampak Iklim", startRatio: 0.82, endRatio: 0.91, targetKey: "act-7", keyword: "delapan, penanganan" },
      { id: "c6-9", label: "Capaian 99,50%", startRatio: 0.91, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 99,50" },
    ],
  },
  {
    id: "scene-07",
    index: 7,
    code: "07",
    title: "Berdaya Lokal",
    subtitle: "Pilar 02 · Intervensi UMKM & perluasan lapangan kerja",
    kind: "pillar-detail",
    pillarId: "lokal",
    durationSec: 35,
    accentHex: "#f59e0b",
    photo: "/assets/aistudio/Berdaya_Lokal_fe0a2e33.jpg",
    defaultNarration:
      "Pilar dua, Berdaya Lokal, mengintervensi UMKM dan lapangan kerja. Satu, pelatihan kerja 144 orang. Dua, riset teknologi dan inovasi. Tiga, bursa kerja online. Empat, informasi pasar kerja 2.900 orang. Lima, pemberdayaan 525 UMKM. Enam, fasilitasi sarana distribusi perdagangan. Capaian 99,99%, anggaran 4,30 miliar rupiah.",
    cues: [
      { id: "c7-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.2, targetKey: "intervensi", keyword: "pilar dua" },
      { id: "c7-1", label: "1. Pelatihan Kerja", startRatio: 0.2, endRatio: 0.32, targetKey: "act-0", keyword: "satu, pelatihan" },
      { id: "c7-2", label: "2. Riset & Inovasi", startRatio: 0.32, endRatio: 0.44, targetKey: "act-1", keyword: "dua, riset" },
      { id: "c7-3", label: "3. Job Fair Online", startRatio: 0.44, endRatio: 0.54, targetKey: "act-2", keyword: "tiga, bursa kerja" },
      { id: "c7-4", label: "4. Pasar Kerja", startRatio: 0.54, endRatio: 0.67, targetKey: "act-3", keyword: "empat, informasi" },
      { id: "c7-5", label: "5. 525 UMKM", startRatio: 0.67, endRatio: 0.77, targetKey: "act-4", keyword: "lima, pemberdayaan" },
      { id: "c7-6", label: "6. Distribusi Dagang", startRatio: 0.77, endRatio: 0.89, targetKey: "act-5", keyword: "enam, fasilitasi" },
      { id: "c7-7", label: "Capaian 99,99%", startRatio: 0.89, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 99,99" },
    ],
  },
  {
    id: "scene-08",
    index: 8,
    code: "08",
    title: "Berdaya Pacu",
    subtitle: "Pilar 03 · Intervensi infrastruktur dasar & Zona KHAS",
    kind: "pillar-detail",
    pillarId: "pacu",
    durationSec: 36,
    accentHex: "#38bdf8",
    photo: "/assets/aistudio/Berdaya_Pacu_352f83a6.jpg",
    defaultNarration:
      "Pilar tiga, Berdaya Pacu, mengintervensi infrastruktur dasar dan Zona KHAS. Satu, sarana 9 kelurahan. Dua, pemeliharaan 30 kilometer jalan. Tiga, 3.500 perlengkapan jalan. Empat, 8 jembatan. Lima, rehabilitasi 116 perlengkapan jalan. Enam, penanganan sampah TPA. Tujuh, operasi SPAM. Delapan, sarana olahraga. Capaian 99,31%, anggaran 11,39 miliar rupiah.",
    cues: [
      { id: "c8-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.2, targetKey: "intervensi", keyword: "pilar tiga" },
      { id: "c8-1", label: "1. Sarpras 9 Kel.", startRatio: 0.2, endRatio: 0.29, targetKey: "act-0", keyword: "satu, sarana" },
      { id: "c8-2", label: "2. Jalan 30 km", startRatio: 0.29, endRatio: 0.4, targetKey: "act-1", keyword: "dua, pemeliharaan" },
      { id: "c8-3", label: "3. 3.500 Perlengkapan", startRatio: 0.4, endRatio: 0.51, targetKey: "act-2", keyword: "tiga, 3.500" },
      { id: "c8-4", label: "4. 8 Jembatan", startRatio: 0.51, endRatio: 0.58, targetKey: "act-3", keyword: "empat, 8 jembatan" },
      { id: "c8-5", label: "5. Rehab 116 Unit", startRatio: 0.58, endRatio: 0.69, targetKey: "act-4", keyword: "lima, rehabilitasi" },
      { id: "c8-6", label: "6. Sampah TPA", startRatio: 0.69, endRatio: 0.77, targetKey: "act-5", keyword: "enam, penanganan" },
      { id: "c8-7", label: "7. Operasi SPAM", startRatio: 0.77, endRatio: 0.84, targetKey: "act-6", keyword: "tujuh, operasi" },
      { id: "c8-8", label: "8. Sarana Olahraga", startRatio: 0.84, endRatio: 0.91, targetKey: "act-7", keyword: "delapan, sarana" },
      { id: "c8-9", label: "Capaian 99,31%", startRatio: 0.91, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 99,31" },
    ],
  },
  {
    id: "scene-09",
    index: 9,
    code: "09",
    title: "Berdaya Didik",
    subtitle: "Pilar 04 · Intervensi SDM, PAUD, pesantren & karakter",
    kind: "pillar-detail",
    pillarId: "didik",
    durationSec: 39,
    accentHex: "#a78bfa",
    photo: "/assets/aistudio/Berdaya_Didik-Berdaya_Didik_Bantuan_Pendidikan_1_Juta_Per-Siswa_f5ece843.jpg",
    defaultNarration:
      "Pilar empat, Berdaya Didik, mengintervensi mutu SDM dan pendidikan keagamaan. Satu, insentif 1.400 Guru Diniyah. Dua, 3.060 Guru RA. Tiga, 2.820 Guru TPQ. Empat, operasional 189 PAUD. Lima, 8.316 Imam dan Muazin. Enam, beasiswa murid dan santri. Tujuh, insentif Guru Ngaji. Delapan, operasional 50 pesantren. Capaian 98,44%, anggaran 10,77 miliar rupiah.",
    cues: [
      { id: "c9-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.21, targetKey: "intervensi", keyword: "pilar empat" },
      { id: "c9-1", label: "1. Guru Diniyah", startRatio: 0.21, endRatio: 0.31, targetKey: "act-0", keyword: "satu, insentif" },
      { id: "c9-2", label: "2. Guru RA", startRatio: 0.31, endRatio: 0.38, targetKey: "act-1", keyword: "dua, 3.060" },
      { id: "c9-3", label: "3. Guru TPQ", startRatio: 0.38, endRatio: 0.46, targetKey: "act-2", keyword: "tiga, 2.820" },
      { id: "c9-4", label: "4. 189 PAUD", startRatio: 0.46, endRatio: 0.55, targetKey: "act-3", keyword: "empat, operasional" },
      { id: "c9-5", label: "5. Imam & Muazin", startRatio: 0.55, endRatio: 0.65, targetKey: "act-4", keyword: "lima, 8.316" },
      { id: "c9-6", label: "6. Beasiswa", startRatio: 0.65, endRatio: 0.75, targetKey: "act-5", keyword: "enam, beasiswa" },
      { id: "c9-7", label: "7. Guru Ngaji", startRatio: 0.75, endRatio: 0.82, targetKey: "act-6", keyword: "tujuh, insentif" },
      { id: "c9-8", label: "8. 50 Pesantren", startRatio: 0.82, endRatio: 0.91, targetKey: "act-7", keyword: "delapan, operasional" },
      { id: "c9-9", label: "Capaian 98,44%", startRatio: 0.91, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 98,44" },
    ],
  },
  {
    id: "scene-10",
    index: 10,
    code: "10",
    title: "Berdaya Tahan",
    subtitle: "Pilar 05 · Intervensi jaminan kesehatan & ketahanan sosial",
    kind: "pillar-detail",
    pillarId: "tahan",
    durationSec: 38,
    accentHex: "#fb7185",
    photo: "/assets/banjar/pilar_05_tahan.jpg",
    defaultNarration:
      "Pilar lima, Berdaya Tahan, mengintervensi kesehatan dan ketahanan sosial. Satu, BPJS 49.000 orang. Dua, layanan gizi 2.032 penerima. Tiga, insentif 1.143 RT dan 297 RW. Empat, kesehatan lingkungan 10 Puskesmas. Lima, layanan tuberkulosis 6.219 penerima. Enam, penyakit menular dan tidak menular 10 Puskesmas. Capaian 98,44%, anggaran 33,33 miliar rupiah.",
    cues: [
      { id: "c10-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.21, targetKey: "intervensi", keyword: "pilar lima" },
      { id: "c10-1", label: "1. BPJS 49.000", startRatio: 0.21, endRatio: 0.31, targetKey: "act-0", keyword: "satu, bpjs" },
      { id: "c10-2", label: "2. Gizi 2.032", startRatio: 0.31, endRatio: 0.42, targetKey: "act-1", keyword: "dua, layanan" },
      { id: "c10-3", label: "3. RT & RW", startRatio: 0.42, endRatio: 0.55, targetKey: "act-2", keyword: "tiga, insentif" },
      { id: "c10-4", label: "4. Kes. Lingkungan", startRatio: 0.55, endRatio: 0.67, targetKey: "act-3", keyword: "empat, kesehatan" },
      { id: "c10-5", label: "5. Tuberkulosis", startRatio: 0.67, endRatio: 0.78, targetKey: "act-4", keyword: "lima, layanan" },
      { id: "c10-6", label: "6. Menular & PTM", startRatio: 0.78, endRatio: 0.9, targetKey: "act-5", keyword: "enam, penyakit" },
      { id: "c10-7", label: "Capaian 98,44%", startRatio: 0.9, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 98,44" },
    ],
  },
  {
    id: "scene-11",
    index: 11,
    code: "11",
    title: "Berdaya Bantu",
    subtitle: "Pilar 06 · Intervensi perlindungan sosial lansia & dhuafa",
    kind: "pillar-detail",
    pillarId: "bantu",
    durationSec: 48,
    accentHex: "#eab308",
    photo: "/assets/aistudio/Berdaya_Bantu_f7437a48.jpg",
    defaultNarration:
      "Pilar enam, Berdaya Bantu, mengintervensi perlindungan sosial warga rentan. Satu, KB jangka panjang 610 aseptor. Dua, permakanan 1.564 orang. Tiga, sarana 44 DKM masjid. Empat, 115 Rumah Layak Huni. Lima, rehab 59 bangunan bencana. Enam, BPJS 8.365 DKM dan dhuafa. Tujuh, bansos keluarga 7.320 penerima. Delapan, modal usaha mikro 613 penerima. Capaian 98,43%, anggaran 11,46 miliar rupiah.",
    cues: [
      { id: "c11-0", label: "Intervensi", startRatio: 0.0, endRatio: 0.19, targetKey: "intervensi", keyword: "pilar enam" },
      { id: "c11-1", label: "1. KB 610 Aseptor", startRatio: 0.19, endRatio: 0.28, targetKey: "act-0", keyword: "satu, kb" },
      { id: "c11-2", label: "2. Permakanan", startRatio: 0.28, endRatio: 0.36, targetKey: "act-1", keyword: "dua, permakanan" },
      { id: "c11-3", label: "3. 44 DKM Masjid", startRatio: 0.36, endRatio: 0.44, targetKey: "act-2", keyword: "tiga, sarana" },
      { id: "c11-4", label: "4. 115 RTLH", startRatio: 0.44, endRatio: 0.53, targetKey: "act-3", keyword: "empat, 115" },
      { id: "c11-5", label: "5. 59 Rehab", startRatio: 0.53, endRatio: 0.62, targetKey: "act-4", keyword: "lima, rehab" },
      { id: "c11-6", label: "6. BPJS Dhuafa", startRatio: 0.62, endRatio: 0.72, targetKey: "act-5", keyword: "enam, bpjs" },
      { id: "c11-7", label: "7. Bansos 7.320", startRatio: 0.72, endRatio: 0.82, targetKey: "act-6", keyword: "tujuh, bansos" },
      { id: "c11-8", label: "8. Modal Mikro", startRatio: 0.82, endRatio: 0.91, targetKey: "act-7", keyword: "delapan, modal" },
      { id: "c11-9", label: "Capaian 98,43%", startRatio: 0.91, endRatio: 1.0, targetKey: "kpi", keyword: "capaian 98,43" },
    ],
  },
  {
    id: "scene-12",
    index: 12,
    code: "12",
    title: "Penutup & Sinergi Berkelanjutan",
    subtitle: "Sinergi Pemerintah dan Masyarakat Kota Banjar di Provinsi Jawa Barat",
    kind: "closing",
    durationSec: 17,
    accentHex: "#d4a64a",
    photo: ASSETS.kantorClosing,
    defaultNarration:
      "Capaian indikator makro dan realisasi program ini menjadi bukti nyata sinergi Pemerintah dan Masyarakat Kota Banjar di Provinsi Jawa Barat. Mari bersama melanjutkan pemulihan dan pembangunan Kota Banjar. Banjar Berdaya, Bangun Masagi!",
    cues: [
      { id: "c12-1", label: "Sinergi & Rekap", startRatio: 0.0, endRatio: 0.72, targetKey: "summary", keyword: "capaian indikator" },
      { id: "c12-2", label: "Banjar Berdaya", startRatio: 0.72, endRatio: 1.0, targetKey: "tagline", keyword: "banjar berdaya" },
    ],
  },
];

export const TOTAL_DURATION_SEC = INITIAL_SCENES.reduce((acc, s) => acc + s.durationSec, 0);

export function formatTimeMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatRupiahFull(amount: number): string {
  return "Rp " + Math.round(amount).toLocaleString("id-ID");
}

export function getPillarById(id?: PillarData["id"]): PillarData | undefined {
  return PILLARS.find((p) => p.id === id);
}

// Indonesian spoken-time weight estimator so numbers (e.g. "1.554,5", "262,5", "99,50%"),
// acronyms (e.g. "OPT", "SPAM", "TPQ"), and sentence pauses map accurately to real audio timing
// without altering a single character sent to TTS.
const ACRONYM_WEIGHTS: Record<string, number> = {
  tpt: 28,
  ipm: 10,
  lpe: 9,
  opt: 9,
  tpa: 9,
  spam: 7,
  tpq: 10,
  paud: 6,
  ra: 7,
  sd: 7,
  smp: 10,
  kb: 7,
  dkm: 10,
  rt: 7,
  rw: 8,
  bpjs: 12,
  umkm: 12,
  bulog: 6,
  khas: 5,
  sdm: 10,
};

const UNIT_WEIGHTS = [3, 4, 3, 4, 5, 4, 4, 5, 7, 8]; // nol..sembilan

function estimateIntWeight(intDigits: string): number {
  const trimmed = intDigits.replace(/^0+/, "") || "0";
  const val = parseInt(trimmed, 10);
  if (!Number.isFinite(val)) return intDigits.length * 6;
  if (val < 10) return UNIT_WEIGHTS[val];
  if (val === 10 || val === 11) return 7; // sepuluh / sebelas
  if (val < 20) return UNIT_WEIGHTS[val - 10] + 6; // "... belas"
  if (val < 100) {
    const tens = Math.floor(val / 10);
    const units = val % 10;
    return UNIT_WEIGHTS[tens] + 6 + (units > 0 ? UNIT_WEIGHTS[units] + 1 : 0);
  }
  if (val < 1000) {
    const hundreds = Math.floor(val / 100);
    const rem = val % 100;
    const hW = hundreds === 1 ? 8 : UNIT_WEIGHTS[hundreds] + 6; // "seratus" vs "lima ratus"
    return hW + (rem > 0 ? estimateIntWeight(String(rem)) + 1 : 0);
  }
  if (val < 1_000_000) {
    const thousands = Math.floor(val / 1000);
    const rem = val % 1000;
    const tW = thousands === 1 ? 7 : estimateIntWeight(String(thousands)) + 5; // "seribu" vs "tiga ribu"
    return tW + (rem > 0 ? estimateIntWeight(String(rem)) + 1 : 0);
  }
  return intDigits.length * 6.5;
}

function estimateIndonesianNumberWeight(raw: string): number {
  const hasPercent = raw.endsWith("%");
  const clean = raw.replace(/%/g, "");
  // Format like 1.554,5 or 2026 or 99,50
  const [intPartRaw, decPart] = clean.split(",");
  const intDigits = intPartRaw.replace(/\./g, "");
  let weight = estimateIntWeight(intDigits);

  if (decPart) {
    weight += 5 + decPart.split("").reduce((acc, d) => acc + (UNIT_WEIGHTS[parseInt(d, 10)] ?? 4) + 1, 0); // " koma " + digits
  }
  if (hasPercent) {
    weight += 7; // " persen"
  }
  return Math.max(3, weight);
}

export function buildSpokenWeightMap(text: string): {
  cumulative: number[];
  total: number;
} {
  const n = text.length;
  const cumulative = new Array<number>(n + 1).fill(0);
  let i = 0;

  while (i < n) {
    const rest = text.slice(i);

    // Match numbers with optional thousand dots, decimal comma, and trailing %
    const numMatch = rest.match(/^\d+(?:\.\d{3})*(?:,\d+)?%?/);
    if (numMatch) {
      const token = numMatch[0];
      const w = estimateIndonesianNumberWeight(token);
      for (let k = 0; k < token.length; k++) {
        cumulative[i + k + 1] = cumulative[i + k] + w / token.length;
      }
      i += token.length;
      continue;
    }

    // Match Indonesian words / acronyms
    const wordMatch = rest.match(/^[A-Za-zÀ-ÿ]+/);
    if (wordMatch) {
      const token = wordMatch[0];
      const low = token.toLowerCase();
      let w = token.length;
      if (low === "km") {
        w = 9; // "kilometer"
      } else if (Object.prototype.hasOwnProperty.call(ACRONYM_WEIGHTS, low)) {
        w = ACRONYM_WEIGHTS[low];
      }
      for (let k = 0; k < token.length; k++) {
        cumulative[i + k + 1] = cumulative[i + k] + w / token.length;
      }
      i += token.length;
      continue;
    }

    // Punctuation pause timing weights
    const ch = text[i];
    let w = 0.85;
    if (ch === "." || ch === "!" || ch === "?") {
      w = 6.5; // crisp broadcast full-stop pause
    } else if (ch === ";" || ch === ":") {
      w = 4.0;
    } else if (ch === ",") {
      w = 2.8;
    } else if (ch === " ") {
      w = 0.6;
    }
    cumulative[i + 1] = cumulative[i] + w;
    i += 1;
  }

  return { cumulative, total: Math.max(1, cumulative[n]) };
}

// Resolves cue [startRatio, endRatio] directly from the spoken-time weighted position of each keyword
// so the light pointer and blinking highlights lock onto the exact moment every item is spoken.
export function resolveSceneCues(scene: SceneItem, narrationText: string): SceneCue[] {
  const lower = narrationText.toLowerCase();
  const { cumulative, total } = buildSpokenWeightMap(narrationText);

  const computed = scene.cues.map((cue) => {
    if (!cue.keyword) {
      return { ...cue };
    }
    const idx = lower.indexOf(cue.keyword.toLowerCase());
    if (idx < 0) {
      return { ...cue };
    }
    const ratio = cumulative[idx] / total;
    return {
      ...cue,
      startRatio: Math.max(0, Math.min(0.96, ratio)),
    };
  });

  // Ensure strictly monotonic start times and clean contiguous end boundaries
  for (let i = 1; i < computed.length; i++) {
    if (computed[i].startRatio <= computed[i - 1].startRatio + 0.015) {
      computed[i].startRatio = Math.min(0.965, computed[i - 1].startRatio + 0.03);
    }
  }
  for (let i = 0; i < computed.length; i++) {
    computed[i].endRatio =
      i < computed.length - 1 ? computed[i + 1].startRatio : 1.0;
  }

  return computed;
}

export interface SubtitleChunk {
  text: string;
  words: string[];
  wordEndRatios: number[];
  startRatio: number;
  endRatio: number;
}

// Single source of truth for natural sentence-aware subtitle chunking & word timing
// shared identically between live CinemaStage preview and exported MP4 video.
export function buildSubtitleChunks(text: string): SubtitleChunk[] {
  const clean = text.replace(/\[[^\]]*\]/g, " ").replace(/\s{2,}/g, " ").trim();
  if (!clean) return [];
  const rawSentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const segments: string[] = [];
  for (const s of rawSentences) {
    const words = s.split(/\s+/);
    if (words.length <= 16) {
      segments.push(s);
    } else {
      const clauses = s.split(/(?<=[,;:])\s+/).filter(Boolean);
      let acc = "";
      for (const cl of clauses) {
        const nextLen = (acc + " " + cl).trim().split(/\s+/).length;
        if (acc && nextLen > 14) {
          segments.push(acc.trim());
          acc = cl;
        } else {
          acc = (acc + " " + cl).trim();
        }
      }
      if (acc.trim()) segments.push(acc.trim());
    }
  }

  const { cumulative, total } = buildSpokenWeightMap(segments.join(" "));
  let charCursor = 0;
  return segments.map((seg, idx) => {
    const startRatio = cumulative[charCursor] / total;
    charCursor += seg.length;
    const endPos = Math.min(cumulative.length - 1, charCursor);
    const endRatio = idx === segments.length - 1 ? 1.0 : cumulative[endPos] / total;
    if (idx < segments.length - 1) {
      charCursor += 1;
    }
    const words = seg.split(/\s+/);
    const localWeights = buildSpokenWeightMap(seg);
    let wCursor = 0;
    const wordEndRatios = words.map((w, wi) => {
      wCursor += w.length;
      const wEndPos = Math.min(localWeights.cumulative.length - 1, wCursor);
      const r =
        wi === words.length - 1 ? 1.0 : localWeights.cumulative[wEndPos] / localWeights.total;
      if (wi < words.length - 1) wCursor += 1;
      return r;
    });
    return {
      text: seg,
      words,
      wordEndRatios,
      startRatio,
      endRatio,
    };
  });
}

export function generateMarkdownExport(
  scenes: SceneItem[],
  customNarrations: Record<string, string>
): string {
  const lines: string[] = [
    "# Kaleidoskop Capaian Kinerja Pemerintah Kota Banjar 2026",
    "**Tema:** Banjar Berdaya Bangun Masagi",
    "**Wilayah:** Kota Banjar, Provinsi Jawa Barat (4 Kecamatan: Banjar, Purwaharja, Pataruman, Langensari)",
    "**Rujukan Utama:** Laporan Final Program Berdaya per 31 Desember 2026",
    "**Efektivitas Final:** 99,02% (24 Nov 2026: 95,60%)",
    "**Realisasi Anggaran Final:** Rp 82.900.855.332 (24 Nov 2026: Rp 51,41 M)",
    `**Estimasi Durasi:** ${formatTimeMMSS(scenes.reduce((a, b) => a + b.durationSec, 0))} (${scenes.length} scene)`,
    "",
    "## Indikator Makro 2025 vs 2026",
    ...MACRO_INDICATORS.map((m) => {
      const displayName = m.label === m.shortLabel ? m.label : `${m.label} (${m.shortLabel})`;
      return `- **${displayName}:** ${m.value2025.toLocaleString("id-ID")}${m.unit === "%" ? "%" : ""} → ${m.value2026.toLocaleString("id-ID")}${m.unit === "%" ? "%" : ""} (${m.deltaLabel})`;
    }),
    "",
    "## Storyboard & Naskah Voice-Over (12 Scene)",
    "",
  ];

  let elapsed = 0;
  for (const s of scenes) {
    const start = formatTimeMMSS(elapsed);
    elapsed += s.durationSec;
    const end = formatTimeMMSS(elapsed);
    const narration = customNarrations[s.id] ?? s.defaultNarration;
    lines.push(`### Scene ${s.code} · ${s.title} (${start}–${end} · ${s.durationSec}s)`);
    lines.push(`_${s.subtitle}_`);
    lines.push("");
    lines.push(`> ${narration}`);
    lines.push("");
  }

  lines.push("## Catatan Rekonsiliasi Data");
  for (const item of RECONCILIATION_ITEMS) {
    lines.push(
      `- **${item.field}:** Final ${item.finalDec31} | Video 24 Nov: ${item.videoNov24} | Naskah: ${item.naskahPdf} — ${item.deltaNote}`
    );
  }

  return lines.join("\n");
}
