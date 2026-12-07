import { t, type MessageKey } from '@/i18n';
import { conditionName, shownConditions, type ProfileAnalysis } from '@/logic/profile';
import type { ContentBundle, Mode, SkinProfile } from '@/types';
import { typeLabel } from './labels';
import { avoidChips, lookForChips, recommendationsFor } from './resultSummary';

// "Головне зараз" follows the mode of the profile (the order of the algorithm).
export const PRIORITY_KEYS: Record<Mode, MessageKey> = {
  emergency: 'profile.priorityDoctor',
  see_doctor: 'profile.priorityDoctor',
  barrier_first: 'profile.priorityBarrier',
  standard: 'profile.priorityStandard',
};

// Short chip names for the restrictions; "none" and unknown ids give no chip.
const AVOID_CHIP_KEYS: Partial<Record<string, MessageKey>> = {
  acids: 'profile.avoidChip.acids',
  retinoids: 'profile.avoidChip.retinoids',
  fragrance_essential_oils: 'profile.avoidChip.fragrance_essential_oils',
  preservatives_alcohol: 'profile.avoidChip.preservatives_alcohol',
  other: 'profile.avoidChip.other',
  silicones: 'profile.avoidChip.silicones',
  sulfates: 'profile.avoidChip.sulfates',
  parabens: 'profile.avoidChip.parabens',
  alcohol: 'profile.avoidChip.alcohol',
  comedogenic_oils: 'profile.avoidChip.comedogenic_oils',
};

export type ProfileSummary = {
  typeName: string;
  conditions: { id: string; label: string }[];
  /** The person's own restrictions (reactions and avoided components), one chip per group. */
  restrictions: string[];
  lookFor: string[];
  avoid: string[];
  priorityKey: MessageKey;
};

/**
 * What the result, the profile and the details screens show about a profile: names from the
 * content and the questionnaire, chips from the recommendations. Nothing is invented here.
 */
export function summarizeProfile(
  profile: SkinProfile,
  analysis: ProfileAnalysis,
  bundle: ContentBundle,
): ProfileSummary {
  // One chip per component group: a reaction and an avoided component of the same group
  // (for example essential oils) give one chip, under a short name.
  const restrictionIds = [
    ...new Set<string>([...analysis.restrictions.reactions, ...analysis.restrictions.avoid]),
  ];
  const restrictions = restrictionIds.flatMap((id) => {
    if (id === 'other' && profile.reactionOtherText) return [profile.reactionOtherText];
    const key = AVOID_CHIP_KEYS[id];
    return key ? [t(key)] : [];
  });
  const recommendations = recommendationsFor(analysis.textBlocks, bundle.recommendations);
  return {
    typeName: typeLabel(bundle, profile.baseType),
    conditions: shownConditions(profile.conditions).map((id) => ({
      id,
      label: conditionName(bundle, id) ?? t('common.contentPending'),
    })),
    restrictions,
    lookFor: lookForChips(recommendations, analysis.restrictions.reactions, analysis.minorMode),
    avoid: avoidChips(restrictions, recommendations),
    priorityKey: PRIORITY_KEYS[analysis.mode],
  };
}

/** "30.11.2026" in the person's calendar. */
export function shortDate(iso: string | number, withYear = true): string {
  const date = new Date(iso);
  const two = (value: number) => String(value).padStart(2, '0');
  const day = `${two(date.getDate())}.${two(date.getMonth() + 1)}`;
  return withYear ? `${day}.${date.getFullYear()}` : day;
}
