import type { PostingFormFields } from '../types';

/**
 * FICTIONAL demonstration data. Company names, emails and links are invented
 * (".example" domains are reserved for examples) and do not refer to real
 * organizations. Do not treat any result as an accusation against anyone.
 */
export interface SamplePosting {
  id: string;
  label: string;
  expectation: string;
  mode: 'paste' | 'form';
  text?: string;
  fields?: PostingFormFields;
}

export const SAMPLE_POSTINGS: SamplePosting[] = [
  {
    id: 'legit',
    label: 'Seemingly legitimate',
    expectation: 'Company email, clear duties, formal interview, no fees',
    mode: 'paste',
    text: `Kalinaw Tech Solutions Inc. is hiring a Junior QA Analyst (Fresh Graduates Welcome)

Responsibilities:
- Write and run test cases for our web applications
- Report and track defects with the development team

Qualifications:
- Graduate of BS Computer Science, IT or a related course
- Good written communication

Salary: ₱22,000 per month, plus HMO and SSS, PhilHealth and Pag-IBIG benefits.
Schedule: Monday to Friday, 8 AM–5 PM, Ortigas office.

Shortlisted applicants will be invited to an on-site interview at our office. No fees will be collected at any stage of hiring.
Send your resume to careers@kalinawtech.example.ph or apply through our careers page.`,
  },
  {
    id: 'fee-scam',
    label: 'Guaranteed income + upfront fee',
    expectation: 'Income promises, urgency, processing fee via GCash, free email',
    mode: 'paste',
    text: `URGENT HIRING!!! Work from home and earn ₱3,000 per day! No experience needed, guaranteed income for everyone.
Limited slots only — first come, first served. 100% hired, no interview!

To reserve your slot, pay the ₱499 processing fee via GCash to 0917 000 0000.
Send proof of payment to recruiter.onlinejobsph@gmail.com and start today.`,
  },
  {
    id: 'id-ewallet',
    label: 'Asks for government IDs + e-wallet',
    expectation: 'SSS / TIN / ID photo and GCash requested before hiring',
    mode: 'form',
    fields: {
      jobTitle: 'Online Data Encoder (Part-time, Students OK)',
      companyName: '',
      contactEmail: 'hr.dataencoderph@yahoo.com',
      salaryOffered: '₱15,000 per month',
      jobDescription:
        'Simple encoding work from home, 4 hours a day. To apply, send your SSS number and TIN together with your full name and address. We also need your GCash number for payroll setup. Reply to this email with the details to be included in the next batch.',
    },
  },
  {
    id: 'mismatch-telegram',
    label: 'Email mismatch + Telegram',
    expectation: 'Company name vs email domain mismatch, chat-app-only contact',
    mode: 'form',
    fields: {
      jobTitle: 'Warehouse Assistant',
      companyName: 'Bayanihan Logistics Corporation',
      contactEmail: 'hiring@quickjobs-hub.example',
      salaryOffered: '₱18,000 per month',
      jobDescription:
        'Bayanihan Logistics Corporation is looking for warehouse assistants for our Valenzuela site. Duties include receiving, sorting and packing goods. For faster processing, message our recruiter on Telegram only: t.me/bayanihan_recruit_ph. Interviews will be scheduled through the chat.',
    },
  },
];
