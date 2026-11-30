import type { ReactNode } from 'react';
import { BackButton } from '../BackButton';
import styles from './Header.module.css';

type Props = {
  /** The small upper-case label of the screen ("ТЕСТ ПРО ШКІРУ", "СКАНЕР"). */
  label?: string;
  back?: { onClick: () => void; label: string };
  /** Round icon buttons on the right (calendar, edit). */
  actions?: ReactNode;
};

// The top line of a screen (Figma "Шапка"): back button on the left, the screen label, and
// actions on the right. Without a back button the label stands on the left.
export function Header({ label, back, actions }: Props) {
  const centered = Boolean(back && actions);
  return (
    <div className={styles.header}>
      {back ? <BackButton onClick={back.onClick} label={back.label} /> : null}
      {label ? (
        <span className={centered ? `${styles.label} ${styles.center}` : styles.label}>
          {label}
        </span>
      ) : (
        <span />
      )}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
