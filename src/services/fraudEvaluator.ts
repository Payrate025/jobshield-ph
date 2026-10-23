import type { DimensionResult, Finding, JobPosting, TermContribution, TierBoundaries } from '../types';
import { clamp, excerpt } from '../utils/format';
import { tierOf } from './config';
import { standardizeTaglish } from './preprocess';

/**
 * FraudRiskEvaluator — RULE-BASED DEMONSTRATION VERSION.
 *
 * The Phase 3 design specifies TF-IDF features + a weighted Logistic Regression
 * model with SHAP explanations. No trained model is bundled with this prototype,
 * so this evaluator uses a transparent phrase lexicon with fixed weights instead.
 * The "contribution" shown for each phrase is its rule weight, NOT a SHAP value.
 */

interface FraudRule {
  id: string;
  category: string;
  pattern: RegExp;
  weight: number; // positive raises risk, negative lowers it
  label: string;
  reason: string;
}

export const FRAUD_RULES: FraudRule[] = [
  // Unrealistic income promises
  {
    id: 'income_rate_promise',
    category: 'Income promise',
    pattern: /\b(earn|make|kumita|income of)\s+(up to\s+|as much as\s+)?(₱|php|p)?\s?\d[\d,]*(\.\d+)?\s?k?\s*(\+|or more)?\s*(per|a|\/|every|kada)?\s*(day|daily|week|weekly|hour|hr)\b/i,
    weight: 22,
    label: 'Specific daily/weekly earnings promise',
    reason: 'Scam posts often lead with a fixed amount you will “earn” per day or week instead of describing the job.',
  },
  {
    id: 'easy_money',
    category: 'Income promise',
    pattern: /\b(easy money|fast cash|quick money|instant (cash|income)|money fast)\b/i,
    weight: 20,
    label: '“Easy / fast money” wording',
    reason: 'Legitimate employers rarely describe work as easy or fast money.',
  },
  {
    id: 'guaranteed_income',
    category: 'Income promise',
    pattern: /\bguaranteed\s+(income|earnings|salary|pay|profit|commission)\b/i,
    weight: 22,
    label: 'Guaranteed income claim',
    reason: 'Income “guarantees” are a common lure; real offers state a salary in a contract.',
  },
  {
    id: 'earn_up_to',
    category: 'Income promise',
    pattern: /\b(earn|income|kumita)\s+(up to|as much as)\b|\bunlimited\s+(income|earnings)\b/i,
    weight: 12,
    label: '“Earn up to / unlimited income”',
    reason: 'Open-ended earning claims hide what the job actually pays.',
  },
  {
    id: 'no_experience',
    category: 'Income promise',
    pattern: /\bno (experience|skills?) (needed|required|necessary)\b/i,
    weight: 6,
    label: '“No experience needed”',
    reason: 'Common in genuine entry-level posts too, so it carries a small weight on its own.',
  },
  // Guaranteed employment
  {
    id: 'guaranteed_hiring',
    category: 'Guaranteed employment',
    pattern: /\b(guaranteed\s+(hiring|job|employment|placement|approval)|100%\s*(hired|approved|guaranteed)|sure hire|hired (immediately|agad|on the spot))\b/i,
    weight: 22,
    label: 'Guaranteed hiring',
    reason: 'No real employer can guarantee hiring before screening you.',
  },
  {
    id: 'no_interview',
    category: 'Guaranteed employment',
    pattern: /\b(no interview|without (an )?interview|skip the interview)\b/i,
    weight: 14,
    label: '“No interview” hiring',
    reason: 'Skipping interviews removes the employer’s own checks — a frequent scam pattern.',
  },
  // Urgent recruitment pressure
  {
    id: 'urgent_hiring',
    category: 'Urgency pressure',
    pattern: /\b(urgent(ly)?\s+hiring|urgent need|hiring urgently|hiring asap)\b/i,
    weight: 10,
    label: 'Urgent hiring',
    reason: 'Urgency is common in real ads too, but combined with other signals it pressures quick decisions.',
  },
  {
    id: 'limited_slots',
    category: 'Urgency pressure',
    pattern: /\b(limited (slots?|slot only|slots only)|slots? (are )?limited|few slots (left|remaining)|only \d+ slots?)\b/i,
    weight: 14,
    label: '“Limited slots” pressure',
    reason: 'Artificial scarcity pushes applicants to act before checking.',
  },
  {
    id: 'act_now',
    category: 'Urgency pressure',
    pattern: /\b(today only|apply (now|immediately|agad) before|first come,? first serve[d]?|don'?t miss (this|out)|act fast|hurry)\b/i,
    weight: 10,
    label: 'Act-now wording',
    reason: 'Deadline pressure discourages you from verifying the employer.',
  },
  // Requests for payment
  {
    id: 'fee_request',
    category: 'Payment request',
    pattern: /\b(registration|processing|training|reservation|membership|placement|medical|application|starter kit|activation|uniform)\s+fee\b/i,
    weight: 25,
    label: 'Fee required from the applicant',
    reason: 'Being asked to pay before starting work is one of the strongest recruitment-scam signals.',
  },
  {
    id: 'pay_to_start',
    category: 'Payment request',
    pattern: /\b(pay|send|deposit|magbayad|transfer)\b[^.\n]{0,40}(₱|\bphp\b|\bp\s?\d|gcash|maya|bank)/i,
    weight: 20,
    label: 'Asks the applicant to send money',
    reason: 'A recruiter asking you to send money is a red flag regardless of the reason given.',
  },
  // Other scam patterns
  {
    id: 'task_scam',
    category: 'Task / investment scheme',
    pattern: /\b(like and (subscribe|follow)|task[- ]based|simple online tasks?|click (ads|links) and earn|rate (products|hotels) (online|and earn)|boost orders?)\b/i,
    weight: 18,
    label: 'Online “task” scheme wording',
    reason: 'Paid “like/rate/click” tasks are a known scam format that later asks for deposits.',
  },
  {
    id: 'investment_recruit',
    category: 'Task / investment scheme',
    pattern: /\b(crypto(currency)?|investment required|invest (first|₱|php)|recruit (friends|members)|refer and earn|downline)\b/i,
    weight: 15,
    label: 'Investment or recruitment-of-others language',
    reason: 'Jobs that require investing money or recruiting others resemble pyramid or investment scams.',
  },
  {
    id: 'pm_for_details',
    category: 'Vague details',
    pattern: /\b((pm|dm|message)\s+(me|us)\s+for\s+(more\s+)?details|pm for details|dm for details|inbox (me|us))\b/i,
    weight: 8,
    label: 'Details only by private message',
    reason: 'Withholding job details until you message privately makes the offer hard to verify.',
  },
  // Reassuring signals (lower the score)
  {
    id: 'lists_qualifications',
    category: 'Job detail',
    pattern: /\b(qualifications|requirements)\s*:/i,
    weight: -6,
    label: 'Lists qualifications',
    reason: 'Clear qualification lists are typical of genuine postings.',
  },
  {
    id: 'lists_duties',
    category: 'Job detail',
    pattern: /\b(responsibilities|duties|key tasks)\s*:|\bduties include\b/i,
    weight: -6,
    label: 'Describes duties',
    reason: 'Describing the actual work is typical of genuine postings.',
  },
  {
    id: 'formal_interview',
    category: 'Job detail',
    pattern: /\b((on[- ]?site|face[- ]to[- ]face|in[- ]person|panel)\s+interview|interview at (our|the) office)\b/i,
    weight: -8,
    label: 'Formal interview step',
    reason: 'A proper interview process suggests normal screening.',
  },
  {
    id: 'official_channel',
    category: 'Job detail',
    pattern: /\b(official website|careers page|apply (through|via) (our|the) (website|careers|official))\b/i,
    weight: -6,
    label: 'Points to official channels',
    reason: 'Directing applicants to official channels is a good sign (still verify the link yourself).',
  },
  {
    id: 'no_fees_stated',
    category: 'Job detail',
    pattern: /\b(no (application |placement |processing )?(fees?|payment|charges?) (required|will be collected|collected)|free of charge|we do not (charge|collect))\b/i,
    weight: -8,
    label: 'States that no fees are collected',
    reason: 'Explicitly saying no fees are charged is a reassuring sign.',
  },
];

/** Map the summed rule weights to 0–100 with diminishing returns. */
export function fraudScoreFromRaw(raw: number): number {
  if (raw <= 0) return 0;
  return Math.round(clamp(100 * (1 - Math.exp(-raw / 45))));
}

export function evaluateFraud(posting: JobPosting, tiers: TierBoundaries): DimensionResult {
  const text = standardizeTaglish(posting.normalizedText);
  const findings: Finding[] = [];
  const terms: TermContribution[] = [];
  let positive = 0;
  let negative = 0;

  for (const rule of FRAUD_RULES) {
    const m = rule.pattern.exec(text);
    if (!m) continue;
    const matched = m[0].trim();
    if (rule.weight > 0) positive += rule.weight;
    else negative += -rule.weight;
    terms.push({
      term: matched,
      category: rule.category,
      weight: rule.weight,
      direction: rule.weight > 0 ? 'increase' : 'decrease',
      reason: rule.reason,
    });
    findings.push({
      id: `fraud-${rule.id}`,
      ruleId: rule.id,
      label: rule.label,
      kind: rule.weight > 0 ? 'triggered' : 'reassuring',
      severity: rule.weight >= 20 ? 'High' : rule.weight >= 12 ? 'Medium' : 'Low',
      points: rule.weight,
      evidence: excerpt(text, m.index, m[0].length),
      explanation: rule.reason,
    });
  }

  // Reassuring signals offset part of the risk, but cannot cancel strong red flags on their own.
  const raw = positive - Math.min(negative, positive * 0.5);
  const score = fraudScoreFromRaw(raw);
  const tier = tierOf(score, tiers);
  const redFlags = findings.filter((f) => f.points > 0);

  const categories = Array.from(new Set(terms.filter((t) => t.direction === 'increase').map((t) => t.category)));
  const summary =
    redFlags.length === 0
      ? 'No deceptive vocabulary patterns detected by the prototype rules.'
      : `${redFlags.length} suspicious wording pattern${redFlags.length === 1 ? '' : 's'} detected: ${categories.join(', ').toLowerCase()}.`;

  const suggestedActions: string[] = [];
  if (redFlags.some((f) => ['fee_request', 'pay_to_start', 'investment_recruit'].includes(f.ruleId)))
    suggestedActions.push('Do not send money to secure a job slot, training or “processing”.');
  if (redFlags.some((f) => f.ruleId.startsWith('income') || ['easy_money', 'guaranteed_income', 'earn_up_to'].includes(f.ruleId)))
    suggestedActions.push('Ask for the exact salary, schedule and duties in writing.');
  if (redFlags.some((f) => ['urgent_hiring', 'limited_slots', 'act_now'].includes(f.ruleId)))
    suggestedActions.push('Ignore deadline pressure; take time to verify the employer first.');
  if (redFlags.some((f) => ['guaranteed_hiring', 'no_interview'].includes(f.ruleId)))
    suggestedActions.push('Expect a normal screening and interview; be wary of “guaranteed” hiring.');
  if (suggestedActions.length === 0) suggestedActions.push('Still read the full posting carefully and verify the employer.');

  return {
    dimension: 'fraud',
    name: 'Fraud Risk',
    score,
    tier,
    summary,
    findings,
    suggestedActions,
    methodology:
      'Rule-based demonstration scoring: a fixed phrase lexicon with transparent weights, combined with diminishing returns into 0–100. The TF-IDF + weighted Logistic Regression model and SHAP explanations in our Phase 3 design are not integrated in this prototype, so the weights shown are rule weights, not SHAP values.',
    topTerms: terms.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
  };
}
