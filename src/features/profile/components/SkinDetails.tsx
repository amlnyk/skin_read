import type { ReactNode } from 'react';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import type { ProfileAnalysis } from '@/logic/profile';
import type { ContentBundle, SkinProfile } from '@/types';
import { Button, Card, Header, MedicalDisclaimer } from '@/ui';
import { groupValues } from '../utils/describeProfile';
import { PRIORITY_KEYS } from '../utils/profileSummary';
import styles from './SkinDetails.module.css';

type Props = {
  profile: SkinProfile;
  analysis: ProfileAnalysis;
  bundle: ContentBundle;
  onClose: () => void;
  /** Extra blocks at the end (the answers with "Змінити" on the saved profile). */
  children?: ReactNode;
};

// Figma 07c «Детальніше про шкіру»: what stood in the old pop-up, now a screen. Only the skin type
// of the result gets a card (author's rule, 2026-12-07), with its description and recommendations from the content only; while a
// text is missing the card says «Інформація готується».
export function SkinDetails({ profile, analysis, bundle, onClose, children }: Props) {
  const goals = groupValues('goals', profile, bundle);
  // Combination skin has no card of its own: its advice goes into the type card.
  const withCombination = analysis.textBlocks.some(
    (block) => block.kind === 'condition' && block.key === 'combination',
  );
  const blocks = analysis.textBlocks.filter((block) => block.kind === 'skin_type');

  return (
    <main className={styles.page}>
      <Header back={{ onClick: onClose, label: t('profile.back') }} label={t('profile.eyebrow')} />
      <h1 className="display-l">{t('profile.detailsHeading')}</h1>

      <div className={styles.priority}>
        <span className="caps">{t('profile.priorityLabel')}</span>
        <p className={styles.priorityText}>{t(PRIORITY_KEYS[analysis.mode])}</p>
      </div>

      {blocks.map((block) => {
        const record = bundle.skinTypes.find((item) => item.baseType === block.key);
        const isUnsure = block.key === 'unsure';
        const name = isUnsure
          ? t('profile.typeUnsureName')
          : (record?.nameUk ?? t('common.contentPending'));
        const description = isUnsure
          ? t('profile.noteTypeUnsureRetest')
          : block.contentId === null
            ? null
            : (record?.description ?? null);
        const recommendations = bundle.recommendations.filter(
          (item) =>
            item.target.baseTypes.includes(block.key) ||
            (withCombination && item.target.conditions.includes('combination')),
        );
        return (
          <Card key={block.key} title={name} tone="ink">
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
