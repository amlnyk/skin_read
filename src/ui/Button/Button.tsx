import type { ReactNode } from 'react';
import { Icon, type IconName } from '../Icon';
import styles from './Button.module.css';

type Props = {
  children: ReactNode;
  onClick?: () => void;
  /**
   * primary: ink fill (the main action); secondary: ink outline; accent: lavender fill for a
   * strong but not main action ("Так, видалити все"); text: a quiet action, outlined like secondary.
   */
  variant?: 'primary' | 'secondary' | 'accent' | 'text';
  fullWidth?: boolean;
  disabled?: boolean;
  /** A line icon before the text. */
  icon?: IconName;
  type?: 'button' | 'submit';
  /** A longer name for screen readers, for buttons whose visible text is short ("Up"). */
  ariaLabel?: string;
};

// The button of the design system (Figma "Кнопка"): 52 high, radius 10, 2 px ink border,
// Wix Madefor Text SemiBold 16. Text comes from the caller.
export function Button({
  children,
  onClick,
  variant = 'primary',
  fullWidth = false,
  disabled = false,
  icon,
  type = 'button',
  ariaLabel,
}: Props) {
  const className = [styles.button, styles[variant], fullWidth ? styles.fullWidth : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type={type}
      className={className}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {icon ? <Icon name={icon} size={20} /> : null}
      {children}
    </button>
  );
}
