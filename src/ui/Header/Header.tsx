import type { ReactNode } from 'react';
import { BackButton } from '../BackButton';
import styles from './Header.module.css';

type Props = {
  back?: { onClick: () => void; label: string };
  /** Round icon buttons on the right (calendar, edit). */
  actions?: ReactNode;
};

// The top line of a screen (Figma "Шапка"): back button on the left and actions on the right.
// It has no screen label (author's decision, 2026-12-08).
export function Header({ back, actions }: Props) {
  return (
    <div className={styles.header}>
      {back ? <BackButton onClick={back.onClick} label={back.label} /> : null}
      <span />
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
