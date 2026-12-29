import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { RouteMateLogo } from './RouteMateLogo';

const CAMPUS_HERO_SRC =
  '/src/assets/images/routemate_campus_night_1798536073411.jpg';

const HIGHLIGHTS = [
  {
    index: '01',
    title: 'Campus-verified accounts',
    description:
      'Every rider and driver signs in with a university-linked email to keep every shared commute within your student community.',
  },
  {
    index: '02',
    title: 'Route-matched daily rides',
    description:
      'Find or offer seats aligned with morning lectures, library sessions, and residential corridors across campus.',
  },
  {
    index: '03',
    title: 'Structured ride requests',
    description:
      'Send seat requests, confirm pickup points, and track trip approvals without juggling scattered group chats.',
  },
];

export function BrandingPanel() {
  const [imageError, setImageError] = useState(false);

  return (
    <aside
      className="relative hidden lg:flex lg:flex-col lg:justify-between overflow-hidden bg-navy-900 text-white px-12 py-10 xl:px-16 xl:py-12"
      aria-label="About RouteMate"
    >
      {/* Background photograph with styled navy fallback */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#173257_0%,#0b1628_55%,#07101f_100%)]" />
      {!imageError && (
        <img
          src={CAMPUS_HERO_SRC}
          alt="Evening campus boulevard with a commuter car driving under soft street lighting"
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07101f]/90 via-[#0b1628]/78 to-[#07101f]/96"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#07101f] via-[#07101f]/80 to-transparent"
        aria-hidden="true"
      />

      {/* Top Brand Mark */}
      <div className="relative z-10">
        <RouteMateLogo variant="light" />
      </div>

      {/* Main Editorial Value Proposition */}
      <div className="relative z-10 my-auto max-w-[500px] py-12">
        <p className="text-sm font-medium tracking-[0.01em] text-teal-300">
          Student carpooling platform
        </p>

        <h1 className="mt-4 text-[clamp(2.25rem,3.3vw,3.15rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
          Reliable shared rides for every campus commute.
        </h1>

        <p className="mt-5 text-[15.5px] leading-[1.65] text-slate-300 max-w-[44ch]">
          Connect with fellow students travelling your route, split fuel costs
          fairly, and coordinate daily pickups with confidence.
        </p>

        <div className="mt-10 border-t border-white/12">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.index}
              className="grid grid-cols-[2.25rem_1fr] gap-4 py-5 border-b border-white/12"
            >
              <span className="font-mono text-xs font-medium tracking-wider text-teal-300/90 tabular-nums pt-0.5">
                {item.index}
              </span>
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                  {item.title}
                </h2>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-slate-300/90">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quiet Campus Verification Footer */}
      <div className="relative z-10 flex items-center gap-2.5 text-[13px] text-slate-300/90">
        <ShieldCheck className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
        <span>Campus verification required</span>
        <span aria-hidden="true" className="text-slate-500">
          ·
        </span>
        <span className="text-slate-400">Email &amp; password protected</span>
      </div>
    </aside>
  );
}
