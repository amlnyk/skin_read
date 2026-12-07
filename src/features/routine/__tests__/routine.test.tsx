import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { buildProfile } from '@/logic/profile';
import { type ContentBundle, type TestAnswers } from '@/schemas';
import {
  createFixedClock,
  createRealContent,
  createSequentialIds,
  createTestServices,
  createTestStore,
} from '@/test/helpers/fakes';
import { PERSONAS } from '@/test/data/personas';
import {
  BASE_INFOS,
  OPT_ACID,
  OPT_ANTI_AGE,
  OPT_BREAKOUTS,
  OPT_HYDRATE_AM,
} from '@/test/data/routineContent';
import { TestProviders } from '@/test/helpers/TestProviders';
import { CarePage, RoutineEditorPage } from '../index';

const NOW = new Date(2026, 5, 10, 12, 0, 0).getTime(); // noon of a local day
const real = createRealContent('demo');

const GROUP = {
  id: 'group-a',
  source: 'test fixture',
  reviewStatus: 'draft' as const,
  nameUk: 'Тестова група',
  description: null,
  patterns: [],
};

// The real questionnaire (for the labels) with test routine records.
function bundleWith(routineSteps: ContentBundle['routineSteps']): ContentBundle {
  return { ...real.bundle, ingredientGroups: [GROUP], routineSteps };
}
const FIXTURE = bundleWith([...BASE_INFOS, OPT_BREAKOUTS, OPT_ANTI_AGE, OPT_HYDRATE_AM, OPT_ACID]);

type Store = ReturnType<typeof createTestStore>;

function profileOf(answers: TestAnswers, revision = 1) {
  return buildProfile(answers, FIXTURE, NOW, {
    id: 'saved-profile',
    revision,
    createdAt: '2026-01-01T12:00:00.000Z',
  }).profile;
}

function savedProfile(store: Store, answers: TestAnswers, revision = 1) {
  act(() => {
    store.getState().actions.profile.set(profileOf(answers, revision));
    // the last test is finished: its answers stay in the draft, like in the app
    store.getState().actions.testDraft.set({
      answers,
      currentQuestionId: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    });
  });
}

function setup(
  options: {
    bundle?: ContentBundle;
    store?: Store;
    now?: number;
    path?: string;
    prepare?: (store: Store) => void;
  } = {},
) {
  const store = options.store ?? createTestStore();
  options.prepare?.(store);
  const router = createMemoryRouter(
    [
      { path: '/care', element: <CarePage /> },
      { path: '/routine', element: <RoutineEditorPage /> },
      { path: '/care/analysis', element: <h1>analysis stub</h1> },
      { path: '/', element: <h1>today stub</h1> },
      { path: '/test', element: <h1>test stub</h1> },
      { path: '/scan', element: <h1>scan stub</h1> },
    ],
    { initialEntries: [options.path ?? '/care'] },
  );
  const services = createTestServices({
    content: { ...real, bundle: options.bundle ?? FIXTURE },
    clock: createFixedClock(options.now ?? NOW),
    ids: createSequentialIds('id'),
  });
  render(
    <TestProviders services={services} store={store}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { store, router };
}

/** A saved profile and the answer «Ні, збери базову рутину»: the editor opens. */
function built(answers: TestAnswers, bundle?: ContentBundle) {
  const context = setup({ bundle, prepare: (store) => savedProfile(store, answers) });
  fireEvent.click(screen.getByRole('button', { name: new RegExp(t('careStart.none')) }));
  act(() => {
    void context.router.navigate('/routine');
  });
  return context;
}

const stepNames = () =>
  screen
    .getAllByRole('button', { name: /^Перемістити:/ })
    .map((button) => /^Перемістити: (.*?)\./.exec(button.getAttribute('aria-label') ?? '')?.[1]);
const evening = () =>
  fireEvent.click(screen.getByRole('radio', { name: t('routineEditor.evening') }));

describe('«Є засоби?» (08)', () => {
  it('without a profile asks to take the test', () => {
    setup();
    expect(screen.getByText(t('care.needsProfile'))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t('care.startTest') }));
    expect(screen.getByRole('heading', { name: 'test stub' })).toBeInTheDocument();
  });

  it('has the three answers', () => {
    setup({ prepare: (store) => savedProfile(store, PERSONAS.T1) });
    expect(screen.getByRole('heading', { name: t('careStart.title') })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: new RegExp(t('careStart.have')) }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: new RegExp(t('careStart.none')) }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('careStart.skip') })).toBeInTheDocument();
  });

  it('"Ні": the base routine is built and the diary opens', () => {
    const { store, router } = setup({ prepare: (s) => savedProfile(s, PERSONAS.T1) });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('careStart.none')) }));
    expect(store.getState().careSetup.scenario).toBe('none');
    expect(store.getState().routine).toHaveLength(2);
    expect(router.state.location.pathname).toBe('/');
  });

  it('"Так": every step is still to choose and the scanner opens; nothing is added by itself', () => {
    const { store, router } = setup({ prepare: (s) => savedProfile(s, PERSONAS.T1) });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('careStart.have')) }));
    expect(store.getState().careSetup.scenario).toBe('partial');
    const steps = store.getState().routine.flatMap((routine) => routine.steps);
    expect(steps.every((step) => step.productId === undefined)).toBe(true);
    expect(router.state.location.pathname).toBe('/scan');
  });

  it('"Пропустити" builds nothing and leads to the diary', () => {
    const { store } = setup({ prepare: (s) => savedProfile(s, PERSONAS.T1) });
    fireEvent.click(screen.getByRole('button', { name: t('careStart.skip') }));
    expect(store.getState().careSetup.scenario).toBeNull();
    expect(store.getState().routine).toHaveLength(0);
  });

  it('when the routine exists /care leads to the editor', () => {
    const { router } = built(PERSONAS.T1);
    act(() => {
      void router.navigate('/care');
    });
    expect(router.state.location.pathname).toBe('/routine');
  });
});

describe('the routine editor (12)', () => {
  it('T1: three morning steps; the optional evening step comes from the content', () => {
    built(PERSONAS.T1);
    expect(stepNames()).toHaveLength(3);
    evening();
    expect(stepNames()).toEqual(['Очищення', 'Зволоження', 'title opt-breakouts']);
  });

  it('moves a step with the arrow keys and says where it went', () => {
    const { store } = built(PERSONAS.T1);
    const handle = screen.getByRole('button', { name: /^Перемістити: Очищення/ });
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(stepNames()[1]).toBe('Очищення');
    expect(
      screen.getByText(t('routineEditor.moved', { name: 'Очищення', number: 2 })),
    ).toBeInTheDocument();
    const am = store.getState().routine.find((routine) => routine.slot === 'am');
    expect(am?.steps.find((step) => step.order === 1)?.category).toBe('cleanser');
    // the first step cannot go up
    fireEvent.keyDown(screen.getByRole('button', { name: /^Перемістити: Зволоження/ }), {
      key: 'ArrowUp',
    });
    expect(stepNames()[0]).toBe('Зволоження');
  });

  it('removes a step', () => {
    built(PERSONAS.T1);
    fireEvent.click(
      screen.getByRole('button', { name: t('routineEditor.remove', { name: 'Сонцезахист' }) }),
    );
    expect(stepNames()).toEqual(['Очищення', 'Зволоження']);
  });

  it('adds a step from the sheet; sunscreen is not offered in the evening', () => {
    built(PERSONAS.T1);
    evening();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('routineEditor.add')) }));
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.queryByText(t('category.sunscreen'))).toBeNull();
    const mask = sheet.getByText(t('category.mask')).closest('details')!;
    fireEvent.click(within(mask).getByText(t('routineEditor.addThis')));
    expect(stepNames()).toContain(t('category.mask'));
  });

  it('offers serum and toner as optional chips only in the standard mode', () => {
    built(PERSONAS.T1);
    expect(screen.getByText(t('routineEditor.optionalTitle'))).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', {
        name: t('routineEditor.optionalAdd', { name: t('category.serum') }),
      }),
    );
    expect(stepNames()).toContain(t('category.serum'));
  });

  it('T5a (see a doctor): no optional chips', () => {
    built(PERSONAS.T5a);
    expect(screen.queryByText(t('routineEditor.optionalTitle'))).toBeNull();
  });

  it("T8: the note about the doctor's scheme", () => {
    built(PERSONAS.T8);
    expect(screen.getByText(t('care.noteFollowDoctorScheme'))).toBeInTheDocument();
  });

  it('a rebuild asks first and puts the routine back', () => {
    built(PERSONAS.T1);
    fireEvent.click(
      screen.getByRole('button', { name: t('routineEditor.remove', { name: 'Сонцезахист' }) }),
    );
    fireEvent.click(screen.getByRole('button', { name: t('routineEditor.rebuild') }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: t('care.rebuildConfirm') }),
    );
    expect(stepNames()).toHaveLength(3);
  });

  it('"Готово" goes back to the diary', () => {
    const { router } = built(PERSONAS.T1);
    fireEvent.click(screen.getByRole('button', { name: t('routineEditor.done') }));
    expect(router.state.location.pathname).toBe('/');
  });
});
