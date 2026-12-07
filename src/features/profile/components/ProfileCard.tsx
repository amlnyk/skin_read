import { t } from '@/i18n';
import { Card, Pattern, Tag } from '@/ui';
import type { ProfileSummary } from '../utils/profileSummary';
import styles from './ProfileCard.module.css';

type Props = {
  summary: ProfileSummary;
  /** "result": paper card with an ink bar and a checker strip; "profile": a lavender card. */
  look: 'result' | 'profile';
  /** The bar title (result) or the small line on top (profile). */
  heading: string;
};

// The skin in one card (Figma 07 «Результат» and 23 «Профіль»): type, states and restrictions.
export function ProfileCard({ summary, look, heading }: Props) {
  const body = (
    <>
      {look === 'profile' ? <span className="caps">{heading}</span> : null}
      <div className={styles.group}>
        <span className="caps">{t('profile.typeLabel')}</span>
        <p className={styles.type}>{summary.typeName}</p>
      </div>
      {summary.conditions.length > 0 ? (
        <div className={styles.group}>
          <span className="caps">{t('profile.statesLabel')}</span>
          <ul className={styles.tags}>
            {summary.conditions.map((condition, index) => (
              <li key={condition.id}>
                <Tag
                  tone={
                    look === 'profile'
                      ? index % 2 === 0
                        ? 'ink'
                        : 'outline'
                      : index % 2 === 0
                        ? 'eucalyptus'
                        : 'lavender'
                  }
                >
                  {condition.label}
                </Tag>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {look === 'result' && summary.restrictions.length > 0 ? (
        <div className={styles.group}>
          <span className="caps">{t('profile.youAvoid')}</span>
          <ul className={styles.tags}>
            {summary.restrictions.map((label) => (
              <li key={label}>
                <Tag>{label}</Tag>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );

  if (look === 'profile') {
    return (
      <Card variant="filled" fill="lavender">
        {body}
      </Card>
    );
  }
  return (
    <Card title={heading} tone="ink">
      {body}
      <div className={styles.checker}>
        <Pattern kind="checker" />
      </div>
    </Card>
  );
}
