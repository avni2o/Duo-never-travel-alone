interface DuoLogoProps {
  variant?: 'light' | 'dark';
  showSlogan?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function DuoLogo({
  variant = 'light',
  showSlogan = false,
  size = 'md',
}: DuoLogoProps) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  const wordmarkColor = variant === 'dark' ? 'text-white' : 'text-[#0B1E3D]';
  const sloganColor = variant === 'dark' ? 'text-cyan-200' : 'text-slate-600';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSizes[size]} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="duoMarkBg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B1E3D" />
            <stop offset="52%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="duoMarkD" x1="16" y1="16" x2="44" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CFFAFE" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#duoMarkBg)" />
        {/* Interlocked D & U representing two travellers moving forward together */}
        <path
          d="M16 17H28C35.732 17 42 23.268 42 31C42 38.732 35.732 45 28 45H16V17Z"
          stroke="url(#duoMarkD)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27 23V34C27 40.075 31.925 45 38 45C44.075 45 49 40.075 49 34V17"
          stroke="#22D3EE"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${textSizes[size]} ${wordmarkColor}`}
        >
          DUO
        </span>
        {showSlogan && (
          <span className={`mt-0.5 text-[11px] font-medium whitespace-nowrap ${sloganColor}`}>
            Don&apos;t Travel Alone. Share the Journey.
          </span>
        )}
      </div>
    </div>
  );
}
