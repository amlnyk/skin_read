import { useId, useRef, type PointerEvent, type ReactNode } from 'react';
import { IconButton } from '../IconButton';
import { DismissOnBack } from '../hooks/DismissOnBack';
import { useFocusTrap } from '../hooks/useFocusTrap';
import styles from './Sheet.module.css';

const SWIPE_CLOSE_PX = 60;

type Props = {
  title: string;
  /** Small upper-case line above the title ("РАНОК · КРОК 3", "КОМПОНЕНТ"). */
  eyebrow?: string;
  /** "display" is the big upper-case title of a step or a component; "accent" for a question. */
  titleStyle?: 'display' | 'accent';
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
  /** Buttons pinned under the content. */
  footer?: ReactNode;
};

// A bottom sheet (Figma "Шторка"): it slides up over a dimmed screen, has a handle, a close
// button and radius 28 at the top. Focus stays inside; Escape and the dim layer close it.
export function Sheet({
  title,
  eyebrow,
  titleStyle = 'display',
  onClose,
  closeLabel,
  children,
  footer,
}: Props) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, onClose);
  // A swipe down that starts on the handle or the title closes the sheet.
  const dragStart = useRef<number | null>(null);
  const swipe = {
    onPointerDown: (event: PointerEvent) => {
      dragStart.current = event.clientY;
    },
    onPointerUp: (event: PointerEvent) => {
      const start = dragStart.current;
      dragStart.current = null;
      if (start !== null && event.clientY - start > SWIPE_CLOSE_PX) onClose();
    },
  };

  return (
    <div className={styles.root}>
      <DismissOnBack onDismiss={onClose} />
      <button
        type="button"
        className={styles.backdrop}
        aria-label={closeLabel}
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={ref}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.grip} aria-hidden="true" {...swipe}>
          <span className={styles.handle} />
        </div>
        <div className={styles.head}>
          <div className={styles.titles} {...swipe}>
            {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
            <h2 id={titleId} className={styles[titleStyle]}>
              {title}
            </h2>
          </div>
          <IconButton icon="close" label={closeLabel} onClick={onClose} />
        </div>
        <div className={styles.body}>{children}</div>
        {footer ? <div className={styles.footer}>{footer}</div> : null}
      </div>
    </div>
  );
}
