import roamrootLogo from '../assets/roamroot-logo.jpg';

export default function BrandLogo({ variant = 'light', showTagline = true }) {
  const isLight = variant === 'light';

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[var(--primary)] bg-white shadow-md">
        <img
          src={roamrootLogo}
          alt="RoamRoot Travel Guide & Trip Planner Logo"
          className="h-full w-full object-cover scale-115"
        />
      </span>

      <span className="flex flex-col leading-none">
        <span
          className="font-display text-lg font-extrabold tracking-tight"
          style={{ color: isLight ? 'var(--text)' : 'var(--text)' }}
        >
          ROAM<span style={{ color: 'var(--primary)' }}>ROOT</span>
        </span>
        {showTagline && (
          <span
            className="mt-0.5 text-[9px] font-bold tracking-[0.14em] uppercase"
            style={{ color: 'var(--muted)' }}
          >
            Travel Guide &amp; Trip Planner
          </span>
        )}
      </span>
    </span>
  );
}
