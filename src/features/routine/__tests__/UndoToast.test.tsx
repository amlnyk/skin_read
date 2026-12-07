import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UndoToast } from '../components/UndoToast';

afterEach(() => vi.useRealTimers());

describe('UndoToast', () => {
  it('offers the way back and leaves by itself after 5 seconds', () => {
    vi.useFakeTimers();
    const onUndo = vi.fn();
    const onExpire = vi.fn();
    render(<UndoToast message="m" actionLabel="undo" onUndo={onUndo} onExpire={onExpire} />);
    fireEvent.click(screen.getByRole('button', { name: 'undo' }));
    expect(onUndo).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(4999));
    expect(onExpire).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onExpire).toHaveBeenCalledOnce();
  });
});
