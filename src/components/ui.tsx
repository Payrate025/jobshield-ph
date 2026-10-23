import { AlertTriangle, Info, ShieldCheck } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import type { RiskTier } from '../types';
import { DISCLAIMER, PRIVACY_NOTICE } from '../services/notices';

export const TIER_STYLES: Record<RiskTier, { text: string; bg: string; border: string; bar: string; hex: string }> = {
  Low: { text: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-600', bar: 'bg-emerald-600', hex: '#2E7D4F' },
  Moderate: { text: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-500', bar: 'bg-amber-500', hex: '#B7791F' },
  High: { text: 'text-red-800', bg: 'bg-red-50', border: 'border-red-600', bar: 'bg-red-600', hex: '#C0392B' },
};

export function TierBadge({ tier, size = 'sm' }: { tier: RiskTier; size?: 'sm' | 'lg' }) {
  const s = TIER_STYLES[tier];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${s.border} ${s.bg} ${s.text} font-semibold ${
        size === 'lg' ? 'px-3 py-1 text-base' : 'px-2.5 py-0.5 text-sm'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.bar}`} aria-hidden />
      {tier} risk
    </span>
  );
}

/** Accessible tooltip: shows on hover and on keyboard focus. */
export function Tooltip({ label, children }: { label: string; children?: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex align-middle">
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        aria-label={typeof children === 'string' ? children : 'More information'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:text-teal-700"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
      >
        {children ?? <Info className="h-5 w-5" />}
      </button>
      {open && (
        <span
          role="tooltip"
          id={id}
          className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 max-w-[70vw] -translate-x-1/2 rounded-lg bg-navy-950 px-3 py-2 text-sm font-normal leading-relaxed text-white shadow-lg"
        >
          {label}
        </span>
      )}
    </span>
  );
}

/** Semicircle gauge with the tier boundaries marked. */
export function ScoreGauge({
  score,
  tier,
  size = 132,
  lowMax = 33,
  moderateMax = 66,
}: {
  score: number;
  tier: RiskTier;
  size?: number;
  lowMax?: number;
  moderateMax?: number;
}) {
  const r = 52;
  const cx = 64;
  const cy = 64;
  const point = (pct: number) => {
    const a = Math.PI * (1 - pct / 100);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (from: number, to: number) => {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const color = TIER_STYLES[tier].hex;
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 128 80" role="img" aria-label={`Score ${score} out of 100, ${tier} risk`}>
      <path d={arc(0, lowMax)} stroke="#D6EBDD" strokeWidth="10" fill="none" />
      <path d={arc(lowMax + 0.5, moderateMax)} stroke="#F6E6C6" strokeWidth="10" fill="none" />
      <path d={arc(moderateMax + 0.5, 100)} stroke="#F4D3CE" strokeWidth="10" fill="none" />
      {score > 0 && <path d={arc(0, Math.max(1, score))} stroke={color} strokeWidth="10" strokeLinecap="round" fill="none" />}
      <text x="64" y="62" textAnchor="middle" fontSize="24" fontWeight="700" fill="#111827" fontFamily="Atkinson Hyperlegible, Verdana, sans-serif">
        {score}
      </text>
      <text x="64" y="76" textAnchor="middle" fontSize="9" fill="#5A6373">
        / 100
      </text>
    </svg>
  );
}

export function ScoreBar({ score, tier }: { score: number; tier: RiskTier }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${TIER_STYLES[tier].bar}`} style={{ width: `${Math.max(score, 1)}%` }} />
    </div>
  );
}

export function PrivacyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex gap-4 rounded-2xl border-2 border-teal-100 bg-teal-50 p-5 text-base text-navy-900">
      <ShieldCheck className="mt-0.5 h-7 w-7 shrink-0 text-teal-700" aria-hidden />
      <div>
        <p className="text-lg font-bold">Privacy notice · RA 10173 (Data Privacy Act of 2012)</p>
        <p className={`mt-1 leading-relaxed text-slate-800 ${compact ? 'line-clamp-3 sm:line-clamp-none' : ''}`}>{PRIVACY_NOTICE}</p>
      </div>
    </div>
  );
}

export function Disclaimer() {
  return (
    <div className="flex gap-4 rounded-2xl border-2 border-amber-200 bg-warn-50 p-5 text-base text-navy-900">
      <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-warn-600" aria-hidden />
      <div>
        <p className="text-lg font-bold">This is a warning guide, not proof</p>
        <p className="mt-1 leading-relaxed text-slate-800">{DISCLAIMER}</p>
      </div>
    </div>
  );
}

export function PrototypeBadge({ children = 'Rule-based prototype' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
      {children}
    </span>
  );
}
