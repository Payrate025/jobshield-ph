import type { DimensionResult, Finding, JobPosting, TierBoundaries } from '../types';
import { clamp, excerpt } from '../utils/format';
import { tierOf } from './config';
import { emailDomain, extractSalaries } from './extract';

/**
 * ConsistencyEvaluator — cross-checks posting attributes.
 * Every finding here is an ANOMALY worth checking, never a confirmed fraud:
 * real companies sometimes use agency domains, free email or chat apps.
 */

export const FREE_MAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'yahoo.com.ph',
  'ymail.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
  'gmx.com',
];

const CHANNELS: { name: string; pattern: RegExp }[] = [
  { name: 'Telegram', pattern: /\b(telegram|t\.me\/\S+)/i },
  { name: 'WhatsApp', pattern: /\b(whats\s?app|wa\.me\/\S+)/i },
  { name: 'Viber', pattern: /\bviber\b/i },
  { name: 'Signal', pattern: /\bsignal app\b/i },
  { name: 'WeChat', pattern: /\bwechat\b/i },
];

const COMPANY_STOPWORDS = new Set([
  'inc', 'corp', 'corporation', 'co', 'company', 'ltd', 'llc', 'opc', 'the', 'of', 'and', 'philippines', 'ph', 'phils',
  'group', 'services', 'service', 'solutions', 'enterprise', 'enterprises', 'international', 'global', 'technologies', 'tech',
]);

/** Entry-level cues used by the salary check. */
const ENTRY_LEVEL = /\b(no experience|fresh grad(uate)?s?|students?|ojt|intern(ship)?|part[- ]time|undergrad(uate)?s?|high school)\b/i;

/** Prototype thresholds — illustrative values for the demo, to be replaced with real market data. */
export const SALARY_THRESHOLDS = { entryLevelMonthly: 50000, anyRoleMonthly: 150000, noPeriodAmount: 100000 };

function companyTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s&]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !COMPANY_STOPWORDS.has(t));
}

function domainLabels(domain: string): string[] {
  const parts = domain.toLowerCase().split('.');
  // Drop common TLD / second-level parts.
  return parts.filter((p) => !['com', 'ph', 'net', 'org', 'gov', 'edu', 'co', 'io', 'biz', 'info', 'example', 'mail', 'careers', 'hr', 'www'].includes(p));
}

export function domainMatchesCompany(company: string, domain: string): boolean {
  const tokens = companyTokens(company);
  const labels = domainLabels(domain);
  if (tokens.length === 0 || labels.length === 0) return false;
  const joined = labels.join('');
  if (tokens.some((t) => joined.includes(t))) return true;
  if (labels.some((l) => l.length >= 3 && tokens.join('').includes(l))) return true;
  const initials = company
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !COMPANY_STOPWORDS.has(w.toLowerCase().replace(/[^a-z]/g, '')))
    .map((w) => w[0].toLowerCase())
    .join('');
  return initials.length >= 2 && labels.some((l) => l.startsWith(initials));
}

export function evaluateConsistency(posting: JobPosting, tiers: TierBoundaries): DimensionResult {
  const text = posting.normalizedText;
  const findings: Finding[] = [];
  const domain = emailDomain(posting.contactEmail);
  const isFreeMail = !!domain && FREE_MAIL_DOMAINS.includes(domain);
  const fromForm = posting.inputMode === 'form';

  // 1. Free email provider
  if (domain && isFreeMail) {
    findings.push({
      id: 'cons-free-mail',
      ruleId: 'free_mail',
      label: 'Free email provider used for recruitment',
      kind: 'anomaly',
      severity: 'Medium',
      points: 20,
      evidence: posting.contactEmail ?? undefined,
      explanation: `The contact address uses ${domain}, a free provider. Many small businesses do this, so it is not proof of a scam, but it means the address is not tied to a verifiable company domain.`,
    });
  }

  // 2. Company name vs email domain
  if (posting.companyName && domain && !isFreeMail) {
    if (domainMatchesCompany(posting.companyName, domain)) {
      findings.push({
        id: 'cons-domain-ok',
        ruleId: 'domain_consistent',
        label: 'Email domain appears consistent with the company name',
        kind: 'reassuring',
        severity: 'Low',
        points: 0,
        evidence: `${posting.companyName} ↔ @${domain}`,
        explanation: 'The domain resembles the company name. This is a surface check only; confirm the domain on the company’s official website.',
      });
    } else {
      findings.push({
        id: 'cons-domain-mismatch',
        ruleId: 'domain_mismatch',
        label: 'Possible company / email-domain mismatch',
        kind: 'anomaly',
        severity: 'Medium',
        points: 25,
        evidence: `${posting.companyName} ↔ @${domain}`,
        explanation:
          'The email domain does not resemble the stated company name. This is a possible mismatch, not a confirmed one: recruiters, parent companies or agencies may use other domains. Check the official domain independently.',
      });
    }
  } else if (posting.companyName && isFreeMail) {
    findings.push({
      id: 'cons-company-personal-mail',
      ruleId: 'company_personal_mail',
      label: 'Named company, but no company email domain',
      kind: 'anomaly',
      severity: 'Low',
      points: 5,
      evidence: `${posting.companyName} ↔ @${domain}`,
      explanation: 'A named company recruiting through a personal mailbox cannot be cross-checked against an official domain.',
    });
  }

  // 3. Messaging-app recruitment
  const channels = CHANNELS.filter((c) => c.pattern.test(text));
  if (channels.length) {
    const exclusive = /\b(only|exclusively|strictly)\b[^.\n]{0,30}\b(telegram|whats\s?app|viber|signal|wechat)\b|\b(telegram|whats\s?app|viber)\s+only\b/i.test(text);
    const firstIdx = text.search(channels[0].pattern);
    const points = Math.min(30, channels.length * 12) + (exclusive ? 10 : 0);
    findings.push({
      id: 'cons-messaging',
      ruleId: 'messaging_channel',
      label: exclusive ? 'Recruitment only through messaging apps' : 'Messaging-app contact',
      kind: 'anomaly',
      severity: exclusive ? 'High' : 'Medium',
      points,
      evidence: excerpt(text, Math.max(0, firstIdx), 12),
      explanation: `Contact via ${channels.map((c) => c.name).join(', ')}. Chat apps are common in the Philippines and are not proof of a scam, but they move the conversation away from verifiable company channels${exclusive ? ', and this posting asks for chat-app contact only' : ''}.`,
    });
  }

  // 4. Missing company information
  if (!posting.companyName) {
    findings.push({
      id: 'cons-missing-company',
      ruleId: 'missing_company',
      label: fromForm ? 'Company name left blank' : 'Company name not identified in the text',
      kind: 'missing',
      severity: 'Medium',
      points: 15,
      explanation: fromForm
        ? 'The Company Name field is “Not Specified”. Without a company name, the employer cannot be verified.'
        : 'No company name could be identified in the pasted text. If the posting really omits it, ask the recruiter for the full company name and address.',
    });
  }
  if (!posting.contactEmail) {
    const hasOtherContact = channels.length > 0 || /\b(0?9\d{2}[\s-]?\d{3}[\s-]?\d{4}|\+63\s?9\d{2})/.test(text);
    findings.push({
      id: 'cons-missing-email',
      ruleId: 'missing_email',
      label: fromForm ? 'Contact email left blank' : 'No contact email found',
      kind: 'missing',
      severity: 'Low',
      points: hasOtherContact ? 5 : 10,
      explanation: hasOtherContact
        ? 'Only a phone number or chat-app contact was found, which is harder to tie to a company.'
        : 'No email address was found, so the company/domain check could not be performed.',
    });
  }
  if (fromForm && posting.missingFields.includes('Salary Offered')) {
    findings.push({
      id: 'cons-missing-salary',
      ruleId: 'missing_salary',
      label: 'Salary left blank',
      kind: 'missing',
      severity: 'Low',
      points: 0,
      explanation: 'Recorded as “Not Specified”. Missing pay details are common and are noted for completeness only.',
    });
  }

  // 5. Outlier compensation
  const salaries = extractSalaries(text);
  const entryLevel = ENTRY_LEVEL.test(text);
  const flagged = salaries.find(
    (s) =>
      s.monthlyEquivalent !== null &&
      (s.monthlyEquivalent >= SALARY_THRESHOLDS.anyRoleMonthly ||
        (entryLevel && s.monthlyEquivalent >= SALARY_THRESHOLDS.entryLevelMonthly)),
  );
  if (flagged) {
    findings.push({
      id: 'cons-salary-outlier',
      ruleId: 'salary_outlier',
      label: 'Potentially unrealistic pay',
      kind: 'anomaly',
      severity: 'Medium',
      points: 25,
      evidence: excerpt(text, flagged.index, flagged.text.length),
      explanation: `${flagged.text} per ${flagged.period} is roughly ₱${flagged.monthlyEquivalent!.toLocaleString('en-PH')} a month${entryLevel ? ' for a role described as entry-level, student or part-time' : ''}. This exceeds the prototype’s threshold; verify the pay in a written offer.`,
    });
  } else {
    const big = salaries.find((s) => s.period === 'unknown' && s.amount >= SALARY_THRESHOLDS.noPeriodAmount);
    if (big) {
      findings.push({
        id: 'cons-salary-unclear',
        ruleId: 'salary_unclear',
        label: 'Large amount with no pay period',
        kind: 'possible',
        severity: 'Low',
        points: 10,
        evidence: excerpt(text, big.index, big.text.length),
        explanation: 'A large peso amount is mentioned without saying whether it is per month, per project or a bonus. Ask what it actually covers.',
      });
    }
  }

  const score = Math.round(clamp(findings.reduce((s, f) => s + Math.max(0, f.points), 0)));
  const anomalies = findings.filter((f) => f.points > 0);
  const suggestedActions: string[] = [];
  if (findings.some((f) => ['free_mail', 'domain_mismatch', 'company_personal_mail'].includes(f.ruleId)))
    suggestedActions.push('Find the company’s official domain yourself and ask for contact from an official company email.');
  if (findings.some((f) => f.ruleId === 'messaging_channel'))
    suggestedActions.push('Ask to continue through official company channels instead of chat apps.');
  if (findings.some((f) => f.ruleId.startsWith('missing_company')))
    suggestedActions.push('Ask for the full company name, address and contact person before applying.');
  if (findings.some((f) => f.ruleId.startsWith('salary')))
    suggestedActions.push('Confirm the pay, period and conditions in a written offer.');
  if (suggestedActions.length === 0) suggestedActions.push('Still confirm the company and domain through its official website.');

  return {
    dimension: 'consistency',
    name: 'Consistency Risk',
    score,
    tier: tierOf(score, tiers),
    summary:
      anomalies.length === 0
        ? 'No consistency anomalies detected in the available details.'
        : `${anomalies.length} anomal${anomalies.length === 1 ? 'y' : 'ies'} worth checking. These are things to verify, not confirmed problems.`,
    findings,
    suggestedActions,
    methodology: fromForm
      ? 'Rule checks on the structured fields you entered: free-mail provider, company vs email domain, messaging apps, missing details, and outlier pay (prototype thresholds). Points are summed and capped at 100.'
      : 'Rule checks on details extracted from the pasted text where they could reasonably be identified: free-mail provider, company vs email domain, messaging apps, missing details, and outlier pay (prototype thresholds). Points are summed and capped at 100.',
  };
}
