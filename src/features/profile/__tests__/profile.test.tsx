import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { buildProfile } from '@/logic/profile';
import { SAFETY_MESSAGE_IDS, type SkinProfile, type TestAnswers } from '@/schemas';
import { PERSONAS } from '@/test/data/personas';
import { TestProviders } from '@/test/helpers/TestProviders';
import {
  createFixedClock,
  createRealContent,
  createSequentialIds,
  createTestServices,
  createTestStore,
} from '@/test/helpers/fakes';
import { ProfilePage, ResultPage } from '../index';
import { optionLabel } from '../utils/labels';

const NOW = Date.UTC(2026, 0, 1, 12);
const content = createRealContent();
const questions = content.bundle.questionnaire;

function setup(
  path: string,
  policy: 'demo' | 'public' = 'demo',
  prepare?: (store: ReturnType<typeof createTestStore>) => void,
) {
  const store = createTestStore();
  // The result screen sends an unfinished test away at once, so the data must be there before rendering.
  prepare?.(store);
  const router = createMemoryRouter(
    [
      { path: '/test', element: <h1>test stub</h1> },
      { path: '/test/result', element: <ResultPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/care', element: <h1>care stub</h1> },
      { path: '/routine', element: <h1>routine stub</h1> },
    ],
    { initialEntries: [path] },
  );
  const services = createTestServices({
    content: createRealContent(policy),
    clock: createFixedClock(NOW),
    ids: createSequentialIds('profile'),
  });
  render(
    <TestProviders services={services} store={store}>
      <RouterProvider router={router} />
    </TestProviders>,
  );
  return { store, router };
}

const finish = (store: ReturnType<typeof createTestStore>, answers: TestAnswers) =>
  act(() => {
    store.getState().actions.testDraft.set({
      answers,
      currentQuestionId: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    });
  });

// A saved profile built from a persona, as if it had been confirmed before.
function saved(store: ReturnType<typeof createTestStore>, answers: TestAnswers): SkinProfile {
  const { profile } = buildProfile(answers, content.bundle, NOW, {
    id: 'saved-profile',
    revision: 1,
    createdAt: '2026-01-01T12:00:00.000Z',
  });
  act(() => store.getState().actions.profile.set(profile));
  return profile;
}

// A guest is offered an account first; "later" saves the profile and goes on.
const saveAsGuest = () => {
  fireEvent.click(screen.getByRole('button', { name: t('profile.nextRoutine') }));
  fireEvent.click(screen.getByRole('button', { name: t('profile.saveOfferLater') }));
};

const messageText = (id: string) =>
  content.bundle.safetyMessages.find((message) => message.id === id)?.text ?? null;

describe('ResultPage', () => {
  it('sends an unfinished test back to /test', () => {
    const { router } = setup('/test/result');
    expect(router.state.location.pathname).toBe('/test');
  });

  it('T1: a standard result without a banner; the details open with the type and the goals', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T1);
    });

    expect(screen.getByRole('heading', { name: t('profile.resultHeading') })).toBeInTheDocument();
    expect(screen.queryByText(t('profile.doctorBannerTitle'))).not.toBeInTheDocument();
    expect(screen.getByText(t('profile.priorityStandard'))).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('profile.priorityLabel')) }));
    expect(screen.getByRole('heading', { name: t('profile.detailsHeading') })).toBeInTheDocument();
    const oily = content.bundle.skinTypes.find((item) => item.baseType === 'oily');
    expect(screen.getByText(oily?.description ?? '')).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(optionLabel(questions, 'q3_goals', 'reduce_breakouts'))),
    ).toBeInTheDocument();
  });

  it('"Confirm" saves the profile with revision 1 and opens the care question', () => {
    const { store, router } = setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T1);
    });
    expect(store.getState().profile).toBeNull();

    saveAsGuest();
    const profile = store.getState().profile;
    expect(profile?.revision).toBe(1);
    expect(profile?.id).toBe('profile-1');
    expect(profile?.baseType).toBe('oily');
    // no answer about the care yet: the next screen is "Мій догляд"
    expect(router.state.location.pathname).toBe('/care');
  });

  it('"Confirm" opens the routine when the care question was already answered', () => {
    const { router } = setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T1);
      act(() =>
        s
          .getState()
          .actions.careSetup.set({ scenario: 'none', ownedCategories: [], builtForRevision: 1 }),
      );
    });
    saveAsGuest();
    expect(router.state.location.pathname).toBe('/routine');
  });

  it('the profile is not saved until it is confirmed', () => {
    const { store } = setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T1);
    });
    expect(store.getState().profile).toBeNull();
  });

  it('a second confirmation keeps the id and the creation date and adds 1 to the revision', () => {
    const { store } = setup('/test/result', 'demo', (s) => {
      saved(s, PERSONAS.T1);
      finish(s, PERSONAS.T2);
    });
    saveAsGuest();

    const profile = store.getState().profile;
    expect(profile?.id).toBe('saved-profile');
    expect(profile?.revision).toBe(2);
    expect(profile?.createdAt).toBe('2026-01-01T12:00:00.000Z');
    expect(profile?.baseType).toBe('oily');
    expect(profile?.reactions).toEqual(['acids']);
  });

  it('T2: restrictions and the cycle suggestion are shown', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T2);
    });
    const restrictions = screen
      .getByRole('heading', { name: t('profile.avoidTitle') })
      .closest('section') as HTMLElement;
    // short chip names, one per component group
    expect(within(restrictions).getByText(t('profile.avoidChip.acids'))).toBeInTheDocument();
    expect(
      within(restrictions).getAllByText(t('profile.avoidChip.fragrance_essential_oils')),
    ).toHaveLength(1);
    expect(screen.getByText(t('profile.noteSuggestCycleDiary'))).toBeInTheDocument();
  });

  it('T3: answers that disagree give an undefined type and the retest note', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T3);
    });
    expect(screen.getAllByText(t('profile.noteTypeUnsureRetest')).length).toBeGreaterThan(0);
  });

  it('T6: the minor note and the "retest" note', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T6);
    });
    expect(screen.getByText(t('profile.minorNote'))).toBeInTheDocument();
    expect(screen.getByText(t('profile.noteTypeUnsureRetest'))).toBeInTheDocument();
  });

  it('T5a: the doctor banner stands on the result', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T5a);
    });
    expect(screen.getByRole('heading', { name: t('profile.resultHeading') })).toBeInTheDocument();
    expect(screen.getByText(t('profile.doctorBannerTitle'))).toBeInTheDocument();
  });

  it('T5b: only the emergency message and the number, until the user confirms', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T5b);
    });

    expect(
      screen.getByRole('heading', { name: t('profile.emergencyHeading') }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messageText(SAFETY_MESSAGE_IDS.emergency) as string),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '112' })).toHaveAttribute('href', 'tel:112');
    expect(
      screen.queryByRole('heading', { name: t('profile.resultHeading') }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: t('profile.nextRoutine') }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: t('profile.emergencyAck') }));
    expect(screen.getByRole('heading', { name: t('profile.resultHeading') })).toBeInTheDocument();
  });

  it('T5b with only approved content: the number is still there, the text says "being prepared"', () => {
    setup('/test/result', 'public', (s) => {
      finish(s, PERSONAS.T5b);
    });
    expect(screen.getByRole('link', { name: '112' })).toBeInTheDocument();
    expect(screen.getByText(t('common.contentPending'))).toBeInTheDocument();
  });

  it('T8: both flags are medical notes and send to a doctor; the texts are not there yet, so nothing is invented', () => {
    setup('/test/result', 'demo', (s) => {
      finish(s, PERSONAS.T8);
    });
    const section = screen
      .getByRole('heading', { name: t('profile.medicalTitle') })
      .closest('section') as HTMLElement;
    expect(
      within(section).getByText(
        optionLabel(questions, 'q9_safety_flags', 'prescribed_derm_treatment'),
      ),
    ).toBeInTheDocument();
    expect(
      within(section).getByText(optionLabel(questions, 'q9_safety_flags', 'pregnancy_or_planning')),
    ).toBeInTheDocument();
    expect(within(section).getAllByText(t('common.contentPending'))).toHaveLength(2);
    expect(screen.getByText(t('profile.doctorBannerTitle'))).toBeInTheDocument();
  });
});

describe('ProfilePage', () => {
  it('without a profile: says so and offers the test', () => {
    setup('/profile');
    expect(screen.getByText(t('profile.empty'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('profile.startTest') })).toBeInTheDocument();
  });

  it('"Retake" clears the draft but keeps the saved profile until a new one is confirmed', () => {
    const { store, router } = setup('/profile');
    saved(store, PERSONAS.T1);
    finish(store, PERSONAS.T1);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('profile.retakeLink')) }));
    expect(router.state.location.pathname).toBe('/test');
    expect(store.getState().testDraft.answers).toEqual({});
    expect(store.getState().profile?.baseType).toBe('oily');
  });
});
