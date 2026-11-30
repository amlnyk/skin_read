import { Icon, type IconName } from '../Icon';
import styles from './IconButton.module.css';

type Props = {
  icon: IconName;
  /** Accessible name: the button shows only an icon. */
  label: string;
  onClick: () => void;
  /** "filled" is the ink circle (camera shutter, close on a colored sheet). */
  variant?: 'outline' | 'filled';
};

// A round 44 px button with a 2 px ink ring and a line icon (back, calendar, edit, close).
export function IconButton({ icon, label, onClick, variant = 'outline' }: Props) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]}`}
      onClick={onClick}
      aria-label={label}
    >
      <Icon name={icon} />
    </button>
  );
}
