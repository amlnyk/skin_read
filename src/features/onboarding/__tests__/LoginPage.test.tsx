import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { TestProviders } from '@/test/helpers/TestProviders';
import { createTestServices, createTestStore } from '@/test/helpers/fakes';
import { ACCOUNT_KEY, saveAccount } from '@/lib/account';
import { createMemoryAdapter } from '@/lib/storage';
import { LoginPage } from '../pages/LoginPage';

function setup(storage = createMemoryAdapter()) {
  const store = createTestStore();
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      { path: '/onboarding', element: <p>onboarding</p> },
      { path: '/test', element: <p>test screen</p> },
      { path: '/', element: <p>home</p> },
    ],
    { initialEntries: ['/login'] },
  );
  render(
    <TestProviders store={store} services={createTestServices({ storage })}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { store, router, storage };
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('LoginPage', () => {
  afterEach(cleanup);

  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const fill = (email: string, password: string) => {
    type(t('login.email'), email);
    type(t('login.password'), password);
  };

  it('shows hints and stays on the screen when the form is wrong', () => {
    const { store, router } = setup();
    fill('anna', '123');
    press(t('profile.createAccount'));
    expect(screen.getByText(t('login.emailError'))).toBeInTheDocument();
    expect(screen.getByText(t('login.passwordError'))).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(store.getState().onboarding.accountEmail).toBeUndefined();
  });

  it('creates the account: the password is never saved as it was typed', async () => {
    const { store, router, storage } = setup();
    type(t('account.name'), 'Anna');
    fill('anna@example.com', 'secret1');
    press(t('profile.createAccount'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/test'));
    expect(store.getState().onboarding).toEqual({
      completed: true,
      accountEmail: 'anna@example.com',
    });
    const saved = storage.getItem(ACCOUNT_KEY);
    expect(saved.ok && saved.value).toContain('Anna');
    expect(JSON.stringify(saved)).not.toContain('secret1');
  });

  it('signs in only with the right password', async () => {
    const storage = createMemoryAdapter();
    await saveAccount(storage, { name: '', email: 'anna@example.com', password: 'secret1' });
    const { store, router } = setup(storage);
    fill('anna@example.com', 'secret2');
    press(t('login.submit'));
    expect(await screen.findByRole('alert')).toHaveTextContent(t('account.wrong'));
    expect(store.getState().onboarding.accountEmail).toBeUndefined();

    fill('Anna@example.com', 'secret1');
    press(t('login.submit'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/test'));
    expect(store.getState().onboarding.accountEmail).toBe('anna@example.com');
  });

  it('lets the person choose; signing in without an account is not possible', () => {
    setup();
    press(t('login.submit'));
    expect(screen.getByRole('status')).toHaveTextContent(t('account.none'));
    expect(screen.getByRole('button', { name: t('login.submit') })).toBeDisabled();
    press(t('profile.createAccount'));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('does not overwrite the account of the device', async () => {
    const storage = createMemoryAdapter();
    await saveAccount(storage, { name: '', email: 'anna@example.com', password: 'secret1' });
    setup(storage);
    press(t('profile.createAccount'));
    expect(screen.getByRole('status')).toHaveTextContent(t('account.exists'));
    expect(screen.getByRole('button', { name: t('profile.createAccount') })).toBeDisabled();
  });

  it('"Back" returns to onboarding', () => {
    const { router } = setup();
    press(t('onboarding.back'));
    expect(router.state.location.pathname).toBe('/onboarding');
  });
});
