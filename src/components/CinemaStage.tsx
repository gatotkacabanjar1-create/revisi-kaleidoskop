import { useMemo, useRef } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import {
  ASSETS,
  MACRO_INDICATORS,
  PILLARS,
  SUMMARY_METRICS,
  SceneItem,
  buildSubtitleChunks,
  formatRupiahFull,
  getPillarById,
  resolveSceneCues,
} from "../data/kaleidoskopData";
import { BanjarMapStage } from "./BanjarMapStage";
import { GoldenGauge } from "./GoldenGauge";
import { LightPointer } from "./LightPointer";
import { ParticleField } from "./ParticleField";

export type AspectMode = "16:9" | "9:16";

interface CinemaStageProps {
  scene: SceneItem;
  prevScene?: SceneItem | null;
  totalScenes: number;
  sceneProgress: number; // 0..1 synced to actual audio when playing with voice
  overallProgress?: number; // 0..1 across entire unified video
  narrationText: string;
  aspectMode: AspectMode;
  playing: boolean;
  showSubtitles: boolean;
  onJumpToPillar?: (pillarId: string) => void;
  onJumpCueRatio?: (ratio: number) => void;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function CinemaStage({
  scene,
  prevScene,
  totalScenes: _totalScenes,
  sceneProgress,
  overallProgress,
  narrationText,
  aspectMode,
  playing,
  showSubtitles,
  onJumpToPillar,
  onJumpCueRatio,
}: CinemaStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isVertical = aspectMode === "9:16";
  const pillar = getPillarById(scene.pillarId);

  const resolvedCues = useMemo(
    () => resolveSceneCues(scene, narrationText),
    [scene, narrationText]
  );

  const activeCue = useMemo(() => {
    const found = resolvedCues.find(
      (c) => sceneProgress >= c.startRatio && sceneProgress <= c.endRatio
    );
    return found ?? (sceneProgress < (resolvedCues[0]?.startRatio ?? 0) ? null : resolvedCues[resolvedCues.length - 1] ?? null);
  }, [resolvedCues, sceneProgress]);

  const activeTarget = activeCue?.targetKey ?? "";
  const animT = easeOutCubic(Math.min(1, sceneProgress * 1.65));

  // Shared sentence-aware subtitle tracking (100% synced with exported MP4)
  const sentenceChunks = useMemo(() => buildSubtitleChunks(narrationText), [narrationText]);
  const activeSubtitle = useMemo(() => {
    if (sentenceChunks.length === 0) return { words: [] as string[], activeWordIdx: -1 };
    const chunk =
      sentenceChunks.find(
        (c) => sceneProgress >= c.startRatio && sceneProgress <= c.endRatio
      ) ?? sentenceChunks[sentenceChunks.length - 1];
    const localSpan = Math.max(0.01, chunk.endRatio - chunk.startRatio);
    const localProgress = Math.max(0, Math.min(0.999, (sceneProgress - chunk.startRatio) / localSpan));
    let activeWordIdx = chunk.words.length - 1;
    for (let i = 0; i < chunk.wordEndRatios.length; i++) {
      if (localProgress <= chunk.wordEndRatios[i]) {
        activeWordIdx = i;
        break;
      }
    }
    return {
      words: chunk.words,
      activeWordIdx,
    };
  }, [sentenceChunks, sceneProgress]);

  // Active activity for pillar detail spotlight bar
  const activeActivityIndex = activeTarget.startsWith("act-")
    ? parseInt(activeTarget.replace("act-", ""), 10)
    : -1;
  const activeActivity =
    pillar && activeActivityIndex >= 0 ? pillar.activities[activeActivityIndex] : null;

  // Two-stage gauge sweep for Scene 05 synced directly to the spoken cue positions
  const scene05CueStarts = useMemo(() => {
    if (scene.kind !== "summary-gauge") {
      return { novStart: 0.35, finalStart: 0.56, deltaStart: 0.74 };
    }
    const novCue = resolvedCues.find((c) => c.id === "c5g-1");
    const finalCue = resolvedCues.find((c) => c.id === "c5g-2");
    const deltaCue = resolvedCues.find((c) => c.id === "c5g-3");
    return {
      novStart: novCue?.startRatio ?? 0.35,
      finalStart: finalCue?.startRatio ?? 0.56,
      deltaStart: deltaCue?.startRatio ?? 0.74,
    };
  }, [scene.kind, resolvedCues]);

  const gaugeDisplayValue = useMemo(() => {
    const { novStart, finalStart } = scene05CueStarts;
    if (sceneProgress < novStart) {
      const t = easeOutCubic(Math.min(1, sceneProgress / Math.max(0.14, novStart * 0.72)));
      return SUMMARY_METRICS.efektivitas2025 * t;
    }
    if (sceneProgress < finalStart) {
      const t = easeOutCubic(Math.min(1, (sceneProgress - novStart) / Math.max(0.08, (finalStart - novStart) * 0.7)));
      return (
        SUMMARY_METRICS.efektivitas2025 +
        (SUMMARY_METRICS.efektivitasNov24 - SUMMARY_METRICS.efektivitas2025) * t
      );
    }
    const t = easeOutCubic(Math.min(1, (sceneProgress - finalStart) / 0.12));
    return (
      SUMMARY_METRICS.efektivitasNov24 +
      (SUMMARY_METRICS.efektivitasFinal - SUMMARY_METRICS.efektivitasNov24) * t
    );
  }, [sceneProgress, scene05CueStarts]);

  const rupiahDisplayValue = useMemo(() => {
    const { novStart, deltaStart } = scene05CueStarts;
    if (sceneProgress < deltaStart) {
      const t = easeOutCubic(Math.min(1, sceneProgress / Math.max(0.2, novStart + 0.1)));
      return SUMMARY_METRICS.realisasiNov24Rp * t;
    }
    const t = easeOutCubic(Math.min(1, (sceneProgress - deltaStart) / 0.18));
    return (
      SUMMARY_METRICS.realisasiNov24Rp + SUMMARY_METRICS.deltaRealisasiRp * t
    );
  }, [sceneProgress, scene05CueStarts]);

  const rupiahBarPct = Math.min(
    100,
    (rupiahDisplayValue / SUMMARY_METRICS.realisasiFinalRp) * 100
  );

  return (
    <div
      ref={stageRef}
      className={`relative mx-auto overflow-hidden rounded-xl border border-[#f5f3ee]/14 shadow-2xl shadow-black/80 select-none ${
        isVertical
          ? "w-full max-w-[400px] sm:max-w-[430px] aspect-[9/16]"
          : "w-full aspect-video"
      }`}
      style={{ backgroundColor: "#09090c" }}
    >
      {/* Dynamic subtle ambient color wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(ellipse 75% 65% at 72% 40%, ${scene.accentHex}26 0%, transparent 65%), radial-gradient(ellipse 55% 55% at 18% 82%, rgba(212,166,74,0.14) 0%, transparent 60%)`,
        }}
      />

      {/* Audio-reactive floating golden embers */}
      <ParticleField
        accentHex={scene.accentHex}
        playing={playing}
        density={isVertical ? 24 : 38}
      />

      {/* Unified broadcast masthead bar inside stage (no scene counter cuts) */}
      <div className="relative z-20 flex items-center justify-between gap-4 px-4 sm:px-6 pt-3 sm:pt-3.5 pb-1.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={ASSETS.lambangKota}
            alt="Lambang Kota Banjar"
            referrerPolicy="no-referrer"
            className="h-5 w-5 sm:h-6 sm:w-6 object-contain shrink-0"
          />
          <span className="text-[10px] sm:text-xs font-medium tracking-wide text-[#f5f3ee]/86 truncate">
            Kaleidoskop Capaian Kinerja Kota Banjar 2026
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] sm:text-xs text-[#f0c869] shrink-0">
          <span className="font-medium truncate max-w-[160px] sm:max-w-[240px]">
            {scene.title}
          </span>
          <span className="text-[#f5f3ee]/30 hidden sm:inline">·</span>
          <span className="hidden sm:inline text-[#f5f3ee]/68 font-mono tabular-nums">
            31 Des 2026
          </span>
        </div>
      </div>

      {/* Outgoing ambient photo crossfade wash (eliminates hard scene cuts & dark flashes) */}
      {prevScene && prevScene.id !== scene.id && (
        <div
          key={`xfade-${prevScene.id}-${scene.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 animate-scene-out overflow-hidden"
        >
          <img
            src={prevScene.photo}
            alt=""
            className="h-full w-full object-cover opacity-35 blur-sm scale-105"
          />
          <div className="absolute inset-0 bg-[#09090c]/55" />
        </div>
      )}

      {/* Main dynamic scene body */}
      <div
        key={scene.id}
        className={`relative z-20 animate-scene-in flex flex-col justify-center ${
          showSubtitles
            ? isVertical
              ? "h-[calc(100%-138px)] px-4 pb-2"
              : "h-[calc(100%-118px)] sm:h-[calc(100%-128px)] px-5 sm:px-8 pb-2"
            : isVertical
              ? "h-[calc(100%-70px)] px-4 pb-4"
              : "h-[calc(100%-60px)] px-5 sm:px-8 pb-4"
        }`}
      >
        {/* SCENE 01: OPENING */}
        {scene.kind === "opening" && (
          <div className="relative flex h-full w-full items-center overflow-hidden rounded-lg">
            <img
              src={ASSETS.kantorHero}
              alt="Kantor Wali Kota Banjar"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover animate-ken-burns opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08080a]/96 via-[#08080a]/72 to-[#08080a]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08080a]/90 via-transparent to-[#08080a]/30" />

            <div
              className={`relative z-10 grid w-full h-full items-end gap-4 ${
                isVertical ? "grid-cols-1 p-4" : "grid-cols-12 px-6 sm:px-8 py-4"
              }`}
            >
              <div
                data-pointer-target="title"
                data-pointer-align="corner"
                className={`flex flex-col justify-center transition-all duration-500 ${
                  isVertical ? "pt-6" : "col-span-7 h-full pb-2"
                } ${activeTarget === "title" ? "translate-y-0 opacity-100 cue-ring-blink" : "opacity-90"}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={ASSETS.lambangKota}
                    alt="Lambang Kota Banjar"
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 sm:h-11 sm:w-11 object-contain"
                  />
                  <div className="text-[10px] sm:text-xs text-[#f0c869] font-medium tracking-wide">
                    Pemerintah Kota Banjar · Provinsi Jawa Barat
                  </div>
                </div>
                <h1
                  className={`font-display font-extrabold tracking-tight text-white leading-[1.06] text-balance ${
                    isVertical ? "text-3xl" : "text-2xl sm:text-4xl lg:text-5xl"
                  }`}
                >
                  Banjar Berdaya{" "}
                  <span className="text-gold-gradient">Bangun Masagi</span>
                </h1>
                <p className="mt-2.5 sm:mt-3.5 text-xs sm:text-sm text-[#e4e0d5]/90 max-w-lg leading-relaxed">
                  Kaleidoskop capaian kinerja enam pilar pembangunan per 31 Desember 2026 — mewujudkan Kota Banjar maju, adil, sejahtera, agamis, dan inovatif.
                </p>

                <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#f5f3ee]/16 pt-3 text-xs sm:text-sm font-mono tabular-nums">
                  <div>
                    <span className="text-[#f0c869] font-bold">99,02%</span>
                    <span className="ml-1.5 font-sans text-[#a6a39a] text-[11px]">
                      Efektivitas Final
                    </span>
                  </div>
                  <span className="text-[#f5f3ee]/20">·</span>
                  <div>
                    <span className="text-white font-bold">Rp 82,90 M</span>
                    <span className="ml-1.5 font-sans text-[#a6a39a] text-[11px]">
                      Realisasi Anggaran
                    </span>
                  </div>
                </div>
              </div>

              {/* Official leadership portrait cutouts */}
              <div
                data-pointer-target="leaders"
                data-pointer-align="top"
                className={`relative flex items-end justify-center ${
                  isVertical ? "h-[46%] w-full mt-auto" : "col-span-5 h-full"
                } transition-all duration-500 ${
                  activeTarget === "leaders"
                    ? "cue-blink translate-y-0 opacity-100"
                    : "translate-y-2 opacity-85"
                }`}
              >
                <div className="relative flex items-end justify-center h-full w-full">
                  <img
                    src={ASSETS.walikota}
                    alt="Wali Kota Banjar Ir. H. Sudarsono"
                    referrerPolicy="no-referrer"
                    className={`object-contain object-bottom drop-shadow-[0_12px_28px_rgba(0,0,0,0.88)] -mr-6 sm:-mr-10 ${
                      isVertical ? "h-full" : "h-[94%]"
                    }`}
                  />
                  <img
                    src={ASSETS.wakilWalikota}
                    alt="Wakil Wali Kota Banjar Dr. H. Supriana, M.Pd."
                    referrerPolicy="no-referrer"
                    className={`object-contain object-bottom drop-shadow-[0_12px_28px_rgba(0,0,0,0.88)] ${
                      isVertical ? "h-[95%]" : "h-[90%]"
                    }`}
                  />
                </div>
                <div
                  className={`absolute bottom-2 inset-x-1.5 text-center bg-[#08080a]/88 backdrop-blur-sm border rounded-md py-1 px-2 text-[9px] sm:text-[10px] leading-tight text-[#f5f3ee] transition-all ${
                    activeTarget === "leaders"
                      ? "border-[#f0c869] shadow-[0_0_16px_rgba(212,166,74,0.45)]"
                      : "border-[#d4a64a]/35"
                  }`}
                >
                  Wali Kota <span className="font-semibold text-[#f8e1a6]">Ir. H. Sudarsono</span> &amp; Wakil Wali Kota{" "}
                  <span className="font-semibold text-[#f8e1a6]">Dr. H. Supriana, M.Pd.</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 02: ANIMATED DUAL MAP (JAWA BARAT -> KOTA BANJAR) */}
        {scene.kind === "map-overview" && (
          <BanjarMapStage
            activeTarget={activeTarget}
            sceneProgress={sceneProgress}
            isVertical={isVertical}
            onJumpCue={(key) => {
              const cue = resolvedCues.find((c) => c.targetKey === key);
              if (cue && onJumpCueRatio) onJumpCueRatio(cue.startRatio + 0.01);
            }}
          />
        )}

        {/* SCENE 03: MACRO INDICATORS WITH REAL ANIMATED 2025 vs 2026 BARS */}
        {scene.kind === "macro" && (
          <div className="relative flex h-full flex-col justify-center gap-3 sm:gap-4 px-2 sm:px-4">
            <img
              src={ASSETS.kantorHero}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-16 rounded-lg animate-ken-burns-alt"
            />
            <div className="relative z-10 flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-[10px] sm:text-xs font-medium text-[#f0c869]">
                  Perbandingan Tahunan · 2025 ke 2026
                </div>
                <h2
                  className={`font-display font-bold tracking-tight text-white leading-tight ${
                    isVertical ? "text-xl mt-0.5" : "text-xl sm:text-3xl mt-0.5"
                  }`}
                >
                  Indikator Makro Kota Banjar
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-[#a6a39a]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#f5f3ee]/30" />
                  2025
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-[#f0c869]" />
                  2026
                </span>
              </div>
            </div>

            <div
              className={`relative z-10 grid gap-2.5 sm:gap-3.5 ${
                isVertical ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4"
              }`}
            >
              {MACRO_INDICATORS.map((m) => {
                const isActive = activeTarget === m.id;
                const mCue = resolvedCues.find((c) => c.targetKey === m.id);
                const mStart = mCue?.startRatio ?? 0;
                const mSpan = Math.max(0.12, (mCue?.endRatio ?? 1) - mStart);
                // Animate each card's number & bar precisely as the narrator speaks that indicator
                const localT =
                  sceneProgress >= (mCue?.endRatio ?? 1)
                    ? 1
                    : sceneProgress < mStart
                      ? 0
                      : easeOutCubic(Math.min(1, (sceneProgress - mStart) / (mSpan * 0.65)));
                const interpVal = m.value2025 + (m.value2026 - m.value2025) * localT;
                const formatted =
                  interpVal.toFixed(2).replace(".", ",") + (m.unit === "%" ? "%" : "");
                const Icon =
                  m.direction === "up-good"
                    ? ArrowUpRight
                    : m.direction === "down-good"
                      ? ArrowDownRight
                      : Minus;

                // Scaled bar heights showing true relative change visually
                const h2025 = Math.max(
                  18,
                  Math.min(95, ((m.value2025 - m.chartMin) / (m.chartMax - m.chartMin)) * 100)
                );
                const h2026Target = Math.max(
                  18,
                  Math.min(95, ((m.value2026 - m.chartMin) / (m.chartMax - m.chartMin)) * 100)
                );
                const h2026 = h2025 + (h2026Target - h2025) * localT;

                return (
                  <div
                    key={m.id}
                    data-pointer-target={m.id}
                    data-pointer-align="corner"
                    onClick={() => {
                      const cue = resolvedCues.find((c) => c.targetKey === m.id);
                      if (cue && onJumpCueRatio) onJumpCueRatio(cue.startRatio + 0.01);
                    }}
                    className={`cursor-pointer rounded-xl p-3 sm:p-4 border transition-all duration-300 backdrop-blur-sm flex flex-col justify-between ${
                      isActive
                        ? "bg-[#1a1a25]/96 border-[#f0c869] shadow-[0_0_32px_rgba(212,166,74,0.38)] cue-blink z-10"
                        : "bg-[#101015]/78 border-[#f5f3ee]/10 opacity-72 hover:opacity-100"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 min-h-[2rem]">
                        <span className="text-[10px] sm:text-[11px] font-medium text-[#c7c3b8] leading-tight">
                          {m.shortLabel}
                        </span>
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{ color: isActive ? "#f0c869" : m.accentHex }}
                        />
                      </div>
                      <div
                        className={`mt-1 font-mono font-bold tabular-nums leading-none ${
                          isVertical ? "text-xl" : "text-2xl sm:text-3xl"
                        } ${isActive ? "text-gold-gradient" : "text-white"}`}
                      >
                        {formatted}
                      </div>
                      <div
                        className="mt-1 text-[10px] font-mono tabular-nums font-semibold"
                        style={{ color: m.accentHex }}
                      >
                        {m.deltaLabel}
                      </div>
                    </div>

                    {/* Visual comparative vertical bar chart (2025 vs 2026) */}
                    <div className="mt-3 flex items-end justify-center gap-3 h-14 sm:h-16 border-b border-[#f5f3ee]/15 pb-0.5 px-2">
                      <div className="flex flex-col items-center gap-1 flex-1 h-full justify-end">
                        <span className="text-[9px] font-mono text-[#a6a39a] tabular-nums">
                          {m.value2025.toFixed(2).replace(".", ",")}
                        </span>
                        <div
                          className="w-full rounded-t-sm bg-[#f5f3ee]/28 transition-all duration-300"
                          style={{ height: `${h2025 * 0.72}%` }}
                        />
                      </div>
                      <div className="flex flex-col items-center gap-1 flex-1 h-full justify-end">
                        <span
                          className="text-[9px] font-mono font-semibold tabular-nums"
                          style={{ color: isActive ? "#f2cf78" : "#fff" }}
                        >
                          {m.value2026.toFixed(2).replace(".", ",")}
                        </span>
                        <div
                          className={`w-full rounded-t-sm transition-all duration-300 ${
                            isActive ? "cue-ring-blink" : ""
                          }`}
                          style={{
                            height: `${h2026 * 0.72}%`,
                            background: isActive
                              ? `linear-gradient(180deg, #fff0be, ${m.accentHex})`
                              : m.accentHex,
                            boxShadow: isActive ? `0 0 16px ${m.accentHex}aa` : undefined,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-1 flex justify-around text-[9px] text-[#a6a39a]">
                      <span>2025</span>
                      <span>2026</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#f5f3ee]/12 pt-2 text-[10px] sm:text-xs text-[#a6a39a]">
              <span>
                Efektivitas Program Berdaya:{" "}
                <strong className="font-mono text-[#f0c869] tabular-nums">98,94%</strong> (2025) →{" "}
                <strong className="font-mono text-white tabular-nums">99,02%</strong> (2026)
              </span>
              <span className="font-mono text-[#f5f3ee]/85 tabular-nums">
                Realisasi: Rp 82.900.855.332
              </span>
            </div>
          </div>
        )}

        {/* SCENE 04: 6 PILLARS MATRIX */}
        {scene.kind === "pillars-grid" && (
          <div className="relative flex h-full flex-col justify-center gap-3 sm:gap-4 px-1 sm:px-3">
            <div>
              <div className="text-[10px] sm:text-xs font-medium text-[#f0c869]">
                Arsitektur Program Prioritas Kota Banjar
              </div>
              <h2
                className={`font-display font-bold tracking-tight text-white leading-tight ${
                  isVertical ? "text-xl mt-0.5" : "text-xl sm:text-3xl mt-0.5"
                }`}
              >
                Enam Pilar Program Berdaya
              </h2>
              <p className="mt-1 text-[11px] sm:text-xs text-[#c7c3b8] max-w-2xl">
                Keenam pilar terpadu yang menyentuh langsung kebutuhan utama masyarakat di empat kecamatan.
              </p>
            </div>

            <div
              className={`grid gap-2 sm:gap-3 ${
                isVertical ? "grid-cols-2" : "grid-cols-2 md:grid-cols-3"
              }`}
            >
              {PILLARS.map((p) => {
                const isActive = activeTarget === p.id;
                const barWidth = isActive
                  ? p.kinerjaFinal
                  : Math.min(p.kinerjaFinal, 25 + animT * 75);
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-pointer-target={p.id}
                    data-pointer-align="corner"
                    onClick={() => onJumpToPillar?.(p.id)}
                    className={`text-left rounded-xl p-3 sm:p-4 border transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "bg-[#1a1a25] cue-blink z-10 shadow-lg"
                        : "bg-[#101015]/82 border-[#f5f3ee]/10 opacity-70 hover:opacity-100"
                    }`}
                    style={{
                      borderColor: isActive ? p.accentHex : undefined,
                      boxShadow: isActive ? `0 0 30px ${p.accentHex}66` : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                      <span style={{ color: p.accentHex }}>Program {p.number}</span>
                      <span className="text-[#f5f3ee]/80">
                        {p.kinerjaFinal.toFixed(2).replace(".", ",")}%
                      </span>
                    </div>
                    <div className="mt-1 font-display font-bold text-sm sm:text-base text-white">
                      {p.name}
                    </div>
                    <div className="mt-0.5 text-[10px] sm:text-[11px] text-[#a6a39a] leading-snug line-clamp-2">
                      {p.tagline}
                    </div>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#f5f3ee]/10 overflow-hidden">
                      <div
                        className="relative h-full rounded-full bar-shimmer transition-all duration-500"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: p.accentHex,
                        }}
                      />
                    </div>
                    <div className="mt-1 text-[9.5px] font-mono text-[#a6a39a] tabular-nums">
                      {p.anggaranFinalShort}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SCENE 05: TWO-STAGE GAUGE & EXPANDING BUDGET BAR */}
        {scene.kind === "summary-gauge" && (
          <div className="relative flex h-full w-full items-center justify-center px-2 sm:px-4">
            <img
              src={ASSETS.kantorHero}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-20 rounded-lg animate-ken-burns"
            />
            <div
              className={`relative z-10 grid w-full items-center gap-4 sm:gap-8 ${
                isVertical ? "grid-cols-1 text-center" : "grid-cols-12"
              }`}
            >
              <div
                data-pointer-target="final"
                data-pointer-align="center"
                className={`flex flex-col items-center justify-center transition-all ${
                  isVertical ? "" : "col-span-5"
                } ${activeTarget === "final" ? "cue-blink" : ""}`}
              >
                <GoldenGauge
                  value={gaugeDisplayValue}
                  novMarker={SUMMARY_METRICS.efektivitasNov24}
                  label={
                    sceneProgress < scene05CueStarts.novStart
                      ? "Basis Tahun 2025"
                      : sceneProgress < scene05CueStarts.finalStart
                        ? "Snapshot 24 Nov 2026"
                        : "Prestasi Final 31 Des"
                  }
                  sublabel="Rata-rata 6 Pilar Berdaya"
                  size={isVertical ? 192 : 238}
                  isFinalLit={sceneProgress >= scene05CueStarts.finalStart}
                />
                <div className="mt-2 flex items-center gap-3 text-[10px] text-[#a6a39a]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-0.5 bg-[#fb7185]" />
                    Batas 24 Nov: 95,60%
                  </span>
                  <span className="text-[#f5f3ee]/25">·</span>
                  <span className="text-[#f0c869]">Final: 99,02%</span>
                </div>
              </div>

              <div className={`space-y-3 sm:space-y-4 ${isVertical ? "" : "col-span-7"}`}>
                <div>
                  <div className="text-[10px] sm:text-xs font-medium text-[#f0c869]">
                    Rekonsiliasi Resmi · Per 31 Desember 2026
                  </div>
                  <h2
                    className={`font-display font-bold text-white leading-tight mt-0.5 ${
                      isVertical ? "text-xl" : "text-2xl sm:text-3xl"
                    }`}
                  >
                    Realisasi Anggaran 6 Pilar
                  </h2>
                </div>

                {/* Big expanding Rupiah card */}
                <div
                  className={`rounded-xl border p-3.5 sm:p-4 transition-all duration-300 ${
                    activeTarget === "final" || activeTarget === "delta"
                      ? "bg-[#181612]/96 border-[#f0c869] shadow-[0_0_32px_rgba(212,166,74,0.34)] cue-blink"
                      : sceneProgress >= scene05CueStarts.finalStart
                        ? "bg-[#151412]/95 border-[#f0c869]/80"
                        : "bg-[#101015]/82 border-[#f5f3ee]/14"
                  }`}
                >
                  <div className="text-[10px] sm:text-xs text-[#a6a39a]">
                    {sceneProgress < scene05CueStarts.deltaStart
                      ? "Realisasi Sementara per 24 November 2026"
                      : "Total Realisasi Final (Cocok 100% Jumlah 6 Pilar)"}
                  </div>
                  <div
                    className={`mt-1 font-mono font-bold tabular-nums text-gold-gradient tracking-tight ${
                      isVertical ? "text-xl" : "text-xl sm:text-3xl"
                    }`}
                  >
                    {formatRupiahFull(rupiahDisplayValue)}
                  </div>

                  {/* Proportional expanding budget bar showing Nov 24 marker (62.0%) */}
                  <div className="relative mt-3 h-3 w-full rounded-full bg-[#f5f3ee]/10 overflow-hidden">
                    <div
                      className="relative h-full rounded-full bar-shimmer transition-[width] duration-100"
                      style={{
                        width: `${rupiahBarPct}%`,
                        background:
                          sceneProgress < scene05CueStarts.deltaStart
                            ? "linear-gradient(90deg, #fb7185, #f59e0b)"
                            : "linear-gradient(90deg, #d4a64a, #f8e1a6)",
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-white/85"
                      style={{ left: "62.01%" }}
                      title="Posisi 24 Nov 2026 (Rp 51,41 M)"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[9.5px] font-mono text-[#a6a39a] tabular-nums">
                    <span>Rp 0</span>
                    <span className="text-[#fb7185]">24 Nov: Rp 51,41 M</span>
                    <span className="text-[#f0c869]">31 Des: Rp 82,90 M</span>
                  </div>
                </div>

                {/* Comparison cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-left">
                  <div
                    data-pointer-target="nov24"
                    data-pointer-align="corner"
                    className={`rounded-lg border p-2.5 sm:p-3 transition-all ${
                      activeTarget === "nov24"
                        ? "border-[#fb7185] bg-[#241319]/95 shadow-[0_0_20px_rgba(251,113,133,0.4)] cue-blink"
                        : "border-[#f5f3ee]/10 bg-[#101015]/75 opacity-80"
                    }`}
                  >
                    <div className="text-[10px] text-[#a6a39a]">Snapshot Video 24 Nov</div>
                    <div className="mt-0.5 font-mono font-semibold text-sm sm:text-base text-white tabular-nums">
                      Rp 51,41 M
                    </div>
                    <div className="text-[10px] font-mono text-[#fb7185] tabular-nums">
                      Kinerja 95,60%
                    </div>
                  </div>
                  <div
                    data-pointer-target="delta"
                    data-pointer-align="corner"
                    className={`rounded-lg border p-2.5 sm:p-3 transition-all ${
                      activeTarget === "delta"
                        ? "border-[#10b981] bg-[#0f211b]/95 shadow-[0_0_20px_rgba(16,185,129,0.4)] cue-blink"
                        : "border-[#f5f3ee]/10 bg-[#101015]/75 opacity-80"
                    }`}
                  >
                    <div className="text-[10px] text-[#a6a39a]">Akselerasi Akhir Tahun</div>
                    <div className="mt-0.5 font-mono font-semibold text-sm sm:text-base text-[#10b981] tabular-nums">
                      +Rp 31,49 M
                    </div>
                    <div className="text-[10px] font-mono text-[#f5f3ee]/85 tabular-nums">
                      +3,42 poin kinerja
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCENES 06–11: PILLAR DETAIL WITH LIVE ACTIVITY SPOTLIGHT BAR */}
        {scene.kind === "pillar-detail" && pillar && (
          <div
            className={`relative grid h-full w-full items-stretch gap-3 sm:gap-5 ${
              isVertical ? "grid-cols-1" : "grid-cols-12"
            }`}
          >
            {/* Left authentic field photo frame + dedicated below-photo spotlight card (zero faces covered!) */}
            <div
              data-pointer-target="intervensi"
              data-pointer-align="corner"
              className={`relative flex flex-col overflow-hidden rounded-xl border bg-[#0d0d12] transition-all duration-300 ${
                isVertical ? "h-[33%]" : "col-span-5 h-full"
              } ${
                activeTarget === "intervensi"
                  ? "border-2 cue-ring-blink"
                  : "border-[#f5f3ee]/16"
              }`}
              style={{
                borderColor: activeTarget === "intervensi" ? pillar.accentHex : undefined,
                boxShadow:
                  activeTarget === "intervensi" ? `0 0 34px ${pillar.accentHex}70` : undefined,
              }}
            >
              {/* Clean landscape photo frame: preserves every person & hides tiny right-edge IG arrow */}
              <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#09090d]">
                <img
                  src={pillar.photo}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-xl opacity-35 scale-110"
                />
                <img
                  src={pillar.photo}
                  alt={pillar.name}
                  referrerPolicy="no-referrer"
                  className={`relative z-10 h-full w-full transition-transform duration-700 ${
                    pillar.photoCropRightPct ? "object-cover object-top" : "object-contain object-center"
                  }`}
                  style={
                    pillar.photoCropRightPct
                      ? {
                          transform: `scale(${(100 / (100 - pillar.photoCropRightPct)).toFixed(3)})`,
                          transformOrigin: "left top",
                        }
                      : undefined
                  }
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-gradient-to-t from-[#0d0d12] to-transparent" />
              </div>

              {/* Dedicated spotlight & caption dock BELOW the photo (never covers any face) */}
              <div className="relative z-20 shrink-0 border-t border-[#f5f3ee]/10 bg-[#0d0d12] px-3 py-2 sm:py-2.5 space-y-1.5">
                {activeActivity ? (
                  <div
                    className="rounded-lg border px-2.5 py-1.5 bg-[#12121a] transition-all duration-300"
                    style={{
                      borderColor: pillar.accentHex,
                      boxShadow: `0 0 18px ${pillar.accentHex}38`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[9.5px] font-mono">
                      <span className="font-bold" style={{ color: pillar.accentHex }}>
                        Poin {activeActivity.no} Disorot
                      </span>
                      <span className="text-[#f2cf78] tabular-nums">
                        {activeActivity.budgetFormatted}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10.5px] sm:text-xs font-semibold text-white leading-snug line-clamp-1">
                      {activeActivity.title}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1 flex-1 rounded-full bg-[#f5f3ee]/14 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(
                              8,
                              Math.min(100, (activeActivity.budgetRp / pillar.anggaranFinalRp) * 100)
                            )}%`,
                            backgroundColor: pillar.accentHex,
                          }}
                        />
                      </div>
                      <span className="text-[8.5px] sm:text-[9px] font-mono text-[#e4e0d5] tabular-nums shrink-0">
                        {activeActivity.volume}
                      </span>
                    </div>
                  </div>
                ) : !isVertical ? (
                  <div
                    className={`rounded-lg border px-2.5 py-1.5 transition-all duration-300 ${
                      activeTarget === "intervensi" ? "bg-[#14141e]" : "bg-[#101016]/80"
                    }`}
                    style={{
                      borderColor:
                        activeTarget === "intervensi"
                          ? pillar.accentHex
                          : "rgba(245,243,238,0.1)",
                    }}
                  >
                    <div
                      className="text-[9px] font-mono font-bold uppercase tracking-wider"
                      style={{ color: pillar.accentHex }}
                    >
                      Fokus Intervensi
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-white leading-snug line-clamp-1">
                      {pillar.tagline}
                    </div>
                    <div className="mt-0.5 text-[9.5px] text-[#c7c3b8] line-clamp-1">
                      {pillar.focusTags.join(" · ")}
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-col gap-0.5">
                  <span
                    className="font-mono text-[9.5px] font-semibold tabular-nums truncate"
                    style={{ color: pillar.accentHex }}
                  >
                    Pilar {pillar.number} / 06 · {pillar.opd.slice(0, 3).join(", ")}
                    {pillar.opd.length > 3 ? ` +${pillar.opd.length - 3} OPD` : ""}
                  </span>
                  <span className="text-[9.5px] sm:text-[10.5px] text-[#e4e0d5]/90 leading-snug line-clamp-2">
                    {pillar.photoCaption}
                  </span>
                </div>
              </div>
            </div>

            {/* Right data panel */}
            <div
              className={`flex flex-col justify-between gap-2 min-w-0 ${
                isVertical ? "h-[64%]" : "col-span-7 h-full py-0.5"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className="text-[10px] sm:text-xs font-medium"
                      style={{ color: pillar.accentHex }}
                    >
                      Program Berdaya 2026 · Serapan Anggaran{" "}
                      {pillar.realisasiPersenFinal.toFixed(2).replace(".", ",")}%
                    </div>
                    <h2
                      className={`font-display font-extrabold text-white tracking-tight leading-tight ${
                        isVertical ? "text-xl" : "text-2xl sm:text-3xl"
                      }`}
                    >
                      {pillar.name}
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-[#a6a39a]">Realisasi Final</div>
                    <div className="font-mono font-bold tabular-nums text-xs sm:text-base text-gold-gradient">
                      {pillar.anggaranFinalShort}
                    </div>
                  </div>
                </div>

                {/* Glowing progress bar WITH Nov 24 reference tick marker */}
                <div
                  data-pointer-target="kpi"
                  data-pointer-align="left-badge"
                  className={`mt-2 rounded-lg border p-2.5 sm:p-3 transition-all ${
                    activeTarget === "kpi"
                      ? "bg-[#1a1a24] border-[#f0c869] shadow-[0_0_28px_rgba(212,166,74,0.38)] cue-blink"
                      : "bg-[#101015]/85 border-[#f5f3ee]/10"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[10px] sm:text-xs text-[#c7c3b8]">
                      Capaian Kinerja 31 Des 2026
                    </span>
                    <span
                      className="font-mono font-bold tabular-nums text-lg sm:text-2xl leading-none"
                      style={{ color: pillar.accentHex }}
                    >
                      {(pillar.kinerjaFinal * easeOutCubic(Math.min(1, sceneProgress * 1.65)))
                        .toFixed(2)
                        .replace(".", ",")}
                      %
                    </span>
                  </div>
                  <div className="relative mt-2 h-2.5 w-full rounded-full bg-[#f5f3ee]/10 overflow-hidden">
                    <div
                      className="relative h-full rounded-full bar-shimmer"
                      style={{
                        width: `${pillar.kinerjaFinal * easeOutCubic(Math.min(1, sceneProgress * 1.65))}%`,
                        background: `linear-gradient(90deg, ${pillar.accentHex}cc, ${pillar.accentHex}, #fff5d6)`,
                        boxShadow: `0 0 14px ${pillar.accentHex}99`,
                      }}
                    />
                    {/* Exact Nov 24 vertical marker on the same 0-100% scale */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-[#fb7185]"
                      style={{ left: `${pillar.kinerjaNov24}%` }}
                      title={`Snapshot 24 Nov 2026: ${pillar.kinerjaNov24}%`}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[9.5px] sm:text-[10.5px] font-mono tabular-nums text-[#a6a39a]">
                    <span>Tepat: {pillar.anggaranFinalFormatted}</span>
                    <span className="text-[#fb7185]">
                      24 Nov: {pillar.kinerjaNov24.toFixed(2).replace(".", ",")}% ·{" "}
                      {pillar.anggaranNov24Short}
                    </span>
                  </div>
                </div>
              </div>

              {/* Activity breakdown grid */}
              <div className="min-h-0 flex-1 overflow-hidden">
                <div className="mb-1 flex items-center justify-between text-[10px] text-[#a6a39a]">
                  <span>Rincian Kegiatan Unggulan (Laporan Final)</span>
                  <span className="font-mono text-[#f5f3ee]/70 hidden sm:inline">
                    IKU: {pillar.ikuName.length > 34 ? pillar.ikuName.slice(0, 34) + "…" : pillar.ikuName}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
                  {pillar.activities.map((act, idx) => {
                    const key = `act-${idx}`;
                    const isSpotlit = activeTarget === key;
                    return (
                      <div
                        key={act.no}
                        data-pointer-target={key}
                        data-pointer-align="corner"
                        onClick={() => {
                          const cue = resolvedCues.find((c) => c.targetKey === key);
                          if (cue && onJumpCueRatio) onJumpCueRatio(cue.startRatio + 0.01);
                        }}
                        className={`cursor-pointer rounded-md border transition-all duration-300 ${
                          isVertical ? "px-1.5 py-1" : "px-2 py-1.5"
                        } ${
                          isSpotlit
                            ? "bg-[#222230] cue-blink z-10 shadow-lg"
                            : "bg-[#101014]/70 border-[#f5f3ee]/8 opacity-68 hover:opacity-100"
                        }`}
                        style={{
                          borderColor: isSpotlit ? pillar.accentHex : undefined,
                          boxShadow: isSpotlit ? `0 0 22px ${pillar.accentHex}75` : undefined,
                        }}
                      >
                        <div className="flex items-start gap-1.5 min-w-0">
                          <span
                            className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9.5px] font-mono font-extrabold leading-none transition-colors ${
                              isSpotlit ? "text-[#08080a]" : "bg-[#f5f3ee]/14 text-[#f5f3ee]"
                            }`}
                            style={{ backgroundColor: isSpotlit ? pillar.accentHex : undefined }}
                          >
                            {act.no}
                          </span>
                          <span className="text-[9.5px] sm:text-[10.5px] font-medium text-white leading-tight line-clamp-2">
                            {act.title}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-1 text-[9px] font-mono tabular-nums text-[#a6a39a]">
                          <span
                            className="truncate"
                            style={{ color: isSpotlit ? pillar.accentHex : undefined }}
                          >
                            {act.volume}
                          </span>
                          <span className="shrink-0 text-[#f5f3ee]/85">{act.budgetFormatted}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#f5f3ee]/10 pt-1.5 text-[9.5px] sm:text-[10px] text-[#a6a39a]">
                <span className="truncate">
                  OPD: <span className="text-[#e4e0d5]">{pillar.opd.join(" · ")}</span>
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  Target IKU 2026: <span className="text-[#f0c869]">{pillar.iku2026Target}</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 12: CLOSING */}
        {scene.kind === "closing" && (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg">
            <img
              src={ASSETS.kantorClosing}
              alt="Kantor Wali Kota Banjar"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover animate-ken-burns-alt opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08080a]/96 via-[#08080a]/74 to-[#08080a]/55" />

            <div className="relative z-10 flex flex-col items-center text-center max-w-2xl px-4">
              <div
                className={`flex items-center justify-center gap-4 mb-3 transition-all ${
                  activeTarget === "tagline" ? "cue-blink" : ""
                }`}
              >
                <img
                  src={ASSETS.lambangKota}
                  alt="Lambang Kota Banjar"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 sm:h-14 sm:w-14 object-contain"
                />
                <img
                  src={ASSETS.logoBerdaya}
                  alt="Logo Banjar Berdaya Bangun Masagi"
                  referrerPolicy="no-referrer"
                  className="h-10 sm:h-12 object-contain brightness-110"
                />
              </div>

              <h2
                data-pointer-target="tagline"
                data-pointer-align="top"
                className={`font-display font-extrabold tracking-tight text-white leading-tight text-balance ${
                  isVertical ? "text-2xl" : "text-3xl sm:text-5xl"
                } ${activeTarget === "tagline" ? "cue-blink" : ""}`}
              >
                Banjar Berdaya,{" "}
                <span className="text-gold-gradient">Bangun Masagi</span>
              </h2>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-[#e4e0d5]/92 leading-relaxed max-w-xl">
                Sinergi Pemerintah dan Masyarakat Kota Banjar di Provinsi Jawa Barat untuk melanjutkan pemulihan dan pembangunan berkelanjutan.
              </p>

              <div
                data-pointer-target="summary"
                data-pointer-align="center"
                className={`mt-5 grid grid-cols-3 gap-3 sm:gap-5 w-full border-y border-[#d4a64a]/32 py-3 font-mono tabular-nums transition-all ${
                  activeTarget === "summary" ? "cue-ring-blink bg-[#d4a64a]/8 rounded-md px-2" : ""
                }`}
              >
                <div>
                  <div className="text-base sm:text-2xl font-bold text-gold-gradient">99,02%</div>
                  <div className="text-[9.5px] sm:text-[11px] font-sans text-[#a6a39a]">
                    Efektivitas Final
                  </div>
                </div>
                <div>
                  <div className="text-base sm:text-2xl font-bold text-white">Rp 82,90 M</div>
                  <div className="text-[9.5px] sm:text-[11px] font-sans text-[#a6a39a]">
                    Realisasi 6 Pilar
                  </div>
                </div>
                <div>
                  <div className="text-base sm:text-2xl font-bold text-[#10b981]">76,25</div>
                  <div className="text-[9.5px] sm:text-[11px] font-sans text-[#a6a39a]">
                    IPM Kota Banjar
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 text-[10px] sm:text-xs text-[#c7c3b8]">
                <span>Sinergi Pemerintah dan Masyarakat Kota Banjar di Provinsi Jawa Barat · 31 Desember 2026</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Synced DOM-measured luminous laser light pointer */}
      <LightPointer
        containerRef={stageRef}
        activeTarget={activeTarget}
        sceneId={scene.id}
        accentHex={scene.accentHex}
        aspectMode={aspectMode}
        visible={Boolean(activeCue)}
      />

      {/* Bottom sentence-aware synchronized subtitle ribbon */}
      {showSubtitles && (
        <div className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-[#060608]/96 via-[#060608]/90 to-transparent px-4 sm:px-6 pt-3 pb-2.5">
          {resolvedCues.length > 0 && (
            <div className="mb-1 flex items-center justify-center gap-x-2.5 gap-y-0.5 text-[9.5px] sm:text-[10px] overflow-x-auto">
              {resolvedCues.map((cue) => {
                const isCurrent = activeCue?.id === cue.id;
                return (
                  <button
                    key={cue.id}
                    type="button"
                    onClick={() => onJumpCueRatio?.(cue.startRatio + 0.01)}
                    className={`whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isCurrent
                        ? "font-bold underline underline-offset-4 cue-ring-blink"
                        : "text-[#a6a39a]/75 hover:text-white"
                    }`}
                    style={{ color: isCurrent ? scene.accentHex : undefined }}
                  >
                    {cue.label}
                  </button>
                );
              })}
            </div>
          )}

          <p
            className={`text-center font-medium leading-snug tracking-wide min-h-[1.5em] ${
              isVertical ? "text-xs" : "text-xs sm:text-sm"
            }`}
          >
            {activeSubtitle.words.map((word, idx) => (
              <span
                key={`${idx}-${word}`}
                className={
                  idx === activeSubtitle.activeWordIdx
                    ? "text-[#f8e1a6] font-semibold"
                    : idx < activeSubtitle.activeWordIdx
                      ? "text-[#f5f3ee]/95"
                      : "text-[#f5f3ee]/58"
                }
              >
                {word}{" "}
              </span>
            ))}
          </p>
        </div>
      )}

      {/* Unified continuous video progress bar (0% → 100%) */}
      <div className="absolute bottom-0 inset-x-0 z-40 h-[3px] bg-[#f5f3ee]/10">
        <div
          className="h-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${Math.min(100, Math.max(0, (overallProgress ?? sceneProgress) * 100))}%`,
            background: `linear-gradient(90deg, #d4a64a, ${scene.accentHex})`,
          }}
        />
      </div>
    </div>
  );
}
