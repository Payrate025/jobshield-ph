import { AlertCircle, AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronDown, Download, FilePlus2, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { StepBar } from '../components/Layout';
import { Checklist, DIM_ICON, DimensionSummary, FindingRow, FraudTermsTable } from '../components/ResultParts';
import { Disclaimer, PrivacyNotice, ScoreBar, TIER_STYLES, TierBadge, Tooltip } from '../components/ui';
import { tierRangeLabel } from '../services/config';
import { INPUT_MODE_LABEL, METHODOLOGY_OVERVIEW } from '../services/notices';
import { generatePdf } from '../services/pdfExporter';
import type { AssessmentReport, DimensionKey, DimensionResult, RiskTier } from '../types';
import { displayDateTime } from '../utils/format';
import { href } from '../utils/router';

interface Props {
  report: AssessmentReport | null;
  onNewAssessment: () => void;
  onEditPosting: () => void;
}

/** Plain-language wording for each overall tier. */
const VERDICT: Record<RiskTier, { label: string; title: string; text: string; box: string; badge: string; ink: string; body: string }> = {
  High: {
    label: 'HIGH RISK',
    title: 'Be careful with this job post.',
    text: 'Do not send money, IDs or your GCash, Maya or bank details until you are sure the company is real.',
    box: 'border-danger-700 bg-danger-50',
    badge: 'bg-danger-700',
    ink: 'text-danger-800',
    body: 'text-[#3B0F0A]',
  },
  Moderate: {
    label: 'MODERATE RISK',
    title: 'Check this job post before you apply.',
    text: 'Some things need checking. Verify the company before you share any personal information.',
    box: 'border-warn-600 bg-warn-50',
    badge: 'bg-warn-600',
    ink: 'text-warn-700',
    body: 'text-[#3D2205]',
  },
  Low: {
    label: 'LOW RISK',
    title: 'No major warning signs found.',
    text: 'This is not a guarantee. Still check the employer before you share personal information.',
    box: 'border-ok-700 bg-ok-100',
    badge: 'bg-ok-700',
    ink: 'text-ok-700',
    body: 'text-[#123A22]',
  },
};

const PLAIN_NAME: Record<DimensionKey, string> = {
  fraud: 'Scam words and promises',
  privacy: 'Requests for your personal information',
  consistency: 'Company and contact details',
};

const STATUS: Record<RiskTier, { word: string; row: string; dot: string; ink: string }> = {
  Low: { word: 'OK', row: 'border-2 border-slate-200 bg-white', dot: 'bg-ok-100', ink: 'text-ok-700' },
  Moderate: { word: 'Warning', row: 'border-[3px] border-warn-600 bg-warn-50', dot: 'bg-warn-600', ink: 'text-warn-700' },
  High: { word: 'Danger', row: 'border-[3px] border-danger-700 bg-danger-50', dot: 'bg-danger-700', ink: 'text-danger-800' },
};

function StatusIcon({ tier }: { tier: RiskTier }) {
  if (tier === 'Low') return <Check className="h-8 w-8 text-ok-700" strokeWidth={3} aria-hidden />;
  if (tier === 'Moderate') return <AlertCircle className="h-8 w-8 text-white" strokeWidth={2.5} aria-hidden />;
  return <AlertTriangle className="h-8 w-8 text-white" strokeWidth={2.5} aria-hidden />;
}

function CheckRow({ d }: { d: DimensionResult }) {
  const st = STATUS[d.tier];
  return (
    <li className={`print-break flex items-start gap-4 rounded-2xl p-5 ${st.row}`}>
      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${st.dot}`}>
        <StatusIcon tier={d.tier} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold leading-snug text-navy-900 sm:text-xl">{PLAIN_NAME[d.dimension]}</p>
        <p className={`mt-1 text-lg font-bold ${st.ink}`}>
          {st.word} <span className="font-normal text-slate-700">· {d.tier} ({d.score} of 100)</span>
        </p>
        <p className="mt-1 text-lg leading-relaxed text-slate-800">{d.summary}</p>
      </div>
    </li>
  );
}

export function ResultsPage({ report, onNewAssessment, onEditPosting }: Props) {
  const [pdf, setPdf] = useState<{ url: string; filename: string } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [tab, setTab] = useState<DimensionKey>('fraud');
  const [showDetails, setShowDetails] = useState(false);

  // Release the object URL when leaving the page or replacing the report.
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf.url); }, [pdf]);

  // Printing always includes the full details.
  useEffect(() => {
    const open = () => flushSync(() => setShowDetails(true));
    window.addEventListener('beforeprint', open);
    return () => window.removeEventListener('beforeprint', open);
  }, []);

  if (!report) {
    return (
      <div className="container-narrow py-20 text-center">
        <h1 className="text-2xl font-bold text-navy-900">There is no result to show</h1>
        <p className="mt-3 text-lg text-slate-700">Results are kept only while the page is open, so they disappear after a reload.</p>
        <a href={href('analyze')} className="btn-primary mt-8 min-h-[4rem] px-8 text-lg">
          Check a job post <ArrowRight className="h-6 w-6" aria-hidden />
        </a>
      </div>
    );
  }

  const { overall, configSnapshot: tiers } = report;
  const dims = [report.fraud, report.privacy, report.consistency];
  const v = VERDICT[overall.finalTier];
  const tone = TIER_STYLES[overall.finalTier];
  const warnings = dims.filter((d) => d.tier !== 'Low').length;

  const exportPdf = () => {
    setPdfError(null);
    try {
      const { blob, filename } = generatePdf(report);
      const url = URL.createObjectURL(blob);
      if (pdf) URL.revokeObjectURL(pdf.url);
      setPdf({ url, filename });
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      setPdfError(`The PDF could not be made (${e instanceof Error ? e.message : 'unknown error'}). Use Print instead.`);
    }
  };

  const print = () => {
    flushSync(() => setShowDetails(true));
    window.print();
  };

  const active = dims.find((d) => d.dimension === tab)!;

  const plainRule = overall.escalated
    ? `${warnings} areas have warnings, so the rating was raised from ${overall.baseTier} to ${overall.finalTier}.`
    : warnings >= 2
      ? `${warnings} areas have warnings.`
      : 'The rating comes from the highest of the three checks.';

  return (
    <div className="pb-4">
      <StepBar
        step={2}
        label="Your result"
        back={
          <button type="button" onClick={onEditPosting} className="btn-plain min-h-[3rem] px-4">
            <ArrowLeft className="h-5 w-5" aria-hidden /> Change job post
          </button>
        }
      />

      <div className="container-narrow pt-8">
        <p className="text-base text-slate-700">
          {displayDateTime(report.timestamp)} · Report {report.reportId} · {INPUT_MODE_LABEL[report.inputMode]}
        </p>

        {/* Verdict */}
        <section aria-labelledby="verdict-h" className={`print-break mt-4 flex flex-col gap-6 rounded-3xl border-4 p-6 sm:flex-row sm:items-center sm:p-8 ${v.box}`}>
          <span className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full ${v.badge}`}>
            {overall.finalTier === 'Low' ? (
              <Check className="h-14 w-14 text-white" strokeWidth={3} aria-hidden />
            ) : (
              <AlertTriangle className="h-14 w-14 text-white" strokeWidth={2.4} aria-hidden />
            )}
          </span>
          <div>
            <p className={`text-lg font-bold tracking-wide ${v.ink}`}>{v.label}</p>
            <h1 id="verdict-h" className={`mt-1 text-2xl font-bold leading-tight sm:text-4xl ${v.ink}`}>
              {v.title}
            </h1>
            <p className={`mt-3 text-lg leading-relaxed ${v.body}`}>{v.text}</p>
          </div>
        </section>

        {/* What we checked */}
        <section aria-labelledby="checked-h" className="mt-10">
          <h2 id="checked-h" className="text-2xl font-bold text-navy-900">What we checked</h2>
          <ul className="mt-5 space-y-4">
            {dims.map((d) => (
              <CheckRow key={d.dimension} d={d} />
            ))}
          </ul>
          <p className="mt-4 text-lg text-slate-800">{plainRule}</p>
          {tiers.customized && <p className="mt-2 text-base text-warn-700">Checked with settings changed in the Admin demo.</p>}
        </section>

        {/* What to do */}
        <section aria-labelledby="todo-h" className="mt-10 rounded-3xl bg-teal-50 p-5 sm:p-8">
          <h2 id="todo-h" className="text-2xl font-bold text-navy-900">What you should do</h2>
          <div className="mt-5">
            <Checklist key={report.reportId} items={report.checklist} />
          </div>
        </section>

        {/* Actions */}
        <section className="no-print mt-8 grid gap-3 sm:grid-cols-2" aria-label="Actions">
          <button type="button" className="btn-primary min-h-[3.5rem] text-lg" onClick={exportPdf}>
            <Download className="h-6 w-6" aria-hidden /> Save as PDF
          </button>
          <button type="button" className="btn-ghost min-h-[3.5rem] text-lg" onClick={print}>
            <Printer className="h-6 w-6" aria-hidden /> Print
          </button>
          <button type="button" className="btn-ghost min-h-[3.5rem] text-lg" onClick={onEditPosting}>
            <ArrowLeft className="h-6 w-6" aria-hidden /> Change job post
          </button>
          <button type="button" className="btn-ghost min-h-[3.5rem] text-lg" onClick={onNewAssessment}>
            <FilePlus2 className="h-6 w-6" aria-hidden /> Check another job
          </button>
        </section>
        {(pdf || pdfError) && (
          <div className="no-print mt-4 text-lg" role="status">
            {pdfError ? (
              <p className="flex items-center gap-2 font-bold text-danger-800">
                <AlertCircle className="h-5 w-5" aria-hidden /> {pdfError}
              </p>
            ) : (
              <p className="text-slate-800">
                Saved as <b>{pdf!.filename}</b>. Didn’t download?{' '}
                <a className="btn-link" href={pdf!.url} download={pdf!.filename}>
                  Click here to save it
                </a>{' '}
                or{' '}
                <a className="btn-link" href={pdf!.url} target="_blank" rel="noreferrer">
                  open it
                </a>
                .
              </p>
            )}
          </div>
        )}

        {/* Full details */}
        <section className="mt-10 rounded-2xl border-2 border-slate-200">
          <button
            type="button"
            className="no-print flex min-h-[3.5rem] w-full items-center justify-between gap-3 px-5 text-left text-lg font-bold text-navy-900"
            aria-expanded={showDetails}
            aria-controls="full-details"
            onClick={() => setShowDetails((s) => !s)}
          >
            {showDetails ? 'Hide the full details and scores' : 'Show the full details and scores'}
            <ChevronDown className={`h-7 w-7 shrink-0 transition-transform ${showDetails ? 'rotate-180' : ''}`} aria-hidden />
          </button>

          {showDetails && (
            <div id="full-details" className="border-t-2 border-slate-200 px-5 pb-8 pt-6">
              {/* Overall rule */}
              <div className="print-break rounded-2xl border-2 border-l-8 border-slate-200 p-5" style={{ borderLeftColor: tone.hex }}>
                <p className="text-base font-bold uppercase tracking-wide text-slate-700">How the overall rating was decided</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-lg">
                  <span className="font-bold text-navy-900">Base rating</span>
                  <Tooltip label="Base = the highest of the three scores (UC-03, step 8)." />
                  <span className="text-slate-800">
                    max({report.fraud.score}, {report.privacy.score}, {report.consistency.score}) = <b className="text-navy-900">{overall.baseScore}</b> →
                  </span>
                  <TierBadge tier={overall.baseTier} />
                </div>
                <p className={`mt-3 rounded-xl px-4 py-3 text-lg ${overall.escalated ? 'bg-amber-50 text-[#5C3D00]' : 'bg-slate-50 text-slate-800'}`}>
                  <b>{overall.escalated ? 'Raised one level: ' : 'Raising rule: '}</b>
                  {overall.escalationNote}
                </p>
                <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                  {dims.map((d) => {
                    const I = DIM_ICON[d.dimension];
                    return (
                      <li key={d.dimension} className="rounded-xl border-2 border-slate-200 px-4 py-3">
                        <span className="flex items-center gap-2 text-base font-bold text-slate-800">
                          <I className="h-5 w-5" aria-hidden /> {d.name.replace(' Risk', '')}
                        </span>
                        <span className="mt-1 flex items-center justify-between">
                          <span className="text-xl font-bold text-navy-900">{d.score}</span>
                          <span className={`text-base font-bold ${TIER_STYLES[d.tier].text}`}>{d.tier}</span>
                        </span>
                        <ScoreBar score={d.score} tier={d.tier} />
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-base text-slate-700">
                  Levels: Low {tierRangeLabel('Low', tiers)} · Moderate {tierRangeLabel('Moderate', tiers)} · High {tierRangeLabel('High', tiers)}
                </p>
              </div>

              {/* Dimension scores */}
              <div className="mt-6 grid grid-cols-1 divide-y-2 divide-slate-200 border-y-2 border-slate-200 lg:grid-cols-3 lg:divide-x-2 lg:divide-y-0">
                {dims.map((d) => (
                  <DimensionSummary key={d.dimension} d={d} tiers={tiers} />
                ))}
              </div>

              {/* Evidence */}
              <h3 className="mt-8 text-xl font-bold text-navy-900">Evidence for each check</h3>
              <p className="mt-1 text-lg text-slate-700">Tap a finding to see why it was flagged and how it changed the score.</p>
              <div role="tablist" aria-label="Check" className="no-print mt-4 flex flex-wrap gap-2">
                {dims.map((d) => (
                  <button
                    key={d.dimension}
                    role="tab"
                    type="button"
                    aria-selected={tab === d.dimension}
                    onClick={() => setTab(d.dimension)}
                    className={`min-h-[3.25rem] rounded-xl px-4 text-lg font-bold ${
                      tab === d.dimension ? 'border-4 border-teal-700 bg-teal-50 text-teal-700' : 'border-2 border-slate-400 bg-white text-navy-900'
                    }`}
                  >
                    {d.name} · {d.score}
                  </button>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  {active.findings.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-4 py-3 text-lg text-slate-800">{active.summary}</p>
                  ) : (
                    <ul className="border-y-2 border-slate-200">
                      {active.findings.map((f) => (
                        <FindingRow key={f.id} f={f} />
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-base leading-relaxed text-slate-700">
                    <b>Method:</b> {active.methodology}
                  </p>
                </div>
                <div>
                  {active.dimension === 'fraud' ? (
                    <>
                      <h4 className="text-lg font-bold text-navy-900">Words that changed the score most</h4>
                      <div className="mt-3">
                        <FraudTermsTable d={active} />
                      </div>
                    </>
                  ) : active.dimension === 'privacy' ? (
                    <>
                      <h4 className="text-lg font-bold text-navy-900">How Privacy Risk is scored</h4>
                      <p className="mt-2 text-lg leading-relaxed text-slate-800">
                        Each rule that matches adds its weight. Unclear mentions add half; benefit or “no fee” mentions add nothing. The total
                        stops at 100.
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 className="text-lg font-bold text-navy-900">Something to check, not proof</h4>
                      <p className="mt-2 text-lg leading-relaxed text-slate-800">
                        JobShield PH cannot confirm who owns a website or a chat account. A free email or a chat app on its own does not prove a
                        scam. Treat these as things to verify.
                      </p>
                    </>
                  )}
                </div>
              </div>
              {/* Print-only: every dimension's findings */}
              <div className="hidden print:block">
                {dims
                  .filter((d) => d.dimension !== tab)
                  .map((d) => (
                    <div key={d.dimension} className="mt-6">
                      <h4 className="font-bold">{d.name}</h4>
                      <ul>
                        {d.findings.map((f) => (
                          <FindingRow key={f.id} f={f} />
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>

              <div className="mt-8 rounded-2xl border-2 border-slate-200 p-5">
                <p className="text-lg font-bold text-navy-900">Methodology disclosure</p>
                <p className="mt-1 text-base leading-relaxed text-slate-800">{METHODOLOGY_OVERVIEW}</p>
              </div>
            </div>
          )}
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <PrivacyNotice />
          <Disclaimer />
        </section>
      </div>
    </div>
  );
}
