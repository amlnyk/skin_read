import { t, type MessageKey } from '@/i18n';
import { Icon, ICON_NAMES, Logo, Pattern, type PatternKind } from '@/ui';
import styles from './DesignPage.module.css';

// Token names are code identifiers, not interface copy, so they are shown as they are.
const COLORS: ReadonlyArray<readonly [string, string, MessageKey]> = [
  ['paper', '--color-paper', 'design.colorPaper'],
  ['ink', '--color-ink', 'design.colorInk'],
  ['inkMuted', '--color-ink-muted', 'design.colorInkMuted'],
  ['eucalyptus', '--color-eucalyptus', 'design.colorEucalyptus'],
  ['apricot', '--color-apricot', 'design.colorApricot'],
  ['lavender', '--color-lavender', 'design.colorLavender'],
];

// Text styles of the Figma page "Стилі"; the spec line is the style name and size.
const TYPE: ReadonlyArray<readonly [string, string, MessageKey]> = [
  ['displayXl', 'Дисплей/XL · Sofia Sans Extra Condensed Black 84/76', 'design.sampleDisplay'],
  ['displayL', 'Дисплей/L · 56/52', 'design.sampleDisplay'],
  ['displayM', 'Дисплей/M · 34/34', 'design.sampleDisplay'],
  ['accentL', 'Акцент/L · Dela Gothic One 24/28', 'design.sampleAccent'],
  ['accentM', 'Акцент/M · 16/20', 'design.sampleAccent'],
  ['accentS', 'Акцент/S · 12/16', 'design.sampleAccent'],
  ['textL', 'Текст/L · Wix Madefor Text 17/24', 'design.sampleText'],
  ['textM', 'Текст/M · 15/22', 'design.sampleText'],
  ['textS', 'Текст/S · 13/18', 'design.sampleText'],
  ['button', 'Кнопка · Wix Madefor Text SemiBold 16/20', 'design.sampleButton'],
  ['label', 'Лейбл/Капітель · Medium 11, tracking 0.8', 'design.sampleLabel'],
];

const PATTERNS: ReadonlyArray<readonly [PatternKind, MessageKey]> = [
  ['checker', 'design.patternChecker'],
  ['waves', 'design.patternWaves'],
  ['swirl', 'design.patternSwirl'],
];

// Review page for the design foundation «Ранковий туман»: every color with the text allowed on
// it, the type styles, icons, patterns and the logo, so the author can compare them with Figma
// on a phone.
export function DesignPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Logo variant="compact" label={t('design.brand')} />
        <h1>{t('design.title')}</h1>
        <p className={styles.muted}>{t('design.intro')}</p>
      </header>

      <section className={styles.section}>
        <h2>{t('design.colors')}</h2>
        <ul className={styles.swatches}>
          {COLORS.map(([name, token, label]) => (
            <li key={name} className={styles.swatchItem}>
              <span className={`${styles.swatch} ${styles[name]}`}>
                <span className={styles.onColor}>{t('design.onColor')}</span>
              </span>
              <span className={styles.swatchName}>{t(label)}</span>
              <code className={styles.token}>{token}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>{t('design.type')}</h2>
        <div className={styles.specimens}>
          {TYPE.map(([name, spec, sample]) => (
            <div key={name} className={styles.sample}>
              <code className={styles.token}>{spec}</code>
              <p className={styles[name]}>{t(sample)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t('design.icons')}</h2>
        <ul className={styles.icons}>
          {ICON_NAMES.map((name) => (
            <li key={name} className={styles.iconItem}>
              <Icon name={name} />
              <code className={styles.token}>{name}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>{t('design.patterns')}</h2>
        <ul className={styles.patterns}>
          {PATTERNS.map(([kind, label]) => (
            <li key={kind} className={styles.patternItem}>
              <div className={`${styles.patternBox} ${styles[`pattern-${kind}`]}`}>
                <Pattern kind={kind} />
              </div>
              <span className={styles.muted}>{t(label)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>{t('design.logo')}</h2>
        <div className={styles.logos}>
          <Logo variant="full" label={t('design.brand')} />
          <div className={styles.inverseBox}>
            <Logo variant="inverse" label={t('design.brand')} />
          </div>
          <Logo variant="mark" label={t('design.brand')} />
        </div>
      </section>
    </main>
  );
}
