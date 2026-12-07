import { useState } from 'react';
import { t } from '@/i18n';
import { SYMPTOM_KEYS, type JournalFieldVisibility, type SymptomKey } from '@/logic/journal';
import type { Feeling, JournalCyclePeriod, JournalEntry } from '@/types';
import { Button, Card, Field, Pill } from '@/ui';
import type { EntryPatch } from '../hooks/useDiary';
import styles from './diary.module.css';

const FEELINGS: readonly Feeling[] = ['good', 'so_so', 'bad'];
const CYCLE_PERIODS: readonly JournalCyclePeriod[] = [
  'pre_menstrual',
  'during_menstrual',
  'post_menstrual',
  'other_phase',
  'unknown',
];
/** The note on the diary card is short (the ТЗ asks for 280 characters). */
export const NOTE_MAX = 280;
/** A symptom ticked on the card counts as "moderate" (2): the same level the journal suggestion uses. */
const MARKED = 2;

type Props = {
  date: string;
  entry: JournalEntry | null;
  visibility: JournalFieldVisibility;
  onChange: (patch: EntryPatch) => void;
  /** Folds the card away (the diary of today). */
  onCollapse?: () => void;
};

// «Як шкіра сьогодні?» (Figma 09 вечір): how the skin feels, what was noticed and a short note.
// Every tap is saved at once; the button at the bottom confirms it for the person.
// The cycle and shaving fields appear only when they are switched on
// for this person; nothing here depends on sex.
export function SkinCard({ date, entry, visibility, onChange, onCollapse }: Props) {
  const symptoms = entry?.symptoms ?? {};
  const isMarked = (key: SymptomKey) => (symptoms[key] ?? 0) > 0;

  // "saved" lasts until something on the card changes
  const snapshot = entry ? JSON.stringify(entry) : null;
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const saved = snapshot !== null && confirmed === snapshot;

  const toggleSymptom = (key: SymptomKey) => {
    const next = { ...symptoms };
    if (isMarked(key)) delete next[key];
    else next[key] = MARKED;
    onChange({ symptoms: next });
  };

  return (
    <Card title={t('diary.skinTitle')} tone="lavender">
      <div className={styles.pills} role="radiogroup" aria-label={t('diary.skinTitle')}>
        {FEELINGS.map((feeling) => (
          <Pill
            key={feeling}
            kind="radio"
            name={`feeling-${date}`}
            value={feeling}
            label={t(`journal.feelingOption.${feeling}`)}
            selected={entry?.feeling === feeling}
            onChange={() => onChange({ feeling })}
          />
        ))}
      </div>

      <span className="caps" id={`noticed-${date}`}>
        {t('diary.noticed')}
      </span>
      <div className={styles.pills} role="group" aria-labelledby={`noticed-${date}`}>
        {SYMPTOM_KEYS.map((key) => (
          <Pill
            key={key}
            kind="checkbox"
            name={`symptom-${date}`}
            value={key}
            label={t(`journal.symptom.${key}`)}
            selected={isMarked(key)}
            onChange={() => toggleSymptom(key)}
          />
        ))}
      </div>

      {visibility.cyclePeriod ? (
        <>
          <span className="caps" id={`cycle-${date}`}>
            {t('diary.cycle')}
          </span>
          <div className={styles.pills} role="radiogroup" aria-labelledby={`cycle-${date}`}>
            {CYCLE_PERIODS.map((period) => (
              <Pill
                key={period}
                kind="radio"
                name={`cycle-${date}`}
                value={period}
                label={t(`journal.cycleOption.${period}`)}
                selected={entry?.cyclePeriod === period}
                onChange={() => onChange({ cyclePeriod: period })}
              />
            ))}
          </div>
        </>
      ) : null}

      {visibility.shavingIrritation ? (
        <>
          <span className="caps" id={`shaving-${date}`}>
            {t('diary.shaving')}
          </span>
          <div className={styles.pills} role="radiogroup" aria-labelledby={`shaving-${date}`}>
            {([0, 1, 2, 3] as const).map((level) => (
              <Pill
                key={level}
                kind="radio"
                name={`shaving-${date}`}
                value={String(level)}
                label={t(`journal.intensity.${level}`)}
                selected={entry?.shavingIrritation === level}
                onChange={() => onChange({ shavingIrritation: level })}
              />
            ))}
          </div>
        </>
      ) : null}

      <Field
        label={t('diary.note')}
        placeholder={t('diary.notePlaceholder')}
        value={entry?.note ?? ''}
        maxLength={NOTE_MAX}
        rows={2}
        onChange={(note) => onChange({ note })}
      />
      <Button
        fullWidth
        variant={saved ? 'secondary' : 'primary'}
        {...(saved ? { icon: 'check' as const } : {})}
        disabled={snapshot === null}
        onClick={() => setConfirmed(snapshot)}
      >
        {saved ? t('diary.skinSaved') : t('diary.skinSave')}
      </Button>
      {onCollapse ? (
        <Button fullWidth variant="text" onClick={onCollapse}>
          {t('diary.skinCollapse')}
        </Button>
      ) : null}
    </Card>
  );
}
