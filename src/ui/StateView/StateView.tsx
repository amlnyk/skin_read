import type { ReactNode } from 'react';
import { Card, type Tone } from '../Card';
import { Icon, type IconName } from '../Icon';
import styles from './StateView.module.css';

type Props = {
  title: string;
  text: string;
  icon?: IconName;
  tone?: Tone;
  /** A button with the way out ("Вставити склад текстом"). */
  action?: ReactNode;
  /** An error is announced at once; other states are polite. */
  role?: 'alert' | 'status';
};

// One system state (Figma 25): no camera, recognition unavailable, offline, damaged data.
// A card with a colored bar, an icon line and a way out, so nothing ends in a dead end.
export function StateView({
  title,
  text,
  icon = 'alert',
  tone = 'ink',
  action,
  role = 'status',
}: Props) {
  return (
    <div role={role}>
      <Card title={title} tone={tone}>
        <p className={styles.line}>
          <Icon name={icon} />
          <span>{text}</span>
        </p>
        {action}
      </Card>
    </div>
  );
}

type EmptyProps = { title: string; text?: string; children?: ReactNode };

// "Тут поки порожньо": a dashed block with a title in Dela Gothic One.
export function EmptyState({ title, text, children }: EmptyProps) {
  return (
    <div className={styles.empty} role="status">
      <p className={styles.emptyTitle}>{title}</p>
      {text ? <p className={styles.emptyText}>{text}</p> : null}
      {children}
    </div>
  );
}

// The loading state: a quiet line instead of a spinner.
export function LoadingState({ label }: { label: string }) {
  return (
    <p className={styles.loading} role="status">
      {label}
    </p>
  );
}
