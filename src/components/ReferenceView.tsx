import { ExternalLink, FileText, Film } from "lucide-react";
import { ASSETS } from "../data/kaleidoskopData";

export function ReferenceView() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="border-b border-[#f5f3ee]/10 pb-5">
        <div className="text-xs font-medium text-[#f0c869]">
          Arsip Aset Terlampir
        </div>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Video &amp; Dokumen Referensi Asli
        </h2>
        <p className="mt-1 text-sm text-[#a6a39a] max-w-2xl">
          Seluruh komposisi visual, potret pimpinan daerah, lambang Kota Banjar, foto kegiatan lapangan, serta angka kinerja diambil langsung dari berkas referensi resmi berikut.
        </p>
      </div>

      {/* Embedded reference video */}
      <section className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#f5f3ee]/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Film className="h-4 w-4 text-[#f0c869] shrink-0" />
            <span className="font-medium text-sm text-white truncate">
              Video Referensi Asli · Segmen Program Berdaya (24 November 2026)
            </span>
          </div>
          <a
            href={ASSETS.referenceVideo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#f0c869] hover:underline whitespace-nowrap shrink-0"
          >
            Buka File
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="bg-black p-2 sm:p-4">
          <video
            controls
            preload="metadata"
            className="mx-auto w-full max-h-[540px] rounded-lg"
            src={ASSETS.referenceVideo}
          >
            Browser Anda tidak mendukung pemutaran video HTML5.
          </video>
        </div>
        <div className="px-5 py-3 text-xs text-[#a6a39a] border-t border-[#f5f3ee]/8">
          Catatan: Video referensi memakai snapshot data per 24 November 2026 (95,60% · Rp 51,41 M). Presentasi interaktif utama di tab <strong className="text-white">Panggung</strong> sudah dimutakhirkan ke Laporan Final 31 Desember 2026 (99,02% · Rp 82.900.855.332).
        </div>
      </section>

      {/* PDF document cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#f0c869]">
              <FileText className="h-4 w-4" />
              Rujukan Utama · 23 Halaman
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Laporan Program Berdaya 2026 Final (31 Desember 2026)
            </h3>
            <p className="text-xs text-[#a6a39a] leading-relaxed">
              Sumber angka final 6 pilar, realisasi tepat Rp 82.900.855.332, indikator makro, IKU, OPD pengampu, rincian kegiatan unggulan, serta seluruh foto lapangan dan potret pimpinan daerah.
            </p>
          </div>
          <a
            href={ASSETS.finalReportPdf}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#d4a64a] px-4 py-2 text-xs font-semibold text-[#08080a] hover:bg-[#e5ba5f] transition-colors whitespace-nowrap"
          >
            Lihat PDF Laporan Final
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#a6a39a]">
              <FileText className="h-4 w-4" />
              Panduan Narasi · 1 Halaman
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Naskah Video BERDAYA
            </h3>
            <p className="text-xs text-[#a6a39a] leading-relaxed">
              Naskah pembukaan, penjabaran 6 pilar, dan penutup. Telah disinkronkan ulang untuk memperbarui angka draf Berdaya Didik (90,22% · Rp 10,33 M) ke angka Laporan Final (98,44% · Rp 10,77 M).
            </p>
          </div>
          <a
            href={ASSETS.naskahPdf}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#f5f3ee]/15 bg-[#16161c] px-4 py-2 text-xs font-medium text-white hover:border-[#f0c869]/60 transition-colors whitespace-nowrap"
          >
            Lihat PDF Naskah
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Reference Maps Section */}
      <section className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-5 space-y-4">
        <div>
          <div className="text-xs font-medium text-[#ff6fa4]">Lampiran Geografis</div>
          <h3 className="font-display text-lg font-bold text-white">
            Peta Referensi Jawa Barat &amp; Kota Banjar
          </h3>
          <p className="text-xs text-[#a6a39a]">
            Kedua peta ini diintegrasikan langsung pada Scene 02 dengan animasi beacon lokasi Kota Banjar di Provinsi Jawa Barat dan penanda 4 kecamatan.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#f5f3ee]/10 bg-[#0b0b0f] p-3 space-y-2">
            <img
              src={ASSETS.mapJabarOriginal}
              alt="Peta Provinsi Jawa Barat asli"
              referrerPolicy="no-referrer"
              className="w-full max-h-60 object-contain rounded bg-white p-2"
            />
            <div className="text-xs text-[#c7c3b8]">
              Peta Provinsi Jawa Barat (posisi Kota Banjar ditandai warna merah muda di ujung tenggara).
            </div>
          </div>
          <div className="rounded-lg border border-[#f5f3ee]/10 bg-[#0b0b0f] p-3 space-y-2">
            <img
              src={ASSETS.mapBanjarOriginal}
              alt="Peta Administratif Kota Banjar asli"
              referrerPolicy="no-referrer"
              className="w-full max-h-60 object-contain rounded bg-white p-2"
            />
            <div className="text-xs text-[#c7c3b8]">
              Peta Administratif Kota Banjar: Kec. Banjar, Kec. Purwaharja, Kec. Pataruman, dan Kec. Langensari.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
