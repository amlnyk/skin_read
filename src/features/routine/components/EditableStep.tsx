import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '@/i18n';
import { IconButton, Tag } from '@/ui';
import styles from '../pages/RoutineEditorPage.module.css';

type Props = {
  number: number;
  name: string;
  detail: string;
  hasProduct: boolean;
  needsChoice: boolean;
  /** Called while dragging with -1 (one place up) or +1 (one place down). */
  onShift: (delta: -1 | 1) => void;
  onRemove: () => void;
};

// One step of the routine editor (Figma 12): a drag handle, the number, the name, the product and
// a tag, and a cross to remove it. The handle is a button: drag it, or focus it and press the
// up and down arrows.
export function EditableStep({
  number,
  name,
  detail,
  hasProduct,
  needsChoice,
  onShift,
  onRemove,
}: Props) {
  const start = useRef<number | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    start.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (start.current === null) return;
    const height = rowRef.current?.offsetHeight ?? 80;
    const delta = event.clientY - start.current;
    if (Math.abs(delta) > height * 0.6) {
      onShift(delta > 0 ? 1 : -1);
      start.current = event.clientY;
    }
  };

  const onPointerUp = () => {
    start.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      onShift(-1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      onShift(1);
    }
  };

  return (
    <div ref={rowRef} className={styles.step}>
      <button
        type="button"
        className={styles.handle}
        aria-label={t('routineEditor.drag', { name })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <span aria-hidden="true">{'⠿'}</span>
      </button>
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.detail}>{detail}</span>
        {hasProduct ? (
          <Tag tone="eucalyptus">{t('routineEditor.hasProduct')}</Tag>
        ) : needsChoice ? (
          <Tag tone="apricot">{t('routineEditor.toChoose')}</Tag>
        ) : null}
      </span>
      <IconButton icon="x" label={t('routineEditor.remove', { name })} onClick={onRemove} />
    </div>
  );
}
