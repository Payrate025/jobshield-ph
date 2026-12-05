import { Menu, Shield, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { href, type Route } from '../utils/router';

export type TextSize = 1 | 2 | 3;

const NAV: { route: Route; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'how', label: 'How it works' },
  { route: 'about', label: 'About' },
];

/** A / A+ / A++ buttons. The choice lives in memory only and resets when the page reloads. */
export function TextSizeControl({ value, onChange, dark }: { value: TextSize; onChange: (v: TextSize) => void; dark?: boolean }) {
  const options: { v: TextSize; label: string; aria: string; cls: string }[] = [
    { v: 1, label: 'A', aria: 'Normal text', cls: 'text-base' },
    { v: 2, label: 'A+', aria: 'Large text', cls: 'text-lg' },
    { v: 3, label: 'A++', aria: 'Extra large text', cls: 'text-lg' },
  ];
  return (
    <div role="group" aria-label="Text size" className={`flex overflow-hidden rounded-[10px] border ${dark ? 'border-ink-line' : 'border-slate-300'}`}>
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          aria-label={o.aria}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={`h-10 min-w-[2.75rem] px-2 font-semibold ${o.cls} ${i > 0 ? (dark ? 'border-l border-ink-line' : 'border-l border-slate-300') : ''} ${
            value === o.v ? 'bg-teal-700 text-white' : dark ? 'bg-transparent text-ink-muted hover:text-white' : 'bg-white text-navy-900 hover:bg-slate-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Logo({ dark = true }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
        <Shield className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
      </span>
      <span className={`text-lg font-bold tracking-tight sm:text-xl ${dark ? 'text-white' : 'text-navy-900'}`}>JobShield PH</span>
    </span>
  );
}

export function Navbar({ route, textSize, onTextSize }: { route: Route; textSize: TextSize; onTextSize: (v: TextSize) => void }) {
  const [open, setOpen] = useState(false);
  const isCheck = route === 'analyze' || route === 'results';
  return (
    <header className="no-print sticky top-0 z-40 border-b border-ink-line/60 bg-navy-950">
      <div className="container-page flex min-h-[4.5rem] items-center justify-between gap-3 py-2">
        <a href={href('home')} onClick={() => setOpen(false)} aria-label="JobShield PH home">
          <Logo />
        </a>
        <div className="hidden items-center gap-2 lg:flex">
          <nav className="mr-3 flex items-center gap-3" aria-label="Main">
            {NAV.map((n) => (
              <a
                key={n.route}
                href={href(n.route)}
                aria-current={route === n.route ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 text-[0.9375rem] font-medium ${
                  route === n.route ? 'text-white' : 'text-ink-muted hover:text-white'
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>
          <TextSizeControl value={textSize} onChange={onTextSize} dark />
          {!isCheck && (
            <a href={href('analyze')} className="btn-dark ml-2 min-h-[2.5rem] px-4 text-sm">
              Check a job post
            </a>
          )}
        </div>
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-ink-line px-3 text-base font-semibold text-white lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          Menu
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-ink-line bg-navy-950 lg:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col gap-1 py-3">
            {[{ route: 'analyze' as Route, label: 'Check a job post' }, ...NAV].map((n) => (
              <a
                key={n.route}
                href={href(n.route)}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-4 py-3 text-lg font-semibold ${route === n.route ? 'bg-white/10 text-white' : 'text-ink-muted'}`}
              >
                {n.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-3 px-4">
              <span className="text-lg font-semibold text-white">Text size</span>
              <TextSizeControl value={textSize} onChange={onTextSize} dark />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-6 py-8 text-base text-slate-700 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-semibold text-navy-900">JobShield PH — screening indicators, not proof.</p>
          <p className="mt-1 max-w-md leading-relaxed">
            A Multi-Factor Risk Assessment System for Online Job and Internship Postings in the Philippines. Academic prototype for
            SADL05C, Lyceum of the Philippines University – Manila.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3 md:justify-end">
          <a className="font-medium text-slate-700 hover:text-teal-700" href={href('how')}>How it works</a>
          <a className="font-medium text-slate-700 hover:text-teal-700" href={href('about')}>About &amp; limitations</a>
          <a className="font-medium text-slate-700 hover:text-teal-700" href={href('admin')}>Admin demo</a>
        </div>
      </div>
    </footer>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="bg-navy-950">
      <div className="container-page py-10 sm:py-14">
        <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-[#7DA6FF]">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
        {children && <div className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-muted">{children}</div>}
      </div>
    </div>
  );
}

/** "Step 1 of 2" bar used on the check and result screens. */
export function StepBar({ step, total = 2, label, back }: { step: number; total?: number; label?: string; back?: ReactNode }) {
  return (
    <div className="no-print border-b border-slate-200 bg-white">
      <div className="container-narrow flex flex-wrap items-center justify-between gap-3 pt-4">
        {back ?? <span />}
        <p className="text-lg font-bold text-navy-900">
          Step {step} of {total}
          {label ? ` · ${label}` : ''}
        </p>
      </div>
      <div className="container-narrow pb-4 pt-3">
        <div className="h-2 rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step} aria-label="Progress">
          <div className="h-2 rounded-full bg-teal-700" style={{ width: `${(step / total) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
