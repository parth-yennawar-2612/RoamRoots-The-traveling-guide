const OBSIDIAN_COMPASS_TILE = `data:image/svg+xml,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none">
  <line x1="60" y1="0" x2="60" y2="120" stroke="#EAB308" stroke-width="0.9" stroke-dasharray="4 4" stroke-opacity="0.7" />
  <line x1="0" y1="60" x2="120" y2="60" stroke="#EAB308" stroke-width="0.9" stroke-dasharray="4 4" stroke-opacity="0.7" />
  <circle cx="60" cy="60" r="36" stroke="#EAB308" stroke-width="1" stroke-opacity="0.85" />
  <circle cx="60" cy="60" r="24" stroke="#EAB308" stroke-width="0.6" stroke-dasharray="2 3" stroke-opacity="0.6" />
  <path d="M60 28 L66 54 L92 60 L66 66 L60 92 L54 66 L28 60 L54 54 Z" stroke="#EAB308" stroke-width="1.1" fill="#EAB308" fill-opacity="0.22" />
  <circle cx="60" cy="60" r="3.2" fill="#EAB308" />
</svg>
`)}`;

const CAPPADOCIA_BALLOONS_TILE = `data:image/svg+xml,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150" fill="none">
  <!-- Soft Clouds -->
  <path d="M18 42 C18 36 24 32 30 34 C33 28 43 28 46 34 C52 33 56 38 54 44 L20 44 Z" fill="#EA580C" fill-opacity="0.32" />
  <path d="M98 118 C98 113 103 110 108 112 C111 107 119 107 122 112 C127 111 131 115 129 120 L100 120 Z" fill="#EA580C" fill-opacity="0.26" />
  <!-- Large Hot Air Balloon -->
  <path d="M98 20 C83 20 74 32 74 45 C74 58 88 68 92 75 L104 75 C108 68 122 58 122 45 C122 32 113 20 98 20 Z" stroke="#EA580C" stroke-width="1.4" fill="#EA580C" fill-opacity="0.22" />
  <path d="M98 20 C91 34 91 58 95 75 M98 20 C105 34 105 58 101 75" stroke="#EA580C" stroke-width="0.9" stroke-opacity="0.7" />
  <line x1="93" y1="75" x2="94" y2="81" stroke="#EA580C" stroke-width="1" />
  <line x1="103" y1="75" x2="102" y2="81" stroke="#EA580C" stroke-width="1" />
  <rect x="92" y="81" width="12" height="7" rx="1.5" stroke="#EA580C" stroke-width="1.2" fill="#EA580C" fill-opacity="0.3" />
  <!-- Small Hot Air Balloon -->
  <path d="M38 92 C29 92 23 99 23 107 C23 115 32 121 34 126 L42 126 C44 121 53 115 53 107 C53 99 47 92 38 92 Z" stroke="#EA580C" stroke-width="1.2" fill="#EA580C" fill-opacity="0.18" />
  <line x1="35" y1="126" x2="36" y2="130" stroke="#EA580C" stroke-width="0.9" />
  <line x1="41" y1="126" x2="40" y2="130" stroke="#EA580C" stroke-width="0.9" />
  <rect x="34" y="130" width="8" height="5" rx="1" stroke="#EA580C" stroke-width="1" fill="#EA580C" fill-opacity="0.28" />
</svg>
`)}`;

export default function ScenicBackdrop({
  theme = 'light',
  motionPaused = false,
  intensity = 100,
}) {
  const isDark = theme !== 'light';
  const clampedIntensity = Math.max(0, Math.min(150, Number(intensity) || 0)) / 100;

  const patternOpacity = (isDark ? 0.19 : 0.17) * clampedIntensity;
  const horizonSurfaceOpacity = (isDark ? 0.45 : 0.46) * Math.min(1.3, clampedIntensity);
  const horizonPrimaryOpacity = (isDark ? 0.12 : 0.14) * Math.min(1.4, clampedIntensity);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 1: Scenic Sky Gradient */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ backgroundImage: 'var(--sky-gradient)' }}
      />

      {/* Layer 2: Animated Repeating Travel SVG Pattern */}
      <div
        className={`absolute -inset-[180px] will-change-transform ${
          isDark ? 'uw-pattern-obsidian' : 'uw-pattern-cappadocia'
        }`}
        style={{
          backgroundImage: `url("${isDark ? OBSIDIAN_COMPASS_TILE : CAPPADOCIA_BALLOONS_TILE}")`,
          backgroundSize: isDark ? '120px 120px' : '150px 150px',
          backgroundRepeat: 'repeat',
          opacity: patternOpacity,
          animationPlayState: motionPaused ? 'paused' : 'running',
        }}
      />

      {/* Layer 3: Distant Scenic Horizon Silhouette at Bottom (100% auto) */}
      <div className="absolute inset-x-0 bottom-0 w-full">
        {isDark ? (
          /* #07 Coastal Cliffs Silhouette */
          <svg
            viewBox="0 0 1440 260"
            preserveAspectRatio="none"
            className="block h-auto w-full"
          >
            {/* Primary horizon glow ridge */}
            <path
              d="M0 195 L140 160 L290 185 L430 135 L590 172 L760 120 L940 165 L1120 112 L1290 155 L1440 128 L1440 260 L0 260 Z"
              fill="var(--primary)"
              fillOpacity={horizonPrimaryOpacity}
            />
            {/* Coastal cliffs foreground silhouette */}
            <path
              d="M0 225 L95 190 L210 212 L340 168 L480 205 L635 152 L795 198 L965 148 L1105 188 L1260 142 L1375 182 L1440 165 L1440 260 L0 260 Z"
              fill="var(--surface)"
              fillOpacity={horizonSurfaceOpacity}
            />
          </svg>
        ) : (
          /* #09 Cappadocia Fairy Chimney Valleys & Sunrise Disc Silhouette */
          <svg
            viewBox="0 0 1440 280"
            preserveAspectRatio="none"
            className="block h-auto w-full"
          >
            {/* Sunrise Disc */}
            <circle
              cx="720"
              cy="195"
              r="95"
              fill="var(--primary)"
              fillOpacity={horizonPrimaryOpacity}
            />
            {/* Distant Ridge + Fairy Chimneys */}
            <path
              d="M0 215 L120 198 L165 152 L195 196 L310 185 L350 132 L385 182 L540 195 L630 170 L780 186 L910 148 L955 192 L1110 178 L1160 126 L1202 178 L1340 192 L1440 170 L1440 280 L0 280 Z"
              fill="var(--primary)"
              fillOpacity={horizonPrimaryOpacity}
            />
            {/* Cappadocia Valleys & Fairy Chimneys Surface Silhouette */}
            <path
              d="M0 242 L90 228 L140 186 L165 160 L185 186 L245 224 L375 212 L420 164 L445 144 L468 166 L525 220 L690 230 L820 208 L865 162 L890 140 L912 164 L970 216 L1145 224 L1210 172 L1238 148 L1265 174 L1325 222 L1440 210 L1440 280 L0 280 Z"
              fill="var(--surface)"
              fillOpacity={horizonSurfaceOpacity}
            />
          </svg>
        )}
      </div>
    </div>
  );
}
