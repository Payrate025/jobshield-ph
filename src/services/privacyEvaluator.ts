import type { DimensionResult, Finding, FindingKind, JobPosting, PrivacyRuleId, Severity, TierBoundaries } from '../types';
import { clamp, excerpt } from '../utils/format';
import { tierOf } from './config';
import { standardizeTaglish } from './preprocess';

/**
 * PrivacyRiskEvaluator — rule scan for premature requests for personal or
 * financial data. Each rule has a severity weight (editable in the admin demo,
 * UC-09). A mention only counts fully when the surrounding sentence actually
 * REQUESTS the data; benefit mentions such as “SSS and PhilHealth benefits” are discounted.
 */

interface PrivacyRule {
  id: PrivacyRuleId;
  label: string;
  patterns: RegExp[];
  explanation: string;
  /** Some items are never appropriate to share with a recruiter (OTP, CVV, PIN). */
  alwaysSensitive?: RegExp;
  /** Phrases that cancel the rule (e.g. “no placement fee”). */
  negation?: RegExp;
}

export const PRIVACY_RULES: PrivacyRule[] = [
  {
    id: 'gov_ids',
    label: 'Government ID numbers requested',
    patterns: [/\b(sss|tin|philhealth|phil-health|pag-?ibig|hdmf|umid)\b(\s*(number|no\.?|#|id|card))?/gi],
    explanation:
      'SSS, TIN, PhilHealth, Pag-IBIG and UMID numbers can be misused for identity fraud. Employers normally collect them only after a job offer, during onboarding.',
  },
  {
    id: 'bank_ewallet',
    label: 'Bank or e-wallet details requested',
    patterns: [
      /\b(bank account( number| details)?|account (number|details)|atm card|card number|cvv|otp|one[- ]time pin|pin code|gcash|maya|paymaya|e-?wallet)\b/gi,
    ],
    alwaysSensitive: /\b(otp|one[- ]time pin|cvv|pin code|card number)\b/i,
    explanation:
      'Bank, GCash or Maya details, card numbers and OTPs can give someone access to your money. Payroll details are only needed after you are hired.',
  },
  {
    id: 'id_documents',
    label: 'ID photos or identity documents requested',
    patterns: [
      /\b(valid|government|gov'?t)?\s*ids?\s+(photo|picture|pic|copy|copies)s?\b/gi,
      /\b(photo|picture|copy|scan)\s+of\s+(your|ur)\s+(valid\s+)?ids?\b/gi,
      /\bselfie\s+(with|holding)\s+(your\s+)?ids?\b/gi,
      /\b(scanned id|birth certificate|passport (copy|photo|picture))\b/gi,
    ],
    explanation:
      'ID photos and selfies with IDs are used to open accounts or loans in your name. Share identity documents only with a verified employer, usually after an offer.',
  },
  {
    id: 'upfront_fees',
    label: 'Upfront payment requested',
    patterns: [
      /\b(registration|processing|training|reservation|membership|placement|medical|application|starter kit|activation|uniform)\s+fees?\b/gi,
      /\b(pay|send|deposit|magbayad|transfer)\b[^.\n]{0,40}(₱|\bphp\b|\bp\s?\d|gcash|maya)/gi,
    ],
    negation: /\b(no|free|without|zero|never)\b[^.\n]{0,25}\b(fees?|charges?|payment)\b|\bfree of charge\b|\bwe do not (charge|collect)\b/i,
    explanation:
      'Asking applicants to pay before they are hired shifts the risk to you. Verify the legitimacy and legal basis of any fee independently before paying anything.',
  },
];

/** Verbs that clearly ask the applicant to hand data over. */
const STRONG_REQUEST =
  /\b(send|submit|provide|upload|attach|include|give|share|forward|reply with|email (us|me)|message (us|me)|prepare|bring|need (your|ur)|kailangan|padala)\b/i;
/** Weaker cues that count only when the sentence is not about benefits. */
const WEAK_REQUEST = /\b(pay|deposit|register|fill (up|out)|requirements?|required|must|pm|dm)\b/i;

/** For bullet lines ("- Your SSS number"), include the lead-in line ("Please send the following:"). */
function withLeadIn(text: string, index: number, sentence: string): string {
  const lineStart = text.lastIndexOf('\n', index) + 1;
  const line = text.slice(lineStart, text.indexOf('\n', index) === -1 ? text.length : text.indexOf('\n', index));
  if (!/^\s*([-•*–]|\d+[.)])\s*/.test(line)) return sentence;
  let cursor = lineStart - 1;
  while (cursor > 0) {
    const prevStart = text.lastIndexOf('\n', cursor - 1) + 1;
    const prev = text.slice(prevStart, cursor);
    if (prev.trim() && !/^\s*([-•*–]|\d+[.)])\s*/.test(prev)) return `${prev} ${sentence}`;
    cursor = prevStart - 1;
  }
  return sentence;
}

const BENEFIT_CONTEXT =
  /\b(benefits?|contributions?|mandated|mandatory benefits|deductions?|remittance|compliant|employer share|we (provide|offer)|covered by|enrollment after hiring)\b/i;

function sentenceAround(text: string, index: number, length: number): string {
  const startCut = Math.max(text.lastIndexOf('.', index), text.lastIndexOf('\n', index), text.lastIndexOf('!', index), text.lastIndexOf('?', index));
  const start = Math.max(0, startCut + 1, index - 120);
  const endCandidates = ['.', '\n', '!', '?']
    .map((c) => text.indexOf(c, index + length))
    .filter((i) => i >= 0);
  const end = Math.min(text.length, endCandidates.length ? Math.min(...endCandidates) : text.length, index + length + 120);
  return text.slice(start, end);
}

function severityFor(weight: number): Severity {
  if (weight >= 30) return 'High';
  if (weight >= 20) return 'Medium';
  return 'Low';
}

interface Match {
  kind: FindingKind;
  points: number;
  evidence: string;
  term: string;
}

export function evaluatePrivacy(
  posting: JobPosting,
  weights: Record<PrivacyRuleId, number>,
  tiers: TierBoundaries,
): DimensionResult {
  const text = standardizeTaglish(posting.normalizedText);
  const findings: Finding[] = [];

  for (const rule of PRIVACY_RULES) {
    const weight = weights[rule.id];
    const matches: Match[] = [];
    for (const pattern of rule.patterns) {
      pattern.lastIndex = 0;
      for (const m of text.matchAll(pattern)) {
        const idx = m.index ?? 0;
        const sentence = withLeadIn(text, idx, sentenceAround(text, idx, m[0].length));
        const term = m[0].trim();
        let kind: FindingKind;
        if (rule.negation && rule.negation.test(sentence)) kind = 'context';
        else if (rule.alwaysSensitive && rule.alwaysSensitive.test(term)) kind = 'triggered';
        else if (STRONG_REQUEST.test(sentence)) kind = 'triggered';
        else if (BENEFIT_CONTEXT.test(sentence)) kind = 'context';
        else if (WEAK_REQUEST.test(sentence)) kind = 'triggered';
        else kind = 'possible';
        const points = kind === 'triggered' ? weight : kind === 'possible' ? Math.round(weight * 0.5) : 0;
        matches.push({ kind, points, evidence: excerpt(text, idx, m[0].length), term });
      }
    }
    if (matches.length === 0) continue;

    // One finding per rule: keep the strongest match, list every identifier seen.
    matches.sort((a, b) => b.points - a.points);
    const best = matches[0];
    const terms = Array.from(new Set(matches.filter((m) => m.kind !== 'context').map((m) => m.term.toUpperCase().replace(/\s+/g, ' '))));
    const contextOnly = best.kind === 'context';

    findings.push({
      id: `privacy-${rule.id}`,
      ruleId: rule.id,
      label: contextOnly ? `${rule.label.split(' requested')[0]} mentioned (not counted)` : best.kind === 'possible' ? `Possible: ${rule.label.toLowerCase()}` : rule.label,
      kind: best.kind,
      severity: contextOnly ? 'Low' : severityFor(best.kind === 'possible' ? best.points : weight),
      points: best.points,
      evidence: best.evidence,
      explanation: contextOnly
        ? 'Mentioned in a context that looks like a benefit or a “no fee” statement, not a request, so it was not added to the score.'
        : best.kind === 'possible'
          ? `${rule.explanation} The text mentions ${terms.join(', ') || 'this item'} but does not clearly ask for it, so half the rule weight was applied.`
          : `${rule.explanation}${terms.length ? ` Detected: ${terms.join(', ')}.` : ''}`,
      citation: contextOnly
        ? undefined
        : 'Related principle: RA 10173 (Data Privacy Act of 2012) expects personal data collection to be proportionate to a declared, legitimate purpose. This flag is a screening indicator, not a legal finding.',
    });
  }

  const score = Math.round(clamp(findings.reduce((s, f) => s + f.points, 0)));
  const counted = findings.filter((f) => f.points > 0);

  const suggestedActions: string[] = [];
  if (counted.some((f) => f.ruleId === 'gov_ids' || f.ruleId === 'id_documents'))
    suggestedActions.push('Do not send ID numbers, ID photos or documents until the employer is verified and an offer exists.');
  if (counted.some((f) => f.ruleId === 'bank_ewallet'))
    suggestedActions.push('Never share bank, GCash or Maya details, card numbers or OTPs with a recruiter.');
  if (counted.some((f) => f.ruleId === 'upfront_fees'))
    suggestedActions.push('Do not pay any fee without independently verifying the employer or agency and the legal basis for the fee.');
  if (suggestedActions.length === 0) suggestedActions.push('Share personal data only after verifying the employer, and only what the stage of hiring needs.');

  return {
    dimension: 'privacy',
    name: 'Privacy Risk',
    score,
    tier: tierOf(score, tiers),
    summary:
      counted.length === 0
        ? 'Clearance: no premature requests for personal or financial data were detected.'
        : `${counted.length} privacy rule${counted.length === 1 ? '' : 's'} triggered, adding ${counted.reduce((s, f) => s + f.points, 0)} severity points (capped at 100).`,
    findings,
    suggestedActions,
    methodology:
      'Rule-based scan for premature requests for government ID numbers, bank or e-wallet details, ID photos or documents, and upfront fees. Each triggered rule adds its severity weight (half weight when the request is unclear, zero when the context is a benefit or “no fee” statement); the total is capped at 100.',
  };
}
