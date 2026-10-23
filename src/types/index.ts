// Core data structures for JobShield PH.
// Names follow the Phase 3 class diagram (JobPosting, DimensionResult, AssessmentReport, Rule, RiskLevel).

export type RiskTier = 'Low' | 'Moderate' | 'High';

export type DimensionKey = 'fraud' | 'privacy' | 'consistency';

/** 'image' = text read from a screenshot or photo (OCR), then checked like pasted text. */
export type InputMode = 'paste' | 'form' | 'image';

/** Structured fields from the "Structured Form Entry" tab (UC-02). */
export interface PostingFormFields {
  jobTitle: string;
  companyName: string;
  contactEmail: string;
  salaryOffered: string;
  jobDescription: string;
}

/**
 * The posting being assessed. Lives only in memory for the current session
 * (stateless design, NFR-05 / NFR-07). Never written to storage or logs.
 */
export interface JobPosting {
  postingId: string;
  inputMode: InputMode;
  rawText: string;
  normalizedText: string;
  cleanedTokens: string[];
  title: string | null;
  companyName: string | null;
  contactEmail: string | null;
  salaryOffered: string | null;
  /** Fields the user left blank in the structured form (defaulted to "Not Specified"). */
  missingFields: string[];
}

export type Severity = 'Low' | 'Medium' | 'High';

/** How sure the rule is about a finding. */
export type FindingKind =
  | 'triggered' // rule fired on clear evidence in the text
  | 'possible' // indicator present but context is unclear
  | 'anomaly' // something worth checking — not proof of a problem
  | 'missing' // information we expected but could not find
  | 'context' // detected but discounted because the context looks benign
  | 'reassuring'; // lowers the score

export interface Finding {
  id: string;
  ruleId: string;
  label: string;
  kind: FindingKind;
  severity: Severity;
  /** Points this finding added to (or, if negative, removed from) the dimension score. */
  points: number;
  /** Short excerpt that triggered the rule (only kept for the current session). */
  evidence?: string;
  explanation: string;
  citation?: string;
}

/** A phrase that pushed the fraud score up or down, with the rule weight used. */
export interface TermContribution {
  term: string;
  category: string;
  weight: number;
  direction: 'increase' | 'decrease';
  reason: string;
}

export interface DimensionResult {
  dimension: DimensionKey;
  name: string;
  score: number; // 0–100
  tier: RiskTier;
  summary: string;
  findings: Finding[];
  suggestedActions: string[];
  methodology: string;
  topTerms?: TermContribution[];
}

export interface OverallRating {
  baseScore: number;
  baseTier: RiskTier;
  baseFrom: DimensionKey[];
  elevatedCount: number;
  escalated: boolean;
  escalationNote: string;
  finalTier: RiskTier;
}

export interface ChecklistItem {
  id: string;
  text: string;
  reason: string;
  priority: 'essential' | 'recommended';
}

export interface AssessmentReport {
  reportId: string;
  timestamp: Date;
  inputMode: InputMode;
  characterCount: number;
  fraud: DimensionResult;
  privacy: DimensionResult;
  consistency: DimensionResult;
  overall: OverallRating;
  checklist: ChecklistItem[];
  configSnapshot: { lowMax: number; moderateMax: number; customized: boolean };
}

export interface TierBoundaries {
  /** Highest score that is still Low (default 33). */
  lowMax: number;
  /** Highest score that is still Moderate (default 66). */
  moderateMax: number;
}

export type PrivacyRuleId = 'gov_ids' | 'bank_ewallet' | 'id_documents' | 'upfront_fees';

export interface AssessmentConfig {
  tiers: TierBoundaries;
  privacyWeights: Record<PrivacyRuleId, number>;
}
