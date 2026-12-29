interface RouteMateLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
}

export function RouteMateLogo({
  variant = 'light',
  size = 'md',
}: RouteMateLogoProps) {
  const isLight = variant === 'light';
  const markSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-[1.35rem]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span
        className={`${markSize} inline-flex items-center justify-center rounded-lg ${
          isLight
            ? 'bg-teal-500/15 ring-1 ring-teal-400/35 text-teal-300'
            : 'bg-navy-900 text-teal-400'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className={size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 17a2 2 0 1 0 0 .01" />
          <path d="M19 7a2 2 0 1 0 0 .01" />
          <path d="M7 17c4 0 3.5-10 10-10" />
          <path d="M15 5l2 2-2 2" />
        </svg>
      </span>
      <span
        className={`${textSize} font-display font-bold tracking-[-0.02em] ${
          isLight ? 'text-white' : 'text-navy-900'
        }`}
      >
        Route<span className={isLight ? 'text-teal-300' : 'text-teal-600'}>Mate</span>
      </span>
    </div>
  );
}
