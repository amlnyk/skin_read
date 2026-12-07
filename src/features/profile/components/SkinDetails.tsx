import type { ReactNode } from 'react';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import { shownConditions, type ProfileAnalysis } from '@/logic/profile';
import type { ContentBundle, SkinProfile } from '@/types';
import { Button, Card, Header, MedicalDisclaimer, type Tone } from '@/ui';
import { groupValues } from '../utils/describeProfile';
import { PRIORITY_KEYS } from '../utils/profileSummary';
import styles from './SkinDetails.module.css';

// Bar colors of the blocks follow the design: the type in ink, conditions alternate.
const CONDITION_TONES: readonly Tone[] = ['eucalyptus', 'lavender', 'apricot'];

type Props = {
  profile: SkinProfile;
  analysis: ProfileAnalysis;
  bundle: ContentBundle;
  onClose: () => void;
  /** The saved profile shows the type only (author's rule, 2026-12-02). */
  typeOnly?: boolean;
  /** Extra blocks at the end (the answers with "Змінити" on the saved profile). */
  children?: ReactNode;
};

// Figma 07c «Детальніше про шкіру»: what stood in the old pop-up, now a screen. One card per
// type and condition with its description and recommendations from the content only; while a
// text is missing the card says «Інформація готується».
export function SkinDetails({ profile, analysis, bundle, onClose, typeOnly, children }: Props) {
  const goals = groupValues('goals', profile, bundle);
  // Combination skin has no card of its own: its advice goes into the type card. "Sensitive"
  // and "reactive" share one name, so only one of them gets a card.
  const isCombination = (block: ProfileAnalysis['textBlocks'][number]) =>
    block.kind === 'condition' && block.key === 'combination';
  const withCombination = analysis.textBlocks.some(isCombination);
  const shown = shownConditions(profile.conditions) as readonly string[];
  const blocks = analysis.textBlocks.filter(
    (block) =>
      block.kind === 'skin_type' ||
      (!typeOnly && !isCombination(block) && shown.includes(block.key)),
  );

  return (
    <main className={styles.page}>
      <Header back={{ onClick: onClose, label: t('profile.back') }} label={t('profile.eyebrow')} />
      <h1 className="display-l">{t('profile.detailsHeading')}</h1>

      <div className={styles.priority}>
        <span className="caps">{t('profile.priorityLabel')}</span>
        <p className={styles.priorityText}>{t(PRIORITY_KEYS[analysis.mode])}</p>
      </div>

      {blocks.map((block, index) => {
        const record =
          block.kind === 'skin_type'
            ? bundle.skinTypes.find((item) => item.baseType === block.key)
            : bundle.conditions.find((item) => item.condition === block.key);
        const isUnsure = block.kind === 'skin_type' && block.key === 'unsure';
        const name = isUnsure
          ? t('profile.typeUnsureName')
          : (record?.nameUk ?? t('common.contentPending'));
        const description = isUnsure
          ? t('profile.noteTypeUnsureRetest')
          : block.contentId === null
            ? null
            : (record?.description ?? null);
        const recommendations = bundle.recommendations.filter((item) =>
          block.kind === 'skin_type'
            ? item.target.baseTypes.includes(block.key) ||
              (withCombination && item.target.conditions.includes('combination'))
            : item.target.conditions.includes(block.key),
        );
        const tone: Tone =
          block.kind === 'skin_type'
            ? 'ink'
            : (CONDITION_TONES[index % CONDITION_TONES.length] ?? 'eucalyptus');
        return (
          <Card key={`${block.kind}:${block.key}`} title={name} tone={tone}>
            {description ? (
              <p className={styles.text}>{description}</p>
            ) : (
              <div className={styles.pending}>
                <p className={styles.pendingTitle}>{t('common.contentPending')}</p>
                <span className={styles.skeleton} aria-hidden="true" />
                <span className={`${styles.skeleton} ${styles.short}`} aria-hidden="true" />
              </div>
            )}
            {recommendations.map((item) =>
              item.text ? (
                <div key={item.id} className={styles.recommendations}>
                  <h3 className="caps">{item.title ?? t('profile.recommendationsTitle')}</h3>
                  <ul>
                    {item.text
                      .split('\n')
                      .filter(Boolean)
                      .map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                  </ul>
                </div>
              ) : null,
            )}
          </Card>
        );
      })}

      <Card title={t('profile.goalsTitle')} tone="ink">
        <p className={styles.text}>
          {goals.length > 0 ? goals.join(', ') : t('profile.notSpecified')}
        </p>
      </Card>

      {children}

      <MedicalDisclaimer text={disclaimer.text} />
      <Button fullWidth variant="secondary" onClick={onClose}>
        {t('profile.close')}
      </Button>
    </main>
  );
}
