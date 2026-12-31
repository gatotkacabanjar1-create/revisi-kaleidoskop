import { useEffect, useRef } from "react";
import { audioEngine } from "../lib/audioEngine";

interface ParticleFieldProps {
  accentHex: string;
  playing: boolean;
  density?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  gold: boolean;
}

export function ParticleField({ accentHex, playing, density = 44 }: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = canvas.clientWidth || 1280;
    let height = canvas.clientHeight || 720;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 1280;
      height = canvas.clientHeight || 720;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: density }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.12 + Math.random() * 0.32),
      size: 0.9 + Math.random() * 2.2,
      alpha: 0.2 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      gold: i % 3 !== 0,
    }));

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let tick = 0;
    const render = () => {
      tick += 0.016;
      const energy = playing ? audioEngine.getEnergy() : 0.08;
      const boost = 1 + energy * 1.9;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx * boost + Math.sin(tick + p.phase) * 0.14;
          p.y += p.vy * boost;
          if (p.y < -12) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 10;
          if (p.x > width + 12) p.x = -10;
        }

        const pulse = 0.72 + Math.sin(tick * 2.2 + p.phase) * 0.28;
        const r = p.size * (0.9 + energy * 0.65);
        const alpha = Math.min(0.85, p.alpha * pulse * (playing ? 1 + energy * 0.5 : 0.55));

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? "#f2cf78" : accentHex;
        ctx.globalAlpha = alpha;
        ctx.fill();

        if (r > 1.8 && playing) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.8, 0, Math.PI * 2);
          ctx.globalAlpha = alpha * 0.18;
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [accentHex, playing, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-10"
    />
  );
}
