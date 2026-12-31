import { MapPin } from "lucide-react";
import {
  ASSETS,
  BANJAR_DISTRICTS,
  JABAR_BANJAR_COORDS,
} from "../data/kaleidoskopData";

interface BanjarMapStageProps {
  activeTarget: string;
  sceneProgress: number;
  isVertical: boolean;
  onJumpCue?: (targetKey: string) => void;
}

export function BanjarMapStage({
  activeTarget,
  sceneProgress,
  isVertical,
  onJumpCue,
}: BanjarMapStageProps) {
  const isJabarFocus = activeTarget === "jabar" || sceneProgress < 0.34;
  const activeDistrict = BANJAR_DISTRICTS.find((d) => d.id === activeTarget);

  return (
    <div className="relative flex h-full w-full flex-col justify-center gap-2.5 sm:gap-3.5 px-1 sm:px-3">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[10px] sm:text-xs font-medium text-[#ff6fa4]">
            Posisi Geografis · Provinsi Jawa Barat
          </div>
          <h2
            className={`font-display font-extrabold tracking-tight text-white leading-tight ${
              isVertical ? "text-xl" : "text-2xl sm:text-3xl"
            }`}
          >
            Kota Banjar, Bagian dari Jawa Barat
          </h2>
        </div>
        <div className="text-[10px] sm:text-xs text-[#a6a39a] hidden sm:block">
          Ujung tenggara Jawa Barat · 4 Kecamatan
        </div>
      </div>

      {/* Dual animated cartographic showcase */}
      <div
        className={`relative grid flex-1 min-h-0 items-center gap-3 sm:gap-4 ${
          isVertical ? "grid-cols-1" : "grid-cols-12"
        }`}
      >
        {/* LEFT: Peta Provinsi Jawa Barat with radar beacon locked on exact Kota Banjar magenta centroid */}
        <div
          onClick={() => onJumpCue?.("jabar")}
          className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-2.5 sm:p-3.5 cursor-pointer transition-all duration-500 ${
            isVertical ? "h-[46%]" : "col-span-5 h-full"
          } ${
            isJabarFocus
              ? "border-[#ff4c90]/90 bg-[#131018]/95 shadow-[0_0_34px_rgba(255,58,130,0.3)]"
              : "border-[#f5f3ee]/14 bg-[#0e0e13]/88 opacity-90 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium">
            <span className="text-[#f5f3ee]">1. Peta Provinsi Jawa Barat</span>
            <span className="font-mono text-[#ff6fa4] tabular-nums">Jawa Barat</span>
          </div>

          {/* Map image wrapper preserving exact aspect ratio (243:171) so pins never drift */}
          <div className="relative my-auto mx-auto w-full max-w-[420px] aspect-[243/171]">
            {/* Subtle cartographic coordinate lines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-md opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(212,166,74,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,166,74,0.28) 1px, transparent 1px)",
                backgroundSize: "16.66% 20%",
              }}
            />

            <img
              src={ASSETS.mapJabar}
              alt="Peta Provinsi Jawa Barat menyoroti Kota Banjar"
              referrerPolicy="no-referrer"
              className={`h-full w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)] transition-transform duration-700 ${
                isJabarFocus ? "scale-[1.03]" : "scale-100"
              }`}
            />

            {/* Exact pixel-locked pulsing radar beacon on Kota Banjar (83.45%, 73.03%) */}
            <div
              data-pointer-target="jabar"
              data-pointer-align="center"
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 ${
                isJabarFocus ? "cue-blink" : ""
              }`}
              style={{
                left: `${JABAR_BANJAR_COORDS.xPct}%`,
                top: `${JABAR_BANJAR_COORDS.yPct}%`,
              }}
            >
              <span className="absolute -inset-5 rounded-full border-2 border-[#ff3a82]/85 animate-ping" />
              <span className="absolute -inset-3 rounded-full border border-[#f8e1a6]/90 cue-ring-blink" />
              <span className="relative block h-3.5 w-3.5 rounded-full bg-[#ff3a82] ring-2 ring-white shadow-[0_0_18px_#ff3a82]" />
            </div>

            {/* Callout leader label inside Jabar map */}
            <div
              className={`pointer-events-none absolute -translate-x-full -translate-y-1/2 rounded-md border border-[#ff4c90]/85 bg-[#0b090e]/95 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-white whitespace-nowrap shadow-lg ${
                isJabarFocus ? "cue-blink shadow-[0_0_16px_rgba(255,58,130,0.55)]" : ""
              }`}
              style={{
                left: `${JABAR_BANJAR_COORDS.xPct - 7}%`,
                top: `${JABAR_BANJAR_COORDS.yPct - 18}%`,
              }}
            >
              Kota Banjar
            </div>

            {/* SVG connector line from callout to beacon */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <line
                x1={JABAR_BANJAR_COORDS.xPct - 7}
                y1={JABAR_BANJAR_COORDS.yPct - 14}
                x2={JABAR_BANJAR_COORDS.xPct}
                y2={JABAR_BANJAR_COORDS.yPct}
                stroke="#ff6fa4"
                strokeWidth="0.9"
                strokeDasharray="2 1.5"
              />
            </svg>
          </div>

          <div className="flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] text-[#a6a39a] border-t border-[#f5f3ee]/10 pt-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#ff3a82]" />
              Kota Banjar (Jabar)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#eee0ba]" />
              Wilayah Jawa Barat
            </span>
          </div>
        </div>

        {/* Animated zoom connector arrow between the two maps (desktop only) */}
        {!isVertical && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[41.6%] top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex items-center"
          >
            <div className="flex items-center gap-0.5 rounded-full border border-[#d4a64a]/60 bg-[#0b0b0f]/95 px-2 py-1 text-[9px] font-mono text-[#f2cf78] shadow-lg">
              <span>ZOOM</span>
              <span className="animate-pulse">→</span>
            </div>
          </div>
        )}

        {/* RIGHT: Peta Administratif Kota Banjar with animated district pins */}
        <div
          className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-2.5 sm:p-3.5 transition-all duration-500 ${
            isVertical ? "h-[52%]" : "col-span-7 h-full"
          } ${
            !isJabarFocus
              ? "border-[#d4a64a]/80 bg-[#141310]/95 shadow-[0_0_32px_rgba(212,166,74,0.2)]"
              : "border-[#f5f3ee]/14 bg-[#0f0f14]/90"
          }`}
        >
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium">
            <span className="text-[#f5f3ee]">2. Peta Administratif Kota Banjar</span>
            <span className="font-mono text-[#f0c869]">
              {activeDistrict ? activeDistrict.name : "4 Kecamatan"}
            </span>
          </div>

          {/* Crisp light cartographic plate so Kab. Ciamis, Kab. Cilacap & all villages stay 100% readable */}
          <div className="relative my-auto mx-auto w-full max-w-[540px] aspect-[960/544] overflow-hidden rounded-lg border border-[#d4a64a]/35 bg-[#fafaf6] shadow-inner">
            <img
              src={ASSETS.mapBanjar}
              alt="Peta Administratif Kota Banjar dengan 4 kecamatan"
              referrerPolicy="no-referrer"
              className={`h-full w-full object-contain transition-transform duration-700 ${
                activeDistrict ? "scale-[1.03]" : "scale-100"
              }`}
            />

            {/* Animated beacon pins locked to each kecamatan */}
            {BANJAR_DISTRICTS.map((d) => {
              const isPinActive = activeTarget === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  data-pointer-target={d.id}
                  data-pointer-align="center"
                  onClick={() => onJumpCue?.(d.id)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
                  style={{ left: `${d.xPct}%`, top: `${d.yPct}%` }}
                  aria-label={d.name}
                >
                  {isPinActive && (
                    <>
                      <span
                        className="absolute -inset-5 rounded-full border-2 animate-ping"
                        style={{ borderColor: d.color }}
                      />
                      <span
                        className="absolute -inset-2.5 rounded-full border cue-ring-blink"
                        style={{ borderColor: d.color }}
                      />
                    </>
                  )}
                  <span
                    className={`flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] sm:text-[9.5px] font-bold shadow-lg border transition-all duration-300 whitespace-nowrap ${
                      isPinActive
                        ? "bg-[#09090d] text-white cue-blink"
                        : "bg-[#09090d]/82 text-white/90 scale-95 opacity-80 group-hover:opacity-100 group-hover:scale-105"
                    }`}
                    style={{
                      borderColor: isPinActive ? d.color : "rgba(255,255,255,0.4)",
                      boxShadow: isPinActive ? `0 0 20px ${d.color}cc` : undefined,
                    }}
                  >
                    <MapPin className="h-2.5 w-2.5 shrink-0" style={{ color: d.color }} />
                    {d.name.replace("Kec. ", "")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 4-district synchronized caption strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
            {BANJAR_DISTRICTS.map((d) => {
              const active = activeTarget === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onJumpCue?.(d.id)}
                  className={`rounded-md border px-2 py-1 text-left transition-all cursor-pointer ${
                    active
                      ? "bg-[#1e1e29] text-white cue-blink"
                      : "bg-[#0b0b0f]/75 border-[#f5f3ee]/10 text-[#a6a39a] hover:text-white"
                  }`}
                  style={{
                    borderColor: active ? d.color : undefined,
                    boxShadow: active ? `0 0 14px ${d.color}55` : undefined,
                  }}
                >
                  <div className="text-[9.5px] sm:text-[10px] font-semibold truncate" style={{ color: active ? d.color : undefined }}>
                    {d.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom geographic boundary context */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[#c7c3b8]">
        <span>
          {activeDistrict
            ? activeDistrict.note
            : "Kota Banjar berada di Provinsi Jawa Barat, berbatasan dengan Kab. Ciamis (Jawa Barat) dan Kab. Cilacap (Jawa Tengah)."}
        </span>
        <span className="font-mono text-[#f0c869] tabular-nums hidden sm:inline">
          Sumber: Peta terlampir pengguna
        </span>
      </div>
    </div>
  );
}
