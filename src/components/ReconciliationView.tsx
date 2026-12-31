import {
  MACRO_INDICATORS,
  PILLARS,
  RECONCILIATION_ITEMS,
  SUMMARY_METRICS,
} from "../data/kaleidoskopData";

export function ReconciliationView() {
  const maxAnggaran = Math.max(...PILLARS.map((p) => p.anggaranFinalRp));

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Intro */}
      <div className="border-b border-[#f5f3ee]/10 pb-5">
        <div className="text-xs font-medium text-[#f0c869]">
          Audit Transparan · Tiga Sumber Resmi
        </div>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Rekonsiliasi Data 2026
        </h2>
        <p className="mt-1 text-sm text-[#a6a39a] max-w-3xl">
          Laporan Final Program Berdaya per 31 Desember 2026 digunakan sebagai rujukan utama. Tabel berikut menyandingkannya secara terbuka dengan snapshot video 24 November 2026, draf Naskah PDF, serta grafik batang PDF halaman 4.
        </p>
      </div>

      {/* Top KPI summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#d4a64a]/35 bg-[#12110e] p-4">
          <div className="text-xs text-[#a6a39a]">Efektivitas Final 31 Des</div>
          <div className="mt-1 font-mono text-2xl font-bold text-gold-gradient tabular-nums">
            99,02%
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#a6a39a] tabular-nums">
            24 Nov: 95,60% ({SUMMARY_METRICS.deltaEfektivitas})
          </div>
        </div>
        <div className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-4">
          <div className="text-xs text-[#a6a39a]">Realisasi Tepat 6 Pilar</div>
          <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
            {SUMMARY_METRICS.realisasiFinalFormatted}
          </div>
          <div className="mt-1 text-[11px] text-[#10b981]">
            Selisih jumlah 6 pilar: Rp 0 (cocok 100%)
          </div>
        </div>
        <div className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-4">
          <div className="text-xs text-[#a6a39a]">Snapshot Video 24 Nov</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {SUMMARY_METRICS.realisasiNov24Short}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#a6a39a] tabular-nums">
            Kinerja sementara 95,60%
          </div>
        </div>
        <div className="rounded-xl border border-[#f5f3ee]/12 bg-[#101014] p-4">
          <div className="text-xs text-[#a6a39a]">Akselerasi Akhir Tahun</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#10b981] tabular-nums">
            {SUMMARY_METRICS.deltaRealisasiShort}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#a6a39a] tabular-nums">
            +61,3% sejak 24 November 2026
          </div>
        </div>
      </div>

      {/* Visual comparison bar chart: 24 Nov vs 31 Des */}
      <section className="rounded-xl border border-[#f5f3ee]/10 bg-[#101014] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Perbandingan Realisasi Anggaran per Pilar
            </h3>
            <p className="text-xs text-[#a6a39a]">
              Lonjakan serapan dari snapshot 24 November menuju penutupan 31 Desember 2026
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#a6a39a]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#f5f3ee]/28" />
              24 Nov 2026
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#d4a64a]" />
              31 Des 2026 (Final)
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {PILLARS.map((p) => {
            const novW = (p.anggaranNov24Rp / maxAnggaran) * 100;
            const decW = (p.anggaranFinalRp / maxAnggaran) * 100;
            return (
              <div key={p.id} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <div className="font-medium text-white">
                    <span className="font-mono mr-2" style={{ color: p.accentHex }}>
                      {p.number}
                    </span>
                    {p.name}
                  </div>
                  <div className="font-mono tabular-nums text-[11px] text-[#a6a39a]">
                    <span>{p.anggaranNov24Short}</span>
                    <span className="mx-1.5">→</span>
                    <span className="text-white font-semibold">{p.anggaranFinalFormatted}</span>
                    <span className="ml-2" style={{ color: p.accentHex }}>
                      ({p.kinerjaFinal.toFixed(2).replace(".", ",")}%)
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-[#f5f3ee]/6 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#f5f3ee]/28"
                      style={{ width: `${novW}%` }}
                    />
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#f5f3ee]/6 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${decW}%`,
                        background: `linear-gradient(90deg, ${p.accentHex}cc, ${p.accentHex})`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full reconciliation audit table */}
      <section className="rounded-xl border border-[#f5f3ee]/10 bg-[#101014] overflow-hidden">
        <div className="border-b border-[#f5f3ee]/10 px-5 py-4">
          <h3 className="font-display text-lg font-bold text-white">
            Matriks Perbandingan Antar Dokumen
          </h3>
          <p className="text-xs text-[#a6a39a]">
            Verifikasi aritmetika menunjukkan 98,43% pada Berdaya Bantu (bukan 99,43%) menghasilkan rata-rata tepat 99,018% → 99,02%.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#f5f3ee]/10 bg-[#0b0b0f] text-[#a6a39a]">
                <th className="py-3 px-4 font-medium whitespace-nowrap">Indikator / Pilar</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap text-[#f0c869]">
                  Final 31 Des 2026
                </th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">Video 24 Nov 2026</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">Naskah PDF</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">Catatan Rekonsiliasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f3ee]/8">
              {RECONCILIATION_ITEMS.map((item) => (
                <tr key={item.field} className="hover:bg-[#f5f3ee]/[0.025] transition-colors">
                  <td className="py-3 px-4 font-medium text-white whitespace-nowrap">
                    {item.field}
                    <div className="text-[10px] text-[#a6a39a] font-normal">{item.category}</div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#f2cf78] whitespace-nowrap">
                    {item.finalDec31}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#c7c3b8] whitespace-nowrap">
                    {item.videoNov24}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#c7c3b8] whitespace-nowrap">
                    {item.naskahPdf}
                  </td>
                  <td className="py-3 px-4 text-[#a6a39a] leading-snug max-w-sm">
                    {item.status === "koreksi" && (
                      <span className="mr-1.5 font-medium text-[#fbbf24]">Catatan:</span>
                    )}
                    {item.deltaNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Macro table */}
      <section className="rounded-xl border border-[#f5f3ee]/10 bg-[#101014] overflow-hidden">
        <div className="border-b border-[#f5f3ee]/10 px-5 py-4">
          <h3 className="font-display text-lg font-bold text-white">
            Indikator Makro Daerah 2025 vs 2026
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#f5f3ee]/8">
          {MACRO_INDICATORS.map((m) => (
            <div key={m.id} className="p-5">
              <div className="text-xs text-[#a6a39a]">{m.label}</div>
              <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-sm text-[#a6a39a]">
                  {m.value2025.toFixed(2).replace(".", ",")}{m.unit === "%" ? "%" : ""}
                </span>
                <span className="text-[#a6a39a]">→</span>
                <span className="text-2xl font-bold text-white">
                  {m.value2026.toFixed(2).replace(".", ",")}{m.unit === "%" ? "%" : ""}
                </span>
              </div>
              <div className="mt-1 text-xs font-mono" style={{ color: m.accentHex }}>
                {m.deltaLabel}
              </div>
              <p className="mt-2 text-[11px] text-[#a6a39a] leading-relaxed">{m.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
