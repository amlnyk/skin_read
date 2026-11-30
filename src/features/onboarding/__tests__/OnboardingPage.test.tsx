import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { TestProviders } from '@/test/helpers/TestProviders';
import { createTestStore } from '@/test/helpers/fakes';
import { OnboardingPage } from '../pages/OnboardingPage';

function setup() {
  const store = createTestStore();
  const router = createMemoryRouter(
    [
      { path: '/onboarding', element: <OnboardingPage /> },
      { path: '/test', element: <p>test screen</p> },
      { path: '/login', element: <p>login screen</p> },
    ],
    { initialEntries: ['/onboarding'] },
  );
  render(
    <TestProviders store={store}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { store, router };
}

describe('OnboardingPage', () => {
  it('is one screen: the title, what the app does and the way in', () => {
    setup();
    expect(screen.getByRole('heading', { name: t('onboarding.welcomeTitle') })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: t('onboarding.whatsNext') })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: t('onboarding.back') })).not.toBeInTheDocument();
  });

  it('"Почати" remembers the welcome and opens the test', () => {
    const { store, router } = setup();
    fireEvent.click(screen.getByRole('button', { name: t('onboarding.begin') }));
    expect(store.getState().onboarding.completed).toBe(true);
    expect(router.state.location.pathname).toBe('/test');
  });

  it('the account button opens the login screen', () => {
    const { store, router } = setup();
    fireEvent.click(
      screen.getByRole('button', {
        name: `${t('onboarding.loginQuestion')} ${t('onboarding.loginAction')}`,
      }),
    );
    expect(router.state.location.pathname).toBe('/login');
    expect(store.getState().onboarding.completed).toBe(false);
  });
});
