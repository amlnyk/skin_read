import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { Layout, sectionOf } from '../components/Layout';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="*" element={<div>stub</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return within(screen.getByRole('navigation', { name: t('nav.label') }));
}

describe('Layout', () => {
  it('has three tabs: diary, scanner, profile', () => {
    const nav = renderAt('/');
    const links = nav.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      t('nav.home'),
      t('nav.scan'),
      t('nav.profile'),
    ]);
    expect(nav.getByRole('link', { name: t('nav.home') })).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the diary tab active on the routine, calendar and day screens', () => {
    const nav = renderAt('/calendar');
    expect(nav.getByRole('link', { name: t('nav.home') })).toHaveAttribute('aria-current', 'page');
  });

  it('maps paths to sections', () => {
    expect(sectionOf('/routine')).toBe('diary');
    expect(sectionOf('/day/2026-01-01')).toBe('diary');
    expect(sectionOf('/scan/history')).toBe('scan');
    expect(sectionOf('/profile/skin')).toBe('profile');
  });
});
