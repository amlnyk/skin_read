import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { disclaimer } from '@/content';
import { t, type MessageKey } from '@/i18n';
import { useServices } from '@/lib/services';
import type { ProfileNote } from '@/logic/profile';
import { QUESTION_IDS, SAFETY_MESSAGE_IDS, safetyNoteId } from '@/schemas';
import { useAppStore, useAppStoreApi } from '@/store';
import { ActionCard, Button, Card, DoctorBanner, MedicalDisclaimer, Modal } from '@/ui';
import { ChipsCard } from '../components/ChipsCard';
import { EmergencyScreen } from '../components/EmergencyScreen';
import { ProfileCard } from '../components/ProfileCard';
import { SkinDetails } from '../components/SkinDetails';
import { useProfileBuilder } from '../hooks/useProfileBuilder';
import { optionLabel } from '../utils/labels';
import { shortDate, summarizeProfile } from '../utils/profileSummary';
import styles from './ResultPage.module.css';

// Service notes: the ids come from the algorithm, the interface texts from i18n.
const NOTE_KEYS: Record<ProfileNote, MessageKey> = {
  type_unsure_retest: 'profile.noteTypeUnsureRetest',
  suggest_cycle_diary: 'profile.noteSuggestCycleDiary',
};

// Figma 07 «Результат тесту» (and 07 see_doctor): the proposed profile in one card, «Головне
// зараз» opening the details (07c), what to look for and what to avoid. It is saved only when
// the user goes on to the routine.
export function ResultPage() {
  const { content, clock } = useServices();
  const { built, confirm } = useProfileBuilder();
  const navigate = useNavigate();
  const [acknowledged, setAcknowledged] = useState(false);
  const [details, setDetails] = useState(false);
  const careScenario = useAppStore((state) => state.careSetup.scenario);
  const hasProfile = useAppStore((state) => state.profile !== null);
  const email = useAppStore((state) => state.onboarding.accountEmail);
  const [offerAccount, setOfferAccount] = useState(false);
  const store = useAppStoreApi();
  const [leaving, setLeaving] = useState(false);

  if (!built) return leaving ? null : <Navigate to="/test" replace />;

  const { profile, analysis } = built;
  const bundle = content.bundle;
  const questions = bundle.questionnaire;
  const messageText = (id: string) =>
    bundle.safetyMessages.find((message) => message.id === id)?.text ?? null;

  if (analysis.mode === 'emergency' && !acknowledged) {
    return (
      <EmergencyScreen
        message={messageText(SAFETY_MESSAGE_IDS.emergency)}
        onAcknowledge={() => setAcknowledged(true)}
      />
    );
  }

  if (details) {
    return (
      <div className={styles.screen}>
        <SkinDetails
          profile={profile}
          analysis={analysis}
          bundle={bundle}
          onClose={() => setDetails(false)}
        />
      </div>
    );
  }

  const summary = summarizeProfile(profile, analysis, bundle);
  const seeDoctor = analysis.mode === 'see_doctor' || analysis.mode === 'emergency';
  const hasNotes = analysis.notes.length > 0 || analysis.minorMode;

  // The first confirmed profile leads to the question about the care the user already has.
  const nextPath = careScenario === null ? '/care' : '/routine';

  // Someone without an account is first offered one; the result is saved either way.
  const onNext = () => {
    if (!email) {
      setOfferAccount(true);
      return;
    }
    confirm();
    navigate(nextPath);
  };

  const leaveOffer = (toLogin: boolean) => {
    setLeaving(true);
    confirm();
    // "replace" takes the dialog's own history entry.
    if (toLogin) navigate('/login', { replace: true, state: { next: nextPath } });
    else navigate(nextPath, { replace: true });
  };

  // Leaving without saving: the answers are dropped and the saved profile (if any) stays as it was.
  const discard = () => {
    setLeaving(true);
    store.getState().actions.testDraft.clear();
    navigate(hasProfile ? '/profile' : '/', { replace: true });
  };

  return (
    <div className={styles.screen}>
      <main className={styles.page}>
        <span className="caps">{t('profile.eyebrow')}</span>
        <h1 className={`display-l ${styles.heading}`}>{t('profile.resultHeading')}</h1>

        {seeDoctor ? <DoctorBanner message={messageText(SAFETY_MESSAGE_IDS.seeDoctor)} /> : null}

        <ProfileCard
          summary={summary}
          look="result"
          heading={t('profile.resultCard', { date: shortDate(clock.now()) })}
        />

        <ActionCard
          tone="ink"
          size="m"
          eyebrow={t('profile.priorityLabel')}
          title={t(summary.priorityKey)}
          onClick={() => setDetails(true)}
        />

        <ChipsCard
          title={t('profile.lookForTitle')}
          tone="eucalyptus"
          groups={summary.lookForGroups}
        />
        <ChipsCard title={t('profile.avoidTitle')} tone="apricot" groups={summary.avoidGroups} />

        {analysis.restrictions.medicalNotes.length > 0 ? (
          <Card title={t('profile.medicalTitle')} tone="lavender">
            <ul className={styles.list}>
              {analysis.restrictions.medicalNotes.map((flag) => (
                <li key={flag}>
                  <strong>{optionLabel(questions, QUESTION_IDS.safetyFlags, flag)}</strong>
                  <p>{messageText(safetyNoteId(flag)) ?? t('common.contentPending')}</p>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {hasNotes ? (
          <Card title={t('profile.notesTitle')} tone="ink" variant="dashed">
            <ul className={styles.list}>
              {analysis.minorMode ? <li>{t('profile.minorNote')}</li> : null}
              {analysis.notes.map((note) => (
                <li key={note}>{t(NOTE_KEYS[note])}</li>
              ))}
            </ul>
          </Card>
        ) : null}

        <MedicalDisclaimer text={disclaimer.text} />
        <Button fullWidth onClick={onNext}>
          {t('profile.nextRoutine')}
        </Button>
        <Button fullWidth variant="text" onClick={discard}>
          {t('profile.discardResult')}
        </Button>
      </main>
      {offerAccount ? (
        <Modal
          title={t('profile.saveOfferTitle')}
          onClose={() => setOfferAccount(false)}
          actions={
            <>
              <Button fullWidth onClick={() => leaveOffer(true)}>
                {t('profile.createAccount')}
              </Button>
              <Button fullWidth variant="text" onClick={() => leaveOffer(false)}>
                {t('profile.saveOfferLater')}
              </Button>
            </>
          }
        >
          <p>{t('profile.saveOfferText')}</p>
        </Modal>
      ) : null}
    </div>
  );
}
