import type { AssessmentConfig, AssessmentReport, JobPosting } from '../types';
import { shortId } from '../utils/format';
import { isDefaultConfig } from './config';
import { evaluateConsistency } from './consistencyEvaluator';
import { evaluateFraud } from './fraudEvaluator';
import { calculateOverallRating } from './overallRisk';
import { evaluatePrivacy } from './privacyEvaluator';
import { generateChecklist } from './safetyAdvisor';

/**
 * AssessmentEngine.evaluatePosting (UC-03). Runs the three evaluators,
 * applies the overall escalation rule and returns one AssessmentReport.
 * The dashboard and the PDF both read from this same object.
 *
 * The posting itself is NOT copied into the report; only short evidence
 * excerpts needed to explain findings are kept, and they live only in memory.
 */
export function evaluatePosting(posting: JobPosting, config: AssessmentConfig): AssessmentReport {
  const { tiers } = config;
  const fraud = evaluateFraud(posting, tiers);
  const privacy = evaluatePrivacy(posting, config.privacyWeights, tiers);
  const consistency = evaluateConsistency(posting, tiers);
  const overall = calculateOverallRating(fraud, privacy, consistency, tiers);
  const checklist = generateChecklist(fraud, privacy, consistency, overall);

  return {
    reportId: shortId('JSR'),
    timestamp: new Date(),
    inputMode: posting.inputMode,
    characterCount: posting.normalizedText.length,
    fraud,
    privacy,
    consistency,
    overall,
    checklist,
    configSnapshot: { lowMax: tiers.lowMax, moderateMax: tiers.moderateMax, customized: !isDefaultConfig(config) },
  };
}
