import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { t } from '@/i18n';
import { isCalendarDay, slotProgress, SYMPTOM_KEYS } from '@/logic/journal';
import { doneStepIds } from '@/logic/routine';
import { Button, Card, EmptyState, Header, SectionBar, Tag } from '@/ui';
import { DaySteps } from '../components/DaySteps';
import { SkinCard } from '../components/SkinCard';
import { useDiary } from '../hooks/useDiary';
import { longDay } from '../utils/today';
import styles from '../components/diary.module.css';

// Figma 11 «День · минулий»: the summary of a past day — the morning, the evening, then the skin
// (the author's order, 2026-12-07).
// «Змінити запис» turns the same screen into the editable form; changes are saved at once.
export function DayPage() {
  const { date = '' } = useParams();
  const goBack = useBack('/calendar');
  const diary = useDiary();
  const [editing, setEditing] = useState(false);

  if (date === diary.today) return <Navigate to="/" replace />;

  const header = (
    <Header back={{ onClick: goBack, label: t('journal.back') }} label={t('diary.dayLabel')} />
  );

  if (!isCalendarDay(date) || date > diary.today) {
    return (
      <section className={styles.page}>
        {header}
        <EmptyState title={isCalendarDay(date) ? t('diary.futureDay') : t('diary.badDate')} />
      </section>
    );
  }

  const entry = diary.entryOf(date);
  const symptoms = SYMPTOM_KEYS.filter((key) => (entry?.symptoms[key] ?? 0) > 0);

  return (
    <section className={styles.page}>
      {header}
      <span className="caps">{longDay(date)}</span>
      <h1 className="display-l">{t(`diary.dayTitle.${entry?.feeling ?? 'none'}`)}</h1>

      {diary.routines.map((routine) => {
        const progress = slotProgress(date, routine.slot, diary.logs, diary.routines);
        const slotName = routine.slot === 'am' ? t('diary.morning') : t('diary.evening');
        return (
          <section key={routine.id} aria-label={slotName} className={styles.page}>
            <SectionBar tone={routine.slot === 'am' ? 'eucalyptus' : 'ink'}>
              {t('diary.slotProgress', { slot: slotName, ...progress })}
            </SectionBar>
            <DaySteps
              routine={routine}
              doneIds={doneStepIds(diary.logs, date, routine.slot)}
              bundle={diary.bundle}
              products={diary.products}
              onToggle={
                editing
                  ? (stepId, done) => diary.toggleStep(date, routine.slot, stepId, done)
                  : undefined
              }
            />
          </section>
        );
      })}

      {editing ? (
        <SkinCard
          date={date}
          entry={entry}
          visibility={diary.visibility}
          onChange={(patch) => diary.saveEntry(date, patch)}
        />
      ) : (
        <Card title={t('diary.skinCard')} tone="lavender">
          {entry && (entry.feeling || symptoms.length > 0 || entry.note) ? (
            <>
              <ul className={styles.tags}>
                {entry.feeling ? (
                  <li>
                    <Tag tone="ink">{t(`journal.feelingOption.${entry.feeling}`)}</Tag>
                  </li>
                ) : null}
                {symptoms.map((key) => (
                  <li key={key}>
                    <Tag>{t(`journal.symptom.${key}`)}</Tag>
                  </li>
                ))}
              </ul>
              {entry.note ? <p className={styles.quote}>{`«${entry.note}»`}</p> : null}
            </>
          ) : (
            <p className={styles.quote}>{t('diary.noSkinNote')}</p>
          )}
        </Card>
      )}

      <Button
        fullWidth
        variant={editing ? 'primary' : 'secondary'}
        icon={editing ? 'check' : 'edit'}
        onClick={() => setEditing(!editing)}
      >
        {editing ? t('diary.doneEditing') : t('diary.editEntry')}
      </Button>
    </section>
  );
}
