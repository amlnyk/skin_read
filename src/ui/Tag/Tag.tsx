import type { ReactNode } from 'react';
import styles from './Tag.module.css';

export type TagTone = 'outline' | 'dashed' | 'ink' | 'eucalyptus' | 'apricot' | 'lavender';

type Props = {
  children: ReactNode;
  tone?: TagTone;
  /** "m" is the plate above a question ("БАЗОВИЙ ТИП"). */
  size?: 's' | 'm';
};

// A small upper-case label (Figma "Тег" and "Плашка"): step state, match type, a state of the
// skin, a component to look for. The word always carries the meaning, the color only helps.
export function Tag({ children, tone = 'outline', size = 's' }: Props) {
  return <span className={`${styles.tag} ${styles[tone]} ${styles[size]}`}>{children}</span>;
}
