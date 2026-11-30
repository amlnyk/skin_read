import { useId } from 'react';
import styles from './Chip.module.css';

type Props = {
  label: string;
  /** 'radio' for one answer, 'checkbox' for several. */
  kind: 'radio' | 'checkbox';
  name: string;
  value: string;
  selected: boolean;
  onChange: () => void;
  description?: string;
  /**
   * 'row': Test / OptionRow from Figma (29:749), a row inside a sheet, separated by dividers.
   * 'card': the same row with a hairline border, for options that stand on their own.
   */
  appearance?: 'row' | 'card';
  /** The number in the small box on the left ("01"), as in the test options of the design. */
  number?: number;
};

// An answer option (Figma "Варіант відповіді"): a number box, the title, an optional description
// and a square box on the right; the chosen option turns ink. Built on a real radio or checkbox, so the keyboard and screen
// readers work without extra code.
export function Chip({
  label,
  kind,
  name,
  value,
  selected,
  onChange,
  description,
  appearance = 'card',
  number,
}: Props) {
  // The name is the title only; the description is read as a description.
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const className = [styles.chip, styles[appearance], selected ? styles.selected : '']
    .filter(Boolean)
    .join(' ');
  return (
    <label className={className} data-selected={selected ? 'true' : 'false'}>
      <input
        className={styles.input}
        type={kind}
        name={name}
        value={value}
        checked={selected}
        onChange={onChange}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
      />
      {number !== undefined ? (
        <span className={styles.number} aria-hidden="true">
          {String(number).padStart(2, '0')}
        </span>
      ) : null}
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      {description ? (
        <span id={descriptionId} className={styles.description}>
          {description}
        </span>
      ) : null}
      <span
        className={`${styles.control} ${kind === 'radio' ? styles.radio : styles.checkbox}`}
        aria-hidden="true"
      >
        {selected ? (
          <svg className={styles.check} viewBox="0 0 24 24" width="18" height="18">
            <path
              d="M5 12.5L9.5 17L19 7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </span>
    </label>
  );
}
