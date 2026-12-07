import { t } from '@/i18n';
import type { Ingredient } from '@/types';
import { Button, Card, Sheet, Tag } from '@/ui';
import styles from '../styles/scan.module.css';

type Props = {
  ingredient: Ingredient | null;
  /** The name as the label wrote it, for a component that has no card. */
  fallbackName: string;
  /** The match word ("Точно", "Синонім"). */
  matchLabel: string;
  /** The component is named in a personal warning of this check. */
  personal: boolean;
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
  const rows = [
    { label: t('scan.plainWhat'), value: ingredient?.plainWhat },
    { label: t('scan.plainPurpose'), value: ingredient?.purpose },
    { label: t('scan.plainCaution'), value: ingredient?.plainCaution },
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
      <span>
        <Tag>{matchLabel}</Tag>
      </span>
      {filled(ingredient?.nameUk) ? <p className={styles.text}>{ingredient.nameUk}</p> : null}
      <Card title={t('scan.whatCard')} tone="ink">
        {nothing ? (
          <div className={styles.pending}>
            <p className={styles.pendingTitle}>{t('scan.plainPending')}</p>
            <span className={styles.skeleton} aria-hidden="true" />
            <span className={`${styles.skeleton} ${styles.short}`} aria-hidden="true" />
          </div>
        ) : (
          <dl className={styles.definitions}>
            {rows.map((row) =>
              filled(row.value) ? (
                <div key={row.label}>
                  <dt className="caps">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ) : null,
            )}
          </dl>
        )}
      </Card>
      <Card title={t('scan.forYouCard')} tone={personal ? 'apricot' : 'eucalyptus'}>
        <p className={styles.text}>{personal ? t('scan.forYouPersonal') : t('scan.forYouNone')}</p>
      </Card>
    </Sheet>
  );
}
