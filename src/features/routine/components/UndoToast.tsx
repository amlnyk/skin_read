import { useEffect, useRef } from 'react';
import styles from './UndoToast.module.css';

type Props = {
  message: string;
  actionLabel: string;
  onUndo: () => void;
  onExpire: () => void;
};

const VISIBLE_MS = 5000;

// A short message with one way back ("Крок прибрано · Повернути"); it leaves by itself.
export function UndoToast({ message, actionLabel, onUndo, onExpire }: Props) {
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);
  useEffect(() => {
    const timer = window.setTimeout(() => expire.current(), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className={styles.toast} role="status">
      <span>{message}</span>
      <button type="button" className={styles.action} onClick={onUndo}>
        {actionLabel}
      </button>
    </div>
  );
}
