import "dotenv/config";
import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

// Dedicated server-side client factory for Gemini TTS (v1beta required).
// Always reads process.env.GEMINI_API_KEY exclusively on the server.
let cachedApiKey = "";
let cachedAudioAi: GoogleGenAI | null = null;

function getAudioClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    cachedApiKey = "";
    cachedAudioAi = null;
    return null;
  }
  if (cachedAudioAi && cachedApiKey === apiKey) {
    return cachedAudioAi;
  }
  cachedApiKey = apiKey;
  cachedAudioAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return cachedAudioAi;
}

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
  model: string;
  createdAt: number;
}

// Persistent disk + in-memory cache so generated male Gema Teater WAV clips survive restarts
const TTS_CACHE_DIR = path.join(__dirname, "data", "tts-cache");
try {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
} catch {
  // ignore if read-only
}

const ttsCache = new Map<string, CachedAudio>();
const MAX_CACHE_ENTRIES = 60;

function getCacheKey(text: string, voice: string, style: string): string {
  return crypto
    .createHash("sha256")
    .update(`${voice}|${style}|${text.trim()}`)
    .digest("hex");
}

const RESOLVED_CACHE_DIR = path.resolve(TTS_CACHE_DIR);
const CACHE_KEY_RE = /^[a-f0-9]{64}$/;

function resolveCacheFilePath(cacheKey: string): string | null {
  if (!CACHE_KEY_RE.test(cacheKey)) return null;
  const resolved = path.resolve(RESOLVED_CACHE_DIR, `${cacheKey}.json`);
  if (!resolved.startsWith(RESOLVED_CACHE_DIR + path.sep)) return null;
  return resolved;
}

function readDiskCache(cacheKey: string): CachedAudio | null {
  try {
    const filePath = resolveCacheFilePath(cacheKey);
    if (filePath && fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as CachedAudio;
      if (parsed?.audioBase64) return parsed;
    }
  } catch {
    // ignore corrupt cache entry
  }
  return null;
}

function writeDiskCache(cacheKey: string, entry: CachedAudio) {
  try {
    const filePath = resolveCacheFilePath(cacheKey);
    if (filePath) {
      fs.writeFileSync(filePath, JSON.stringify(entry), "utf8");
    }
  } catch {
    // ignore disk write issues
  }
}

const ALLOWED_VOICES = new Set(["Fenrir", "Charon"]);
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"] as const;
const FALLBACK_TTS_MODEL = "gemini-3.1-flash-tts-preview";
let rateLimitUntil = 0;

function pcmToWavBuffer(
  pcm: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

// Pre-warm in-memory cache from persistent disk cache at boot
try {
  const existing = fs.readdirSync(TTS_CACHE_DIR).filter((f) => f.endsWith(".json"));
  for (const file of existing) {
    const k = file.slice(0, -5);
    const entry = readDiskCache(k);
    if (entry) ttsCache.set(k, entry);
  }
} catch {
  // ignore
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.post("/api/tts", async (req, res) => {
  try {
    const rawText = (typeof req.body?.text === "string" ? req.body.text : "")
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/\bTPT\b/g, "Tingkat Pengangguran Terbuka")
      .replace(/\s{2,}/g, " ")
      .trim();
    const rawVoice = typeof req.body?.voice === "string" ? req.body.voice : "Fenrir";
    const voice = ALLOWED_VOICES.has(rawVoice) ? rawVoice : "Fenrir";
    const hasGabah = rawText.toLowerCase().includes("gabah");
    const lockedDefaultStyle =
      voice === "Charon"
        ? "Deep warm baritone Indonesian male theatrical narrator. Firm broadcast-compressed authoritative tone, crisp medium-fast tempo, crystal clear on every number, no dragging pauses, exact same male baritone voice every slide. Read verbatim."
        : "Deep resonant adult Indonesian male theatrical narrator. Low chest bass, warm dark hall resonance, broadcast-compressed authoritative tone, crisp medium-fast tempo, crystal clear on every number, exact same male voice every slide. Read verbatim.";
    const baseStyle =
      typeof req.body?.style === "string" && req.body.style.trim()
        ? req.body.style.trim()
        : lockedDefaultStyle;
    const rawStyle = hasGabah
      ? `${baseStyle} Pronounce 'gabah' as ga-bah.`
      : baseStyle;

    if (!rawText) {
      res.status(400).json({ error: "Teks narasi tidak boleh kosong.", fallbackRecommended: true });
      return;
    }

    if (rawText.length > 2200) {
      res.status(400).json({ error: "Teks narasi melebihi batas 2200 karakter.", fallbackRecommended: true });
      return;
    }

    const cacheOnly = req.body?.cacheOnly === true;
    const forceRetry = req.body?.forceRetry === true;
    if (forceRetry) {
      rateLimitUntil = 0;
    }
    const cacheKey = getCacheKey(`v8|${rawText}`, voice, rawStyle);

    // 1. Check in-memory cache (always served first, even without key or during 429 cooldown)
    const memCached = ttsCache.get(cacheKey);
    if (memCached) {
      res.json({
        audioBase64: memCached.audioBase64,
        mimeType: memCached.mimeType,
        voice,
        model: memCached.model,
        cached: true,
      });
      return;
    }

    // 2. Check persistent disk cache
    const diskCached = readDiskCache(cacheKey);
    if (diskCached) {
      ttsCache.set(cacheKey, diskCached);
      res.json({
        audioBase64: diskCached.audioBase64,
        mimeType: diskCached.mimeType,
        voice,
        model: diskCached.model,
        cached: true,
      });
      return;
    }

    if (cacheOnly) {
      res.status(404).json({
        error: "Audio bagian ini belum tersimpan di cache server.",
        code: "CACHE_MISS",
        cached: false,
      });
      return;
    }

    const audioAi = getAudioClient();
    if (!audioAi) {
      res.status(503).json({
        error: "GEMINI_API_KEY belum tersedia di server. Beralih ke suara lokal browser.",
        code: "NO_SERVER_KEY",
        fallbackRecommended: true,
      });
      return;
    }

    // Fast-fail uncached requests during temporary 429 cooldown (no 68s stall!)
    if (Date.now() < rateLimitUntil) {
      res.status(429).json({
        error: `Kuota suara pria server sedang penuh sementara. Bagian lain yang sudah tersimpan tetap memakai suara pria ${voice}.`,
        code: "RATE_LIMIT_429",
        fallbackRecommended: true,
      });
      return;
    }

    // 3. Try flagship gemini-3.8-flash-tts first (verified active with Fenrir), fallback to lite
    let lastError: unknown = null;
    let synthesized: CachedAudio | null = null;

    for (const model of TTS_MODELS) {
      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: "text",
              text: rawText,
              annotations: [
                {
                  type: "speech_metadata",
                  style: rawStyle,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                language: "id-ID",
                voice,
              },
            ],
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (audio?.data) {
          synthesized = {
            audioBase64: audio.data,
            mimeType: audio.mime_type || "audio/wav",
            model,
            createdAt: Date.now(),
          };
          break;
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!synthesized) {
      // Fallback to gemini-3.1-flash-tts-preview while strictly LOCKING the exact same selected male voice (never swap Fenrir <-> Charon)
      try {
        const prompt =
          voice === "Charon"
            ? `Bacakan teks bahasa Indonesia berikut persis seperti tertulis. Gunakan suara pria dewasa bariton hangat teater, tegas, fokus siaran, tempo sedang-cepat tanpa jeda bertele-tele, konsisten di setiap bagian.\n\n${rawText}`
            : `Bacakan teks bahasa Indonesia berikut persis seperti tertulis. Gunakan suara pria dewasa gema teater dengan bass dada rendah, hangat berwibawa, kompresi siaran, tempo sedang-cepat tanpa jeda bertele-tele, konsisten di setiap bagian.\n\n${rawText}`;
        const resp = await audioAi.models.generateContent({
          model: FALLBACK_TTS_MODEL,
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voice,
                },
              },
            },
          },
        });
        const inlineAudio =
          resp.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inlineAudio?.data) {
          const rawMime = inlineAudio.mimeType || "audio/L16;codec=pcm;rate=24000";
          const rateMatch = rawMime.match(/rate=(\d+)/i);
          const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
          const rawBuf = Buffer.from(inlineAudio.data, "base64");
          const isWav =
            rawMime.includes("wav") || rawBuf.toString("ascii", 0, 4) === "RIFF";
          const wavBuf = isWav ? rawBuf : pcmToWavBuffer(rawBuf, sampleRate, 1, 16);
          synthesized = {
            audioBase64: wavBuf.toString("base64"),
            mimeType: "audio/wav",
            model: FALLBACK_TTS_MODEL,
            createdAt: Date.now(),
          };
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!synthesized) {
      throw lastError ?? new Error("Server tidak mengembalikan data audio.");
    }

    if (ttsCache.size >= MAX_CACHE_ENTRIES) {
      const firstKey = ttsCache.keys().next().value;
      if (firstKey) ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, synthesized);
    writeDiskCache(cacheKey, synthesized);

    res.json({
      audioBase64: synthesized.audioBase64,
      mimeType: synthesized.mimeType,
      voice,
      model: synthesized.model,
      cached: false,
    });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; code?: string | number; message?: string };
    const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
    const msg = errorObj?.message || "Gagal memproses sintesis suara.";
    const isRateLimit =
      status === 429 ||
      msg.includes("429") ||
      msg.includes("RESOURCE_EXHAUSTED") ||
      msg.toLowerCase().includes("quota");

    if (isRateLimit) {
      // Cache cooldown for 2 minutes so uncached scenes fail in 5ms while cached male clips still serve instantaneously
      rateLimitUntil = Date.now() + 120_000;
    }

    res.status(isRateLimit ? 429 : status).json({
      error: isRateLimit
        ? "Kuota sintesis suara pria server tercapai sementara (429). Bagian lain yang sudah tersimpan tetap memakai suara pria terkunci."
        : "Sintesis suara server mengalami gangguan sementara.",
      code: isRateLimit ? "RATE_LIMIT_429" : "TTS_ERROR",
      fallbackRecommended: true,
    });
  }
});

// Transcode recorded WebM canvas video + audio to universal H.264/AAC MP4 using ffmpeg
app.post(
  "/api/convert-mp4",
  express.raw({ type: ["video/webm", "application/octet-stream"], limit: "200mb" }),
  async (req, res) => {
    const body = req.body as Buffer | undefined;
    if (!body || !Buffer.isBuffer(body) || body.length < 1024) {
      res.status(400).json({ error: "Data video WebM kosong atau tidak valid." });
      return;
    }

    const tmpId = crypto.randomBytes(8).toString("hex");
    const inPath = path.join(os.tmpdir(), `banjar-${tmpId}.webm`);
    const outPath = path.join(os.tmpdir(), `banjar-${tmpId}.mp4`);

    try {
      fs.writeFileSync(inPath, body);

      await new Promise<void>((resolve, reject) => {
        const ff = spawn("ffmpeg", [
          "-y",
          "-i",
          inPath,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "21",
          "-r",
          "30",
          "-vsync",
          "cfr",
          "-pix_fmt",
          "yuv420p",
          "-c:a",
          "aac",
          "-ar",
          "48000",
          "-b:a",
          "192k",
          "-movflags",
          "+faststart",
          outPath,
        ]);

        let stderr = "";
        ff.stderr.on("data", (chunk) => {
          stderr += String(chunk);
        });
        ff.on("error", (err) => reject(err));
        ff.on("close", (code) => {
          if (code === 0 && fs.existsSync(outPath)) resolve();
          else reject(new Error(`ffmpeg exit ${code}: ${stderr.slice(-300)}`));
        });
      });

      const mp4Buffer = fs.readFileSync(outPath);
      res.setHeader("Content-Type", "video/mp4");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="kaleidoskop-kota-banjar-2026.mp4"'
      );
      res.send(mp4Buffer);
    } catch (err) {
      console.error("MP4 transcode error:", err);
      res.status(500).json({ error: "Gagal mengonversi video ke MP4 di server." });
    } finally {
      try {
        if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
      } catch {
        // ignore
      }
      try {
        if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
      } catch {
        // ignore
      }
    }
  }
);

// Health / capability check (never returns secrets)
app.get("/api/tts/status", (_req, res) => {
  let diskCount = 0;
  try {
    diskCount = fs.readdirSync(TTS_CACHE_DIR).filter((f) => f.endsWith(".json")).length;
  } catch {
    diskCount = 0;
  }
  res.json({
    available: Boolean(getAudioClient()),
    cacheCount: Math.max(ttsCache.size, diskCount),
    model: TTS_MODELS[0],
    defaultVoice: "Fenrir",
  });
});

async function startServer() {
  if (!isProd) {
    process.env.DISABLE_HMR = "true";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });

    // Prevent Vite 8's dev client from attempting dead WSS connections to port 24678 inside cloud iframes
    // while preserving updateStyle, removeStyle, createHotContext, injectQuery, and ErrorOverlay exports.
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          "async connect(handlers) {",
          "async connect(handlers) { return;"
        );
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.send(patched);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal menjalankan server:", err);
  process.exit(1);
});
