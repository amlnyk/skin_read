import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import {
  checkPassword,
  loadAccount,
  removeAccount,
  saveAccount,
  type Account,
} from '@/lib/account';
import { removeAvatar } from '@/lib/avatar';
import { useServices } from '@/lib/services';
import { useAppStore } from '@/store';
import { Button, Header, TextInput } from '@/ui';
import styles from './ProfilePage.module.css';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

// Editing the local account: the name, the email, a new password, or removing the account.
// Every change asks for the current password. The skin data is not touched.
export function AccountPage() {
  const { storage } = useServices();
  const signedIn = useAppStore((state) => state.onboarding.accountEmail);
  const [account] = useState(() => loadAccount(storage));
  if (!signedIn || !account) return <Navigate to="/profile" replace />;
  return <AccountForm account={account} />;
}

function AccountForm({ account: saved }: { account: Account }) {
  const { storage } = useServices();
  const navigate = useNavigate();
  const setOnboarding = useAppStore((state) => state.actions.onboarding.set);
  const [account, setAccount] = useState(saved);
  const [name, setName] = useState(saved.name);
  const [email, setEmail] = useState(saved.email);
  const [password, setPassword] = useState('');
  const [current, setCurrent] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);

  /** Runs `action` if the current password is right. */
  const withPassword = async (action: () => Promise<MessageKey | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage((await checkPassword(account, current)) ? await action() : 'account.wrongCurrent');
    } catch {
      setMessage('account.unavailable');
    }
    setBusy(false);
  };

  const save = () => {
    if (!EMAIL.test(email.trim())) return setMessage('login.emailError');
    if (password !== '' && password.length < MIN_PASSWORD) return setMessage('login.passwordError');
    void withPassword(async () => {
      const next = await saveAccount(storage, { name, email, password: password || current });
      if (!next) return 'account.unavailable';
      setAccount(next);
      setOnboarding({ accountEmail: next.email });
      setPassword('');
      setCurrent('');
      return 'account.saved';
    });
  };

  const remove = () =>
    void withPassword(async () => {
      removeAccount(storage);
      removeAvatar(storage);
      setOnboarding({ accountEmail: undefined });
      navigate('/profile', { replace: true });
      return null;
    });

  return (
    <section className={styles.page}>
      <Header back={{ onClick: () => navigate('/profile'), label: t('onboarding.back') }} />
      <h1 className="display-l">{t('account.editTitle')}</h1>
      <TextInput
        label={t('account.name')}
        autoComplete="name"
        value={name}
        maxLength={60}
        onChange={setName}
      />
      <TextInput
        type="email"
        label={t('login.email')}
        autoComplete="username"
        value={email}
        maxLength={254}
        onChange={setEmail}
      />
      <TextInput
        type="password"
        label={t('account.newPassword')}
        hint={t('account.newPasswordHint')}
        autoComplete="new-password"
        value={password}
        maxLength={128}
        onChange={setPassword}
      />
      <TextInput
        type="password"
        label={t('account.currentPassword')}
        autoComplete="current-password"
        value={current}
        maxLength={128}
        onChange={setCurrent}
      />
      {message ? <p role="status">{t(message)}</p> : null}
      <Button fullWidth disabled={busy || current === ''} onClick={save}>
        {t('account.save')}
      </Button>
      <Button fullWidth variant="text" disabled={busy || current === ''} onClick={remove}>
        {t('account.remove')}
      </Button>
    </section>
  );
}
