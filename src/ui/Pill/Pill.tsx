import { Icon } from '../Icon';
import styles from './Pill.module.css';

type Props = {
  label: string;
  kind: 'radio' | 'checkbox';
  name: string;
  value: string;
  selected: boolean;
  onChange: () => void;
};

// A round choice chip (Figma "Чип"): "Добре / Так собі / Погано", symptoms, frequency.
// Built on a real radio or checkbox; the selected chip is ink with a check mark.
export function Pill({ label, kind, name, value, selected, onChange }: Props) {
  return (
    <label className={selected ? `${styles.pill} ${styles.selected}` : styles.pill}>
      <input
        className={styles.input}
        type={kind}
        name={name}
        value={value}
        checked={selected}
        onChange={onChange}
      />
      {selected ? <Icon name="check" size={18} /> : null}
      <span>{label}</span>
    </label>
  );
}
