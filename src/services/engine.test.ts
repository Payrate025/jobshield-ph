import { describe, expect, it } from 'vitest';
import { SAMPLE_POSTINGS } from '../data/samplePostings';
import type { AssessmentConfig, DimensionResult, PostingFormFields } from '../types';
import { evaluatePosting } from './assessmentEngine';
import { cloneDefaultConfig, tierOf, validateConfig } from './config';
import { domainMatchesCompany } from './consistencyEvaluator';
import { calculateOverallRating } from './overallRisk';
import { postingFromForm, postingFromText } from './preprocess';
import { validateForm, validateRawText } from './validation';
import { cleanOcrText } from './ocr';

const config: AssessmentConfig = cloneDefaultConfig();

function run(sampleId: string) {
  const s = SAMPLE_POSTINGS.find((p) => p.id === sampleId)!;
  const posting = s.mode === 'paste' ? postingFromText(s.text!) : postingFromForm(s.fields!);
  return evaluatePosting(posting, config);
}

const dim = (score: number, name = 'X'): DimensionResult => ({
  dimension: 'fraud',
  name,
  score,
  tier: tierOf(score),
  summary: '',
  findings: [],
  suggestedActions: [],
  methodology: '',
});

describe('validation', () => {
  it('rejects input shorter than 50 characters', () => {
    expect(validateRawText('Hiring now, message me').ok).toBe(false);
    expect(validateRawText('').error).toMatch(/empty/i);
  });
  it('accepts 50+ characters', () => {
    expect(validateRawText('x'.repeat(50)).ok).toBe(true);
  });
  it('flags malformed emails in the form', () => {
    const fields: PostingFormFields = {
      jobTitle: 'Clerk',
      companyName: 'Acme',
      contactEmail: 'not-an-email@',
      salaryOffered: '',
      jobDescription: 'A long enough description of the job for validation purposes here.',
    };
    expect(validateForm(fields).errors.contactEmail).toBeTruthy();
  });
});

describe('tiers', () => {
  it('uses 0–33 / 34–66 / 67–100', () => {
    expect(tierOf(33)).toBe('Low');
    expect(tierOf(34)).toBe('Moderate');
    expect(tierOf(66)).toBe('Moderate');
    expect(tierOf(67)).toBe('High');
  });
});

describe('overall escalation', () => {
  it('base = max and escalates when two dimensions are Moderate+', () => {
    const o = calculateOverallRating(dim(40), dim(50), dim(10), config.tiers);
    expect(o.baseScore).toBe(50);
    expect(o.baseTier).toBe('Moderate');
    expect(o.finalTier).toBe('High');
    expect(o.escalated).toBe(true);
  });
  it('does not escalate with only one elevated dimension', () => {
    const o = calculateOverallRating(dim(60), dim(10), dim(0), config.tiers);
    expect(o.finalTier).toBe('Moderate');
  });
  it('never goes past High', () => {
    const o = calculateOverallRating(dim(90), dim(70), dim(10), config.tiers);
    expect(o.finalTier).toBe('High');
    expect(o.escalated).toBe(false);
  });
});

describe('privacy context', () => {
  it('does not count SSS/PhilHealth mentioned as benefits', () => {
    const r = run('legit');
    expect(r.privacy.score).toBe(0);
  });
  it('flags ID numbers and e-wallet requests', () => {
    const r = run('id-ewallet');
    expect(r.privacy.findings.map((f) => f.ruleId)).toEqual(expect.arrayContaining(['gov_ids', 'bank_ewallet']));
  });
  it('respects custom weights', () => {
    const custom = cloneDefaultConfig();
    custom.privacyWeights.gov_ids = 0;
    const s = SAMPLE_POSTINGS.find((p) => p.id === 'id-ewallet')!;
    const r = evaluatePosting(postingFromForm(s.fields!), custom);
    expect(r.privacy.findings.find((f) => f.ruleId === 'gov_ids')!.points).toBe(0);
  });
});

describe('consistency', () => {
  it('matches company names to domains', () => {
    expect(domainMatchesCompany('Kalinaw Tech Solutions Inc.', 'kalinawtech.example.ph')).toBe(true);
    expect(domainMatchesCompany('Bayanihan Logistics Corporation', 'quickjobs-hub.example')).toBe(false);
  });
});

describe('admin validation', () => {
  it('rejects out-of-range weights and inverted tiers', () => {
    const c = cloneDefaultConfig();
    c.privacyWeights.bank_ewallet = -5;
    c.tiers = { lowMax: 60, moderateMax: 40 };
    const v = validateConfig(c);
    expect(v.ok).toBe(false);
    expect(v.errors.bank_ewallet).toBeTruthy();
    expect(v.errors.moderateMax).toBeTruthy();
  });
});

describe('sample postings produce different outcomes', () => {
  it('prints a summary', () => {
    for (const s of SAMPLE_POSTINGS) {
      const r = run(s.id);
      // eslint-disable-next-line no-console
      console.log(
        s.id.padEnd(18),
        `F ${r.fraud.score} ${r.fraud.tier}`.padEnd(16),
        `P ${r.privacy.score} ${r.privacy.tier}`.padEnd(16),
        `C ${r.consistency.score} ${r.consistency.tier}`.padEnd(16),
        `base ${r.overall.baseScore} ${r.overall.baseTier} -> ${r.overall.finalTier}`,
        r.checklist.length,
      );
    }
    expect(run('legit').overall.finalTier).toBe('Low');
    expect(run('fee-scam').overall.finalTier).toBe('High');
    expect(run('id-ewallet').overall.escalated).toBe(true);
    expect(run('mismatch-telegram').overall.finalTier).toBe('Moderate');
  });
});

describe('screenshot input (OCR text)', () => {
  it('cleans OCR output: trims lines, drops symbol-only lines, keeps paragraphs', () => {
    const raw = '  HIRING!   Data Encoder \n|||\n\n\n\nSend 2 valid IDs  \n— \nEmail hr@x.example';
    expect(cleanOcrText(raw)).toBe('HIRING! Data Encoder\n\nSend 2 valid IDs\nEmail hr@x.example');
  });

  it('text read from a picture is assessed exactly like pasted text, marked as image input', () => {
    const s = SAMPLE_POSTINGS.find((p) => p.id === 'fee-scam')!;
    const fromImage = evaluatePosting(postingFromText(s.text!, 'image'), config);
    const fromPaste = evaluatePosting(postingFromText(s.text!), config);
    expect(fromImage.inputMode).toBe('image');
    expect(fromImage.overall.finalTier).toBe(fromPaste.overall.finalTier);
    expect(fromImage.fraud.score).toBe(fromPaste.fraud.score);
  });
});
