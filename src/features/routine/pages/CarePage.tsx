import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { ActionCard, Button, EmptyState, Modal } from '@/ui';
import { useCare } from '../hooks/useCare';
import styles from './CarePage.module.css';

// Figma 08 «Є засоби?», shown as a pop-up (author's decision, 2026-12-08): asked once after the first result. "Yes" builds the routine with every
// step still to choose and opens the scanner; "No" builds the base routine; "Skip" builds
// nothing: the diary offers to build the routine later. Nothing is bought or added automatically.
export function CarePage() {
  const navigate = useNavigate();
  const care = useCare();
  // Only a routine that existed when the screen opened sends the person to the editor; a choice
  // made here navigates by itself.
  const [builtOnOpen] = useState(() => care.setup.scenario !== null && care.routines.length > 0);

  if (!care.profile || !care.analysis) {
    return (
      <section className={styles.page}>
        <h1 className={styles.title}>{t('careStart.title')}</h1>
        <EmptyState title={t('care.needsProfile')}>
          <Button onClick={() => navigate('/test')}>{t('care.startTest')}</Button>
        </EmptyState>
      </section>
    );
  }

  if (builtOnOpen) return <Navigate to="/routine" replace />;

  // "replace" takes the pop-up's own history entry.
  const leave = (to: string) => navigate(to, { replace: true });

  return (
    <Modal
      title={t('careStart.title')}
      tone="ink"
      onClose={() => leave('/')}
      actions={
        <Button fullWidth variant="secondary" onClick={() => leave('/')}>
          {t('careStart.skip')}
        </Button>
      }
    >
      <p className={styles.text}>{t('careStart.text')}</p>
      <div className={styles.choices}>
        <ActionCard
          size="m"
          tone="apricot"
          icon="scan"
          title={t('careStart.have')}
          text={t('careStart.haveText')}
          onClick={() => {
            care.build('partial', []);
            leave('/scan');
          }}
        />
        <ActionCard
          size="m"
          tone="eucalyptus"
          icon="cal"
          title={t('careStart.none')}
          text={t('careStart.noneText')}
          onClick={() => {
            care.build('none', []);
            leave('/');
          }}
        />
      </div>
    </Modal>
  );
}
