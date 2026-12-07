import { Icon, type IconName } from '../Icon';
import styles from './StatusStamp.module.css';

export type StampStatus = 'may_fit' | 'caution' | 'personal_warnings' | 'insufficient_info';

const ICON: Record<StampStatus, IconName | '?'> = {
  may_fit: 'check',
  caution: 'alert',
  personal_warnings: 'x',
  insufficient_info: '?',
};

type Props = {
  status: StampStatus;
  /** The word of the status, from t(): the color never carries the meaning alone. */
  label: string;
  size?: 'm' | 's';
};

// "Печатка статусу": the result of a scan as a slightly turned stamp, color + icon + word.
// may_fit eucalyptus, caution apricot, personal_warnings ink, insufficient_info dashed outline.
export function StatusStamp({ status, label, size = 'm' }: Props) {
  const icon = ICON[status];
  return (
    <span className={`${styles.stamp} ${styles[status]} ${styles[size]}`}>
      <span className={styles.badge} aria-hidden="true">
        {icon === '?' ? (
          <span className={styles.question}>{'?'}</span>
        ) : (
          <Icon name={icon} size={16} />
        )}
      </span>
      <span className={styles.word}>{label}</span>
    </span>
  );
}
