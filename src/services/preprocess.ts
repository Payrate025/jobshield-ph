import type { JobPosting, PostingFormFields } from '../types';
import { shortId } from '../utils/format';
import { extractCompanyName, extractEmails, extractSalaryText, extractTitle } from './extract';

/** TextPreprocessor (class diagram): stripHtml, normalizeWhitespace, tokenize, preprocess. */
export function stripHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

export function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Small Taglish standardization (UC-01 alternate flow 5a): maps common Filipino
 * recruitment words to English equivalents so the same rules apply.
 */
const TAGLISH_MAP: [RegExp, string][] = [
  [/\bkita\b/gi, 'earn'],
  [/\bsahod\b/gi, 'salary'],
  [/\bsweldo\b/gi, 'salary'],
  [/\bbayad\b/gi, 'payment'],
  [/\bmagbayad\b/gi, 'pay'],
  [/\bkailangan\b/gi, 'need'],
  [/\bmadali\b/gi, 'easy'],
  [/\bngayon\b/gi, 'now'],
  [/\bagad\b/gi, 'immediately'],
  [/\bwalang karanasan\b/gi, 'no experience'],
  [/\bpadala\b/gi, 'send'],
];

export function standardizeTaglish(input: string): string {
  return TAGLISH_MAP.reduce((acc, [re, rep]) => acc.replace(re, rep), input);
}

export function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9₱@.\-']+/i)
    .map((t) => t.replace(/^[.\-']+|[.\-']+$/g, ''))
    .filter((t) => t.length > 1);
}

export function preprocess(rawText: string): { normalizedText: string; cleanedTokens: string[] } {
  const normalizedText = normalizeWhitespace(stripHtml(rawText));
  const cleanedTokens = tokenize(standardizeTaglish(normalizedText));
  return { normalizedText, cleanedTokens };
}

/** UC-01: build a JobPosting from pasted text, extracting fields only when they can reasonably be identified. */
export function postingFromText(rawText: string, mode: 'paste' | 'image' = 'paste'): JobPosting {
  const { normalizedText, cleanedTokens } = preprocess(rawText);
  const emails = extractEmails(normalizedText);
  return {
    postingId: shortId('JP'),
    inputMode: mode,
    rawText,
    normalizedText,
    cleanedTokens,
    title: extractTitle(normalizedText),
    companyName: extractCompanyName(normalizedText, emails[0] ?? null),
    contactEmail: emails[0] ?? null,
    salaryOffered: extractSalaryText(normalizedText),
    missingFields: [],
  };
}

/** UC-02: consolidate structured fields into one JobPosting; blank optional fields become "Not Specified". */
export function postingFromForm(fields: PostingFormFields): JobPosting {
  const clean = (v: string) => normalizeWhitespace(stripHtml(v));
  const title = clean(fields.jobTitle);
  const company = clean(fields.companyName);
  const email = fields.contactEmail.trim();
  const salary = clean(fields.salaryOffered);
  const description = clean(fields.jobDescription);

  const missingFields: string[] = [];
  if (!title) missingFields.push('Job Title');
  if (!company) missingFields.push('Company Name');
  if (!email) missingFields.push('Contact Email');
  if (!salary) missingFields.push('Salary Offered');

  const rawText = [
    `Job Title: ${title || 'Not Specified'}`,
    `Company Name: ${company || 'Not Specified'}`,
    `Contact Email: ${email || 'Not Specified'}`,
    `Salary Offered: ${salary || 'Not Specified'}`,
    `Job Description: ${description}`,
  ].join('\n');
  const { normalizedText, cleanedTokens } = preprocess(rawText);

  return {
    postingId: shortId('JP'),
    inputMode: 'form',
    rawText,
    normalizedText,
    cleanedTokens,
    title: title || null,
    companyName: company || null,
    contactEmail: email || null,
    salaryOffered: salary || null,
    missingFields,
  };
}
