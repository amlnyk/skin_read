import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import { useServices } from '@/lib/services';
import { useBack } from '@/lib/useBack';
import { ADDABLE_CATEGORIES, canAddCategory, type RoutineNote } from '@/logic/routine';
import { useAppStore } from '@/store';
import type { ProductCategory, RoutineStep, Slot } from '@/types';
import { Button, EmptyState, Header, Modal, Segmented, Sheet, Icon } from '@/ui';
import { UndoToast } from '../components/UndoToast';
import { EditableStep } from '../components/EditableStep';
import { useCare } from '../hooks/useCare';
import { categoryName, stepName } from '../utils/describe';
import styles from './RoutineEditorPage.module.css';

// Optional steps the person may add herself (never added automatically, CLAUDE.md principle 3).
const OPTIONAL: readonly ProductCategory[] = ['serum', 'toner_essence'];

const NOTE_KEYS: Record<RoutineNote, MessageKey> = {
  follow_doctor_scheme: 'care.noteFollowDoctorScheme',
  no_extra_steps: 'care.noteNoExtraSteps',
};

// Figma 12 «Моя рутина · редагування»: the order of the steps (drag or arrow keys), removing a
// step, «+ Додати крок» and the optional steps, «Готово» back to the diary.
export function RoutineEditorPage() {
  const navigate = useNavigate();
  const goBack = useBack('/');
  const [removed, setRemoved] = useState<{ id: string; slot: Slot; steps: RoutineStep[] } | null>(
    null,
  );
  const { content } = useServices();
  const care = useCare();
  const products = useAppStore((state) => state.products);
  const [slot, setSlot] = useState<Slot>('am');
  const [adding, setAdding] = useState(false);
  const [confirmingRebuild, setConfirmingRebuild] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  if (!care.profile || !care.analysis) return <Navigate to="/care" replace />;
  if (care.setup.scenario === null || care.routines.length === 0) {
    return <Navigate to="/care" replace />;
  }

  const routine = care.routines.find((item) => item.slot === slot);
  const steps = routine ? [...routine.steps].sort((a, b) => a.order - b.order) : [];
  const present = new Set(steps.map((step) => step.category));
  // Optional steps only in the standard mode and without medical notes (CLAUDE.md, routine).
  const optionalAllowed =
    care.analysis.mode === 'standard' && care.analysis.restrictions.medicalNotes.length === 0;
  const optional = optionalAllowed
    ? OPTIONAL.filter((category) => !present.has(category) && canAddCategory(slot, category))
    : [];

  const shift = (stepId: string, delta: -1 | 1) => {
    const index = steps.findIndex((step) => step.id === stepId);
    const target = index + delta;
    if (index === -1 || target < 0 || target >= steps.length) return;
    care.moveTo(slot, stepId, target);
    const step = steps[index];
    if (step) {
      setAnnouncement(
        t('routineEditor.moved', { name: stepName(step, content.bundle), number: target + 1 }),
      );
    }
  };

  const aboutCategory = (category: string) =>
    content.bundle.routineSteps.find((item) => item.kind === 'base' && item.category === category)
      ?.purpose ??
    content.bundle.productCategories.find((item) => item.category === category)?.description ??
    t('common.contentPending');

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: goBack, label: t('journal.back') }}
        label={t('routineEditor.label')}
      />
      <h1 className="display-l">{t('routineEditor.title')}</h1>
      <Segmented
        label={t('routineEditor.slotsLabel')}
        name="routine-slot"
        value={slot}
        onChange={setSlot}
        options={[
          { value: 'am', label: t('routineEditor.morning') },
          { value: 'pm', label: t('routineEditor.evening') },
        ]}
      />

      {care.notes.length > 0 ? (
        <ul className={styles.notes}>
          {care.notes.map((note) => (
            <li key={note}>{t(NOTE_KEYS[note])}</li>
          ))}
        </ul>
      ) : null}
      {care.setup.builtForRevision !== care.profile.revision ? (
        <p role="status" className={styles.notes}>
          {t('care.profileChanged')}
        </p>
      ) : null}

      {steps.length === 0 ? <EmptyState title={t('routineEditor.empty')} /> : null}
      <ol className={styles.list}>
        {steps.map((step, index) => {
          const product = step.productId
            ? products.find((item) => item.id === step.productId)
            : undefined;
          return (
            <li key={step.id}>
              <EditableStep
                number={index + 1}
                name={stepName(step, content.bundle)}
                detail={product?.name ?? t('routineEditor.productMissing')}
                hasProduct={Boolean(product)}
                needsChoice={step.status === 'to_choose'}
                onShift={(delta) => shift(step.id, delta)}
                onRemove={() => {
                  setRemoved({ id: step.id, slot, steps });
                  care.remove(slot, step.id);
                }}
              />
            </li>
          );
        })}
      </ol>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>

      <button type="button" className={styles.add} onClick={() => setAdding(true)}>
        <span aria-hidden="true">{'+'}</span> {t('routineEditor.add')}
      </button>

      {optional.length > 0 ? (
        <div className={styles.optional}>
          <span className="caps">{t('routineEditor.optionalTitle')}</span>
          <div className={styles.optionalList}>
            {optional.map((category) => (
              <button
                key={category}
                type="button"
                className={styles.optionalChip}
                aria-label={t('routineEditor.optionalAdd', { name: categoryName(category) })}
                onClick={() => care.add(slot, category)}
              >
                {`+ ${categoryName(category)}`}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className={styles.footer}>
        <Button fullWidth onClick={() => navigate('/')}>
          {t('routineEditor.done')}
        </Button>
        <Button
          fullWidth
          variant="secondary"
          icon="check"
          onClick={() => navigate('/care/analysis')}
        >
          {t('routineEditor.analysis')}
        </Button>
        <Button fullWidth variant="text" onClick={() => setConfirmingRebuild(true)}>
          {t('routineEditor.rebuild')}
        </Button>
      </div>

      {removed ? (
        <UndoToast
          key={removed.id}
          message={t('routineEditor.removed')}
          actionLabel={t('routineEditor.undo')}
          onUndo={() => {
            care.restore(removed.slot, removed.steps);
            setRemoved(null);
          }}
          onExpire={() => setRemoved(null)}
        />
      ) : null}

      {adding ? (
        <Sheet
          title={t('routineEditor.addTitle')}
          titleStyle="accent"
          onClose={() => setAdding(false)}
          closeLabel={t('routineEditor.close')}
        >
          <div className={styles.list}>
            {ADDABLE_CATEGORIES.filter((category) => canAddCategory(slot, category)).map(
              (category) => (
                <details key={category} name="add-category" className={styles.kind}>
                  <summary>
                    <span>{categoryName(category)}</span>
                    <Icon name="next" size={20} />
                  </summary>
                  <p>{aboutCategory(category)}</p>
                  <Button
                    fullWidth
                    icon="plus"
                    onClick={() => {
                      care.add(slot, category);
                      setAdding(false);
                    }}
                  >
                    {t('routineEditor.addThis')}
                  </Button>
                </details>
              ),
            )}
          </div>
        </Sheet>
      ) : null}

      {confirmingRebuild ? (
        <Modal
          title={t('care.rebuildTitle')}
          onClose={() => setConfirmingRebuild(false)}
          actions={
            <>
              <Button
                fullWidth
                variant="accent"
                onClick={() => {
                  care.rebuild();
                  setConfirmingRebuild(false);
                }}
              >
                {t('care.rebuildConfirm')}
              </Button>
              <Button fullWidth variant="secondary" onClick={() => setConfirmingRebuild(false)}>
                {t('care.rebuildCancel')}
              </Button>
            </>
          }
        >
          <p>{t('care.rebuildText')}</p>
        </Modal>
      ) : null}
    </section>
  );
}
