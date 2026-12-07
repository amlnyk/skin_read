import { useId, useRef, type ReactNode } from 'react';
import { DismissOnBack } from '../hooks/DismissOnBack';
import { useFocusTrap } from '../hooks/useFocusTrap';
import styles from './Modal.module.css';

type Props = {
  title: string;
  children: ReactNode;
  /** The buttons. Put the main one first. */
  actions: ReactNode;
  /** Called on Escape. The modal does not close itself: the caller decides. */
  onClose: () => void;
  /** Color of the header bar; lavender is the design default for confirmations. */
  tone?: 'lavender' | 'ink' | 'apricot' | 'eucalyptus';
};

// A dialog in the middle of the screen (Figma 24b «Видалити все?»): a card with a header bar
// over a dimmed screen. Focus moves into it, Tab stays inside, Escape asks to close.
export function Modal({ title, children, actions, onClose, tone = 'lavender' }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, onClose);

  return (
    <div className={styles.backdrop}>
      <DismissOnBack onDismiss={onClose} />
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className={`${styles.title} ${styles[tone]}`}>
          <span aria-hidden="true">{'✕'}</span>
          <span className={styles.titleText}>{title}</span>
          <span aria-hidden="true">{'✕'}</span>
        </h2>
        <div className={styles.body}>{children}</div>
        <div className={styles.actions}>{actions}</div>
      </div>
    </div>
  );
}
