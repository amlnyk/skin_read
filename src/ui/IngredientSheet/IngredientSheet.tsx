import { t } from '@/i18n';
import { Button } from '../Button';
import { Card } from '../Card';
import { Sheet } from '../Sheet';
import { Tag } from '../Tag';
import styles from './IngredientSheet.module.css';

// The fields of a component card the sheet shows.
type Ingredient = {
  inci: string;
  nameUk?: string | null;
  plainWhat?: string | null;
  purpose?: string | null;
  plainCaution?: string | null;
};

type Props = {
  ingredient: Ingredient | null;
  /** The name as the label wrote it, for a component that has no card. */
  fallbackName: string;
  /** Said only when the match is not certain ("Можливий збіг"). */
  matchLabel: string | null;
  /** The component is named in a personal warning; null when there was no check to say so. */
  personal: boolean | null;
  onClose: () => void;
};

const filled = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== '';

// Figma 20 «Компонент»: a component of the scanned product in plain words — what it is, what it
// does in the product and what to keep in mind — and whether it touches the person's own limits.
// The texts come from the content (written by the cosmetologist); until then the sheet says so.
export function IngredientSheet({
  ingredient,
  fallbackName,
  matchLabel,
  personal,
  onClose,
}: Props) {
  const title = ingredient?.inci ?? fallbackName;
  // Each kind of information has its own card, so they do not read as one block of text.
  const rows = [
    { label: t('scan.plainWhat'), value: ingredient?.plainWhat, tone: 'ink' as const },
    { label: t('scan.plainPurpose'), value: ingredient?.purpose, tone: 'lavender' as const },
    { label: t('scan.plainCaution'), value: ingredient?.plainCaution, tone: 'apricot' as const },
  ];
  const nothing = rows.every((row) => !filled(row.value));

  return (
    <Sheet
      title={title}
      eyebrow={t('scan.componentEyebrow')}
      onClose={onClose}
      closeLabel={t('scan.plainClose')}
      footer={
        <Button fullWidth onClick={onClose}>
          {t('scan.plainClose')}
        </Button>
      }
    >
      {matchLabel ? (
        <span>
          <Tag>{matchLabel}</Tag>
        </span>
      ) : null}
      {filled(ingredient?.nameUk) ? <p className={styles.text}>{ingredient.nameUk}</p> : null}
      {nothing ? (
        <Card title={t('scan.whatCard')} tone="ink">
          <div className={styles.pending}>
            <p className={styles.pendingTitle}>{t('scan.plainPending')}</p>
            <span className={styles.skeleton} aria-hidden="true" />
            <span className={`${styles.skeleton} ${styles.short}`} aria-hidden="true" />
          </div>
        </Card>
      ) : (
        rows.map((row) =>
          filled(row.value) ? (
            <Card key={row.label} title={row.label} tone={row.tone}>
              <p className={styles.text}>{row.value}</p>
            </Card>
          ) : null,
        )
      )}
      {personal === null ? null : (
        <Card title={t('scan.forYouCard')} tone={personal ? 'apricot' : 'eucalyptus'}>
          <p className={styles.text}>
            {personal ? t('scan.forYouPersonal') : t('scan.forYouNone')}
          </p>
        </Card>
      )}
    </Sheet>
  );
}
