import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARE_CONFIRM_MS, ShareButton } from './ShareButton';

const original = { clipboard: navigator.clipboard, share: navigator.share };

function setNavigator(values: { clipboard?: unknown; share?: unknown }) {
  Object.defineProperty(navigator, 'clipboard', { value: values.clipboard, configurable: true });
  Object.defineProperty(navigator, 'share', { value: values.share, configurable: true });
}

async function press() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button'));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setNavigator(original);
});

describe('ShareButton', () => {
  it('copies the text, says Copied!, then goes back to Share', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator({ clipboard: { writeText } });
    render(<ShareButton text="Day 1 summary" />);
    expect(screen.getByRole('button').textContent).toBe('Share');

    await press();
    expect(writeText).toHaveBeenCalledWith('Day 1 summary');
    expect(screen.getByRole('button').textContent).toBe('Copied!');

    act(() => {
      vi.advanceTimersByTime(SHARE_CONFIRM_MS);
    });
    expect(screen.getByRole('button').textContent).toBe('Share');
  });

  it('opens the share sheet when the clipboard is refused', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) }, share });
    render(<ShareButton text="hi" />);
    await press();
    expect(share).toHaveBeenCalledWith({ text: 'hi' });
    expect(screen.getByRole('button').textContent).toBe('Shared!');
  });

  it('says so when nothing works', async () => {
    setNavigator({});
    render(<ShareButton text="hi" />);
    await press();
    expect(screen.getByRole('button').textContent).toBe("Couldn't copy");
  });
});
