// Best-effort extraction of posting attributes from pasted text.
// Returns null whenever the value cannot be identified with reasonable confidence.

const EMAIL_GLOBAL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export function extractEmails(text: string): string[] {
  return Array.from(new Set((text.match(EMAIL_GLOBAL) ?? []).map((e) => e.toLowerCase())));
}

export function emailDomain(email: string | null): string | null {
  if (!email) return null;
  const at = email.lastIndexOf('@');
  return at >= 0 ? email.slice(at + 1).toLowerCase() : null;
}

const COMPANY_SUFFIX = /\b([A-Z][A-Za-z0-9&'.-]*(?:\s+[A-Z][A-Za-z0-9&'.-]*){0,5}\s+(?:Inc\.?|Corp\.?|Corporation|Co\.|Company|Ltd\.?|LLC|OPC|Enterprises?|Solutions|Services|Group|Technologies|Tech))\b/;

export function extractCompanyName(text: string, _email: string | null): string | null {
  const labelled = text.match(/\b(?:company(?:\s+name)?|employer|agency|organization)\s*[:\-]\s*([^\n,;|]{2,60})/i);
  if (labelled) {
    const v = labelled[1].trim().replace(/[.\s]+$/, '');
    if (v && !/^(n\/?a|none|not specified|confidential)$/i.test(v)) return v;
  }
  const suffix = text.match(COMPANY_SUFFIX);
  if (suffix) return suffix[1].trim();
  const hiring = text.match(/\b([A-Z][A-Za-z0-9&'.-]*(?:\s+[A-Z][A-Za-z0-9&'.-]*){0,3})\s+is\s+(?:now\s+)?hiring\b/);
  if (hiring && !/^(we|our|now|urgent|company)$/i.test(hiring[1])) return hiring[1].trim();
  return null;
}

export function extractTitle(text: string): string | null {
  const labelled = text.match(/\b(?:job\s+title|position|role)\s*[:\-]\s*([^\n|]{2,60})/i);
  if (labelled) return labelled[1].trim();
  const hiring = text.match(/\b(?:hiring|looking for)\s*(?:an?\s+)?[:\-]?\s*([A-Za-z][A-Za-z /&-]{2,40}?)(?:[.!\n,]|\s+(?:to|who|with|for)\b)/i);
  return hiring ? hiring[1].trim() : null;
}

const MONEY_RE = /(?:₱|php|p)\s?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+(?:\.[0-9]+)?)\s?(k)?\b|\b([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\s?(k)?\s?(?:pesos|php)\b/gi;

export interface SalaryMention {
  text: string;
  amount: number;
  period: 'hour' | 'day' | 'week' | 'month' | 'unknown';
  monthlyEquivalent: number | null;
  index: number;
}

function periodNear(text: string, index: number, length: number): SalaryMention['period'] {
  const after = text.slice(index + length, index + length + 30).toLowerCase();
  const before = text.slice(Math.max(0, index - 20), index).toLowerCase();
  const near = `${before} ${after}`;
  if (/(per|\/|an|a|kada)\s*(hour|hr)|hourly/.test(near)) return 'hour';
  if (/(per|\/|a|kada)\s*(day|araw)|daily|a day|kada araw/.test(near)) return 'day';
  if (/(per|\/|a|kada)\s*(week|linggo)|weekly/.test(near)) return 'week';
  if (/(per|\/|a|kada)\s*(month|mo\b|buwan)|monthly|a month/.test(near)) return 'month';
  return 'unknown';
}

const TO_MONTHLY = { hour: 8 * 22, day: 22, week: 4.33, month: 1 } as const;

export function extractSalaries(text: string): SalaryMention[] {
  const out: SalaryMention[] = [];
  for (const m of text.matchAll(MONEY_RE)) {
    const digits = (m[1] ?? m[3] ?? '').replace(/,/g, '');
    let amount = Number(digits);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (m[2] || m[4]) amount *= 1000;
    if (amount < 100) continue; // ignore stray small numbers like "P2"
    const idx = m.index ?? 0;
    const period = periodNear(text, idx, m[0].length);
    out.push({
      text: m[0].trim(),
      amount,
      period,
      monthlyEquivalent: period === 'unknown' ? null : Math.round(amount * TO_MONTHLY[period]),
      index: idx,
    });
  }
  return out;
}

export function extractSalaryText(text: string): string | null {
  const labelled = text.match(/\b(?:salary|compensation|pay|rate|sahod|sweldo)\s*[:\-]\s*([^\n|]{2,50})/i);
  if (labelled) return labelled[1].trim();
  const first = extractSalaries(text)[0];
  return first ? first.text : null;
}
