import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { ICON_NAMES } from '@/ui';
import { DesignPage } from '../index';

describe('DesignPage', () => {
  it('shows every section of the design foundation', () => {
    render(<DesignPage />);
    const sections = [
      'design.colors',
      'design.type',
      'design.icons',
      'design.patterns',
      'design.logo',
    ] as const;
    for (const key of sections) {
      expect(screen.getByRole('heading', { name: t(key) })).toBeInTheDocument();
    }
    // the compact logo in the header plus the full, inverse and mark variants
    expect(screen.getAllByRole('img', { name: t('design.brand') })).toHaveLength(4);
  });

  it('lists all icons and the three patterns', () => {
    const { container } = render(<DesignPage />);
    for (const name of ICON_NAMES) expect(screen.getByText(name)).toBeInTheDocument();
    expect(container.querySelectorAll('[data-pattern]')).toHaveLength(3);
  });
});
