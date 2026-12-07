import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { t } from '@/i18n';
import { useAppStore } from '@/store';
import { Button, Header, TextInput } from '@/ui';
import { validateLogin, type LoginErrors } from '../utils/loginForm';
import styles from '../styles/onboarding.module.css';

// A short pause so the button shows "signing in" like a real login does.
const SIGN_IN_DELAY_MS = 700;

// Login with a local account (decision 2026-11-26): there is no server yet, so the email is
// kept on this device only and the password is checked for length but never saved.
// When real accounts arrive, only `signIn` changes; the screen stays the same.
export function LoginPage() {
  const navigate = useNavigate();
  const completed = useAppStore((state) => state.onboarding.completed);
  const back = useBack(completed ? '/profile' : '/onboarding');
  const hasProfile = useAppStore((state) => state.profile !== null);
  // Set by the offer after the test: where the person was going.
  const next = (useLocation().state as { next?: string } | null)?.next;
  const goBack = next ? () => navigate(next, { replace: true }) : back;
  const after = next ?? (hasProfile ? '/' : '/test');
  const setOnboarding = useAppStore((state) => state.actions.onboarding.set);
  const complete = useAppStore((state) => state.actions.onboarding.complete);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  // After the first attempt the hints follow the typing, so they disappear once fixed.
  const update = (nextEmail: string, nextPassword: string) => {
    if (checked) setErrors(validateLogin(nextEmail, nextPassword));
  };

  const signIn = () => {
    const found = validateLogin(email, password);
    setChecked(true);
    setErrors(found);
    if (found.email || found.password) return;
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setOnboarding({ completed: true, accountEmail: email.trim() });
      navigate(after, { replace: true });
    }, SIGN_IN_DELAY_MS);
  };

  const continueAsGuest = () => {
    complete();
    navigate(after, { replace: true });
  };

  return (
    <main className={styles.page}>
      <Header back={{ onClick: goBack, label: t('onboarding.back') }} label={t('login.label')} />
      <h1 className={`${styles.hero} ${styles.title}`}>{t('login.title')}</h1>
      <p className={styles.subtitle}>{t('login.subtitle')}</p>

      <div className={styles.form}>
        <TextInput
          type="email"
          autoComplete="email"
          label={t('login.email')}
          value={email}
          maxLength={254}
          error={errors.email ? t('login.emailError') : undefined}
          onChange={(value) => {
            setEmail(value);
            update(value, password);
          }}
        />
        <TextInput
          type="password"
          autoComplete="current-password"
          label={t('login.password')}
          placeholder={t('login.passwordPlaceholder')}
          value={password}
          maxLength={128}
          error={errors.password ? t('login.passwordError') : undefined}
          onChange={(value) => {
            setPassword(value);
            update(email, value);
          }}
        />
      </div>

      <div className={styles.actions}>
        <Button fullWidth onClick={signIn} disabled={busy}>
          {busy ? t('login.busy') : t('login.submit')}
        </Button>
        <Button fullWidth variant="secondary" onClick={continueAsGuest}>
          {t('login.guest')}
        </Button>
      </div>
    </main>
  );
}
