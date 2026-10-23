import type { ChecklistItem, DimensionResult, OverallRating } from '../types';

/**
 * SafetyAdvisor.generateChecklist — builds a checklist from the findings that
 * actually fired, so different postings get different guidance (FR-15).
 */
export function generateChecklist(
  fraud: DimensionResult,
  privacy: DimensionResult,
  consistency: DimensionResult,
  overall: OverallRating,
): ChecklistItem[] {
  const fired = new Set(
    [...fraud.findings, ...privacy.findings, ...consistency.findings].filter((f) => f.points > 0).map((f) => f.ruleId),
  );
  const items: ChecklistItem[] = [];
  const add = (id: string, text: string, reason: string, priority: ChecklistItem['priority']) =>
    items.push({ id, text, reason, priority });

  add(
    'verify-company',
    'Verify the company through official channels you find yourself (its official website, SEC/DTI registration, verified pages), not the links or numbers in the posting.',
    'Applies to every posting.',
    overall.finalTier === 'Low' ? 'recommended' : 'essential',
  );

  if (fired.has('upfront_fees') || fired.has('fee_request') || fired.has('pay_to_start'))
    add(
      'no-fees',
      'Do not pay registration, processing, training or similar fees without independently verifying the employer or agency and the legal basis for the fee.',
      'A fee or payment request was detected.',
      'essential',
    );
  if (fired.has('gov_ids') || fired.has('id_documents'))
    add(
      'protect-ids',
      'Do not send government ID numbers (SSS, TIN, PhilHealth, Pag-IBIG, UMID), ID photos or documents to an unverified contact.',
      'A request for ID numbers or identity documents was detected.',
      'essential',
    );
  if (fired.has('bank_ewallet'))
    add(
      'protect-money',
      'Never share bank, GCash or Maya details, card numbers or one-time PINs (OTPs) with a recruiter.',
      'A request for financial or e-wallet details was detected.',
      'essential',
    );
  if (fired.has('free_mail') || fired.has('domain_mismatch') || fired.has('company_personal_mail'))
    add(
      'check-domain',
      'Check whether the recruiter’s email domain matches the organization’s official domain, and ask to be contacted from an official company address.',
      'The contact email is a free provider or does not resemble the company name.',
      'essential',
    );
  if (fired.has('messaging_channel'))
    add(
      'official-channels',
      'Ask to continue through official company channels instead of Telegram, WhatsApp or Viber, and be wary if the recruiter refuses.',
      'Recruitment through a messaging app was detected.',
      'recommended',
    );
  if (fired.has('missing_company') || fired.has('missing_email'))
    add(
      'ask-details',
      'Ask for the full company name, office address and a named contact person before applying.',
      'Company or contact details are missing.',
      'recommended',
    );
  if (
    fired.has('salary_outlier') ||
    fired.has('salary_unclear') ||
    ['income_rate_promise', 'easy_money', 'guaranteed_income', 'earn_up_to', 'guaranteed_hiring', 'no_interview'].some((r) => fired.has(r))
  )
    add(
      'verify-offer',
      'Verify the salary and employment claims in a written offer before accepting or sending any documents.',
      'Unusual pay or guaranteed-income / guaranteed-hiring wording was detected.',
      'recommended',
    );
  if (['urgent_hiring', 'limited_slots', 'act_now'].some((r) => fired.has(r)))
    add(
      'slow-down',
      'Take your time: pressure to decide, pay or send documents quickly is a warning sign.',
      'Urgency or “limited slots” pressure was detected.',
      'recommended',
    );
  if (overall.finalTier === 'Low')
    add(
      'low-not-safe',
      'A Low rating does not guarantee the posting is legitimate. Still verify before sending personal documents.',
      'Overall rating is Low.',
      'recommended',
    );
  add(
    'career-office',
    'If you are unsure, consult your university career office (for LPU students, the Career Services and Placement Office) before applying.',
    'Applies to every posting.',
    overall.finalTier === 'High' ? 'essential' : 'recommended',
  );
  return items;
}
