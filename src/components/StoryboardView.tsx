import { Check, Copy, Download, FileCode, FileText, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  SceneItem,
  formatTimeMMSS,
  generateMarkdownExport,
  getPillarById,
  resolveSceneCues,
} from "../data/kaleidoskopData";

interface StoryboardViewProps {
  scenes: SceneItem[];
  customNarrations: Record<string, string>;
  activeSceneIndex: number;
  onUpdateNarration: (sceneId: string, text: string) => void;
  onResetNarrations: () => void;
  onPlayScene: (sceneIndex: number) => void;
}

export function StoryboardView({
  scenes,
  customNarrations,
  activeSceneIndex,
  onUpdateNarration,
  onResetNarrations,
  onPlayScene,
}: StoryboardViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const totalSec = scenes.reduce((acc, s) => acc + s.durationSec, 0);

  const handleCopyAll = async () => {
    const text = scenes
      .map((s) => {
        const vo = customNarrations[s.id] ?? s.defaultNarration;
        return `[Scene ${s.code} · ${s.title} (${s.durationSec}s)]\n${vo}`;
      })
      .join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopiedId("all");
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyOne = async (scene: SceneItem) => {
    const vo = customNarrations[scene.id] ?? scene.defaultNarration;
    await navigator.clipboard.writeText(vo);
    setCopiedId(scene.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      title: "Kaleidoskop Capaian Kinerja Pemerintah Kota Banjar 2026",
      theme: "Banjar Berdaya Bangun Masagi",
      primaryReference: "Laporan Final Program Berdaya per 31 Desember 2026",
      efektivitasFinal: "99,02%",
      realisasiFinalRp: 82900855332,
      totalDurationSec: totalSec,
      scenes: scenes.map((s) => ({
        code: s.code,
        title: s.title,
        subtitle: s.subtitle,
        durationSec: s.durationSec,
        accentHex: s.accentHex,
        narration: customNarrations[s.id] ?? s.defaultNarration,
        cues: s.cues,
      })),
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      "kaleidoskop-kota-banjar-2026.json",
      "application/json"
    );
  };

  const handleExportMarkdown = () => {
    const md = generateMarkdownExport(scenes, customNarrations);
    downloadBlob(md, "naskah-kaleidoskop-kota-banjar-2026.md", "text/markdown");
  };

  let runningSec = 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & export toolbar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#f5f3ee]/10 pb-5">
        <div>
          <div className="text-xs font-medium text-[#f0c869]">
            Struktur {scenes.length} Scene · Estimasi Durasi {formatTimeMMSS(totalSec)}
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Storyboard &amp; Naskah Voice-Over
          </h2>
          <p className="mt-1 text-sm text-[#a6a39a] max-w-2xl">
            Sunting teks narasi tiap scene sesuai kebutuhan. Perubahan tersimpan otomatis di browser dan langsung dipakai saat pemutaran audio &amp; subtitle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5f3ee]/15 bg-[#14141a] px-3 py-2 text-xs font-medium text-[#f5f3ee] hover:border-[#f0c869]/60 hover:text-[#f0c869] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedId === "all" ? <Check className="h-3.5 w-3.5 text-[#10b981]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId === "all" ? "Tersalin" : "Salin Semua Naskah"}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5f3ee]/15 bg-[#14141a] px-3 py-2 text-xs font-medium text-[#f5f3ee] hover:border-[#f0c869]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode className="h-3.5 w-3.5" />
            Ekspor JSON
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a64a]/40 bg-[#d4a64a]/12 px-3 py-2 text-xs font-medium text-[#f2cf78] hover:bg-[#d4a64a]/22 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            Ekspor Markdown
          </button>
          <button
            type="button"
            onClick={onResetNarrations}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5f3ee]/10 px-3 py-2 text-xs font-medium text-[#a6a39a] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Kembalikan naskah awal"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Scene cards */}
      <div className="space-y-4">
        {scenes.map((scene, idx) => {
          const start = runningSec;
          runningSec += scene.durationSec;
          const end = runningSec;
          const pillar = getPillarById(scene.pillarId);
          const vo = customNarrations[scene.id] ?? scene.defaultNarration;
          const isCurrent = idx === activeSceneIndex;

          return (
            <article
              key={scene.id}
              className={`grid grid-cols-1 md:grid-cols-12 gap-4 rounded-xl border p-4 transition-colors ${
                isCurrent
                  ? "bg-[#15151d] border-[#d4a64a]/60"
                  : "bg-[#101014] border-[#f5f3ee]/10 hover:border-[#f5f3ee]/20"
              }`}
            >
              {/* Thumbnail */}
              <div className="md:col-span-3 flex flex-col gap-2">
                <div className="relative aspect-video overflow-hidden rounded-lg bg-[#08080a] border border-[#f5f3ee]/10">
                  <img
                    src={scene.photo}
                    alt={scene.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-white">
                    <span style={{ color: scene.accentHex }}>Scene {scene.code}</span>
                    <span>
                      {formatTimeMMSS(start)}–{formatTimeMMSS(end)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPlayScene(idx)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#f5f3ee]/8 px-3 py-2 text-xs font-medium text-white hover:bg-[#d4a64a] hover:text-[#08080a] transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Putar dari Scene {scene.code}
                </button>
              </div>

              {/* Editable narration & metadata */}
              <div className="md:col-span-9 flex flex-col justify-between gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white leading-snug">
                      {scene.code}. {scene.title}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#a6a39a]">
                      <span>{scene.subtitle}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{scene.durationSec} detik</span>
                      {pillar && (
                        <>
                          <span>·</span>
                          <span className="font-mono tabular-nums" style={{ color: pillar.accentHex }}>
                            {pillar.kinerjaFinal.toFixed(2).replace(".", ",")}% ({pillar.anggaranFinalShort})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyOne(scene)}
                    className="inline-flex items-center gap-1 text-xs text-[#a6a39a] hover:text-[#f0c869] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === scene.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10b981]" />
                        Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Salin
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <label
                    htmlFor={`vo-${scene.id}`}
                    className="block text-[11px] text-[#a6a39a] mb-1"
                  >
                    Naskah Voice-Over
                  </label>
                  <textarea
                    id={`vo-${scene.id}`}
                    value={vo}
                    onChange={(e) => onUpdateNarration(scene.id, e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-[#f5f3ee]/12 bg-[#0a0a0d] px-3 py-2 text-sm text-[#f5f3ee] leading-relaxed focus:border-[#d4a64a] focus:outline-none"
                  />
                </div>

                {/* Cue timeline list */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#a6a39a]">
                  <span className="text-[#f5f3ee]/70">Sinkronisasi poin:</span>
                  {resolveSceneCues(scene, vo).map((c) => (
                    <span key={c.id} className="font-mono tabular-nums">
                      <span style={{ color: scene.accentHex }}>{c.label}</span>{" "}
                      ({Math.round(c.startRatio * scene.durationSec)}s)
                    </span>
                  ))}
                </div>

                {pillar && (
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#a6a39a] border-t border-[#f5f3ee]/8 pt-2">
                    <span>OPD: {pillar.opd.join(", ")}</span>
                    <span>·</span>
                    <span>IKU: {pillar.ikuName}</span>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom quick export bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5f3ee]/10 bg-[#101014] px-5 py-4 text-xs text-[#a6a39a]">
        <span>
          Semua data angka merujuk Laporan Final Program Berdaya per 31 Desember 2026 (Rp 82.900.855.332 · 99,02%).
        </span>
        <button
          type="button"
          onClick={handleExportMarkdown}
          className="inline-flex items-center gap-1.5 text-[#f0c869] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Unduh Paket Naskah (.md)
        </button>
      </div>
    </div>
  );
}
