interface GoldenGaugeProps {
  value: number; // 0..100
  novMarker?: number; // e.g., 95.6
  label: string;
  sublabel: string;
  size?: number;
  accentHex?: string;
  isFinalLit?: boolean;
}

export function GoldenGauge({
  value,
  novMarker = 95.6,
  label,
  sublabel,
  size = 260,
  accentHex = "#f0c869",
  isFinalLit = false,
}: GoldenGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const strokeWidth = Math.max(11, Math.round(size * 0.06));
  const radius = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  // Tip spark coordinates at end of active arc (-90 deg start)
  const tipAngleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = cx + radius * Math.cos(tipAngleRad);
  const tipY = cy + radius * Math.sin(tipAngleRad);

  // Nov 24 reference tick marker (-90 deg start)
  const novAngleRad = ((novMarker / 100) * 360 - 90) * (Math.PI / 180);
  const mx1 = cx + (radius - strokeWidth * 0.9) * Math.cos(novAngleRad);
  const my1 = cy + (radius - strokeWidth * 0.9) * Math.sin(novAngleRad);
  const mx2 = cx + (radius + strokeWidth * 0.9) * Math.cos(novAngleRad);
  const my2 = cy + (radius + strokeWidth * 0.9) * Math.sin(novAngleRad);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {/* Multi-layered radiant golden backlight aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-8 rounded-full transition-opacity duration-500 ${
          isFinalLit ? "opacity-100 gauge-halo-pulse" : "opacity-45"
        }`}
        style={{
          background: isFinalLit
            ? "radial-gradient(circle, rgba(255,232,148,0.44) 0%, rgba(240,200,105,0.22) 38%, rgba(212,166,74,0.08) 62%, transparent 76%)"
            : "radial-gradient(circle, rgba(240,200,105,0.22) 0%, rgba(212,166,74,0.06) 55%, transparent 74%)",
        }}
      />

      {/* Rotating conic light sheen symbolizing prestige achievement */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-full transition-opacity duration-500 ${
          isFinalLit ? "opacity-90 gauge-sheen-spin" : "opacity-25 gauge-sheen-spin"
        }`}
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, rgba(255,244,196,0.34) 24deg, transparent 60deg, transparent 180deg, rgba(240,200,105,0.26) 208deg, transparent 245deg, transparent 360deg)",
          maskImage: "radial-gradient(circle, transparent 58%, black 67%, transparent 79%)",
          WebkitMaskImage: "radial-gradient(circle, transparent 58%, black 67%, transparent 79%)",
        }}
      />

      {/* Expanding golden celebration pulse ring when reaching final 99,02% */}
      {isFinalLit && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full border-2 border-[#ffe9a6]/75 gauge-ring-expand"
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="relative z-10 overflow-visible"
      >
        <defs>
          <linearGradient id="banjarGoldGauge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8d6" />
            <stop offset="40%" stopColor={accentHex} />
            <stop offset="78%" stopColor="#e5b853" />
            <stop offset="100%" stopColor="#b88424" />
          </linearGradient>
          <filter id="goldGlowStrong" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation={isFinalLit ? 9 : 5} result="blurOuter" />
            <feGaussianBlur stdDeviation={isFinalLit ? 3.5 : 2} result="blurInner" />
            <feMerge>
              <feMergeNode in="blurOuter" />
              <feMergeNode in="blurInner" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="tipSparkGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#fff0b3" />
            <stop offset="100%" stopColor="rgba(240,200,105,0)" />
          </radialGradient>
        </defs>

        {/* Subtle outer crosshair halo ring */}
        <circle
          cx={cx}
          cy={cy}
          r={radius + strokeWidth * 1.18}
          fill="none"
          stroke={isFinalLit ? "rgba(255, 232, 148, 0.45)" : "rgba(212, 166, 74, 0.18)"}
          strokeWidth={isFinalLit ? 1.5 : 1}
          strokeDasharray="3 7"
        />

        {/* Subtle inner luminous rim when final achieved */}
        {isFinalLit && (
          <circle
            cx={cx}
            cy={cy}
            r={radius - strokeWidth * 0.92}
            fill="none"
            stroke="rgba(255, 240, 180, 0.28)"
            strokeWidth="1.2"
          />
        )}

        {/* Background track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill={isFinalLit ? "rgba(18, 15, 8, 0.68)" : "rgba(8, 8, 10, 0.58)"}
          stroke="rgba(245, 243, 238, 0.14)"
          strokeWidth={strokeWidth}
        />

        {/* Soft glowing under-stroke */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={isFinalLit ? "rgba(255,226,122,0.52)" : "rgba(240,200,105,0.22)"}
          strokeWidth={strokeWidth + (isFinalLit ? 10 : 4)}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ filter: `blur(${isFinalLit ? 8 : 4}px)` }}
        />

        {/* Primary luminous golden arc */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="url(#banjarGoldGauge)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          filter="url(#goldGlowStrong)"
        />

        {/* Bright moving comet spark tip */}
        {clamped > 2 && (
          <g>
            <circle
              cx={tipX}
              cy={tipY}
              r={isFinalLit ? strokeWidth * 1.45 : strokeWidth * 0.95}
              fill="url(#tipSparkGrad)"
              opacity={isFinalLit ? 0.96 : 0.7}
            />
            <circle
              cx={tipX}
              cy={tipY}
              r={isFinalLit ? 4.2 : 2.8}
              fill="#ffffff"
            />
          </g>
        )}

        {/* Nov 24 reference tick */}
        <line
          x1={mx1}
          y1={my1}
          x2={mx2}
          y2={my2}
          stroke="#fb7185"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </svg>

      {/* Center readout with glowing halo */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-4">
        <span
          className="font-mono font-bold tabular-nums tracking-tight text-gold-gradient leading-none"
          style={{
            fontSize: Math.round(size * 0.2),
            filter: isFinalLit
              ? "drop-shadow(0 0 18px rgba(255, 224, 122, 0.75))"
              : "drop-shadow(0 0 8px rgba(212, 166, 74, 0.35))",
          }}
        >
          {clamped.toFixed(2).replace(".", ",")}%
        </span>
        <span
          className={`mt-2 text-[11px] font-semibold leading-tight transition-colors ${
            isFinalLit ? "text-[#fff4c8]" : "text-[#f5f3ee]/85"
          }`}
        >
          {label}
        </span>
        <span className="mt-0.5 text-[10px] text-[#c7c3b8] leading-tight">{sublabel}</span>
      </div>
    </div>
  );
}
