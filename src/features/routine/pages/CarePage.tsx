import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { ActionCard, Button, EmptyState, Pattern } from '@/ui';
import { useCare } from '../hooks/useCare';
import styles from './CarePage.module.css';

// Figma 08 «Є засоби?»: asked once after the first result. "Yes" builds the routine with every
// step still to choose and opens the scanner; "No" builds the base routine; "Skip" builds it
// too, so the diary is never empty. Nothing is bought or added automatically.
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

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{t('careStart.title')}</h1>
      <p className={styles.text}>{t('careStart.text')}</p>
      <Pattern kind="checker" />
      <ActionCard
        tone="apricot"
        icon="scan"
        title={t('careStart.have')}
        text={t('careStart.haveText')}
        onClick={() => {
          care.build('partial', []);
          navigate('/scan');
        }}
      />
      <ActionCard
        tone="eucalyptus"
        icon="cal"
        title={t('careStart.none')}
        text={t('careStart.noneText')}
        onClick={() => {
          care.build('none', []);
          navigate('/');
        }}
      />
      <div className={styles.skip}>
        <Button
          fullWidth
          variant="secondary"
          onClick={() => {
            care.build('skipped', []);
            navigate('/');
          }}
        >
          {t('careStart.skip')}
        </Button>
      </div>
    </section>
  );
}
