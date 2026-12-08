import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { t, type MessageKey } from '@/i18n';
import { checkPassword, loadAccount, saveAccount } from '@/lib/account';
import { useServices } from '@/lib/services';
import { useAppStore } from '@/store';
import { Button, Header, TextInput } from '@/ui';
import { validateLogin, type LoginErrors } from '../utils/loginForm';
import styles from '../styles/onboarding.module.css';

// The local account (see @/lib/account). The person chooses to sign in or to create one; without a
// choice the form follows what is on the device. One account per device: it is never overwritten.
export function LoginPage() {
  const navigate = useNavigate();
  const { storage } = useServices();
  const completed = useAppStore((state) => state.onboarding.completed);
  const back = useBack(completed ? '/profile' : '/onboarding');
  const hasProfile = useAppStore((state) => state.profile !== null);
  // Set by the offer after the test: where the person was going.
  const state = useLocation().state as { next?: string; mode?: 'signin' | 'create' } | null;
  const next = state?.next;
  const goBack = next ? () => navigate(next, { replace: true }) : back;
  const after = next ?? (hasProfile ? '/' : '/test');
  const setOnboarding = useAppStore((state) => state.actions.onboarding.set);
  const complete = useAppStore((state) => state.actions.onboarding.complete);
  const [account] = useState(() => loadAccount(storage));
  const [mode, setMode] = useState(() => state?.mode ?? (account ? 'signin' : 'create'));
  const signingIn = mode === 'signin';
  // The chosen way is not possible here: say so and offer the other one.
  const blocked = signingIn ? !account : Boolean(account);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<MessageKey | null>(null);

  // After the first attempt the hints follow the typing, so they disappear once fixed.
  const update = (nextEmail: string, nextPassword: string) => {
    setFailure(null);
    if (checked) setErrors(validateLogin(nextEmail, nextPassword));
  };

  const fail = (key: MessageKey) => {
    setFailure(key);
    setBusy(false);
  };

  const submit = async () => {
    if (blocked) return;
    const found = validateLogin(email, password);
    setChecked(true);
    setErrors(found);
    if (found.email || found.password) return;
    setBusy(true);
    try {
      if (signingIn && account) {
        const same = account.email.toLowerCase() === email.trim().toLowerCase();
        if (!same || !(await checkPassword(account, password))) return fail('account.wrong');
      } else if (!(await saveAccount(storage, { name, email, password }))) {
        return fail('account.unavailable');
      }
    } catch {
      return fail('account.unavailable');
    }
    setOnboarding({ completed: true, accountEmail: account?.email ?? email.trim() });
    navigate(after, { replace: true });
  };

  const continueAsGuest = () => {
    complete();
    navigate(after, { replace: true });
  };

  return (
    <main className={styles.page}>
      <Header back={{ onClick: goBack, label: t('onboarding.back') }} label={t('login.label')} />
      <h1 className={`${styles.hero} ${styles.title}`}>
        {t(signingIn ? 'login.title' : 'account.createTitle')}
      </h1>
      <p className={styles.subtitle}>{t('login.subtitle')}</p>
      {blocked ? <p role="status">{t(signingIn ? 'account.none' : 'account.exists')}</p> : null}

      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void submit();
        }}
      >
        {signingIn ? null : (
          <TextInput
            autoComplete="name"
            label={t('account.name')}
            value={name}
            maxLength={60}
            onChange={setName}
          />
        )}
        <TextInput
          type="email"
          autoComplete="username"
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
          autoComplete={signingIn ? 'current-password' : 'new-password'}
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
        {/* lets the keyboard's "enter" send the form */}
        <button type="submit" hidden />
      </form>
      {failure ? <p role="alert">{t(failure)}</p> : null}

      <div className={styles.actions}>
        <Button fullWidth onClick={() => void submit()} disabled={busy || blocked}>
          {busy ? t('login.busy') : t(signingIn ? 'login.submit' : 'profile.createAccount')}
        </Button>
        <Button
          fullWidth
          variant="text"
          onClick={() => {
            setMode(signingIn ? 'create' : 'signin');
            setFailure(null);
          }}
        >
          {t(signingIn ? 'profile.createAccount' : 'login.submit')}
        </Button>
        <Button fullWidth variant="secondary" onClick={continueAsGuest}>
          {t('login.guest')}
        </Button>
      </div>
    </main>
  );
}
