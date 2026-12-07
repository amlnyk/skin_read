import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import type { ContentProvider } from '@/lib/ports';
import type { TestAnswers } from '@/schemas';
import { TestProviders } from '@/test/helpers/TestProviders';
import {
  createEmptyBundle,
  createMemoryAdapter,
  createRealContent,
  createTestContent,
  createTestServices,
  createTestStore,
} from '@/test/helpers/fakes';
import { TestPage } from '../pages/TestPage';

// The real result screen lives in features/profile; here a stub marks where the test ends.
function ResultStub() {
  return <h1>result</h1>;
}

type Options = {
  adapter?: ReturnType<typeof createMemoryAdapter>;
  content?: ContentProvider;
  path?: string;
};

function setup({
  adapter = createMemoryAdapter(),
  content = createRealContent(),
  path = '/test',
}: Options = {}) {
  const store = createTestStore(adapter);
  const router = createMemoryRouter(
    [
      { path: '/test', element: <TestPage /> },
      { path: '/test/result', element: <ResultStub /> },
    ],
    { initialEntries: [path] },
  );
  render(
    <TestProviders services={createTestServices({ content })} store={store}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { store, router, adapter };
}

// Starts the test from a given question with given answers (as if the user had got there).
function prefill(
  store: ReturnType<typeof createTestStore>,
  currentQuestionId: string,
  answers: TestAnswers,
) {
  act(() => {
    store.getState().actions.testDraft.set({
      answers,
      currentQuestionId,
      startedAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    });
  });
}

const heading = (name: string) => screen.getByRole('heading', { name });
const choose = (role: 'radio' | 'checkbox', name: string) =>
  fireEvent.click(screen.getByRole(role, { name }));
const next = () => fireEvent.click(screen.getByRole('button', { name: t('test.next') }));
const back = () => fireEvent.click(screen.getByRole('button', { name: t('test.back') }));

const Q_AGE = 'Скільки тобі років?';
const Q_SEX = 'Стать';
const Q_WASH = 'Як почувається шкіра через пів години після вмивання, якщо нічого не наносити?';
const Q_GOALS = 'Чого ти хочеш від догляду?';
const Q_SAFETY = 'Чи стосується тебе щось із цього?';

// The answers of every required question before the one that is being tested.
const BEHAVIOUR: TestAnswers = {
  q_after_wash: 'comfortable',
  q_pores: 'barely_visible',
  q_flaking: 'no',
  q_tight_oily: 'no',
  q_new_product: 'not_tried',
  q_noticed: ['dull_uneven'],
};
const REQUIRED_DONE: TestAnswers = {
  ...BEHAVIOUR,
  q3_goals: ['hydrate'],
  q4_reactions: ['none_noticed'],
};

describe('the first question', () => {
  it('shows the age question first, with progress, without "Back"; it is optional so it can be skipped', () => {
    setup();
    expect(heading(Q_AGE)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: t('test.progressLabel') })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
    expect(screen.queryByRole('button', { name: t('test.back') })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('test.skip') })).toBeInTheDocument();
    expect(screen.getByText(t('test.optional'))).toBeInTheDocument();
  });

  it('a required question keeps "Next" off until an answer is chosen', () => {
    const { store } = setup();
    prefill(store, 'q_after_wash', {});
    expect(heading(Q_WASH)).toBeInTheDocument();
    expect(screen.getByText(t('test.required'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('test.next') })).toBeDisabled();
    expect(screen.queryByRole('button', { name: t('test.skip') })).not.toBeInTheDocument();

    choose('radio', 'Стягнута, хочеться нанести крем');
    expect(screen.getByRole('button', { name: t('test.next') })).toBeEnabled();
  });

  it('shows the hint of the author under the title, and no invented option descriptions', () => {
    const { store } = setup();
    prefill(store, 'q_after_wash', {});
    expect(screen.getByText(/Умий обличчя м’яким засобом/)).toBeInTheDocument();
    expect(screen.queryByText(t('common.contentPending'))).not.toBeInTheDocument();
  });

  it('saves every answer at once (autosave) with ISO dates', () => {
    const { store } = setup();
    choose('radio', '25–34');
    const draft = store.getState().testDraft;
    expect(draft.answers).toEqual({ q10_age_band: '25_34' });
    expect(draft.currentQuestionId).toBe('q10_age_band');
    expect(draft.startedAt).toBe('1970-01-01T00:00:00.000Z');
    expect(draft.updatedAt).toBe('1970-01-01T00:00:00.000Z');
  });
});

describe('moving between questions', () => {
  it('"Next" opens the next question and "Back" returns with the choice kept', () => {
    setup();
    choose('radio', '18–24');
    next();
    expect(heading(Q_SEX)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');

    back();
    expect(heading(Q_AGE)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '18–24' })).toBeChecked();
  });

  it('the question is remembered: a reload in the middle of the test returns to the same question', () => {
    const adapter = createMemoryAdapter();
    setup({ adapter });
    choose('radio', '18–24');
    next();
    choose('radio', 'Жіноча');
    next();
    expect(heading(Q_WASH)).toBeInTheDocument();
    choose('radio', 'Комфортно, нічого не відчуваю');

    cleanup(); // the page is closed
    setup({ adapter }); // and opened again over the same saved data
    expect(heading(Q_WASH)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Комфортно, нічого не відчуваю' })).toBeChecked();
    back();
    expect(screen.getByRole('radio', { name: 'Жіноча' })).toBeChecked();
  });

  it('starts from the first question when the saved question no longer exists', () => {
    const { store } = setup();
    prefill(store, 'a_question_that_was_removed', {});
    expect(heading(Q_AGE)).toBeInTheDocument();
  });
});

describe('exclusive options and free text', () => {
  it('question 4: "No" clears "Retinoids", then "Acids" clears "No"', () => {
    const { store } = setup();
    prefill(store, 'q4_reactions', { ...REQUIRED_DONE, q4_reactions: [] });
    choose('checkbox', 'Так, на ретиноїди (ретинол, ретиналь, третиноїн)');
    choose('checkbox', 'Ні, не помічала(-в)');
    expect(
      screen.getByRole('checkbox', { name: 'Так, на ретиноїди (ретинол, ретиналь, третиноїн)' }),
    ).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ні, не помічала(-в)' })).toBeChecked();
    expect(store.getState().testDraft.answers.q4_reactions).toEqual(['none_noticed']);

    choose('checkbox', 'Так, на кислоти (AHA, BHA, PHA)');
    expect(screen.getByRole('checkbox', { name: 'Ні, не помічала(-в)' })).not.toBeChecked();
    expect(store.getState().testDraft.answers.q4_reactions).toEqual(['acids']);
  });

  it('"Other" opens a text field that is saved and disappears with the option', () => {
    const { store } = setup();
    prefill(store, 'q3_goals', {});
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    choose('checkbox', 'Інше (вкажи своє)');
    const field = screen.getByRole('textbox', { name: t('test.otherLabel') });
    fireEvent.change(field, { target: { value: 'Свій варіант' } });
    expect(store.getState().testDraft.answers['q3_goals:other:text']).toBe('Свій варіант');

    fireEvent.change(field, { target: { value: '' } });
    expect(store.getState().testDraft.answers).not.toHaveProperty('q3_goals:other:text');

    fireEvent.change(field, { target: { value: 'Ще раз' } });
    choose('checkbox', 'Інше (вкажи своє)'); // deselected
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(store.getState().testDraft.answers).not.toHaveProperty('q3_goals:other:text');
  });
});

describe('the cycle question and the effects', () => {
  const ANSWERS = { ...REQUIRED_DONE, q5_avoid: ['none'] };

  it('"Not relevant" does not open the effects', () => {
    const { store } = setup();
    prefill(store, 'q6_1_cycle', ANSWERS);
    choose('radio', 'Не актуально для мене (більше не питаємо)');
    next();
    expect(heading(Q_SAFETY)).toBeInTheDocument();
    expect(store.getState().testDraft.answers).not.toHaveProperty('q6_1_effects');
  });

  it('"Yes, before menstruation" opens the effects, and "Back" from them returns to the cycle question', () => {
    const { store } = setup();
    prefill(store, 'q6_1_cycle', ANSWERS);
    choose('radio', 'Так, перед менструацією');
    next();
    expect(screen.getByRole('checkbox', { name: 'Більше висипань' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: t('common.contentPending') }),
    ).not.toBeInTheDocument();
    back();
    expect(screen.getByRole('radio', { name: 'Так, перед менструацією' })).toBeChecked();
  });

  it('changing the cycle answer to "Not relevant" drops the effects that were chosen before', () => {
    const { store } = setup();
    prefill(store, 'q6_1_cycle', {
      ...ANSWERS,
      q6_1_cycle: 'pre_menstrual',
      q6_1_effects: ['oilier'],
    });
    choose('radio', 'Не актуально для мене (більше не питаємо)');
    expect(store.getState().testDraft.answers).toEqual({
      ...ANSWERS,
      q6_1_cycle: 'not_relevant',
    });
  });

  it('the cycle questions are not asked after the answer "Male"', () => {
    const { store } = setup();
    prefill(store, 'q6_sex', { q6_sex: 'male' });
    choose('radio', 'Чоловіча');
    expect(screen.getByRole('radio', { name: 'Чоловіча' })).toBeChecked();
    expect(store.getState().testDraft.answers).toEqual({ q6_sex: 'male' });
  });
});

describe('an option hidden by an earlier answer', () => {
  it('the anti-age goal is not offered under 18, and is offered otherwise', () => {
    const { store } = setup();
    prefill(store, 'q3_goals', { ...BEHAVIOUR, q10_age_band: 'under_18' });
    expect(heading(Q_GOALS)).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Пружність, менше зморшок' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Зволожити шкіру, менше стягнутості й лущення' }),
    ).toBeInTheDocument();
    cleanup();

    const adult = setup();
    prefill(adult.store, 'q3_goals', { ...BEHAVIOUR, q10_age_band: '18_24' });
    expect(screen.getByRole('checkbox', { name: 'Пружність, менше зморшок' })).toBeInTheDocument();
  });
});

describe('the whole test', () => {
  function answerRequiredAndSkipTheRest() {
    for (let step = 0; step < 20; step += 1) {
      if (screen.queryByRole('heading', { name: 'result' })) return;
      const skip = screen.queryByRole('button', { name: t('test.skip') });
      if (skip) {
        fireEvent.click(skip);
        continue;
      }
      const first = document.querySelector('input');
      if (!first) throw new Error('a required question must have options');
      fireEvent.click(first);
      fireEvent.click(screen.getByRole('button', { name: /^(Далі|Завершити)$/ }));
    }
  }

  it('can be finished by answering only the required questions (age, sex, cycle and the safety block skipped)', () => {
    const { store, router } = setup();
    answerRequiredAndSkipTheRest();

    expect(screen.getByRole('heading', { name: 'result' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/test/result');
    const draft = store.getState().testDraft;
    expect(draft.currentQuestionId).toBeNull();
    expect(draft.startedAt).not.toBeNull();
    expect(Object.keys(draft.answers)).toEqual([
      'q_after_wash',
      'q_pores',
      'q_flaking',
      'q_tight_oily',
      'q_new_product',
      'q_noticed',
      'q3_goals',
      'q4_reactions',
      'q5_avoid',
      'q7_products_count',
      'q8_care_time',
    ]);
  });

  it('the last question offers "Finish" instead of "Next"', () => {
    const { store } = setup();
    prefill(store, 'q9_safety_flags', {});
    expect(screen.getByRole('button', { name: t('test.finish') })).toBeEnabled();
    expect(screen.queryByRole('button', { name: t('test.next') })).not.toBeInTheDocument();
  });

  it('the safety block explains itself and can be skipped', () => {
    const { store } = setup();
    prefill(store, 'q9_safety_flags', {});
    expect(
      screen.getByText('Ці відповіді роблять рекомендації безпечнішими; їх можна пропустити'),
    ).toBeInTheDocument();
    expect(screen.getByText(t('test.optional'))).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Вагітність або плануєш вагітність' }),
    ).toBeInTheDocument();
    // it is the last question: skipping finishes, and the first missing required one comes back
    fireEvent.click(screen.getByRole('button', { name: t('test.skip') }));
    expect(heading(Q_WASH)).toBeInTheDocument();
  });

  it('after the end the raw answers stay saved for the profile', () => {
    const { store } = setup();
    answerRequiredAndSkipTheRest();
    expect(Object.keys(store.getState().testDraft.answers)).toHaveLength(11);
  });

  it('a finished test sends /test to the result', async () => {
    const { router } = setup();
    answerRequiredAndSkipTheRest();
    await act(async () => {
      await router.navigate('/test');
    });
    expect(router.state.location.pathname).toBe('/test/result');
  });

  it('the finished test is remembered after a reload', () => {
    const adapter = createMemoryAdapter();
    setup({ adapter });
    answerRequiredAndSkipTheRest();
    cleanup();
    const again = setup({ adapter, path: '/test/result' });
    expect(screen.getByRole('heading', { name: 'result' })).toBeInTheDocument();
    expect(again.router.state.location.pathname).toBe('/test/result');
  });
});

describe('edge cases of the content', () => {
  it('without any visible question (public policy: the texts are not approved yet) says it is being prepared', () => {
    setup({ content: createRealContent('public') });
    expect(screen.getByText(t('test.empty'))).toBeInTheDocument();
  });

  it('a question of type "text" is drawn from its data too', () => {
    const content = createTestContent({
      bundle: {
        ...createEmptyBundle(),
        questionnaire: [
          {
            id: 'free',
            source: 'test',
            reviewStatus: 'draft',
            type: 'text',
            text: 'Free text question',
            description: 'Some hint',
            required: true,
            options: [],
            showIf: null,
          },
        ],
      },
    });
    const { store } = setup({ content });
    expect(screen.getByText('Some hint')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('test.finish') })).toBeDisabled();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'My words' } });
    expect(store.getState().testDraft.answers).toEqual({ free: 'My words' });
    fireEvent.click(screen.getByRole('button', { name: t('test.finish') }));
    expect(screen.getByRole('heading', { name: 'result' })).toBeInTheDocument();
  });

  it('finishing with a required answer missing returns to that question', () => {
    const { store } = setup();
    // 11 questions are required, but only the last visible one is open and "finished" is pressed
    prefill(store, 'q9_safety_flags', { q10_age_band: '18_24' });
    fireEvent.click(screen.getByRole('button', { name: t('test.finish') }));
    expect(heading(Q_WASH)).toBeInTheDocument();
    expect(store.getState().testDraft.currentQuestionId).toBe('q_after_wash');
  });
});

describe('a scoped test (changing one group on the profile screen)', () => {
  const FULL: TestAnswers = {
    ...REQUIRED_DONE,
    q5_avoid: ['none'],
    q7_products_count: '1_2',
    q8_care_time: 'morning_evening',
  };

  it('asks only the questions of the group and then goes to the result', () => {
    const { store, router } = setup({ path: '/test?only=q3_goals' });
    prefill(store, 'q3_goals', FULL);

    expect(heading(Q_GOALS)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '1');
    expect(screen.queryByRole('button', { name: t('test.back') })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: t('test.finish') }));
    expect(router.state.location.pathname).toBe('/test/result');
    expect(store.getState().testDraft.currentQuestionId).toBeNull();
    expect(store.getState().testDraft.answers).toEqual(FULL);
  });

  it('the cycle effects join the group only when the cycle answer opens them', () => {
    const { store } = setup({ path: '/test?only=q6_1_cycle,q6_1_effects' });
    prefill(store, 'q6_1_cycle', { ...FULL, q6_1_cycle: 'pre_menstrual' });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '2');
  });

  it('unknown ids in the address are ignored: the group is just empty', () => {
    const { store } = setup({ path: '/test?only=nonsense' });
    prefill(store, 'q3_goals', FULL);
    expect(screen.getByText(t('test.empty'))).toBeInTheDocument();
  });
});
