import { AlertTriangle, BarChart3, CheckCircle2, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../components/Layout';
import { DEFAULT_CONFIG, cloneDefaultConfig, validateConfig } from '../services/config';
import { PRIVACY_RULES } from '../services/privacyEvaluator';
import type { AssessmentConfig, PrivacyRuleId } from '../types';

interface Props {
  config: AssessmentConfig;
  onSave: (c: AssessmentConfig) => void;
}

// Clearly labeled SAMPLE values for the UC-10 page layout. No model was trained or evaluated.
const SAMPLE_METRICS = [
  { name: 'Accuracy', value: '0.00' },
  { name: 'Precision', value: '0.00' },
  { name: 'Recall', value: '0.00' },
  { name: 'F1-score', value: '0.00' },
  { name: 'ROC-AUC', value: '0.00' },
];

export function AdminPage({ config, onSave }: Props) {
  const [tab, setTab] = useState<'config' | 'metrics'>('config');
  const [draft, setDraft] = useState<{ tiers: Record<'lowMax' | 'moderateMax', string>; weights: Record<PrivacyRuleId, string> }>(() => toDraft(config));
  const [saved, setSaved] = useState<string | null>(null);

  const parsed: AssessmentConfig = {
    tiers: { lowMax: Number(draft.tiers.lowMax), moderateMax: Number(draft.tiers.moderateMax) },
    privacyWeights: Object.fromEntries(Object.entries(draft.weights).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])) as Record<PrivacyRuleId, number>,
  };
  const v = validateConfig(parsed);

  const save = () => {
    if (!v.ok) {
      setSaved(null);
      return;
    }
    onSave(parsed);
    setSaved('Configuration saved. New weights and tiers apply to the next assessment.');
  };
  const restore = () => {
    const d = cloneDefaultConfig();
    setDraft(toDraft(d));
    onSave(d);
    setSaved('Factory defaults restored.');
  };

  return (
    <>
      <PageHeader eyebrow="Admin demo · UC-09 & UC-10" title="Assessment configuration (demonstration only)">
        A local demonstration of the System Administrator / Data Privacy Officer use cases. There is no login and no backend: changes live
        only in this browser tab’s memory and reset when the page reloads. This is not production-grade administration.
      </PageHeader>
      <div className="container-page py-8">
        <div role="tablist" className="flex border-b border-slate-300">
          {(
            [
              ['config', 'Configure weights & thresholds', SlidersHorizontal],
              ['metrics', 'Model benchmark metrics', BarChart3],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-base font-semibold ${
                tab === id ? 'border-teal-700 text-navy-900' : 'border-transparent text-slate-700 hover:text-navy-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{id === 'config' ? 'Config' : 'Metrics'}</span>
            </button>
          ))}
        </div>

        {tab === 'config' ? (
          <form
            className="grid gap-10 pt-6 lg:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            noValidate
          >
            <section>
              <h2 className="text-lg font-bold text-navy-900">Privacy rule severity weights</h2>
              <p className="mt-1 text-base text-slate-800">Points each triggered rule adds to Privacy Risk (0–100).</p>
              <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                {PRIVACY_RULES.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <label htmlFor={`w-${r.id}`} className="flex-1 text-base text-navy-900">
                      <span className="font-semibold">{r.label.replace(' requested', '')}</span>
                      <span className="block text-sm text-slate-700">Default {DEFAULT_CONFIG.privacyWeights[r.id]}</span>
                    </label>
                    <div className="w-28">
                      <input
                        id={`w-${r.id}`}
                        inputMode="decimal"
                        className={`field text-right ${v.errors[r.id] ? 'field-error' : ''}`}
                        value={draft.weights[r.id]}
                        onChange={(e) => {
                          setSaved(null);
                          setDraft({ ...draft, weights: { ...draft.weights, [r.id]: e.target.value } });
                        }}
                      />
                    </div>
                    {v.errors[r.id] && <p className="w-full text-base text-red-700">{v.errors[r.id]}</p>}
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-lg font-bold text-navy-900">Risk-tier boundaries</h2>
              <p className="mt-1 text-base text-slate-800">Defaults: Low 0–33, Moderate 34–66, High 67–100.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['lowMax', 'Low ends at'],
                    ['moderateMax', 'Moderate ends at'],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k}>
                    <label htmlFor={`t-${k}`} className="field-label">
                      {label}
                    </label>
                    <input
                      id={`t-${k}`}
                      inputMode="numeric"
                      className={`field ${v.errors[k] ? 'field-error' : ''}`}
                      value={draft.tiers[k]}
                      onChange={(e) => {
                        setSaved(null);
                        setDraft({ ...draft, tiers: { ...draft.tiers, [k]: e.target.value } });
                      }}
                    />
                    {v.errors[k] && <p className="mt-1 text-base text-red-700">{v.errors[k]}</p>}
                  </div>
                ))}
              </div>
              {v.ok && (
                <p className="mt-3 text-base text-slate-800">
                  Preview: Low 0–{parsed.tiers.lowMax} · Moderate {parsed.tiers.lowMax + 1}–{parsed.tiers.moderateMax} · High{' '}
                  {parsed.tiers.moderateMax + 1}–100
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="submit" className="btn-primary" disabled={!v.ok}>
                  <Save className="h-4 w-4" aria-hidden /> Save Configuration
                </button>
                <button type="button" className="btn-ghost" onClick={restore}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Restore Defaults
                </button>
              </div>
              {!v.ok && (
                <p className="mt-3 flex items-center gap-2 text-base text-red-700">
                  <AlertTriangle className="h-4 w-4" aria-hidden /> Fix the highlighted values before saving.
                </p>
              )}
              {saved && (
                <p className="mt-3 flex items-center gap-2 text-base text-emerald-700" role="status">
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> {saved}
                </p>
              )}
            </section>
          </form>
        ) : (
          <section className="pt-6">
            <div className="flex items-start gap-3 rounded-md border border-amber-500/40 bg-amber-50 p-4 text-base text-amber-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <p>
                <b>Sample placeholder data.</b> No TF-IDF + Logistic Regression model has been trained or evaluated for this prototype, so
                every value below is a placeholder (0.00) that only shows the page layout for UC-10. Do not cite these as results.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-slate-200 bg-slate-200 sm:grid-cols-5">
              {SAMPLE_METRICS.map((m) => (
                <div key={m.name} className="bg-white p-4">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-700">{m.name}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-slate-400">{m.value}</p>
                  <p className="text-sm text-slate-400">sample</p>
                </div>
              ))}
            </div>
            <h3 className="mt-8 text-base font-bold text-navy-900">Confusion matrix (sample layout)</h3>
            <table className="mt-3 w-full max-w-md text-center text-base">
              <thead>
                <tr className="text-sm text-slate-700">
                  <th />
                  <th className="py-2">Predicted legitimate</th>
                  <th className="py-2">Predicted fraudulent</th>
                </tr>
              </thead>
              <tbody>
                {['Actual legitimate', 'Actual fraudulent'].map((r) => (
                  <tr key={r} className="border-t border-slate-200">
                    <th className="py-3 text-left text-sm font-semibold text-slate-800">{r}</th>
                    <td className="py-3 text-slate-400">—</td>
                    <td className="py-3 text-slate-400">—</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-slate-700">To be filled with real held-out test results (FR-20, NFR-09) once the model is trained.</p>
          </section>
        )}
      </div>
    </>
  );
}

function toDraft(c: AssessmentConfig) {
  return {
    tiers: { lowMax: String(c.tiers.lowMax), moderateMax: String(c.tiers.moderateMax) },
    weights: Object.fromEntries(Object.entries(c.privacyWeights).map(([k, v]) => [k, String(v)])) as Record<PrivacyRuleId, string>,
  };
}
