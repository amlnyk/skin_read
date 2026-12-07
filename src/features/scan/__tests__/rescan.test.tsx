import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { compositions } from '@/test/data/inciFixtures';
import { PERSONAS } from '@/test/data/personas';
import { renderApp } from '@/test/helpers/appHarness';

afterEach(cleanup);

describe('the same composition checked again', () => {
  it('updates its record instead of adding a double', async () => {
    const { store, router } = renderApp('/scan', { persona: PERSONAS.T1 });
    const check = async () => {
      await act(() => router.navigate('/scan/review', { state: { text: compositions.F2 } }));
      fireEvent.click(await screen.findByRole('button', { name: t('scan.reviewDone') }));
      await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/scan\/result\//));
      return router.state.location.pathname;
    };
    const first = await check();
    const second = await check();
    expect(second).toBe(first);
    expect(store.getState().scans).toHaveLength(1);
  });
});
