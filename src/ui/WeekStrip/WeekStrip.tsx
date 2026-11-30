import styles from './WeekStrip.module.css';

export type DayMark = 'full' | 'partial' | 'none';

export type WeekDay = {
  /** YYYY-MM-DD */
  date: string;
  /** Short weekday, "пн". */
  weekday: string;
  /** Day of the month, "30". */
  day: string;
  mark: DayMark;
  /** Full name for screen readers: "понеділок, 30 листопада, усе виконано". */
  label: string;
};

type Props = {
  days: readonly WeekDay[];
  selected: string;
  onSelect: (date: string) => void;
  /** Accessible name of the strip ("Тиждень"). */
  label: string;
};

// The week strip of the diary (Figma "Смужка тижня"): seven days, a filled dot for a day with all
// steps done, a ring for a partial day, nothing for an empty one. The chosen day is ink.
export function WeekStrip({ days, selected, onSelect, label }: Props) {
  return (
    <nav aria-label={label}>
      <ol className={styles.strip}>
        {days.map((day) => {
          const isSelected = day.date === selected;
          return (
            <li key={day.date}>
              <button
                type="button"
                className={isSelected ? `${styles.day} ${styles.selected}` : styles.day}
                aria-current={isSelected ? 'date' : undefined}
                aria-label={day.label}
                onClick={() => onSelect(day.date)}
              >
                <span className={styles.weekday}>{day.weekday}</span>
                <span className={styles.number}>{day.day}</span>
                <span className={`${styles.mark} ${styles[day.mark]}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
