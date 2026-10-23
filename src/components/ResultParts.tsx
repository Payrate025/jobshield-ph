import { ArrowDown, ArrowUp, ChevronDown, Fingerprint, MailWarning, ShieldAlert, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { ChecklistItem, DimensionKey, DimensionResult, Finding, FindingKind, TierBoundaries } from '../types';
import { PrototypeBadge, ScoreBar, ScoreGauge, TierBadge, Tooltip } from './ui';

export const DIM_ICON: Record<DimensionKey, LucideIcon> = { fraud: ShieldAlert, privacy: Fingerprint, consistency: MailWarning };

const KIND_LABEL: Record<FindingKind, { text: string; cls: string; tip: string }> = {
  triggered: { text: 'Triggered', cls: 'border-red-600/40 bg-red-50 text-red-800', tip: 'Clear evidence in the text matched this rule.' },
  possible: { text: 'Possible', cls: 'border-amber-500/50 bg-amber-50 text-amber-800', tip: 'The item is mentioned but the request is unclear, so a reduced weight was applied.' },
  anomaly: { text: 'Anomaly to verify', cls: 'border-amber-500/50 bg-amber-50 text-amber-800', tip: 'Worth checking, but not proof of a problem. Legitimate employers can trigger this.' },
  missing: { text: 'Missing info', cls: 'border-slate-400 bg-slate-50 text-slate-700', tip: 'Information we expected but could not find.' },
  context: { text: 'Not counted', cls: 'border-slate-300 bg-white text-slate-800', tip: 'Detected, but the context (e.g. a benefit or “no fee” statement) suggests it is not a request.' },
  reassuring: { text: 'Reassuring', cls: 'border-emerald-600/40 bg-emerald-50 text-emerald-800', tip: 'A sign that lowers or does not add to the risk.' },
};

export function KindTag({ kind }: { kind: FindingKind }) {
  const k = KIND_LABEL[kind];
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-sm font-semibold ${k.cls}`} title={k.tip}>
      {k.text}
    </span>
  );
}

export function DimensionSummary({ d, tiers }: { d: DimensionResult; tiers: TierBoundaries }) {
  const Icon = DIM_ICON[d.dimension];
  const counted = d.findings.filter((f) => f.points > 0).length;
  return (
    <div className="print-break flex flex-col px-0 py-6 lg:px-6 lg:first:pl-0 lg:last:pr-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-navy-900">
          <Icon className="h-5 w-5 text-navy-800" aria-hidden /> {d.name}
        </h3>
        {d.dimension === 'fraud' && <PrototypeBadge />}
      </div>
      <div className="mt-3 flex items-end gap-4">
        <ScoreGauge score={d.score} tier={d.tier} lowMax={tiers.lowMax} moderateMax={tiers.moderateMax} />
        <div className="pb-2">
          <TierBadge tier={d.tier} />
          <p className="mt-1 text-sm text-slate-700">{counted} indicator{counted === 1 ? '' : 's'} counted</p>
        </div>
      </div>
      <p className="mt-3 text-base leading-relaxed text-slate-700">{d.summary}</p>
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-slate-700">Suggested actions</p>
      <ul className="mt-1.5 space-y-1.5 text-base text-slate-700">
        {d.suggestedActions.map((a) => (
          <li key={a} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-teal-700" aria-hidden />
            {a}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FindingRow({ f }: { f: Finding }) {
  const [open, setOpen] = useState(false);
  const pts = f.points > 0 ? `+${f.points}` : f.points < 0 ? `${f.points}` : '0';
  return (
    <li className="print-break border-b border-slate-200 last:border-0">
      <button
        type="button"
        className="flex w-full items-start gap-3 py-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-navy-900">{f.label}</span>
            <KindTag kind={f.kind} />
            {f.kind !== 'context' && f.kind !== 'reassuring' && f.kind !== 'missing' && (
              <span className="text-sm font-semibold uppercase text-slate-700">Severity: {f.severity}</span>
            )}
          </span>
          {f.evidence && <span className="mt-1 block truncate text-sm text-slate-700">“{f.evidence}”</span>}
        </span>
        <span className={`w-12 shrink-0 text-right text-base font-bold ${f.points > 0 ? 'text-navy-900' : 'text-slate-700'}`}>{pts}</span>
        <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-slate-700 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      <div className={`${open ? 'block' : 'hidden'} pb-4 pr-2 text-base sm:pr-16 leading-relaxed text-slate-700 print:block`}>
        <p>{f.explanation}</p>
        {f.evidence && (
          <p className="mt-2 rounded bg-slate-50 px-3 py-2 text-sm text-slate-800">
            <span className="font-semibold">Evidence:</span> “{f.evidence}”
          </p>
        )}
        {f.citation && <p className="mt-2 text-sm text-slate-700">{f.citation}</p>}
        <p className="mt-2 text-sm text-slate-700">
          Effect on score: {f.points > 0 ? `adds ${f.points} points` : f.points < 0 ? `lowers the raw total by ${-f.points}` : 'no change'}.
        </p>
      </div>
    </li>
  );
}

export function FraudTermsTable({ d }: { d: DimensionResult }) {
  const terms = d.topTerms ?? [];
  const up = terms.filter((t) => t.direction === 'increase').slice(0, 5);
  const down = terms.filter((t) => t.direction === 'decrease').slice(0, 5);
  if (terms.length === 0)
    return <p className="rounded-md bg-slate-50 px-3 py-3 text-base text-slate-800">No deceptive vocabulary patterns detected.</p>;
  const Block = ({ title, items, icon: I, tone }: { title: string; items: typeof terms; icon: LucideIcon; tone: string }) => (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-slate-700">
        <I className={`h-3.5 w-3.5 ${tone}`} aria-hidden /> {title}
      </p>
      {items.length === 0 ? (
        <p className="mt-2 text-base text-slate-700">None detected.</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {items.map((t) => (
            <li key={t.term + t.category}>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium ${
                  t.direction === 'increase' ? 'border-red-600/30 bg-red-50 text-red-900' : 'border-emerald-600/30 bg-emerald-50 text-emerald-900'
                }`}
              >
                “{t.term}”
                <span className="font-bold">{t.weight > 0 ? `+${t.weight}` : t.weight}</span>
                <Tooltip label={`${t.category}: ${t.reason}`} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  return (
    <div className="space-y-4">
      <Block title="Top phrases raising the score" items={up} icon={ArrowUp} tone="text-red-700" />
      <Block title="Top phrases lowering the score" items={down} icon={ArrowDown} tone="text-emerald-700" />
      <p className="text-sm text-slate-700">
        Numbers are fixed rule weights from the prototype lexicon, not SHAP values or model predictions.
      </p>
    </div>
  );
}

export function Checklist({ items }: { items: ChecklistItem[] }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const done = items.filter((i) => checked[i.id]).length;
  return (
    <div>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="print-break">
            <label className="flex cursor-pointer gap-4 rounded-2xl border-2 border-white/0 bg-white px-4 py-4 hover:border-teal-100">
              <input
                type="checkbox"
                className="mt-1 h-7 w-7 shrink-0 cursor-pointer accent-[#0B4F99]"
                checked={!!checked[item.id]}
                onChange={(e) => setChecked({ ...checked, [item.id]: e.target.checked })}
              />
              <span>
                <span className={`text-lg leading-snug ${checked[item.id] ? 'text-slate-700 line-through' : 'text-navy-900'}`}>
                  {item.priority === 'essential' && (
                    <span className="mr-2 inline-block rounded-md bg-navy-900 px-2 py-0.5 align-middle text-base font-bold uppercase tracking-wide text-white no-underline">
                      Important
                    </span>
                  )}
                  {item.text}
                </span>
                <span className="mt-1 block text-base text-slate-700">Why: {item.reason}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-base text-slate-700">
        {done} of {items.length} done · your ticks are kept only while this page is open
      </p>
    </div>
  );
}

export { ScoreBar };
