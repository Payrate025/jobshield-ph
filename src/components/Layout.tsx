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
export function TextSizeControl({ value, onChange }: { value: TextSize; onChange: (v: TextSize) => void }) {
  const options: { v: TextSize; label: string; aria: string; cls: string }[] = [
    { v: 1, label: 'A', aria: 'Normal text', cls: 'text-base' },
    { v: 2, label: 'A+', aria: 'Large text', cls: 'text-lg' },
    { v: 3, label: 'A++', aria: 'Extra large text', cls: 'text-lg' },
  ];
  return (
    <div role="group" aria-label="Text size" className="flex overflow-hidden rounded-xl border-2 border-slate-400">
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          aria-label={o.aria}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={`h-12 min-w-[3rem] px-2 font-bold ${o.cls} ${i > 0 ? 'border-l-2 border-slate-400' : ''} ${
            value === o.v ? 'bg-teal-700 text-white' : 'bg-white text-navy-900 hover:bg-slate-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
        <Shield className="h-6 w-6" aria-hidden />
      </span>
      <span className="text-lg font-bold text-navy-900 sm:text-xl">JobShield PH</span>
    </span>
  );
}

export function Navbar({ route, textSize, onTextSize }: { route: Route; textSize: TextSize; onTextSize: (v: TextSize) => void }) {
  const [open, setOpen] = useState(false);
  const isCheck = route === 'analyze' || route === 'results';
  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-slate-200 bg-white">
      <div className="container-page flex min-h-[3.75rem] items-center justify-between gap-3 py-2">
        <a href={href('home')} onClick={() => setOpen(false)} aria-label="JobShield PH home">
          <Logo />
        </a>
        <div className="hidden items-center gap-2 lg:flex">
          <nav className="flex items-center gap-1" aria-label="Main">
            {NAV.map((n) => (
              <a
                key={n.route}
                href={href(n.route)}
                aria-current={route === n.route ? 'page' : undefined}
                className={`rounded-xl px-3 py-3 text-base font-bold ${
                  route === n.route ? 'bg-teal-50 text-teal-700' : 'text-navy-900 hover:bg-slate-50'
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>
          <TextSizeControl value={textSize} onChange={onTextSize} />
          {!isCheck && (
            <a href={href('analyze')} className="btn-primary ml-1">
              Check a job post
            </a>
          )}
        </div>
        <button
          type="button"
          className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-slate-400 px-3 text-base font-bold text-navy-900 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          Menu
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t-2 border-slate-200 bg-white lg:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col gap-1 py-3">
            {[{ route: 'analyze' as Route, label: 'Check a job post' }, ...NAV].map((n) => (
              <a
                key={n.route}
                href={href(n.route)}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-lg font-bold ${route === n.route ? 'bg-teal-50 text-teal-700' : 'text-navy-900'}`}
              >
                {n.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-3 px-4">
              <span className="text-lg font-bold">Text size</span>
              <TextSizeControl value={textSize} onChange={onTextSize} />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t-2 border-slate-200 bg-slate-50">
      <div className="container-page grid gap-6 py-8 text-base text-slate-700 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-bold text-navy-900">JobShield PH</p>
          <p className="mt-1 max-w-md leading-relaxed">
            A Multi-Factor Risk Assessment System for Online Job and Internship Postings in the Philippines. Academic prototype for
            SADL05C, Lyceum of the Philippines University – Manila.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3 md:justify-end">
          <a className="font-bold text-navy-900 hover:underline" href={href('how')}>How it works</a>
          <a className="font-bold text-navy-900 hover:underline" href={href('about')}>About &amp; limitations</a>
          <a className="font-bold text-navy-900 hover:underline" href={href('admin')}>Admin demo</a>
        </div>
      </div>
    </footer>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="border-b-2 border-slate-200 bg-white">
      <div className="container-page py-8 sm:py-10">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">{title}</h1>
        {children && <div className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-700">{children}</div>}
      </div>
    </div>
  );
}

/** "Step 1 of 2" bar used on the check and result screens. */
export function StepBar({ step, total = 2, label, back }: { step: number; total?: number; label?: string; back?: ReactNode }) {
  return (
    <div className="no-print border-b-2 border-slate-200 bg-white">
      <div className="container-narrow flex flex-wrap items-center justify-between gap-3 pt-4">
        {back ?? <span />}
        <p className="text-lg font-bold text-navy-900">
          Step {step} of {total}
          {label ? ` · ${label}` : ''}
        </p>
      </div>
      <div className="container-narrow pb-4 pt-3">
        <div className="h-3 rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step} aria-label="Progress">
          <div className="h-3 rounded-full bg-teal-700" style={{ width: `${(step / total) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
