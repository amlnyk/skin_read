import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { dayStatus, lastDays, slotProgress } from '@/logic/journal';
import { doneStepIds } from '@/logic/routine';
import type { Slot } from '@/types';
import {
  Button,
  DoctorBanner,
  EmptyState,
  Icon,
  IconButton,
  TopActions,
  Segmented,
  WeekStrip,
  type WeekDay,
} from '@/ui';
import { DaySteps } from '../components/DaySteps';
import { SkinCard } from '../components/SkinCard';
import { StepSheet } from '../components/StepSheet';
import { SuggestionBanner } from '../components/SuggestionBanner';
import { useDiary } from '../hooks/useDiary';
import { dayAsDate, longDay, weekdayShort } from '../utils/today';
import styles from '../components/diary.module.css';

const MARK_KEYS = {
  full: 'diary.markFull',
  partial: 'diary.markPartial',
  none: 'diary.markNone',
} as const;

// Figma 09 «Сьогодні»: the week strip, the morning (opened first, author's rule 2026-12-07) or the evening,
// the steps with check boxes saved at once, and «Як шкіра сьогодні?». A tap on a row opens the
// step sheet (13); the pencil opens the routine editor (12), the calendar icon the month (10).
export function TodayPage() {
  const navigate = useNavigate();
  const diary = useDiary();
  const [slot, setSlot] = useState<Slot>('am');
  const [openStepId, setOpenStepId] = useState<string | null>(null);
  const [skinOpen, setSkinOpen] = useState(false);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const { today, routines, logs } = diary;

  const week: WeekDay[] = lastDays(today, 7).map((date) => {
    const mark = dayStatus(date, logs, routines);
    return {
      date,
      weekday: weekdayShort(date),
      day: String(dayAsDate(date).getDate()),
      mark,
      label: `${longDay(date)}, ${t(MARK_KEYS[mark])}`,
    };
  });

  const header = (
    <div className={styles.top}>
      <span className="caps">{longDay(today)}</span>
      <TopActions>
        <IconButton icon="cal" label={t('diary.calendar')} onClick={() => navigate('/calendar')} />
        {routines.length > 0 ? (
          <IconButton
            icon="edit"
            label={t('diary.editRoutine')}
            onClick={() => navigate('/routine')}
          />
        ) : null}
      </TopActions>
    </div>
  );

  if (!diary.profile || !diary.analysis) {
    return (
      <section className={styles.page}>
        {header}
        <h1 className="display-l">{t('diary.noProfile')}</h1>
        <EmptyState title={t('diary.noProfileText')}>
          <Button onClick={() => navigate('/test')}>{t('diary.startTest')}</Button>
        </EmptyState>
      </section>
    );
  }

  const routine = routines.find((item) => item.slot === slot);
  const progress = slotProgress(today, slot, logs, routines);
  const done = doneStepIds(logs, today, slot);
  const entry = diary.entryOf(today);
  const openStep = routine?.steps.find((step) => step.id === openStepId) ?? null;
  const seeDoctor = diary.analysis.mode === 'see_doctor' || diary.analysis.mode === 'emergency';
  const showSkin = skinOpen;

  // one "save" for the steps and the skin card: it confirms what is already written down,
  // and "saved" lasts until something changes
  const marked = entry !== null || diary.logs.some((log) => log.date === today);
  const snapshot = JSON.stringify([entry, diary.logs.filter((log) => log.date === today)]);
  const saved = marked && confirmed === snapshot;

  const statusText =
    progress.done === 0
      ? t('diary.nothingYet')
      : progress.done >= progress.total
        ? t('diary.allDone', progress)
        : t('diary.savedAuto', progress);

  const updateProfile = () => {
    const to = diary.startProfileUpdate();
    if (to) navigate(to);
  };

  return (
    <section className={styles.page}>
      {header}
      <WeekStrip
        days={week}
        selected={today}
        label={t('diary.week')}
        onSelect={(date) => {
          if (date !== today) navigate(`/day/${date}`);
        }}
      />

      {seeDoctor ? <DoctorBanner message={diary.seeDoctorText} /> : null}
      {diary.suggestion ? (
        <SuggestionBanner
          symptoms={diary.suggestion.symptoms}
          onUpdate={updateProfile}
          onLater={diary.snoozeSuggestion}
        />
      ) : null}

      <h1 className={slot === 'am' ? `${styles.slotTitle} ${styles.am}` : styles.slotTitle}>
        {slot === 'am' ? t('diary.morning') : t('diary.evening')}
      </h1>
      <Segmented
        label={t('diary.slotsLabel')}
        name="diary-slot"
        value={slot}
        onChange={setSlot}
        options={[
          { value: 'am', label: t('diary.morning') },
          { value: 'pm', label: t('diary.evening') },
        ]}
      />

      {routine && routine.steps.length > 0 ? (
        <>
          <p className={`caps ${styles.status}`} role="status">
            <Icon name="check" size={16} />
            {statusText}
          </p>
          <DaySteps
            routine={routine}
            doneIds={done}
            bundle={diary.bundle}
            products={diary.products}
            onToggle={(stepId, isDone) => diary.toggleStep(today, slot, stepId, isDone)}
            onOpen={setOpenStepId}
          />
        </>
      ) : (
        <EmptyState title={t('diary.noRoutine')} text={t('diary.noRoutineText')}>
          <Button onClick={() => navigate('/care')}>{t('diary.buildRoutine')}</Button>
        </EmptyState>
      )}

      {showSkin ? (
        <SkinCard
          date={today}
          entry={entry}
          visibility={diary.visibility}
          onChange={(patch) => diary.saveEntry(today, patch)}
          onCollapse={() => setSkinOpen(false)}
        />
      ) : (
        <button type="button" className={styles.later} onClick={() => setSkinOpen(true)}>
          <span className={styles.laterTitle}>{t('diary.skinTitle')}</span>
          <span className={styles.laterText}>
            {slot === 'am' ? t('diary.skinLater') : t('diary.skinTap')}
          </span>
        </button>
      )}

      <Button
        fullWidth
        variant={saved ? 'secondary' : 'primary'}
        {...(saved ? { icon: 'check' as const } : {})}
        disabled={!marked}
        onClick={() => setConfirmed(snapshot)}
      >
        {saved ? t('diary.skinSaved') : t('diary.skinSave')}
      </Button>

      <Button variant="text" onClick={() => navigate('/care/products')}>
        {t('diary.myProducts')}
      </Button>

      {openStep && routine ? (
        <StepSheet
          step={openStep}
          slot={slot}
          number={routine.steps.indexOf(openStep) + 1}
          analysis={diary.analysis}
          bundle={diary.bundle}
          products={diary.products}
          onProduct={(productId) => diary.setProduct(slot, openStep.id, productId)}
          risky={diary.riskyProductIds}
          onFrequency={(frequency) => diary.setFrequency(slot, openStep.id, frequency)}
          onClose={() => setOpenStepId(null)}
        />
      ) : null}
    </section>
  );
}
