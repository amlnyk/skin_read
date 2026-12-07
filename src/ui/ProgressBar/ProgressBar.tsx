import styles from './ProgressBar.module.css';

type Props = {
  value: number;
  max: number;
  /** Accessible name, for example "Progress of the test". */
  label: string;
  /** What a screen reader says, for example "Question 3 of 12". */
  valueText: string;
};

// The progress of the test (Figma "Прогрес"): one short bar per question, the passed ones ink.
export function ProgressBar({ value, max, label, valueText }: Props) {
  const segments = Array.from({ length: Math.max(1, max) }, (_, index) => index < value);
  return (
    <div
      className={styles.progress}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
    >
      {segments.map((filled, index) => (
        <span
          key={index}
          className={filled ? `${styles.segment} ${styles.filled}` : styles.segment}
        />
      ))}
    </div>
  );
}
