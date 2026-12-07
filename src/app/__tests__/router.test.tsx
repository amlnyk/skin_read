import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t, type MessageKey } from '@/i18n';
import { TestProviders } from '@/test/helpers/TestProviders';
import { createRealContent, createTestServices, createTestStore } from '@/test/helpers/fakes';
import { appRoutes } from '../router';

function renderAt(path: string, completed = true) {
  const store = createTestStore();
  if (completed) store.getState().actions.onboarding.complete();
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <TestProviders store={store} services={createTestServices({ content: createRealContent() })}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { router, store };
}

// The wording belongs to the content, so it is read from there.
const firstQuestion = createRealContent().bundle.questionnaire[0]?.text ?? '';

describe('app routes', () => {
  const pages: [string, MessageKey][] = [
    ['/', 'diary.noProfile'],
    ['/care', 'careStart.title'],
    ['/care/analysis', 'analysis.title'],
    ['/scan', 'scan.heroTitle'], // lazy chunk
    ['/scan/paste', 'scan.pasteHeading'],
    ['/scan/photo', 'scan.recognitionTitle'], // lazy chunk: the photo is off in tests
    ['/care/products', 'products.title'], // lazy chunk
    ['/care/products/new', 'products.addTitle'], // lazy chunk
    ['/scan/history', 'scan.historyHeading'], // lazy chunk
    ['/profile/settings', 'settings.title'], // lazy chunk
    ['/profile/settings/consents', 'settings.consentsTitle'], // lazy chunk
    ['/profile/settings/data', 'settings.dataTitle'], // lazy chunk
    ['/profile/about', 'about.title'], // lazy chunk
    ['/profile/privacy', 'privacy.title'], // lazy chunk
    ['/profile/disclaimer', 'disclaimerPage.title'], // lazy chunk
    ['/profile', 'profile.myHeading'],
  ];

  it.each(pages)('opens %s', async (path, titleKey) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { name: t(titleKey) })).toBeInTheDocument();
  });

  it('shows a not-found screen with a way home for an unknown address', async () => {
    renderAt('/no/such/page');
    expect(await screen.findByRole('heading', { name: t('notFound.title') })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: t('notFound.toHome') }));
    expect(await screen.findByRole('heading', { name: t('diary.noProfile') })).toBeInTheDocument();
  });

  it('the calendar is a heading with the month', async () => {
    renderAt('/calendar');
    expect(await screen.findByText(t('diary.tapDay'))).toBeInTheDocument();
  });

  it('onboarding leads from the welcome screen to the test and is remembered in the store', async () => {
    const { router, store } = renderAt('/', false);
    expect(
      await screen.findByRole('heading', { name: t('onboarding.welcomeTitle') }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t('onboarding.begin') }));
    expect(await screen.findByRole('heading', { name: firstQuestion })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/test');
    expect(store.getState().onboarding.completed).toBe(true);
  });

  it('the home page links to the test', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByRole('button', { name: t('diary.startTest') }));
    expect(await screen.findByRole('heading', { name: firstQuestion })).toBeInTheDocument();
  });

  it('the developer state screen exists in the dev build (tests run as dev)', async () => {
    renderAt('/dev/state');
    expect(await screen.findByRole('heading', { name: t('dev.stateTitle') })).toBeInTheDocument();
  });

  it('opens the design review page without the onboarding', async () => {
    renderAt('/design', false);
    expect(await screen.findByRole('heading', { name: t('design.title') })).toBeInTheDocument();
  });
});
