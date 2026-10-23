import type { PostingFormFields } from '../types';

/** UC-08 / FR-03: postings must be non-empty and at least 50 characters. */
export const MIN_CHARACTERS = 50;

export interface TextValidation {
  ok: boolean;
  error?: string;
  length: number;
}

export function validateRawText(text: string): TextValidation {
  const length = text.trim().length;
  if (length === 0) {
    return { ok: false, length, error: 'Input is empty. Please paste the job or internship posting text.' };
  }
  if (length < MIN_CHARACTERS) {
    return {
      ok: false,
      length,
      error: `Input too short. Please paste at least ${MIN_CHARACTERS} characters of job text (currently ${length}).`,
    };
  }
  return { ok: true, length };
}

// Practical RFC 5322-style check (same spirit as the "RFC email regex" in UC-02).
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export type FormErrors = Partial<Record<keyof PostingFormFields | 'combined', string>>;

export interface FormValidation {
  ok: boolean;
  errors: FormErrors;
  combinedLength: number;
}

/** UC-02: email must be well-formed if given; combined fields must reach 50 characters. */
export function validateForm(fields: PostingFormFields): FormValidation {
  const errors: FormErrors = {};
  const email = fields.contactEmail.trim();
  if (email && !isValidEmail(email)) errors.contactEmail = 'Invalid email address syntax.';
  if (!fields.jobDescription.trim()) errors.jobDescription = 'Please add the job description from the posting.';
  const combinedLength = Object.values(fields)
    .map((v) => v.trim())
    .filter(Boolean)
    .join(' ').length;
  if (combinedLength < MIN_CHARACTERS) {
    errors.combined = `Not enough detail yet: the combined fields need at least ${MIN_CHARACTERS} characters (currently ${combinedLength}).`;
  }
  return { ok: Object.keys(errors).length === 0, errors, combinedLength };
}
