import type { DimensionKey, DimensionResult, OverallRating, RiskTier, TierBoundaries } from '../types';
import { tierOf } from './config';

const ORDER: RiskTier[] = ['Low', 'Moderate', 'High'];

export function escalate(tier: RiskTier): RiskTier {
  return ORDER[Math.min(ORDER.indexOf(tier) + 1, ORDER.length - 1)];
}

/**
 * Overall risk rule from UC-03 step 8 (Phase 3):
 *   1. Base = max(Fraud, Privacy, Consistency)
 *   2. Map each score to its tier
 *   3. If at least two dimensions are Moderate or High, escalate the tier one level
 *   4. Never beyond High
 */
export function calculateOverallRating(
  fraud: DimensionResult,
  privacy: DimensionResult,
  consistency: DimensionResult,
  tiers: TierBoundaries,
): OverallRating {
  const dims = [fraud, privacy, consistency];
  const baseScore = Math.max(fraud.score, privacy.score, consistency.score);
  const baseTier = tierOf(baseScore, tiers);
  const baseFrom = dims.filter((d) => d.score === baseScore).map((d) => d.dimension) as DimensionKey[];
  const elevated = dims.filter((d) => d.tier !== 'Low');
  const elevatedCount = elevated.length;
  const ruleApplies = elevatedCount >= 2;
  const finalTier = ruleApplies ? escalate(baseTier) : baseTier;
  const escalated = finalTier !== baseTier;

  const list = elevated.map((d) => d.name.replace(' Risk', ''));
  const names = list.length <= 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  let escalationNote: string;
  if (escalated) {
    escalationNote = `${elevatedCount} dimensions (${names}) are Moderate or High, so the base rating of ${baseTier} was escalated one level to ${finalTier}.`;
  } else if (ruleApplies) {
    escalationNote = `${elevatedCount} dimensions (${names}) are Moderate or High, but the base rating is already High, the top tier, so it stays High.`;
  } else {
    escalationNote =
      elevatedCount === 1
        ? `Only one dimension (${names}) is Moderate or High, so no escalation applies.`
        : 'All three dimensions are Low, so no escalation applies.';
  }

  return { baseScore, baseTier, baseFrom, elevatedCount, escalated, escalationNote, finalTier };
}
