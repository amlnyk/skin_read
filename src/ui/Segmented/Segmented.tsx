import styles from './Segmented.module.css';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  /** Accessible name of the group ("Час дня"). */
  label: string;
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

// A segmented switch "Ранок | Вечір" in a 2 px frame. Built on radio buttons, so the arrow keys
// move between the options.
export function Segmented<T extends string>({ label, name, options, value, onChange }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={styles.group}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            className={selected ? `${styles.option} ${styles.selected}` : styles.option}
          >
            <input
              className={styles.input}
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
