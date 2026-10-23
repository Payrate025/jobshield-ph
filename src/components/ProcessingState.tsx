import { CheckCircle2, Fingerprint, Loader2, MailWarning, ShieldAlert } from 'lucide-react';

const STEPS = [
  { name: 'Scam words and promises', note: 'Fraud Risk', icon: ShieldAlert },
  { name: 'Requests for your personal information', note: 'Privacy Risk', icon: Fingerprint },
  { name: 'Company and contact details', note: 'Consistency Risk', icon: MailWarning },
];

/** Shown while the assessment runs. `done` = number of dimensions finished (0–3). */
export function ProcessingState({ done }: { done: number }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4" role="status" aria-live="polite">
      <div className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-xl">
        <h2 className="text-2xl font-bold text-navy-900">Checking the job post…</h2>
        <p className="mt-2 text-lg text-slate-700">This takes about a second. Everything stays on this device.</p>
        <ul className="mt-6 space-y-3">
          {STEPS.map((s, i) => {
            const finished = i < done;
            return (
              <li key={s.name} className="flex items-center gap-4 rounded-2xl border-2 border-slate-200 px-4 py-4">
                <s.icon className="h-8 w-8 shrink-0 text-teal-700" aria-hidden />
                <div className="flex-1">
                  <p className="text-lg font-bold leading-snug text-navy-900">{s.name}</p>
                  <p className="text-base text-slate-700">{s.note}</p>
                </div>
                {finished ? (
                  <CheckCircle2 className="h-8 w-8 text-ok-700" aria-label="done" />
                ) : (
                  <Loader2 className="h-8 w-8 animate-spin text-teal-700" aria-label="checking" />
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-teal-700 transition-all duration-300" style={{ width: `${(done / 3) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
