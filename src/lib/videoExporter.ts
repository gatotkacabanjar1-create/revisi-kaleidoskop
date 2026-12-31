import {
  ASSETS,
  BANJAR_DISTRICTS,
  JABAR_BANJAR_COORDS,
  MACRO_INDICATORS,
  PILLARS,
  SUMMARY_METRICS,
  SceneCue,
  SceneItem,
  buildSubtitleChunks,
  formatRupiahFull,
  getPillarById,
  resolveSceneCues,
} from "../data/kaleidoskopData";
import {
  AcousticPreset,
  INTER_SCENE_PAUSE_SEC,
  MaleVoiceId,
  audioEngine,
  getBroadcastDspParams,
  stripTrailingWavMetadata,
  trimAudioBufferSilence,
} from "./audioEngine";
import type { AspectMode } from "../components/CinemaStage";

export interface ExportProgress {
  phase: "assets" | "audio" | "recording" | "converting" | "done" | "error";
  label: string;
  pct: number;
  voiceCount?: number;
  totalScenes?: number;
  downloadUrl?: string;
  filename?: string;
  format?: "mp4" | "webm";
  sizeMb?: string;
}

interface ExportOptions {
  scenes: SceneItem[];
  customNarrations: Record<string, string>;
  aspectMode: AspectMode;
  voiceId: MaleVoiceId;
  preset: AcousticPreset;
  includeMusic: boolean;
  includeSubtitles: boolean;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

interface PointerRect {
  x: number;
  y: number;
  w: number;
  h: number;
  align?: "corner" | "left-badge" | "top" | "center";
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: { topAnchor?: boolean; zoom?: number; alpha?: number }
) {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  const zoom = options?.zoom ?? 1;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  if (imgRatio > boxRatio) {
    dh = h * zoom;
    dw = dh * imgRatio;
  } else {
    dw = w * zoom;
    dh = dw / imgRatio;
  }
  const dx = x + (w - dw) / 2;
  const dy = options?.topAnchor ? y : y + (h - dh) / 2;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 0);
  ctx.clip();
  ctx.globalAlpha = options?.alpha ?? 1;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: { bottomAlign?: boolean }
) {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  if (imgRatio > boxRatio) {
    dw = w;
    dh = w / imgRatio;
  } else {
    dh = h;
    dw = h * imgRatio;
  }
  const dx = x + (w - dw) / 2;
  const dy = options?.bottomAlign ? y + (h - dh) : y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function createHallImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(rate * durationSec));
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const fade = i < rate * 0.02 ? i / (rate * 0.02) : 1;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp * env * fade;
    }
  }
  return buf;
}

async function loadImage(url: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}

// Subtitle chunking is imported from kaleidoskopData.ts for 100% parity with live CinemaStage preview.

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportPresentationVideo(options: ExportOptions): Promise<{
  filename: string;
  format: "mp4" | "webm";
  downloadUrl: string;
  sizeMb: string;
  voicedScenes: number;
  totalScenes: number;
}> {
  const {
    scenes,
    customNarrations,
    aspectMode,
    voiceId,
    preset,
    includeMusic,
    includeSubtitles,
    signal,
    onProgress,
  } = options;

  const isVertical = aspectMode === "9:16";
  const W = isVertical ? 720 : 1280;
  const H = isVertical ? 1280 : 720;

  onProgress({ phase: "assets", label: "Menyiapkan aset visual & peta...", pct: 4 });

  // Preload all unique image assets
  const urls = new Set<string>([
    ASSETS.kantorHero,
    ASSETS.kantorClosing,
    ASSETS.lambangKota,
    ASSETS.logoBerdaya,
    ASSETS.walikota,
    ASSETS.wakilWalikota,
    ASSETS.mapJabar,
    ASSETS.mapBanjar,
    ...PILLARS.map((p) => p.photo),
  ]);
  const images = new Map<string, HTMLImageElement | undefined>();
  await Promise.all(
    Array.from(urls).map(async (u) => {
      images.set(u, await loadImage(u));
    })
  );
  if (signal.aborted) throw new Error("EXPORT_CANCELLED");

  // Prepare audio context + Gema Teater DSP bus
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  await audioCtx.resume().catch(() => {});

  const dest = audioCtx.createMediaStreamDestination();
  const voiceInput = audioCtx.createGain();
  const hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  const lowShelf = audioCtx.createBiquadFilter();
  lowShelf.type = "lowshelf";
  const midPeak = audioCtx.createBiquadFilter();
  midPeak.type = "peaking";
  const highShelf = audioCtx.createBiquadFilter();
  highShelf.type = "highshelf";
  const comp = audioCtx.createDynamicsCompressor();
  const dry = audioCtx.createGain();
  const wet = audioCtx.createGain();
  const wetLp = audioCtx.createBiquadFilter();
  wetLp.type = "lowpass";
  const dsp = getBroadcastDspParams(preset, voiceId);
  const convolver = audioCtx.createConvolver();
  convolver.buffer = createHallImpulse(audioCtx, 2.1, 2.35);
  const voiceOut = audioCtx.createGain();
  voiceOut.gain.value = dsp.voiceOutGain;

  hp.frequency.value = dsp.hpFreq;
  lowShelf.frequency.value = dsp.lowShelfFreq;
  lowShelf.gain.value = dsp.lowShelfGain;
  midPeak.frequency.value = dsp.midPeakFreq;
  midPeak.Q.value = dsp.midPeakQ;
  midPeak.gain.value = dsp.midPeakGain;
  highShelf.frequency.value = dsp.highShelfFreq;
  highShelf.gain.value = dsp.highShelfGain;
  comp.threshold.value = dsp.compThreshold;
  comp.ratio.value = dsp.compRatio;
  comp.knee.value = dsp.compKnee;
  comp.attack.value = dsp.compAttack;
  comp.release.value = dsp.compRelease;
  dry.gain.value = dsp.dryGain;
  wet.gain.value = dsp.wetGain;
  wetLp.frequency.value = dsp.wetLowpassFreq;

  voiceInput.connect(hp);
  hp.connect(lowShelf);
  lowShelf.connect(midPeak);
  midPeak.connect(highShelf);
  highShelf.connect(comp);
  comp.connect(dry);
  dry.connect(voiceOut);
  comp.connect(convolver);
  convolver.connect(wetLp);
  wetLp.connect(wet);
  wet.connect(voiceOut);
  voiceOut.connect(dest);

  // Subtle ambient cinema music bed
  const musicMaster = audioCtx.createGain();
  const musicFilter = audioCtx.createBiquadFilter();
  musicFilter.type = "lowpass";
  musicFilter.frequency.value = 760;
  musicMaster.gain.value = 0.0;
  musicFilter.connect(musicMaster);
  musicMaster.connect(dest);

  // Decode & trim silence from all scene voice WAVs (reuses persistent disk cache on server!)
  const decodedBuffers: (AudioBuffer | null)[] = [];
  const sceneDurations: number[] = [];
  let voicedScenes = 0;
  let quotaHit = false;
  const playbackRate = 1.04;

  const voiceLabel = voiceId === "Charon" ? "Pria Bariton Teater" : "Pria Gema Teater";
  for (let i = 0; i < scenes.length; i++) {
    if (signal.aborted) {
      await audioCtx.close().catch(() => {});
      throw new Error("EXPORT_CANCELLED");
    }
    const sc = scenes[i];
    const text = customNarrations[sc.id] ?? sc.defaultNarration;
    onProgress({
      phase: "audio",
      label: `Menyelaraskan dubbing ${voiceLabel} (${Math.round(((i + 1) / scenes.length) * 100)}%)...`,
      pct: 8 + Math.round((i / scenes.length) * 20),
      voiceCount: voicedScenes,
      totalScenes: scenes.length,
    });
    let buf: AudioBuffer | null = null;
    try {
      const { bytes, rateLimited } = await audioEngine.getOrFetchVoiceBytes(
        sc.id,
        text,
        voiceId,
        { cacheOnly: quotaHit }
      );
      if (rateLimited) {
        quotaHit = true;
      }
      if (bytes && bytes.byteLength > 100) {
        const cleanWav = stripTrailingWavMetadata(bytes.slice(0));
        const rawBuf = await audioCtx.decodeAudioData(cleanWav);
        buf = trimAudioBufferSilence(audioCtx, rawBuf);
        voicedScenes++;
      }
    } catch {
      buf = null;
    }
    decodedBuffers.push(buf);
    sceneDurations.push(buf ? Math.max(2.2, buf.duration / playbackRate) : sc.durationSec);
  }

  // Inaudible keep-alive signal so MediaRecorder always has a continuous audio clock even without music/voice
  const keepAliveOsc = audioCtx.createOscillator();
  const keepAliveGain = audioCtx.createGain();
  keepAliveGain.gain.value = 0.00001;
  keepAliveOsc.frequency.value = 40;
  keepAliveOsc.connect(keepAliveGain);
  keepAliveGain.connect(dest);
  keepAliveOsc.start(audioCtx.currentTime);

  // Schedule all voice buffers separated by the exact natural sentence-to-sentence pause
  // (INTER_SCENE_PAUSE_SEC = 0.51s) measured from the narrator's own recordings.
  // Visual crossfade (0.45s) runs inside each breath so picture settles right as speech begins.
  const OUTRO_TAIL_SEC = INTER_SCENE_PAUSE_SEC;
  const speechTotalSec = sceneDurations.reduce((a, b) => a + b, 0);
  const gapsTotalSec = Math.max(0, scenes.length - 1) * INTER_SCENE_PAUSE_SEC;
  const contentDurationSec = speechTotalSec + gapsTotalSec;
  const totalDurationSec = contentDurationSec + OUTRO_TAIL_SEC;
  const startAudioAt = audioCtx.currentTime + 0.04;
  let audioCursor = startAudioAt;

  const sceneStartTimes: number[] = [];
  const sceneVisualStarts: number[] = [];
  for (let i = 0; i < scenes.length; i++) {
    const speechStartRel = audioCursor - startAudioAt;
    sceneStartTimes.push(speechStartRel);
    sceneVisualStarts.push(i === 0 ? 0 : Math.max(0, speechStartRel - INTER_SCENE_PAUSE_SEC));
    const buf = decodedBuffers[i];
    if (buf) {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      src.connect(voiceInput);
      src.start(audioCursor);
    }
    audioCursor += sceneDurations[i];
    if (i < scenes.length - 1) {
      audioCursor += INTER_SCENE_PAUSE_SEC;
    }
  }

  if (includeMusic) {
    const chords = [
      [146.83, 220.0, 277.18, 329.63],
      [123.47, 185.0, 220.0, 293.66],
      [98.0, 146.83, 196.0, 246.94],
      [110.0, 164.81, 220.0, 277.18],
    ];
    musicMaster.gain.setValueAtTime(0.032, startAudioAt);
    musicMaster.gain.setValueAtTime(0.032, startAudioAt + Math.max(0.1, contentDurationSec - 0.5));
    musicMaster.gain.linearRampToValueAtTime(0.0001, startAudioAt + totalDurationSec);
    let t = startAudioAt;
    let step = 0;
    while (t < startAudioAt + totalDurationSec) {
      const chord = chords[step % chords.length];
      step++;
      for (let i = 0; i < chord.length; i++) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.value = chord[i];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(i === 0 ? 0.24 : 0.12, t + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, Math.min(startAudioAt + totalDurationSec + 0.2, t + 6.0));
        osc.connect(g);
        g.connect(musicFilter);
        osc.start(t);
        osc.stop(Math.min(startAudioAt + totalDurationSec + 0.3, t + 6.2));
      }
      t += 5.4;
    }
  }

  // Create offscreen canvas & combined stream recorder
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    await audioCtx.close().catch(() => {});
    throw new Error("Canvas 2D tidak tersedia di browser.");
  }

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  if (typeof MediaRecorder === "undefined") {
    await audioCtx.close().catch(() => {});
    throw new Error("Browser ini belum mendukung perekaman video (MediaRecorder). Gunakan Chrome atau Edge terbaru.");
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const selectedMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: isVertical ? 1_450_000 : 1_850_000,
    audioBitsPerSecond: 160_000,
  };
  if (selectedMime) {
    recorderOptions.mimeType = selectedMime;
  }

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const actualMime = recorder.mimeType || selectedMime || "video/webm";

  // Offscreen buffer used for smooth 0.45s crossfade dissolve between chapters (zero hard scene cuts!)
  const prevCanvas = document.createElement("canvas");
  prevCanvas.width = W;
  prevCanvas.height = H;
  const prevCtx = prevCanvas.getContext("2d");
  const CROSSFADE_SEC = 0.45;

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: actualMime }));
  });

  // Precompute golden particles
  const particles = Array.from({ length: isVertical ? 22 : 34 }, (_, i) => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -(0.35 + Math.random() * 0.65),
    r: 1.2 + Math.random() * 2.4,
    gold: i % 3 !== 0,
    phase: Math.random() * Math.PI * 2,
  }));

  // Precompute resolved cues & subtitle chunks per scene
  const resolvedPerScene = scenes.map((sc) =>
    resolveSceneCues(sc, customNarrations[sc.id] ?? sc.defaultNarration)
  );
  const subtitlesPerScene = scenes.map((sc) =>
    buildSubtitleChunks(customNarrations[sc.id] ?? sc.defaultNarration)
  );

  // Smoothly smoothed pointer head position & crossfade state
  let ptrX = W * 0.5;
  let ptrY = H * 0.5;
  let lastSceneIdx = -1;
  let crossfadeStartSec = -10;

  const drawFrame = (elapsedSec: number) => {
    const overallProgress = Math.max(0, Math.min(1, elapsedSec / Math.max(0.1, totalDurationSec)));
    // Find current chapter index using visual start (begins right as previous sentence ends)
    let sIdx = 0;
    for (let i = scenes.length - 1; i >= 0; i--) {
      if (elapsedSec >= sceneVisualStarts[i]) {
        sIdx = i;
        break;
      }
    }
    if (lastSceneIdx >= 0 && sIdx !== lastSceneIdx && prevCtx) {
      prevCtx.clearRect(0, 0, W, H);
      prevCtx.drawImage(canvas, 0, 0);
      crossfadeStartSec = elapsedSec;
    }
    lastSceneIdx = sIdx;

    const sc = scenes[sIdx];
    const sStart = sceneStartTimes[sIdx];
    const sDur = Math.max(0.1, sceneDurations[sIdx]);
    // Hold at 0 during the 0.51s inter-scene breath dissolve, then track speech 1:1 to 1.0
    const progress = Math.max(0, Math.min(1, (elapsedSec - sStart) / sDur));
    const cues = resolvedPerScene[sIdx];
    const activeCue: SceneCue | null =
      cues.find((c) => progress >= c.startRatio && progress <= c.endRatio) ??
      (progress < (cues[0]?.startRatio ?? 0) ? null : cues[cues.length - 1] ?? null);
    const activeTarget = activeCue?.targetKey ?? "";
    const targets = new Map<string, PointerRect>();

    // Base obsidian background + ambient glow
    ctx.fillStyle = "#08080a";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.72, H * 0.36, 40, W * 0.72, H * 0.36, W * 0.7);
    glow.addColorStop(0, `${sc.accentHex}30`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Floating embers
    for (const p of particles) {
      p.x = (p.x + p.vx + W) % W;
      p.y = (p.y + p.vy + H) % H;
      ctx.globalAlpha = 0.25 + 0.3 * Math.sin(elapsedSec * 2 + p.phase);
      ctx.fillStyle = p.gold ? "#f2cf78" : sc.accentHex;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Top masthead
    const padX = isVertical ? 28 : 44;
    const headerH = isVertical ? 60 : 54;
    drawContainImage(ctx, images.get(ASSETS.lambangKota), padX, 16, 26, 26);
    ctx.font = `600 ${isVertical ? 14 : 15}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(245,243,238,0.88)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Kaleidoskop Capaian Kinerja Kota Banjar 2026", padX + 36, 29);

    ctx.textAlign = "right";
    ctx.font = `600 ${isVertical ? 12.5 : 13.5}px "DM Sans", sans-serif`;
    ctx.fillStyle = "#f0c869";
    ctx.fillText(
      isVertical ? sc.title : `${sc.title} · 31 Des 2026`,
      W - padX,
      29,
      isVertical ? 260 : 420
    );

    const bodyTop = headerH + 8;
    const subReserve = includeSubtitles ? (isVertical ? 116 : 96) : 28;
    const bodyH = H - bodyTop - subReserve;
    const bodyW = W - padX * 2;
    const kbZoom = 1.0 + progress * 0.08;

    // SCENE 01: OPENING
    if (sc.kind === "opening") {
      drawCoverImage(ctx, images.get(ASSETS.kantorHero), padX, bodyTop, bodyW, bodyH, {
        zoom: kbZoom,
        alpha: 0.58,
      });
      const grad = ctx.createLinearGradient(padX, 0, padX + bodyW, 0);
      grad.addColorStop(0, "rgba(8,8,10,0.95)");
      grad.addColorStop(0.6, "rgba(8,8,10,0.72)");
      grad.addColorStop(1, "rgba(8,8,10,0.28)");
      ctx.fillStyle = grad;
      ctx.fillRect(padX, bodyTop, bodyW, bodyH);

      const titleRect: PointerRect = isVertical
        ? { x: padX + 20, y: bodyTop + 34, w: bodyW - 40, h: 250, align: "corner" }
        : { x: padX + 42, y: bodyTop + 95, w: bodyW * 0.56, h: 300, align: "corner" };
      targets.set("title", titleRect);

      drawContainImage(ctx, images.get(ASSETS.lambangKota), titleRect.x, titleRect.y, 44, 44);
      ctx.textAlign = "left";
      ctx.font = `600 14px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f0c869";
      ctx.fillText("Pemerintah Kota Banjar · Provinsi Jawa Barat", titleRect.x + 56, titleRect.y + 22);

      ctx.font = `800 ${isVertical ? 44 : 58}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Banjar Berdaya", titleRect.x, titleRect.y + 92);
      ctx.fillStyle = "#f2cf78";
      ctx.fillText("Bangun Masagi", titleRect.x, titleRect.y + (isVertical ? 142 : 158));

      ctx.font = `400 ${isVertical ? 17 : 18}px "DM Sans", sans-serif`;
      ctx.fillStyle = "rgba(228,224,213,0.92)";
      const subLines = wrapText(
        ctx,
        "Kaleidoskop capaian kinerja enam pilar pembangunan per 31 Desember 2026.",
        titleRect.w
      );
      subLines.forEach((ln, idx) =>
        ctx.fillText(ln, titleRect.x, titleRect.y + (isVertical ? 196 : 218) + idx * 24)
      );

      const leadRect: PointerRect = isVertical
        ? { x: padX + 30, y: bodyTop + bodyH - 460, w: bodyW - 60, h: 440, align: "top" }
        : { x: padX + bodyW * 0.56, y: bodyTop + 30, w: bodyW * 0.42, h: bodyH - 34, align: "top" };
      targets.set("leaders", leadRect);

      drawContainImage(
        ctx,
        images.get(ASSETS.walikota),
        leadRect.x,
        leadRect.y,
        leadRect.w * 0.62,
        leadRect.h - 32,
        { bottomAlign: true }
      );
      drawContainImage(
        ctx,
        images.get(ASSETS.wakilWalikota),
        leadRect.x + leadRect.w * 0.36,
        leadRect.y + 18,
        leadRect.w * 0.64,
        leadRect.h - 50,
        { bottomAlign: true }
      );
      ctx.fillStyle = "rgba(8,8,10,0.88)";
      roundRectPath(ctx, leadRect.x + 12, leadRect.y + leadRect.h - 34, leadRect.w - 24, 28, 6);
      ctx.fill();
      ctx.strokeStyle = activeTarget === "leaders" ? "#f0c869" : "rgba(212,166,74,0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = `600 ${isVertical ? 11.5 : 11}px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f5f3ee";
      ctx.fillText(
        "Wali Kota Ir. H. Sudarsono & Wakil Wali Kota Dr. H. Supriana, M.Pd.",
        leadRect.x + leadRect.w / 2,
        leadRect.y + leadRect.h - 20,
        leadRect.w - 32
      );
    }

    // SCENE 02: DUAL ANIMATED MAP
    else if (sc.kind === "map-overview") {
      ctx.textAlign = "left";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = "#ff6fa4";
      ctx.fillText("Posisi Geografis · Provinsi Jawa Barat", padX, bodyTop + 14);
      ctx.font = `800 ${isVertical ? 28 : 34}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Kota Banjar, Bagian dari Jawa Barat", padX, bodyTop + 44);

      const mTop = bodyTop + 72;
      const mH = bodyH - 102;
      const jBox = isVertical
        ? { x: padX, y: mTop, w: bodyW, h: mH * 0.44 }
        : { x: padX, y: mTop, w: bodyW * 0.42, h: mH };
      const bBox = isVertical
        ? { x: padX, y: mTop + mH * 0.48, w: bodyW, h: mH * 0.52 }
        : { x: padX + bodyW * 0.45, y: mTop, w: bodyW * 0.55, h: mH };

      // Jabar card
      ctx.fillStyle = "rgba(18,16,24,0.95)";
      roundRectPath(ctx, jBox.x, jBox.y, jBox.w, jBox.h, 12);
      ctx.fill();
      ctx.strokeStyle = activeTarget === "jabar" ? "#ff4c90" : "rgba(245,243,238,0.14)";
      ctx.lineWidth = activeTarget === "jabar" ? 2.5 : 1;
      ctx.stroke();

      const jImgW = Math.min(jBox.w - 30, ((jBox.h - 50) * 243) / 171);
      const jImgH = (jImgW * 171) / 243;
      const jImgX = jBox.x + (jBox.w - jImgW) / 2;
      const jImgY = jBox.y + 34 + (jBox.h - 50 - jImgH) / 2;
      drawContainImage(ctx, images.get(ASSETS.mapJabar), jImgX, jImgY, jImgW, jImgH);

      const bx = jImgX + (JABAR_BANJAR_COORDS.xPct / 100) * jImgW;
      const by = jImgY + (JABAR_BANJAR_COORDS.yPct / 100) * jImgH;
      targets.set("jabar", { x: bx - 12, y: by - 12, w: 24, h: 24, align: "center" });

      const pulseR = 14 + Math.sin(elapsedSec * 7) * 6;
      ctx.strokeStyle = "#ff3a82";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ff3a82";
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f5f3ee";
      ctx.fillText("1. Peta Provinsi Jawa Barat", jBox.x + 14, jBox.y + 20);

      // Banjar card
      ctx.fillStyle = "rgba(18,17,14,0.95)";
      roundRectPath(ctx, bBox.x, bBox.y, bBox.w, bBox.h, 12);
      ctx.fill();
      ctx.strokeStyle = activeTarget !== "jabar" ? "#d4a64a" : "rgba(245,243,238,0.14)";
      ctx.lineWidth = activeTarget !== "jabar" ? 2.5 : 1;
      ctx.stroke();
      ctx.fillStyle = "#f5f3ee";
      ctx.fillText("2. Peta Administratif Kota Banjar", bBox.x + 14, bBox.y + 20);

      const bPad = 18;
      const bMaxW = bBox.w - bPad * 2;
      const bMaxH = bBox.h - 60;
      const bImgW = Math.min(bMaxW, (bMaxH * 960) / 544);
      const bImgH = (bImgW * 544) / 960;
      const bImgX = bBox.x + (bBox.w - bImgW) / 2;
      const bImgY = bBox.y + 38 + (bMaxH - bImgH) / 2;
      ctx.fillStyle = "#fafaf6";
      roundRectPath(ctx, bImgX, bImgY, bImgW, bImgH, 8);
      ctx.fill();
      drawContainImage(ctx, images.get(ASSETS.mapBanjar), bImgX, bImgY, bImgW, bImgH);

      for (const d of BANJAR_DISTRICTS) {
        const px = bImgX + (d.xPct / 100) * bImgW;
        const py = bImgY + (d.yPct / 100) * bImgH;
        const act = activeTarget === d.id;
        targets.set(d.id, { x: px - 14, y: py - 14, w: 28, h: 28, align: "center" });
        if (act) {
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 16 + Math.sin(elapsedSec * 9) * 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = act ? "#09090d" : "rgba(9,9,13,0.82)";
        const label = d.name.replace("Kec. ", "");
        ctx.font = `700 ${act ? 12 : 11}px "DM Sans", sans-serif`;
        const tw = ctx.measureText(label).width + 16;
        roundRectPath(ctx, px - tw / 2, py - 11, tw, 22, 11);
        ctx.fill();
        ctx.strokeStyle = act ? d.color : "rgba(255,255,255,0.45)";
        ctx.lineWidth = act ? 2 : 1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = act ? d.color : "#ffffff";
        ctx.fillText(label, px, py + 0.5);
      }
    }

    // SCENE 03: MACRO INDICATORS (Tingkat Pengangguran Terbuka full name!)
    else if (sc.kind === "macro") {
      drawCoverImage(ctx, images.get(ASSETS.kantorHero), padX, bodyTop, bodyW, bodyH, {
        alpha: 0.14,
      });
      ctx.textAlign = "left";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f0c869";
      ctx.fillText("Perbandingan Tahunan · 2025 ke 2026", padX, bodyTop + 18);
      ctx.font = `800 ${isVertical ? 28 : 34}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Indikator Makro Kota Banjar", padX, bodyTop + 50);

      const cols = isVertical ? 2 : 4;
      const rows = isVertical ? 2 : 1;
      const gap = 18;
      const cardW = (bodyW - gap * (cols - 1)) / cols;
      const cardH = isVertical ? 280 : 320;
      const gridY = bodyTop + 96;

      MACRO_INDICATORS.forEach((m, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = padX + col * (cardW + gap);
        const cy = gridY + row * (cardH + gap);
        const act = activeTarget === m.id;
        targets.set(m.id, { x: cx, y: cy, w: cardW, h: cardH, align: "corner" });

        ctx.fillStyle = act ? "rgba(26,26,37,0.96)" : "rgba(16,16,21,0.82)";
        roundRectPath(ctx, cx, cy, cardW, cardH, 12);
        ctx.fill();
        ctx.strokeStyle = act ? "#f0c869" : "rgba(245,243,238,0.12)";
        ctx.lineWidth = act ? 2.5 : 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = `600 14px "DM Sans", sans-serif`;
        ctx.fillStyle = "#c7c3b8";
        const lblLines = wrapText(ctx, m.shortLabel, cardW - 32);
        lblLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, cx + 16, cy + 26 + idx * 17));

        const mCue = cues.find((c) => c.targetKey === m.id);
        const mStart = mCue?.startRatio ?? 0;
        const mSpan = Math.max(0.12, (mCue?.endRatio ?? 1) - mStart);
        // Animate each indicator bar & value precisely when spoken by narrator
        const localT =
          progress >= (mCue?.endRatio ?? 1)
            ? 1
            : progress < mStart
              ? 0
              : easeOutCubic(Math.min(1, (progress - mStart) / (mSpan * 0.65)));
        const val = m.value2025 + (m.value2026 - m.value2025) * localT;
        ctx.font = `800 34px "JetBrains Mono", monospace`;
        ctx.fillStyle = act ? "#f2cf78" : "#ffffff";
        ctx.fillText(
          val.toFixed(2).replace(".", ",") + (m.unit === "%" ? "%" : ""),
          cx + 16,
          cy + 88
        );
        ctx.font = `600 13px "JetBrains Mono", monospace`;
        ctx.fillStyle = m.accentHex;
        ctx.fillText(m.deltaLabel, cx + 16, cy + 118);

        // 2025 vs 2026 bars
        const bAreaY = cy + cardH - 44;
        const maxBarH = 120;
        const h25 =
          Math.max(0.2, Math.min(0.95, (m.value2025 - m.chartMin) / (m.chartMax - m.chartMin))) *
          maxBarH;
        const h26 =
          (h25 / maxBarH +
            (Math.max(0.2, Math.min(0.95, (m.value2026 - m.chartMin) / (m.chartMax - m.chartMin))) -
              h25 / maxBarH) *
              localT) *
          maxBarH;
        const bw = (cardW - 60) / 2;
        ctx.fillStyle = "rgba(245,243,238,0.28)";
        ctx.fillRect(cx + 22, bAreaY - h25, bw, h25);
        ctx.fillStyle = act ? "#f2cf78" : m.accentHex;
        ctx.fillRect(cx + 38 + bw, bAreaY - h26, bw, h26);

        ctx.textAlign = "center";
        ctx.font = `500 12px "JetBrains Mono", monospace`;
        ctx.fillStyle = "#a6a39a";
        ctx.fillText("2025", cx + 22 + bw / 2, bAreaY + 18);
        ctx.fillStyle = act ? "#f2cf78" : "#ffffff";
        ctx.fillText("2026", cx + 38 + bw * 1.5, bAreaY + 18);
      });
    }

    // SCENE 04: 6 PILLARS GRID
    else if (sc.kind === "pillars-grid") {
      ctx.textAlign = "left";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f0c869";
      ctx.fillText("Arsitektur Program Prioritas Kota Banjar", padX, bodyTop + 18);
      ctx.font = `800 ${isVertical ? 28 : 34}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Enam Pilar Program Berdaya", padX, bodyTop + 50);

      const cols = isVertical ? 2 : 3;
      const rows = Math.ceil(6 / cols);
      const gap = 16;
      const cardW = (bodyW - gap * (cols - 1)) / cols;
      const cardH = Math.min(200, (bodyH - 108 - gap * (rows - 1)) / rows);
      const gy = bodyTop + 90;

      PILLARS.forEach((p, i) => {
        const cx = padX + (i % cols) * (cardW + gap);
        const cy = gy + Math.floor(i / cols) * (cardH + gap);
        const act = activeTarget === p.id;
        targets.set(p.id, { x: cx, y: cy, w: cardW, h: cardH, align: "corner" });

        ctx.fillStyle = act ? "rgba(26,26,37,0.96)" : "rgba(16,16,21,0.82)";
        roundRectPath(ctx, cx, cy, cardW, cardH, 12);
        ctx.fill();
        ctx.strokeStyle = act ? p.accentHex : "rgba(245,243,238,0.12)";
        ctx.lineWidth = act ? 2.5 : 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = `600 12px "JetBrains Mono", monospace`;
        ctx.fillStyle = p.accentHex;
        ctx.fillText(`Program ${p.number}`, cx + 16, cy + 26);

        ctx.textAlign = "right";
        ctx.fillStyle = "#f5f3ee";
        ctx.fillText(`${p.kinerjaFinal.toFixed(2).replace(".", ",")}%`, cx + cardW - 16, cy + 26);

        ctx.textAlign = "left";
        ctx.font = `800 22px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(p.name, cx + 16, cy + 62);

        ctx.font = `400 13px "DM Sans", sans-serif`;
        ctx.fillStyle = "#a6a39a";
        ctx.fillText(p.tagline, cx + 16, cy + 92);

        const barY = cy + cardH - 38;
        ctx.fillStyle = "rgba(245,243,238,0.12)";
        roundRectPath(ctx, cx + 16, barY, cardW - 32, 8, 4);
        ctx.fill();
        ctx.fillStyle = p.accentHex;
        roundRectPath(
          ctx,
          cx + 16,
          barY,
          ((cardW - 32) * p.kinerjaFinal) / 100,
          8,
          4
        );
        ctx.fill();

        ctx.font = `600 12px "JetBrains Mono", monospace`;
        ctx.fillStyle = "#c7c3b8";
        ctx.fillText(p.anggaranFinalShort, cx + 16, cy + cardH - 14);
      });
    }

    // SCENE 05: TWO-STAGE GAUGE
    else if (sc.kind === "summary-gauge") {
      drawCoverImage(ctx, images.get(ASSETS.kantorHero), padX, bodyTop, bodyW, bodyH, {
        alpha: 0.18,
      });
      const novStart = cues.find((c) => c.id === "c5g-1")?.startRatio ?? 0.35;
      const finalStart = cues.find((c) => c.id === "c5g-2")?.startRatio ?? 0.52;
      const deltaStart = cues.find((c) => c.id === "c5g-3")?.startRatio ?? 0.74;

      const gaugeVal =
        progress < novStart
          ? SUMMARY_METRICS.efektivitas2025 *
            easeOutCubic(Math.min(1, progress / Math.max(0.14, novStart * 0.72)))
          : progress < finalStart
            ? SUMMARY_METRICS.efektivitas2025 +
              (SUMMARY_METRICS.efektivitasNov24 - SUMMARY_METRICS.efektivitas2025) *
                easeOutCubic(Math.min(1, (progress - novStart) / Math.max(0.08, (finalStart - novStart) * 0.7)))
            : SUMMARY_METRICS.efektivitasNov24 +
              (SUMMARY_METRICS.efektivitasFinal - SUMMARY_METRICS.efektivitasNov24) *
                easeOutCubic(Math.min(1, (progress - finalStart) / 0.12));

      const rpVal =
        progress < deltaStart
          ? SUMMARY_METRICS.realisasiNov24Rp *
            easeOutCubic(Math.min(1, progress / Math.max(0.2, novStart + 0.1)))
          : SUMMARY_METRICS.realisasiNov24Rp +
            SUMMARY_METRICS.deltaRealisasiRp *
              easeOutCubic(Math.min(1, (progress - deltaStart) / 0.18));

      const gCx = isVertical ? W / 2 : padX + bodyW * 0.22;
      const gCy = isVertical ? bodyTop + 170 : bodyTop + bodyH * 0.5;
      const gR = isVertical ? 115 : 132;
      const isFinalLit = progress >= finalStart;
      targets.set("final", { x: gCx - gR, y: gCy - gR, w: gR * 2, h: gR * 2, align: "center" });

      // Multi-layered radiant golden backlight aura
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.1);
      const auraR = gR * (isFinalLit ? 1.85 + pulse * 0.14 : 1.45);
      const gAura = ctx.createRadialGradient(gCx, gCy, gR * 0.25, gCx, gCy, auraR);
      if (isFinalLit) {
        gAura.addColorStop(0, `rgba(255, 236, 160, ${0.42 + pulse * 0.12})`);
        gAura.addColorStop(0.45, `rgba(240, 200, 105, ${0.24 + pulse * 0.08})`);
        gAura.addColorStop(0.75, "rgba(212, 166, 74, 0.08)");
        gAura.addColorStop(1, "rgba(212, 166, 74, 0)");
      } else {
        gAura.addColorStop(0, "rgba(240, 200, 105, 0.18)");
        gAura.addColorStop(0.65, "rgba(212, 166, 74, 0.05)");
        gAura.addColorStop(1, "rgba(212, 166, 74, 0)");
      }
      ctx.fillStyle = gAura;
      ctx.beginPath();
      ctx.arc(gCx, gCy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating golden light rays behind the achievement circle
      if (isFinalLit) {
        ctx.save();
        ctx.translate(gCx, gCy);
        ctx.rotate(elapsedSec * 0.55);
        for (let ray = 0; ray < 2; ray++) {
          ctx.rotate(Math.PI);
          const cone = ctx.createLinearGradient(0, -gR * 1.45, 0, 0);
          cone.addColorStop(0, "rgba(255, 244, 196, 0)");
          cone.addColorStop(1, `rgba(255, 236, 160, ${0.14 + pulse * 0.08})`);
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, gR * 1.48, -Math.PI * 0.62, -Math.PI * 0.38);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Expanding golden celebration pulse ring
        const expPhase = (elapsedSec * 0.65) % 1;
        ctx.strokeStyle = `rgba(255, 236, 168, ${(1 - expPhase) * 0.65})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(gCx, gCy, gR * (0.98 + expPhase * 0.32), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Dashed crosshair outer halo ring
      ctx.save();
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = isFinalLit ? "rgba(255,232,148,0.48)" : "rgba(212,166,74,0.2)";
      ctx.lineWidth = isFinalLit ? 1.5 : 1;
      ctx.beginPath();
      ctx.arc(gCx, gCy, gR + 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Track circle
      ctx.fillStyle = isFinalLit ? "rgba(18,15,8,0.68)" : "rgba(8,8,10,0.58)";
      ctx.beginPath();
      ctx.arc(gCx, gCy, gR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(245,243,238,0.14)";
      ctx.lineWidth = 18;
      ctx.stroke();

      // Luminous golden arc with outer glow blur
      const startAng = -Math.PI / 2;
      const endAng = startAng + (gaugeVal / 100) * Math.PI * 2;
      ctx.save();
      ctx.shadowColor = isFinalLit ? "#ffe07a" : "#f0c869";
      ctx.shadowBlur = isFinalLit ? 32 : 14;
      const arcGrad = ctx.createLinearGradient(gCx - gR, gCy - gR, gCx + gR, gCy + gR);
      arcGrad.addColorStop(0, "#fff8d6");
      arcGrad.addColorStop(0.45, "#f0c869");
      arcGrad.addColorStop(1, "#b88424");
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(gCx, gCy, gR, startAng, endAng);
      ctx.stroke();
      ctx.restore();

      // Bright comet spark tip bead
      if (gaugeVal > 2) {
        const tipX = gCx + gR * Math.cos(endAng);
        const tipY = gCy + gR * Math.sin(endAng);
        const sparkR = isFinalLit ? 26 : 16;
        const spark = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, sparkR);
        spark.addColorStop(0, "#ffffff");
        spark.addColorStop(0.42, "#fff0b3");
        spark.addColorStop(1, "rgba(240,200,105,0)");
        ctx.fillStyle = spark;
        ctx.beginPath();
        ctx.arc(tipX, tipY, sparkR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(tipX, tipY, isFinalLit ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nov 24 reference tick marker (95,60%)
      const novAng = -Math.PI / 2 + (SUMMARY_METRICS.efektivitasNov24 / 100) * Math.PI * 2;
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(gCx + (gR - 14) * Math.cos(novAng), gCy + (gR - 14) * Math.sin(novAng));
      ctx.lineTo(gCx + (gR + 14) * Math.cos(novAng), gCy + (gR + 14) * Math.sin(novAng));
      ctx.stroke();

      // Glowing center readout
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = isFinalLit ? "rgba(255,224,122,0.85)" : "rgba(212,166,74,0.35)";
      ctx.shadowBlur = isFinalLit ? 20 : 8;
      ctx.font = `800 ${isVertical ? 42 : 48}px "JetBrains Mono", monospace`;
      ctx.fillStyle = isFinalLit ? "#fff4c2" : "#f2cf78";
      ctx.fillText(`${gaugeVal.toFixed(2).replace(".", ",")}%`, gCx, gCy - 6);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = isFinalLit ? "#fff4c8" : "#e4e0d5";
      ctx.fillText(
        progress < novStart
          ? "Basis Tahun 2025"
          : progress < finalStart
            ? "Snapshot 24 Nov 2026"
            : "Prestasi Final 31 Des",
        gCx,
        gCy + 34
      );
      ctx.font = `400 11px "DM Sans", sans-serif`;
      ctx.fillStyle = "#c7c3b8";
      ctx.fillText("Rata-rata 6 Pilar Berdaya", gCx, gCy + 52);

      const rx = isVertical ? padX : padX + bodyW * 0.44;
      const rw = isVertical ? bodyW : bodyW * 0.54;
      const ry = isVertical ? bodyTop + 340 : bodyTop + bodyH * 0.22;

      ctx.textAlign = "left";
      ctx.font = `600 13px "DM Sans", sans-serif`;
      ctx.fillStyle = "#f0c869";
      ctx.fillText("Rekonsiliasi Resmi · Per 31 Desember 2026", rx, ry);
      ctx.font = `800 ${isVertical ? 28 : 34}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Realisasi Anggaran 6 Pilar", rx, ry + 34);

      ctx.fillStyle = "rgba(24,22,18,0.94)";
      roundRectPath(ctx, rx, ry + 60, rw, 130, 12);
      ctx.fill();
      ctx.strokeStyle = activeTarget === "delta" || isFinalLit ? "#f0c869" : "rgba(212,166,74,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = `800 ${isVertical ? 30 : 38}px "JetBrains Mono", monospace`;
      ctx.fillStyle = "#f2cf78";
      ctx.fillText(formatRupiahFull(rpVal), rx + 20, ry + 110);

      const barW = rw - 40;
      ctx.fillStyle = "rgba(245,243,238,0.12)";
      roundRectPath(ctx, rx + 20, ry + 144, barW, 14, 7);
      ctx.fill();
      ctx.fillStyle = progress < deltaStart ? "#fb7185" : "#f0c869";
      roundRectPath(
        ctx,
        rx + 20,
        ry + 144,
        (barW * rpVal) / SUMMARY_METRICS.realisasiFinalRp,
        14,
        7
      );
      ctx.fill();
      // White marker line at Nov 24 position (62.01%)
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(rx + 20 + barW * 0.6201, ry + 141, 2.5, 20);

      const cW = (rw - 16) / 2;
      const novRect: PointerRect = { x: rx, y: ry + 208, w: cW, h: 90, align: "corner" };
      const deltaRect: PointerRect = { x: rx + cW + 16, y: ry + 208, w: cW, h: 90, align: "corner" };
      targets.set("nov24", novRect);
      targets.set("delta", deltaRect);

      [
        { r: novRect, t: "Snapshot 24 Nov", v: "Rp 51,41 M", s: "95,60%", col: "#fb7185", k: "nov24" },
        { r: deltaRect, t: "Akselerasi Akhir Tahun", v: "+Rp 31,49 M", s: "+3,42 poin", col: "#10b981", k: "delta" },
      ].forEach((c) => {
        ctx.fillStyle = activeTarget === c.k ? "rgba(30,30,40,0.96)" : "rgba(16,16,21,0.82)";
        roundRectPath(ctx, c.r.x, c.r.y, c.r.w, c.r.h, 10);
        ctx.fill();
        ctx.strokeStyle = activeTarget === c.k ? c.col : "rgba(245,243,238,0.14)";
        ctx.lineWidth = activeTarget === c.k ? 2.5 : 1;
        ctx.stroke();
        ctx.font = `500 12px "DM Sans", sans-serif`;
        ctx.fillStyle = "#a6a39a";
        ctx.fillText(c.t, c.r.x + 14, c.r.y + 24);
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        ctx.fillStyle = c.col;
        ctx.fillText(c.v, c.r.x + 14, c.r.y + 52);
        ctx.font = `500 12px "JetBrains Mono", monospace`;
        ctx.fillStyle = "#e4e0d5";
        ctx.fillText(c.s, c.r.x + 14, c.r.y + 74);
      });
    }

    // SCENES 06–11: PILLAR DETAIL
    else if (sc.kind === "pillar-detail") {
      const pillar = getPillarById(sc.pillarId);
      if (pillar) {
        const photoRect: PointerRect = isVertical
          ? { x: padX, y: bodyTop, w: bodyW, h: bodyH * 0.34, align: "corner" }
          : { x: padX, y: bodyTop, w: bodyW * 0.41, h: bodyH, align: "corner" };
        targets.set("intervensi", photoRect);

        const dockH = isVertical ? 96 : 148;
        const imgBoxH = Math.max(120, photoRect.h - dockH);

        // Card background + clip
        ctx.save();
        roundRectPath(ctx, photoRect.x, photoRect.y, photoRect.w, photoRect.h, 14);
        ctx.clip();
        ctx.fillStyle = "#0d0d12";
        ctx.fillRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h);

        // Upper crisp landscape photo box (zero faces covered & edge IG arrow trimmed cleanly!)
        const pImg = images.get(pillar.photo);
        ctx.save();
        ctx.beginPath();
        ctx.rect(photoRect.x, photoRect.y, photoRect.w, imgBoxH);
        ctx.clip();
        ctx.fillStyle = "#09090d";
        ctx.fillRect(photoRect.x, photoRect.y, photoRect.w, imgBoxH);
        // Subtle blurred ambient fill behind photo
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          ctx.save();
          ctx.filter = "blur(18px)";
          ctx.globalAlpha = 0.35;
          drawCoverImage(ctx, pImg, photoRect.x - 16, photoRect.y - 16, photoRect.w + 32, imgBoxH + 32);
          ctx.restore();

          if (pillar.photoCropRightPct) {
            // Crop right-edge arrow cleanly while keeping leaders & residents centered
            const keepRatio = (100 - pillar.photoCropRightPct) / 100;
            const sw = pImg.naturalWidth * keepRatio;
            const sh = pImg.naturalHeight;
            const srcRatio = sw / sh;
            const boxRatio = photoRect.w / imgBoxH;
            let dw = photoRect.w;
            let dh = imgBoxH;
            if (srcRatio > boxRatio) {
              dw = photoRect.w;
              dh = dw / srcRatio;
            } else {
              dh = imgBoxH;
              dw = dh * srcRatio;
            }
            const dx = photoRect.x + (photoRect.w - dw) / 2;
            const dy = photoRect.y + (imgBoxH - dh) / 2;
            ctx.drawImage(pImg, 0, 0, sw, sh, dx, dy, dw, dh);
          } else {
            // Uncropped full-width/height framing for wide group & banner photos
            drawContainImage(ctx, pImg, photoRect.x, photoRect.y, photoRect.w, imgBoxH);
          }
        }
        const pgFade = ctx.createLinearGradient(0, photoRect.y + imgBoxH - 36, 0, photoRect.y + imgBoxH);
        pgFade.addColorStop(0, "rgba(13,13,18,0)");
        pgFade.addColorStop(1, "rgba(13,13,18,1)");
        ctx.fillStyle = pgFade;
        ctx.fillRect(photoRect.x, photoRect.y + imgBoxH - 36, photoRect.w, 36);
        ctx.restore();

        // Dedicated spotlight & caption dock BELOW the photo (never covers any face)
        const dockY = photoRect.y + imgBoxH;
        ctx.fillStyle = "#0d0d12";
        ctx.fillRect(photoRect.x, dockY, photoRect.w, dockH);
        ctx.strokeStyle = "rgba(245,243,238,0.10)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(photoRect.x, dockY);
        ctx.lineTo(photoRect.x + photoRect.w, dockY);
        ctx.stroke();

        const activeActIdx = activeTarget.startsWith("act-")
          ? parseInt(activeTarget.replace("act-", ""), 10)
          : -1;
        const activeAct = activeActIdx >= 0 ? pillar.activities[activeActIdx] : null;

        let captionTopY = dockY + 20;
        if (!isVertical) {
          const bx = photoRect.x + 12;
          const by = dockY + 10;
          const bw = photoRect.w - 24;
          const bh = 74;
          ctx.fillStyle = activeTarget === "intervensi" || activeAct ? "#13131c" : "#101016";
          roundRectPath(ctx, bx, by, bw, bh, 9);
          ctx.fill();
          ctx.strokeStyle =
            activeTarget === "intervensi" || activeAct
              ? pillar.accentHex
              : "rgba(245,243,238,0.12)";
          ctx.lineWidth = activeTarget === "intervensi" || activeAct ? 1.8 : 1;
          ctx.stroke();

          ctx.textAlign = "left";
          ctx.font = `700 10.5px "JetBrains Mono", monospace`;
          ctx.fillStyle = pillar.accentHex;
          ctx.fillText(
            activeAct ? `POIN ${activeAct.no} DISOROT` : "FOKUS INTERVENSI",
            bx + 11,
            by + 18
          );
          if (activeAct) {
            ctx.textAlign = "right";
            ctx.font = `600 11px "JetBrains Mono", monospace`;
            ctx.fillStyle = "#f2cf78";
            ctx.fillText(activeAct.budgetFormatted, bx + bw - 11, by + 18);
          }

          ctx.textAlign = "left";
          ctx.font = `700 13.5px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = "#ffffff";
          const spotTitle = activeAct ? activeAct.title : pillar.tagline;
          const spotLine = wrapText(ctx, spotTitle, bw - 22)[0] ?? spotTitle;
          ctx.fillText(spotLine, bx + 11, by + 39);

          if (activeAct) {
            const barY = by + 56;
            ctx.font = `500 10px "JetBrains Mono", monospace`;
            const volStr = activeAct.volume;
            const volW = ctx.measureText(volStr).width;
            const trackW = Math.max(50, bw - 22 - volW - 10);
            const pct = Math.max(
              0.08,
              Math.min(1, activeAct.budgetRp / Math.max(1, pillar.anggaranFinalRp))
            );
            ctx.fillStyle = "rgba(245,243,238,0.16)";
            roundRectPath(ctx, bx + 11, barY - 3, trackW, 5, 3);
            ctx.fill();
            ctx.fillStyle = pillar.accentHex;
            roundRectPath(ctx, bx + 11, barY - 3, trackW * pct, 5, 3);
            ctx.fill();
            ctx.textAlign = "right";
            ctx.fillStyle = "#e4e0d5";
            ctx.fillText(volStr, bx + bw - 11, barY + 1);
          } else {
            ctx.font = `500 10.5px "DM Sans", sans-serif`;
            ctx.fillStyle = "#c7c3b8";
            const tagLine = wrapText(ctx, pillar.focusTags.join(" · "), bw - 22)[0] ?? "";
            ctx.fillText(tagLine, bx + 11, by + 58);
          }
          captionTopY = by + bh + 18;
        }

        ctx.textAlign = "left";
        ctx.font = `600 10.5px "JetBrains Mono", monospace`;
        ctx.fillStyle = pillar.accentHex;
        ctx.fillText(
          `Pilar ${pillar.number} / 06 · ${pillar.opd.slice(0, 3).join(", ")}`,
          photoRect.x + 14,
          captionTopY
        );
        ctx.font = `500 11.5px "DM Sans", sans-serif`;
        ctx.fillStyle = "rgba(245,243,238,0.92)";
        const captionLines = wrapText(ctx, pillar.photoCaption, photoRect.w - 28).slice(0, 2);
        captionLines.forEach((cl, ci) => {
          ctx.fillText(cl, photoRect.x + 14, captionTopY + 17 + ci * 15);
        });
        ctx.restore();

        // Outer border highlight
        ctx.strokeStyle = activeTarget === "intervensi" ? pillar.accentHex : "rgba(245,243,238,0.18)";
        ctx.lineWidth = activeTarget === "intervensi" ? 3 : 1;
        roundRectPath(ctx, photoRect.x, photoRect.y, photoRect.w, photoRect.h, 14);
        ctx.stroke();

        // Right panel
        const rx = isVertical ? padX : photoRect.x + photoRect.w + 26;
        const rw = isVertical ? bodyW : W - padX - rx;
        const ry = isVertical ? photoRect.y + photoRect.h + 18 : bodyTop + 4;

        ctx.font = `600 13px "DM Sans", sans-serif`;
        ctx.fillStyle = pillar.accentHex;
        ctx.fillText(
          `Program Berdaya 2026 · Serapan ${pillar.realisasiPersenFinal.toFixed(2).replace(".", ",")}%`,
          rx,
          ry + 12
        );
        ctx.font = `800 ${isVertical ? 30 : 38}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(pillar.name, rx, ry + 48);

        ctx.textAlign = "right";
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        ctx.fillStyle = "#f2cf78";
        ctx.fillText(pillar.anggaranFinalShort, rx + rw, ry + 48);

        // KPI bar
        const kpiRect: PointerRect = { x: rx, y: ry + 72, w: rw, h: 78, align: "left-badge" };
        targets.set("kpi", kpiRect);
        ctx.fillStyle = activeTarget === "kpi" ? "rgba(26,26,36,0.96)" : "rgba(16,16,21,0.85)";
        roundRectPath(ctx, kpiRect.x, kpiRect.y, kpiRect.w, kpiRect.h, 10);
        ctx.fill();
        ctx.strokeStyle = activeTarget === "kpi" ? "#f0c869" : "rgba(245,243,238,0.12)";
        ctx.lineWidth = activeTarget === "kpi" ? 2.5 : 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = `500 13px "DM Sans", sans-serif`;
        ctx.fillStyle = "#c7c3b8";
        ctx.fillText("Capaian Kinerja 31 Des 2026", kpiRect.x + 16, kpiRect.y + 24);
        ctx.textAlign = "right";
        ctx.font = `800 24px "JetBrains Mono", monospace`;
        ctx.fillStyle = pillar.accentHex;
        ctx.fillText(
          `${(pillar.kinerjaFinal * easeOutCubic(Math.min(1, progress * 1.65))).toFixed(2).replace(".", ",")}%`,
          kpiRect.x + kpiRect.w - 16,
          kpiRect.y + 26
        );
        const kbW = kpiRect.w - 32;
        ctx.fillStyle = "rgba(245,243,238,0.12)";
        roundRectPath(ctx, kpiRect.x + 16, kpiRect.y + 44, kbW, 12, 6);
        ctx.fill();
        ctx.fillStyle = pillar.accentHex;
        roundRectPath(
          ctx,
          kpiRect.x + 16,
          kpiRect.y + 44,
          (kbW * pillar.kinerjaFinal * easeOutCubic(Math.min(1, progress * 1.65))) / 100,
          12,
          6
        );
        ctx.fill();
        // Red Nov 24 reference tick marker matching live CinemaStage 1:1
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(
          kpiRect.x + 16 + (kbW * pillar.kinerjaNov24) / 100 - 1,
          kpiRect.y + 42,
          2.5,
          16
        );
        ctx.textAlign = "left";
        ctx.font = `500 11px "JetBrains Mono", monospace`;
        ctx.fillStyle = "#a6a39a";
        ctx.fillText(`Tepat: ${pillar.anggaranFinalFormatted}`, kpiRect.x + 16, kpiRect.y + 68);
        ctx.textAlign = "right";
        ctx.fillStyle = "#fb7185";
        ctx.fillText(
          `24 Nov: ${pillar.kinerjaNov24.toFixed(2).replace(".", ",")}% · ${pillar.anggaranNov24Short}`,
          kpiRect.x + kpiRect.w - 16,
          kpiRect.y + 68
        );

        // Activity grid (all 6 or 8 activities) with bold numbered badge pills + wrapped titles
        const actTop = kpiRect.y + kpiRect.h + 14;
        const rows = Math.ceil(pillar.activities.length / 2);
        const gap = 8;
        const aw = (rw - gap) / 2;
        const ah = Math.min(78, (bodyTop + bodyH - actTop - 18 - gap * (rows - 1)) / rows);
        pillar.activities.forEach((act, idx) => {
          const ax = rx + (idx % 2) * (aw + gap);
          const ay = actTop + Math.floor(idx / 2) * (ah + gap);
          const key = `act-${idx}`;
          const spot = activeTarget === key;
          // Aim laser pointer directly at the glowing numbered badge pill
          targets.set(key, { x: ax, y: ay, w: aw, h: ah, align: "corner" });

          ctx.fillStyle = spot ? "rgba(34,34,48,0.98)" : "rgba(16,16,20,0.74)";
          roundRectPath(ctx, ax, ay, aw, ah, 8);
          ctx.fill();
          ctx.strokeStyle = spot ? pillar.accentHex : "rgba(245,243,238,0.1)";
          ctx.lineWidth = spot ? 2.5 : 1;
          ctx.stroke();

          // Bold numbered badge pill (1..8)
          const badgeSize = 20;
          const bx = ax + 8;
          const by = ay + 8;
          ctx.fillStyle = spot ? pillar.accentHex : "rgba(245,243,238,0.14)";
          roundRectPath(ctx, bx, by, badgeSize, badgeSize, 5);
          ctx.fill();
          ctx.textAlign = "center";
          ctx.font = `800 11px "JetBrains Mono", monospace`;
          ctx.fillStyle = spot ? "#08080a" : "#f5f3ee";
          ctx.fillText(String(act.no), bx + badgeSize / 2, by + 14);

          // Wrapped crisp title next to badge (full 2-line wrap, zero truncation)
          ctx.textAlign = "left";
          ctx.font = `600 11px "DM Sans", sans-serif`;
          ctx.fillStyle = spot ? "#ffffff" : "#e4e0d5";
          const titleLines = wrapText(ctx, act.title, aw - 44).slice(0, 2);
          titleLines.forEach((tl, ti) => {
            ctx.fillText(tl, bx + badgeSize + 7, ay + 16 + ti * 13.5);
          });

          ctx.font = `500 9.8px "JetBrains Mono", monospace`;
          ctx.textAlign = "right";
          ctx.fillStyle = "#f5f3ee";
          const budgetW = ctx.measureText(act.budgetFormatted).width;
          ctx.fillText(act.budgetFormatted, ax + aw - 10, ay + ah - 11);

          ctx.textAlign = "left";
          ctx.fillStyle = spot ? pillar.accentHex : "#a6a39a";
          const maxVolW = Math.max(40, aw - 20 - budgetW - 10);
          ctx.fillText(act.volume, ax + 10, ay + ah - 11, maxVolW);
        });
      }
    }

    // SCENE 12: CLOSING
    else if (sc.kind === "closing") {
      drawCoverImage(ctx, images.get(ASSETS.kantorClosing), padX, bodyTop, bodyW, bodyH, {
        zoom: kbZoom,
        alpha: 0.42,
      });
      ctx.fillStyle = "rgba(8,8,10,0.74)";
      ctx.fillRect(padX, bodyTop, bodyW, bodyH);

      drawContainImage(ctx, images.get(ASSETS.lambangKota), W / 2 - 74, bodyTop + 76, 62, 62);
      drawContainImage(ctx, images.get(ASSETS.logoBerdaya), W / 2 + 8, bodyTop + 80, 110, 56);

      const tagRect: PointerRect = { x: W / 2 - 260, y: bodyTop + 165, w: 520, h: 90, align: "top" };
      targets.set("tagline", tagRect);
      ctx.textAlign = "center";
      ctx.font = `800 ${isVertical ? 38 : 54}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Banjar Berdaya,", W / 2, bodyTop + 206);
      ctx.fillStyle = "#f2cf78";
      ctx.fillText("Bangun Masagi", W / 2, bodyTop + 260);

      ctx.font = `400 17px "DM Sans", sans-serif`;
      ctx.fillStyle = "#e4e0d5";
      wrapText(
        ctx,
        "Sinergi Pemerintah dan Masyarakat Kota Banjar di Provinsi Jawa Barat untuk melanjutkan pemulihan dan pembangunan berkelanjutan.",
        Math.min(720, bodyW - 60)
      ).forEach((ln, idx) => ctx.fillText(ln, W / 2, bodyTop + 312 + idx * 24));

      const sumRect: PointerRect = {
        x: Math.max(padX + 20, W / 2 - 340),
        y: bodyTop + 382,
        w: Math.min(bodyW - 40, 680),
        h: 92,
        align: "center",
      };
      targets.set("summary", sumRect);
      ctx.strokeStyle = activeTarget === "summary" ? "#f0c869" : "rgba(212,166,74,0.36)";
      ctx.lineWidth = activeTarget === "summary" ? 2.5 : 1;
      ctx.strokeRect(sumRect.x, sumRect.y, sumRect.w, sumRect.h);

      [
        { v: "99,02%", l: "Efektivitas Final", c: "#f2cf78" },
        { v: "Rp 82,90 M", l: "Realisasi 6 Pilar", c: "#ffffff" },
        { v: "76,25", l: "IPM Kota Banjar", c: "#10b981" },
      ].forEach((s, idx) => {
        const sx = sumRect.x + (sumRect.w / 3) * (idx + 0.5);
        ctx.font = `800 28px "JetBrains Mono", monospace`;
        ctx.fillStyle = s.c;
        ctx.fillText(s.v, sx, sumRect.y + 38);
        ctx.font = `500 13px "DM Sans", sans-serif`;
        ctx.fillStyle = "#a6a39a";
        ctx.fillText(s.l, sx, sumRect.y + 68);
      });
    }

    // LUMINOUS LIGHT POINTER synced smoothly to target
    const tRect = targets.get(activeTarget);
    if (tRect) {
      let tx = tRect.x + tRect.w * 0.5;
      let ty = tRect.y + tRect.h * 0.5;
      if (tRect.align === "corner") {
        tx = tRect.x + 8;
        ty = tRect.y + 10;
      } else if (tRect.align === "left-badge") {
        tx = tRect.x + 14;
        ty = tRect.y + tRect.h * 0.5;
      } else if (tRect.align === "top") {
        tx = tRect.x + tRect.w * 0.5;
        ty = tRect.y + 12;
      }
      ptrX += (tx - ptrX) * 0.28;
      ptrY += (ty - ptrY) * 0.28;

      const beam = ctx.createLinearGradient(W / 2, H - 30, ptrX, ptrY);
      beam.addColorStop(0, "transparent");
      beam.addColorStop(1, `${sc.accentHex}70`);
      ctx.strokeStyle = beam;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, H - 30);
      ctx.lineTo(ptrX, ptrY);
      ctx.stroke();

      const aura = ctx.createRadialGradient(ptrX, ptrY, 1, ptrX, ptrY, 26);
      aura.addColorStop(0, "#fff8d6");
      aura.addColorStop(0.4, `${sc.accentHex}88`);
      aura.addColorStop(1, "transparent");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(ptrX, ptrY, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fff8d6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ptrX, ptrY, 10 + Math.sin(elapsedSec * 10) * 2.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ptrX, ptrY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtitles bar
    if (includeSubtitles) {
      const subGrad = ctx.createLinearGradient(0, H - subReserve - 20, 0, H);
      subGrad.addColorStop(0, "transparent");
      subGrad.addColorStop(0.35, "rgba(6,6,8,0.9)");
      subGrad.addColorStop(1, "rgba(6,6,8,0.98)");
      ctx.fillStyle = subGrad;
      ctx.fillRect(0, H - subReserve - 20, W, subReserve + 20);

      const chunksSub = subtitlesPerScene[sIdx];
      const activeChunk =
        chunksSub.find((c) => progress >= c.startRatio && progress <= c.endRatio) ??
        chunksSub[chunksSub.length - 1];
      if (activeChunk) {
        const span = Math.max(0.01, activeChunk.endRatio - activeChunk.startRatio);
        const lp = Math.max(0, Math.min(0.999, (progress - activeChunk.startRatio) / span));
        let activeWord = activeChunk.words.length - 1;
        for (let i = 0; i < activeChunk.wordEndRatios.length; i++) {
          if (lp <= activeChunk.wordEndRatios[i]) {
            activeWord = i;
            break;
          }
        }
        ctx.font = `600 ${isVertical ? 17 : 21}px "DM Sans", sans-serif`;
        ctx.textAlign = "left";
        const fullText = activeChunk.words.join(" ");
        const lines = wrapText(ctx, fullText, W - padX * 2 - 40).slice(0, isVertical ? 3 : 2);
        const lineH = isVertical ? 23 : 28;
        const baseY = H - (lines.length === 3 ? 68 : lines.length === 2 ? 56 : 40);
        let wordCursor = 0;
        lines.forEach((ln, li) => {
          const lineWords = ln.split(/\s+/);
          const lineW = ctx.measureText(ln).width;
          let wx = (W - lineW) / 2;
          const wy = baseY + li * lineH;
          for (const w of lineWords) {
            ctx.fillStyle =
              wordCursor === activeWord
                ? "#f8e1a6"
                : wordCursor < activeWord
                  ? "rgba(245,243,238,0.95)"
                  : "rgba(245,243,238,0.58)";
            ctx.fillText(w, wx, wy);
            wx += ctx.measureText(w + " ").width;
            wordCursor++;
          }
        });
      }
    }

    // Continuous unified video progress bar (0% → 100% without resetting)
    ctx.fillStyle = "rgba(245,243,238,0.12)";
    ctx.fillRect(0, H - 5, W, 5);
    const barGrad = ctx.createLinearGradient(0, 0, W * overallProgress, 0);
    barGrad.addColorStop(0, "#d4a64a");
    barGrad.addColorStop(1, sc.accentHex);
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, H - 5, W * overallProgress, 5);

    // Smooth dual-frame crossfade dissolve during chapter transitions (no abrupt cuts!)
    const fadeElapsed = elapsedSec - crossfadeStartSec;
    if (prevCtx && fadeElapsed >= 0 && fadeElapsed < CROSSFADE_SEC) {
      const fadeAlpha = 1 - easeOutCubic(fadeElapsed / CROSSFADE_SEC);
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
    }

    // Gentle closing fade-to-obsidian over final 0.45s outro release
    if (elapsedSec > totalDurationSec - 0.45) {
      const outT = Math.max(0, Math.min(1, (elapsedSec - (totalDurationSec - 0.45)) / 0.45));
      ctx.save();
      ctx.globalAlpha = outT * 0.45;
      ctx.fillStyle = "#08080a";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  };

  // Start recording locked directly to hardware AudioContext clock (zero drift, zero gap)
  drawFrame(0);
  recorder.start(500);

  await new Promise<void>((resolve, reject) => {
    let rafId = 0;
    let intervalId = 0;
    let done = false;
    let lastProgressReport = 0;

    const cleanup = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (intervalId) window.clearInterval(intervalId);
      signal.removeEventListener("abort", onAbort);
    };

    const finishRecording = () => {
      if (done) return;
      done = true;
      cleanup();
      try {
        keepAliveOsc.stop();
      } catch {
        // ignore
      }
      if (recorder.state !== "inactive") {
        try {
          recorder.requestData();
        } catch {
          // ignore
        }
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      resolve();
    };

    const onAbort = () => {
      if (done) return;
      done = true;
      cleanup();
      try {
        keepAliveOsc.stop();
      } catch {
        // ignore
      }
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      reject(new Error("EXPORT_CANCELLED"));
    };
    signal.addEventListener("abort", onAbort, { once: true });

    const step = () => {
      if (done) return;
      const elapsed = Math.max(0, audioCtx.currentTime - startAudioAt);
      drawFrame(Math.min(totalDurationSec, elapsed));

      const nowMs = performance.now();
      if (nowMs - lastProgressReport > 220 || elapsed >= totalDurationSec) {
        lastProgressReport = nowMs;
        let activeIdx = 0;
        for (let i = scenes.length - 1; i >= 0; i--) {
          if (elapsed >= sceneVisualStarts[i]) {
            activeIdx = i;
            break;
          }
        }
        const pctDone = Math.round(Math.min(1, elapsed / totalDurationSec) * 100);
        onProgress({
          phase: "recording",
          label: `Merekam video utuh (${aspectMode}) — ${pctDone}% (${scenes[activeIdx].title})...`,
          pct: 28 + Math.round(Math.min(1, elapsed / totalDurationSec) * 58),
          voiceCount: voicedScenes,
          totalScenes: scenes.length,
        });
      }

      if (elapsed >= totalDurationSec) {
        finishRecording();
      }
    };

    const rafLoop = () => {
      if (done) return;
      step();
      if (!done) rafId = window.requestAnimationFrame(rafLoop);
    };
    rafId = window.requestAnimationFrame(rafLoop);
    // Heartbeat fallback ensures recording keeps progressing smoothly even if tab briefly throttles rAF
    intervalId = window.setInterval(step, 80);
  });

  const webmBlob = await stopPromise;
  await audioCtx.close().catch(() => {});

  if (!webmBlob || webmBlob.size < 1024) {
    throw new Error("Hasil rekaman video kosong. Pastikan browser mengizinkan perekaman canvas lalu coba lagi.");
  }

  // Convert WebM -> universal MP4 (H.264/AAC) using server ffmpeg
  onProgress({
    phase: "converting",
    label: "Mengonversi video ke format MP4 HD...",
    pct: 90,
    voiceCount: voicedScenes,
    totalScenes: scenes.length,
  });

  try {
    const resp = await fetch("/api/convert-mp4", {
      method: "POST",
      headers: { "Content-Type": "video/webm" },
      body: webmBlob,
      signal,
    });
    if (resp.ok) {
      const mp4Blob = await resp.blob();
      if (mp4Blob && mp4Blob.size > 1024) {
        const filename = `kaleidoskop-kota-banjar-2026-${isVertical ? "9x16" : "16x9"}.mp4`;
        const downloadUrl = URL.createObjectURL(mp4Blob);
        const sizeMb = (mp4Blob.size / (1024 * 1024)).toFixed(1);
        triggerDownload(mp4Blob, filename);
        onProgress({
          phase: "done",
          label: `Selesai! ${filename} (${sizeMb} MB) siap diunduh.`,
          pct: 100,
          voiceCount: voicedScenes,
          totalScenes: scenes.length,
          downloadUrl,
          filename,
          format: "mp4",
          sizeMb,
        });
        return { filename, format: "mp4", downloadUrl, sizeMb, voicedScenes, totalScenes: scenes.length };
      }
    }
  } catch {
    // fallback cleanly to direct WebM download
  }

  const filename = `kaleidoskop-kota-banjar-2026-${isVertical ? "9x16" : "16x9"}.webm`;
  const downloadUrl = URL.createObjectURL(webmBlob);
  const sizeMb = (webmBlob.size / (1024 * 1024)).toFixed(1);
  triggerDownload(webmBlob, filename);
  onProgress({
    phase: "done",
    label: `Selesai! ${filename} (${sizeMb} MB) siap diunduh.`,
    pct: 100,
    voiceCount: voicedScenes,
    totalScenes: scenes.length,
    downloadUrl,
    filename,
    format: "webm",
    sizeMb,
  });
  return { filename, format: "webm", downloadUrl, sizeMb, voicedScenes, totalScenes: scenes.length };
}
