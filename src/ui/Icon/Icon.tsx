import { ICON_PATHS, type IconName } from './iconPaths';
import styles from './Icon.module.css';

type Props = {
  name: IconName;
  /** Accessible name. Without it the icon is decorative and hidden from screen readers,
   *  which is right when a text label sits next to it. */
  label?: string;
  /** Edge length in px; the default is the 24 px grid of the design. */
  size?: number;
  className?: string;
};

// A line icon of the design system: stroke 2.2 in the color of the surrounding text.
export function Icon({ name, label, size = 24, className }: Props) {
  return (
    <svg
      className={className ? `${styles.icon} ${className}` : styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
