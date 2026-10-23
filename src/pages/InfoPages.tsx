import { ArrowRight, Fingerprint, MailWarning, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { Disclaimer, PrivacyNotice, PrototypeBadge } from '../components/ui';
import { DEFAULT_PRIVACY_WEIGHTS, DEFAULT_TIERS } from '../services/config';
import { href } from '../utils/router';

const TIER_ROWS = [
  { tier: 'Low', range: `0–${DEFAULT_TIERS.lowMax}`, meaning: 'Few or no warning signs found. Still verify before sharing data.', cls: 'bg-emerald-600' },
  { tier: 'Moderate', range: `${DEFAULT_TIERS.lowMax + 1}–${DEFAULT_TIERS.moderateMax}`, meaning: 'Some warning signs worth checking before applying.', cls: 'bg-amber-500' },
  { tier: 'High', range: `${DEFAULT_TIERS.moderateMax + 1}–100`, meaning: 'Several or strong warning signs. Verify carefully; do not send money or documents.', cls: 'bg-red-600' },
];

export function HowItWorksPage() {
  return (
    <>
      <PageHeader eyebrow="How it works" title="How JobShield PH assesses a posting">
        The process follows our Phase 3 BPMN and activity models: validate the input, run three independent checks in parallel, combine
        them into one rating, then explain the result.
      </PageHeader>
      <div className="container-page space-y-12 py-10">
        <section>
          <h2 className="text-xl font-bold text-navy-900">1. Input and validation</h2>
          <p className="mt-2 max-w-3xl text-slate-800">
            Paste the full posting (Quick Paste) or enter Job Title, Company Name, Contact Email, Salary and Job Description (Structured Form).
            Input must be at least 50 characters; a malformed email is rejected. Text is then cleaned: HTML stripped, whitespace normalized,
            common Taglish recruitment words standardized, and tokenized.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-navy-900">2. Three risk dimensions</h2>
          <div className="mt-4 grid divide-y divide-slate-200 border-y border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="py-5 md:pr-6">
              <h3 className="flex items-center gap-2 font-bold text-navy-900">
                <ShieldAlert className="h-5 w-5 text-teal-700" aria-hidden /> Fraud Risk <PrototypeBadge />
              </h3>
              <p className="mt-2 text-base leading-relaxed text-slate-800">
                Looks for unrealistic income promises, guaranteed hiring, urgency pressure, payment requests and task or investment schemes.
                In this prototype, a transparent phrase lexicon with fixed weights replaces the TF-IDF + Logistic Regression model in our
                design; the phrases shown are rule weights, not SHAP values.
              </p>
            </div>
            <div className="py-5 md:px-6">
              <h3 className="flex items-center gap-2 font-bold text-navy-900">
                <Fingerprint className="h-5 w-5 text-teal-700" aria-hidden /> Privacy Risk
              </h3>
              <p className="mt-2 text-base leading-relaxed text-slate-800">
                Rules for SSS, TIN, PhilHealth, Pag-IBIG and UMID numbers ({DEFAULT_PRIVACY_WEIGHTS.gov_ids} pts), bank or e-wallet details
                such as GCash and Maya ({DEFAULT_PRIVACY_WEIGHTS.bank_ewallet}), ID photos or documents ({DEFAULT_PRIVACY_WEIGHTS.id_documents})
                and upfront fees ({DEFAULT_PRIVACY_WEIGHTS.upfront_fees}). Context matters: “SSS and PhilHealth benefits” or “no fees” are not
                counted; unclear mentions get half weight. Capped at 100.
              </p>
            </div>
            <div className="py-5 md:pl-6">
              <h3 className="flex items-center gap-2 font-bold text-navy-900">
                <MailWarning className="h-5 w-5 text-teal-700" aria-hidden /> Consistency Risk
              </h3>
              <p className="mt-2 text-base leading-relaxed text-slate-800">
                Free-mail providers (20), company vs email-domain mismatch (25), Telegram / WhatsApp / Viber contact (12 each, up to 30, +10 if
                chat-only), missing company (15) or email (5–10), and pay above prototype thresholds (25). All are anomalies to verify, never
                confirmed mismatches.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-navy-900">3. Score tiers</h2>
          <table className="mt-4 w-full max-w-3xl text-left text-base">
            <thead>
              <tr className="border-b border-slate-300 text-sm uppercase tracking-wide text-slate-700">
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2 pr-4">Score</th>
                <th className="py-2">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {TIER_ROWS.map((r) => (
                <tr key={r.tier} className="border-b border-slate-200">
                  <td className="py-3 pr-4 font-semibold text-navy-900">
                    <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${r.cls}`} aria-hidden />
                    {r.tier}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{r.range}</td>
                  <td className="py-3 text-slate-800">{r.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-xl font-bold text-navy-900">4. Overall risk rating</h2>
          <ol className="mt-3 max-w-3xl list-decimal space-y-1.5 pl-5 text-slate-800">
            <li>Base = max(Fraud, Privacy, Consistency).</li>
            <li>Each dimension score is mapped to Low, Moderate or High.</li>
            <li>If at least two dimensions are Moderate or High, the overall tier goes up one level.</li>
            <li>It never goes above High.</li>
          </ol>
          <p className="mt-3 max-w-3xl rounded-md bg-white px-4 py-3 text-base text-slate-800 ring-1 ring-slate-200">
            <b className="text-navy-900">Illustrative example:</b> Fraud 45 (Moderate), Privacy 52 (Moderate), Consistency 15 (Low). Base = 52 →
            Moderate. Two dimensions are Moderate or higher, so the overall rating becomes High.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-navy-900">5. Explanations, checklist and PDF</h2>
          <p className="mt-2 max-w-3xl text-slate-800">
            Every finding shows its evidence, why it matters and how many points it added. The safety checklist is built from the findings that
            fired. The PDF report uses the same assessment object as the dashboard, so the numbers always match.
          </p>
          <a href={href('analyze')} className="btn-primary mt-5">
            Analyze a Job Posting <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </section>
      </div>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="About JobShield PH">
        JobShield PH: A Multi-Factor Risk Assessment System for Online Job and Internship Postings in the Philippines.
      </PageHeader>
      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold text-navy-900">Purpose</h2>
            <p className="mt-2 leading-relaxed text-slate-800">
              Students and OJT applicants often meet job and internship posts on social media and chat apps. In the As-Is process, checking a
              suspicious post meant relying on intuition or visiting the career office: 8–10 minutes per inquiry, no record, and requests for
              sensitive identifiers often went unnoticed. JobShield PH gives a structured, repeatable first check with explanations.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-navy-900">Limitations of automated screening</h2>
            <ul className="mt-3 space-y-2 text-slate-800">
              <li>• A <b>High</b> score is not conclusive evidence of fraud, and a <b>Low</b> score does not guarantee legitimacy.</li>
              <li>• Scammers change wording; rules can miss new patterns and can flag honest postings.</li>
              <li>• A free email address or messaging app alone does not prove a scam.</li>
              <li>• Extraction from pasted text is best-effort; the Structured Form gives more reliable consistency checks.</li>
              <li>• Salary thresholds are prototype values, not market data.</li>
              <li>• JobShield PH cannot verify who owns a company, domain or chat account.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-bold text-navy-900">What is real and what is demonstration logic</h2>
            <table className="mt-3 w-full text-left text-base">
              <tbody>
                {[
                  ['Input validation, preprocessing, Taglish standardization', 'Implemented'],
                  ['Privacy rules with context and severity weights', 'Implemented (rule-based)'],
                  ['Consistency checks (free-mail, domain, chat apps, missing data, pay)', 'Implemented (rule-based; prototype thresholds)'],
                  ['Overall rating: max + escalation rule', 'Implemented exactly as documented'],
                  ['Fraud scoring', 'Demonstration: phrase lexicon replaces the TF-IDF + Logistic Regression model'],
                  ['SHAP explanations', 'Not integrated: rule weights are shown instead'],
                  ['PDF export', 'Implemented (client-side, jsPDF)'],
                  ['Admin weights and tiers', 'Local demo only, in memory, no authentication'],
                  ['Benchmark metrics page', 'Sample placeholder data, not real evaluation'],
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-200">
                    <td className="py-2.5 pr-4 text-navy-900">{k}</td>
                    <td className="py-2.5 text-slate-800">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section>
            <h2 className="text-xl font-bold text-navy-900">Team</h2>
            <p className="mt-2 text-slate-800">
              Burhan, Reqed · Casili, John Daniel · Cruz, Justin Andrei · Lalimo, Christenzien · Tahir, Asma Awelker. SADL05C System Analysis
              and Design, College of Technology, Lyceum of the Philippines University – Manila.
            </p>
          </section>
        </div>
        <div className="space-y-4">
          <PrivacyNotice />
          <Disclaimer />
        </div>
      </div>
    </>
  );
}
