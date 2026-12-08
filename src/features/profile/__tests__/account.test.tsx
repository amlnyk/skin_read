import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t, type MessageKey } from '@/i18n';
import { checkPassword, loadAccount, saveAccount } from '@/lib/account';
import { loadAvatar } from '@/lib/avatar';
import { createMemoryAdapter } from '@/lib/storage';
import { renderApp } from '@/test/helpers/appHarness';

afterEach(cleanup);

async function open() {
  const storage = createMemoryAdapter();
  await saveAccount(storage, { name: 'Anna', email: 'anna@example.com', password: 'secret1' });
  const view = renderApp('/profile', { services: { storage } });
  view.store.getState().actions.onboarding.set({ accountEmail: 'anna@example.com' });
  fireEvent.click(await screen.findByRole('button', { name: t('account.edit') }));
  await screen.findByRole('heading', { name: t('account.editTitle') });
  return { ...view, storage };
}

const type = (key: MessageKey, value: string) =>
  fireEvent.change(screen.getByLabelText(t(key)), { target: { value } });
const press = (key: MessageKey) => fireEvent.click(screen.getByRole('button', { name: t(key) }));

describe('editing the local account', () => {
  it('changes nothing without the current password', async () => {
    const { storage } = await open();
    type('account.name', 'Olha');
    type('account.currentPassword', 'wrong-one');
    press('account.save');
    expect(await screen.findByText(t('account.wrongCurrent'))).toBeInTheDocument();
    expect(loadAccount(storage)?.name).toBe('Anna');
  });

  it('saves the name, the email and a new password', async () => {
    const { storage, store } = await open();
    type('account.name', 'Olha');
    type('login.email', 'olha@example.com');
    type('account.newPassword', 'secret2');
    type('account.currentPassword', 'secret1');
    press('account.save');
    expect(await screen.findByText(t('account.saved'))).toBeInTheDocument();
    const account = loadAccount(storage);
    expect(account).toMatchObject({ name: 'Olha', email: 'olha@example.com' });
    expect(account && (await checkPassword(account, 'secret2'))).toBe(true);
    expect(store.getState().onboarding.accountEmail).toBe('olha@example.com');
  });

  it('removes the account and signs out', async () => {
    const { storage, store, router } = await open();
    type('account.currentPassword', 'secret1');
    press('account.remove');
    await waitFor(() => expect(router.state.location.pathname).toBe('/profile'));
    expect(loadAccount(storage)).toBeNull();
    expect(store.getState().onboarding.accountEmail).toBeUndefined();
  });
});

describe('the profile photo', () => {
  const openPhoto = async (storage: ReturnType<typeof createMemoryAdapter>) => {
    renderApp('/profile', { services: { storage } });
    fireEvent.click(await screen.findByRole('button', { name: t('avatar.button') }));
  };

  it('asks before the first photo; "not now" keeps nothing', async () => {
    const storage = createMemoryAdapter();
    await openPhoto(storage);
    press('avatar.notNow');
    expect(loadAvatar(storage).allowed).toBe(false);
  });

  it('remembers the agreement and does not ask again', async () => {
    const storage = createMemoryAdapter();
    await openPhoto(storage);
    press('avatar.allow');
    expect(loadAvatar(storage).allowed).toBe(true);
    cleanup();
    await openPhoto(storage);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
