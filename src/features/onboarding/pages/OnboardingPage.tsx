import { Navigate, useNavigate } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import { useAppStore } from '@/store';
import { Button, Logo, SectionBar } from '@/ui';
import styles from '../styles/onboarding.module.css';

const FEATURES: ReadonlyArray<{ tone: string; title: MessageKey; text: MessageKey }> = [
  { tone: 'eucalyptus', title: 'onboarding.featureTest', text: 'onboarding.featureTestText' },
  { tone: 'lavender', title: 'onboarding.featureRoutine', text: 'onboarding.featureRoutineText' },
  { tone: 'apricot', title: 'onboarding.featureScan', text: 'onboarding.featureScanText' },
];

// Figma 01 «Привітання»: the logo, the big title, what the app does in three lines and the way in.
// Shown once: the flag is saved in the store, the guard sends the user here until it is set.
export function OnboardingPage() {
  const navigate = useNavigate();
  const complete = useAppStore((state) => state.actions.onboarding.complete);
  const completed = useAppStore((state) => state.onboarding.completed);
  const hasProfile = useAppStore((state) => state.profile !== null);

  // Someone who already has a profile has nothing to do on the greeting (a saved link, a reload).
  if (completed && hasProfile) return <Navigate to="/" replace />;

  const start = () => {
    complete();
    navigate('/test', { replace: true });
  };

  return (
    <main className={styles.page}>
      <Logo variant="compact" label={t('brand.name')} />
      <h1 className={styles.hero}>{t('onboarding.welcomeTitle')}</h1>

      <section className={styles.features} aria-labelledby="whats-next">
        <SectionBar id="whats-next">{t('onboarding.whatsNext')}</SectionBar>
        <ol className={styles.list}>
          {FEATURES.map((feature, index) => (
            <li key={feature.title} className={styles.item}>
              <span className={`${styles.number} ${styles[feature.tone]}`} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className={styles.itemText}>
                <span className={styles.itemTitle}>{t(feature.title)}</span>
                <span className={styles.itemLine}>{t(feature.text)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.actions}>
        <Button fullWidth onClick={start}>
          {t('onboarding.begin')}
        </Button>
        {/* Opens the login screen with a local account (decision 2026-11-26). */}
        <Button
          fullWidth
          variant="secondary"
          onClick={() => navigate('/login', { state: { mode: 'signin' } })}
        >
          {`${t('onboarding.loginQuestion')} ${t('onboarding.loginAction')}`}
        </Button>
      </div>
    </main>
  );
}
