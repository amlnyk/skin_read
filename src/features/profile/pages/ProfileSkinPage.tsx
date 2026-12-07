import { useBack } from '@/lib/useBack';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { analyzeSavedProfile, answersFromProfile } from '@/logic/profile';
import { QUESTION_IDS } from '@/schemas';
import { useAppStore, useAppStoreApi } from '@/store';
import { Button, Card, Modal } from '@/ui';
import { SkinDetails } from '../components/SkinDetails';
import { ValueGroup } from '../components/ValueGroup';
import { groupValues, PROFILE_GROUPS, type ProfileGroup } from '../utils/describeProfile';
import styles from './ProfilePage.module.css';

const SENSITIVE_QUESTIONS: string[] = [
  QUESTION_IDS.sex,
  QUESTION_IDS.cycle,
  QUESTION_IDS.cycleEffects,
];

// /profile/skin (Figma 07c for the saved profile): the details of the skin, then the answers of
// the test with «Змінити» per group and the deletion of the sensitive answers (sex and cycle).
export function ProfileSkinPage() {
  const goBack = useBack('/profile');
  const { content, clock } = useServices();
  const store = useAppStoreApi();
  const navigate = useNavigate();
  const profile = useAppStore((state) => state.profile);
  const answers = useAppStore((state) => state.testDraft.answers);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const bundle = content.bundle;

  const analysis = useMemo(
    () => (profile ? analyzeSavedProfile(profile, answers, bundle) : null),
    [profile, answers, bundle],
  );

  if (!profile || !analysis) return <Navigate to="/profile" replace />;

  const nowIso = () => new Date(clock.now()).toISOString();

  // "Change": the profile becomes the answers again and only this group of questions is asked.
  const change = (group: ProfileGroup) => {
    const { actions, testDraft } = store.getState();
    actions.testDraft.set({
      // The behaviour answers (type, states) stay in the draft; the profile fills the rest.
      answers: { ...testDraft.answers, ...answersFromProfile(profile) },
      currentQuestionId: group.questionIds[0] ?? null,
      startedAt: nowIso(),
      updatedAt: nowIso(),
    });
    navigate(`/test?only=${group.questionIds.join(',')}`);
  };

  // Sex and cycle are sensitive: they leave the profile and the saved answers.
  const deleteSensitive = () => {
    const { actions, testDraft } = store.getState();
    actions.profile.update({
      sex: null,
      cycle: { status: null, phases: [], effects: [] },
      revision: profile.revision + 1,
      updatedAt: nowIso(),
    });
    actions.testDraft.update({
      answers: Object.fromEntries(
        Object.entries(testDraft.answers).filter(([key]) => !SENSITIVE_QUESTIONS.includes(key)),
      ),
    });
    setConfirmingDelete(false);
  };

  return (
    <>
      <SkinDetails typeOnly profile={profile} analysis={analysis} bundle={bundle} onClose={goBack}>
        <Card title={t('profile.answersTitle')} tone="lavender">
          <p className={styles.text}>
            {t('profile.updatedAt', {
              date: new Date(profile.updatedAt).toLocaleDateString('uk-UA'),
            })}
          </p>
          {PROFILE_GROUPS.map((group) => (
            <ValueGroup
              key={group.id}
              title={t(group.titleKey)}
              values={groupValues(group.id, profile, bundle)}
              action={
                <Button
                  variant="text"
                  onClick={() => change(group)}
                  ariaLabel={t('profile.changeGroup', { group: t(group.titleKey) })}
                >
                  {t('profile.change')}
                </Button>
              }
            />
          ))}
          <Button
            fullWidth
            variant="secondary"
            icon="trash"
            onClick={() => setConfirmingDelete(true)}
          >
            {t('profile.deleteSensitive')}
          </Button>
        </Card>
      </SkinDetails>

      {confirmingDelete ? (
        <Modal
          title={t('profile.deleteTitle')}
          onClose={() => setConfirmingDelete(false)}
          actions={
            <>
              <Button fullWidth variant="accent" icon="trash" onClick={deleteSensitive}>
                {t('profile.deleteConfirm')}
              </Button>
              <Button fullWidth variant="secondary" onClick={() => setConfirmingDelete(false)}>
                {t('profile.deleteCancel')}
              </Button>
            </>
          }
        >
          <p>{t('profile.deleteText')}</p>
        </Modal>
      ) : null}
    </>
  );
}
