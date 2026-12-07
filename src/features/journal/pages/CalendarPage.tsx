import { useBack } from '@/lib/useBack';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { careDaysInMonth, dayStatus, monthGrid, monthOf, shiftMonth } from '@/logic/journal';
import { Header, IconButton } from '@/ui';
import { useDiary } from '../hooks/useDiary';
import { dayAsDate, longDay, monthName, pluralForm } from '../utils/today';
import styles from '../components/diary.module.css';

// Any Monday-to-Sunday week, only to print the short weekday names in Ukrainian.
const WEEKDAYS = [
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
];
const COUNT_KEYS = {
  one: 'diary.careDaysOne',
  few: 'diary.careDaysFew',
  many: 'diary.careDaysMany',
} as const;
const MARK_KEYS = {
  full: 'diary.markFull',
  partial: 'diary.markPartial',
  none: 'diary.markNone',
} as const;

// Figma 10 «Календар · місяць»: the month with a dot for a day with all steps done and a ring
// for a partial day; a tap opens the day (11). Days after today cannot be opened.
export function CalendarPage() {
  const goBack = useBack('/');
  const navigate = useNavigate();
  const diary = useDiary();
  const [month, setMonth] = useState(() => monthOf(diary.today));
  const weeks = monthGrid(month);
  const count = careDaysInMonth(month, diary.logs, diary.routines);

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: goBack, label: t('journal.back') }}
        label={t('diary.calendarLabel')}
      />
      <div className={styles.monthNav}>
        <IconButton
          icon="back"
          variant="plain"
          label={t('diary.prevMonth')}
          onClick={() => setMonth(shiftMonth(month, -1))}
        />
        <h1 className={`display-l ${styles.monthTitle}`}>{monthName(month.year, month.month)}</h1>
        <IconButton
          icon="next"
          variant="plain"
          label={t('diary.nextMonth')}
          onClick={() => setMonth(shiftMonth(month, 1))}
        />
      </div>

      <div className={styles.grid} role="grid" aria-label={monthName(month.year, month.month)}>
        <div role="row" className={styles.row}>
          {WEEKDAYS.map((date) => (
            <span key={date} role="columnheader" className={`caps ${styles.weekday}`}>
              {dayAsDate(date).toLocaleDateString('uk-UA', { weekday: 'short' })}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]?.date} role="row" className={styles.row}>
            {week.map((cell) => {
              if (!cell.inMonth)
                return <span key={cell.date} role="gridcell" className={styles.outside} />;
              const mark = dayStatus(cell.date, diary.logs, diary.routines);
              const isToday = cell.date === diary.today;
              const future = cell.date > diary.today;
              return (
                <span key={cell.date} role="gridcell">
                  <button
                    type="button"
                    className={isToday ? `${styles.cell} ${styles.today}` : styles.cell}
                    disabled={future}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${longDay(cell.date)}, ${t(MARK_KEYS[mark])}`}
                    onClick={() => navigate(isToday ? '/' : `/day/${cell.date}`)}
                  >
                    {dayAsDate(cell.date).getDate()}
                    <span className={`${styles.mark} ${styles[mark]}`} aria-hidden="true" />
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="caps">{t('diary.tapDay')}</p>

      <div className={styles.monthCard}>
        <span className="caps">{t('diary.thisMonth')}</span>
        <span className={styles.monthCount}>{t(COUNT_KEYS[pluralForm(count)], { count })}</span>
      </div>
    </section>
  );
}
