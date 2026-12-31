import { useEffect, useState } from "react";

interface LightPointerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  activeTarget: string;
  sceneId: string;
  accentHex: string;
  aspectMode: string;
  visible: boolean;
}

interface PointerCoords {
  x: number;
  y: number;
  originX: number;
  originY: number;
  found: boolean;
}

/**
 * Dynamic DOM-measured luminous laser pointer that glides smoothly to the exact
 * active card, numbered activity item, map beacon, or KPI bar being spoken.
 */
export function LightPointer({
  containerRef,
  activeTarget,
  sceneId,
  accentHex,
  aspectMode,
  visible,
}: LightPointerProps) {
  const [coords, setCoords] = useState<PointerCoords>({
    x: 0,
    y: 0,
    originX: 0,
    originY: 0,
    found: false,
  });

  useEffect(() => {
    if (!visible || !activeTarget) {
      setCoords((prev) => (prev.found ? { ...prev, found: false } : prev));
      return;
    }

    const measure = () => {
      const container = containerRef.current;
      if (!container) return;

      const targetEl = container.querySelector<HTMLElement>(
        `[data-pointer-target="${activeTarget}"]`
      );
      if (!targetEl) {
        setCoords((prev) => (prev.found ? { ...prev, found: false } : prev));
        return;
      }

      const cRect = container.getBoundingClientRect();
      const tRect = targetEl.getBoundingClientRect();
      if (cRect.width === 0 || cRect.height === 0 || tRect.width === 0 || tRect.height === 0) {
        return;
      }

      const alignMode = targetEl.dataset.pointerAlign || "corner";
      let x = tRect.left - cRect.left + tRect.width * 0.5;
      let y = tRect.top - cRect.top + tRect.height * 0.5;

      if (alignMode === "corner") {
        // Lock cleanly on the top-left badge edge so activity numbers & text stay 100% readable
        x = tRect.left - cRect.left + Math.min(8, tRect.width * 0.08);
        y = tRect.top - cRect.top + Math.min(10, tRect.height * 0.22);
      } else if (alignMode === "left-badge") {
        x = tRect.left - cRect.left + Math.min(14, tRect.width * 0.08);
        y = tRect.top - cRect.top + tRect.height * 0.5;
      } else if (alignMode === "right") {
        x = tRect.right - cRect.left - Math.min(20, tRect.width * 0.14);
        y = tRect.top - cRect.top + Math.min(18, tRect.height * 0.35);
      } else if (alignMode === "top") {
        x = tRect.left - cRect.left + tRect.width * 0.5;
        y = tRect.top - cRect.top + Math.min(12, tRect.height * 0.2);
      }

      // Clamp safely inside stage bounds
      x = Math.max(10, Math.min(cRect.width - 10, x));
      y = Math.max(10, Math.min(cRect.height - 10, y));

      // Subtle laser emitter origin along bottom stage edge
      const originX = cRect.width * 0.5;
      const originY = cRect.height - 28;

      setCoords({ x, y, originX, originY, found: true });
    };

    // Measure right away and after layout/entrance transitions settle
    measure();
    const rafId = window.requestAnimationFrame(measure);
    const t1 = window.setTimeout(measure, 90);
    const t2 = window.setTimeout(measure, 280);

    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", measure);
    };
  }, [containerRef, activeTarget, sceneId, aspectMode, visible]);

  if (!visible || !coords.found) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[26] overflow-hidden"
    >
      {/* Subtle laser beam ray connecting emitter to target coordinate */}
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient
            id="banjar-laser-grad"
            x1={coords.originX}
            y1={coords.originY}
            x2={coords.x}
            y2={coords.y}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={accentHex} stopOpacity="0" />
            <stop offset="55%" stopColor={accentHex} stopOpacity="0.14" />
            <stop offset="100%" stopColor="#fff7d6" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <line
          x1={coords.originX}
          y1={coords.originY}
          x2={coords.x}
          y2={coords.y}
          stroke="url(#banjar-laser-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={{
            transition: "x2 200ms cubic-bezier(0.22,1,0.36,1), y2 200ms cubic-bezier(0.22,1,0.36,1)",
          }}
        />
      </svg>

      {/* Smooth-gliding luminous light pointer head */}
      <div
        className="absolute left-0 top-0 will-change-transform"
        style={{
          transform: `translate3d(${coords.x}px, ${coords.y}px, 0)`,
          transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Outer soft ambient glow */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full blur-md opacity-55 cue-ring-blink"
          style={{
            background: `radial-gradient(circle, #fff8d6 0%, ${accentHex} 45%, transparent 75%)`,
          }}
        />
        {/* Expanding radar ring */}
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 h-7 w-7 rounded-full border-2 animate-ping opacity-80"
          style={{ borderColor: accentHex }}
        />
        {/* Crisp pulsing reticle ring */}
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border-[1.5px] bg-white/10"
          style={{
            borderColor: "#fff8d6",
            boxShadow: `0 0 12px ${accentHex}, 0 0 22px ${accentHex}`,
          }}
        />
        {/* Bright laser core dot */}
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-white"
          style={{
            boxShadow: `0 0 6px #ffffff, 0 0 12px ${accentHex}, 0 0 20px ${accentHex}`,
          }}
        />
      </div>
    </div>
  );
}
