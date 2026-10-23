import type { AssessmentConfig, PrivacyRuleId, RiskTier, TierBoundaries } from '../types';

/** Score tiers from the Phase 3 report: Low 0–33, Moderate 34–66, High 67–100. */
export const DEFAULT_TIERS: TierBoundaries = { lowMax: 33, moderateMax: 66 };

/** Default severity weights for the privacy rules (UC-09 lets an admin change these). */
export const DEFAULT_PRIVACY_WEIGHTS: Record<PrivacyRuleId, number> = {
  gov_ids: 30,
  bank_ewallet: 35,
  id_documents: 25,
  upfront_fees: 35,
};

export const DEFAULT_CONFIG: AssessmentConfig = {
  tiers: { ...DEFAULT_TIERS },
  privacyWeights: { ...DEFAULT_PRIVACY_WEIGHTS },
};

export function cloneDefaultConfig(): AssessmentConfig {
  return { tiers: { ...DEFAULT_TIERS }, privacyWeights: { ...DEFAULT_PRIVACY_WEIGHTS } };
}

export function isDefaultConfig(config: AssessmentConfig): boolean {
  const t = config.tiers;
  if (t.lowMax !== DEFAULT_TIERS.lowMax || t.moderateMax !== DEFAULT_TIERS.moderateMax) return false;
  return (Object.keys(DEFAULT_PRIVACY_WEIGHTS) as PrivacyRuleId[]).every(
    (k) => config.privacyWeights[k] === DEFAULT_PRIVACY_WEIGHTS[k],
  );
}

/** Map a 0–100 score to its tier using the given boundaries. */
export function tierOf(score: number, tiers: TierBoundaries = DEFAULT_TIERS): RiskTier {
  if (score <= tiers.lowMax) return 'Low';
  if (score <= tiers.moderateMax) return 'Moderate';
  return 'High';
}

export function tierRangeLabel(tier: RiskTier, tiers: TierBoundaries = DEFAULT_TIERS): string {
  if (tier === 'Low') return `0–${tiers.lowMax}`;
  if (tier === 'Moderate') return `${tiers.lowMax + 1}–${tiers.moderateMax}`;
  return `${tiers.moderateMax + 1}–100`;
}

export interface ConfigValidation {
  ok: boolean;
  errors: Partial<Record<'lowMax' | 'moderateMax' | PrivacyRuleId, string>>;
}

/** Numeric validation for the admin panel (UC-09 step 4: values must stay within 0–100). */
export function validateConfig(config: AssessmentConfig): ConfigValidation {
  const errors: ConfigValidation['errors'] = {};
  const isInt = (n: number) => Number.isFinite(n) && Number.isInteger(n);
  const { lowMax, moderateMax } = config.tiers;
  if (!isInt(lowMax) || lowMax < 1 || lowMax > 98) errors.lowMax = 'Enter a whole number from 1 to 98.';
  if (!isInt(moderateMax) || moderateMax < 2 || moderateMax > 99)
    errors.moderateMax = 'Enter a whole number from 2 to 99.';
  if (!errors.lowMax && !errors.moderateMax && moderateMax <= lowMax)
    errors.moderateMax = 'The Moderate upper bound must be higher than the Low upper bound.';
  (Object.keys(config.privacyWeights) as PrivacyRuleId[]).forEach((k) => {
    const w = config.privacyWeights[k];
    if (!Number.isFinite(w) || w < 0 || w > 100) errors[k] = 'Severity weight must be a number from 0 to 100.';
  });
  return { ok: Object.keys(errors).length === 0, errors };
}
