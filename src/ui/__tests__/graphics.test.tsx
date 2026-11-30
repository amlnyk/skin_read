import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon, ICON_NAMES, Pattern } from '../index';

describe('Icon', () => {
  it('has all 19 icons of the design system', () => {
    expect(ICON_NAMES).toHaveLength(19);
  });

  it('is hidden from screen readers without a label', () => {
    const { container } = render(<Icon name="check" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '24');
  });

  it('is an image with a name when labelled', () => {
    render(<Icon name="alert" label="warning" size={32} />);
    const icon = screen.getByRole('img', { name: 'warning' });
    expect(icon).toHaveAttribute('width', '32');
  });
});

describe('Pattern', () => {
  it.each(['checker', 'waves', 'swirl'] as const)('%s is decorative and drawn', (kind) => {
    const { container } = render(<Pattern kind={kind} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-pattern', kind);
    expect(svg?.querySelectorAll('path, polygon, rect').length).toBeGreaterThan(1);
  });
});
