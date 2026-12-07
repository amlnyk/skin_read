import type { ReactNode } from 'react';
import styles from './Card.module.css';

export type Tone = 'ink' | 'eucalyptus' | 'apricot' | 'lavender';

type Props = {
  children: ReactNode;
  tone?: Tone;
  /** The bar is a heading by default; "none" for a decorative bar inside a heading. */
  level?: 2 | 3 | 'none';
  id?: string;
};

// The bar "✕ Title ✕" (Figma "Смуга-заголовок"): a colored strip with the title in
// Dela Gothic One between two crosses. The crosses are decoration.
export function SectionBar({ children, tone = 'ink', level = 2, id }: Props) {
  const Tag = level === 'none' ? 'div' : (`h${level}` as const);
  return (
    <Tag id={id} className={`${styles.bar} ${styles[`bar-${tone}`]}`}>
      <span className={styles.cross} aria-hidden="true">
        {'✕'}
      </span>
      <span className={styles.barTitle}>{children}</span>
      <span className={styles.cross} aria-hidden="true">
        {'✕'}
      </span>
    </Tag>
  );
}
