import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { loadAccount } from '@/lib/account';
import { useServices } from '@/lib/services';
import { analyzeSavedProfile } from '@/logic/profile';
import { useAppStore, useAppStoreApi } from '@/store';
import { ActionCard, Button, Card, EmptyState, Tag, TopBand } from '@/ui';
import { ProfileCard } from '../components/ProfileCard';
import { ProfileHead } from '../components/ProfileHead';
import { shortDate, summarizeProfile } from '../utils/profileSummary';
import styles from './ProfilePage.module.css';

// «Профіль»: the person in the header, signing in, the skin by the test, «Головне зараз», the
// components to look for and to avoid, the ways to the test and the settings.
export function ProfilePage() {
  const { content, storage } = useServices();
  const [account] = useState(() => loadAccount(storage));
  const store = useAppStoreApi();
  const profile = useAppStore((state) => state.profile);
  const answers = useAppStore((state) => state.testDraft.answers);
  const email = useAppStore((state) => state.onboarding.accountEmail);
  const setOnboarding = useAppStore((state) => state.actions.onboarding.set);
  const navigate = useNavigate();
  const bundle = content.bundle;

  const summary = useMemo(() => {
    if (!profile) return null;
    const analysis = analyzeSavedProfile(profile, answers, bundle);
    return summarizeProfile(profile, analysis, bundle);
  }, [profile, answers, bundle]);

  const retake = () => {
    store.getState().actions.testDraft.clear();
    navigate('/test');
  };

  return (
    <section className={styles.page}>
      <h1 className="visually-hidden">{t('profile.myHeading')}</h1>
      <TopBand>
        <ProfileHead name={account?.name || null} email={email} />
      </TopBand>

      {email ? null : (
        <div className={styles.auth}>
          <Button fullWidth onClick={() => navigate('/login', { state: { mode: 'signin' } })}>
            {t('login.submit')}
          </Button>
          <Button
            fullWidth
            variant="secondary"
            onClick={() => navigate('/login', { state: { mode: 'create' } })}
          >
            {t('profile.createAccount')}
          </Button>
        </div>
      )}

      {profile && summary ? (
        <>
          <ProfileCard
            summary={summary}
            look="profile"
            heading={t('profile.byTest', { date: shortDate(profile.updatedAt, false) })}
          />
          <ActionCard
            tone="ink"
            size="m"
            eyebrow={t('profile.priorityLabel')}
            title={t(summary.priorityKey)}
            onClick={() => navigate('/profile/skin')}
          />
          {summary.lookFor.length + summary.avoid.length > 0 ? (
            <Card title={t('profile.componentsTitle')} tone="apricot">
              <ChipsLine title={t('profile.lookForTitle')} labels={summary.lookFor} />
              <ChipsLine title={t('profile.avoidTitle')} labels={summary.avoid} filled />
            </Card>
          ) : null}
        </>
      ) : (
        <EmptyState title={t('profile.empty')}>
          <Button onClick={() => navigate('/test')}>{t('profile.startTest')}</Button>
        </EmptyState>
      )}

      <ActionCard icon="edit" size="m" title={t('profile.retakeLink')} onClick={retake} />
      <ActionCard
        icon="lock"
        size="m"
        title={t('profile.settingsLink')}
        onClick={() => navigate('/profile/settings')}
      />

      {email ? (
        <div className={styles.auth}>
          {account ? (
            <Button fullWidth onClick={() => navigate('/profile/account')}>
              {t('account.edit')}
            </Button>
          ) : null}
          <Button
            fullWidth
            variant="secondary"
            onClick={() => setOnboarding({ accountEmail: undefined })}
          >
            {t('account.signOut')}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function ChipsLine({
  title,
  labels,
  filled = false,
}: {
  title: string;
  labels: readonly string[];
  filled?: boolean;
}) {
  if (labels.length === 0) return null;
  return (
    <div className={styles.chipsLine}>
      <span className="caps">{title}</span>
      <ul className={styles.tags}>
        {labels.map((label) => (
          <li key={label}>
            <Tag tone={filled ? 'apricot' : 'outline'}>{label}</Tag>
          </li>
        ))}
      </ul>
    </div>
  );
}
