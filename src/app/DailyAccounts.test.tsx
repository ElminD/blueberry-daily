// Accounts as the app uses them: playing never needs one, sharing and the leaderboard do.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AccountError, type AccountApi } from '../account/client';
import { withAccountResults } from '../account/merge';
import type { AccountStatus, Leaderboard } from '../account/types';
import { ACCOUNT_OWNER_KEY } from '../account/useAccount';
import { PROGRESS_STORAGE_KEY, emptyProgress, loadProgress, type Progress, type StorageLike } from '../daily/progress';
import { DailyApp } from './DailyApp';

afterEach(cleanup);

function memoryStorage(entries: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

const solved = (day: number) => ({ elapsedMs: 300_000, difficulty: 'easy' as const, completedAt: new Date(2026, 11, 5 + day, 12).toISOString() });
const withSudoku = (...days: number[]): Progress => ({
  ...emptyProgress(),
  greetingSeen: true,
  sudoku: { results: Object.fromEntries(days.map((day) => [String(day), solved(day)])), inProgress: {} },
});

/** A server with one account on it, "Maggie". */
function fakeApi(saved: Progress = emptyProgress(), startAs: string | null = null) {
  let username = startAs;
  const status = (): AccountStatus => ({ accounts: true, codeRequired: false, username });
  const server = { saved, down: false };
  const enter = async ({ username: name }: { username: string }) => {
    username = name;
    return status();
  };
  const board: Leaderboard = {
    tab: 'today',
    rows: [{ rank: 1, username: 'Maggie', points: 420, streak: 4, bestStreak: 6, isYou: true }],
    you: null,
  };
  const api: AccountApi = {
    status: async () => (server.down ? null : status()),
    signUp: vi.fn(enter),
    signIn: vi.fn(enter),
    signOut: vi.fn(async () => {
      username = null;
    }),
    deleteAccount: vi.fn(async () => {
      username = null;
    }),
    sync: vi.fn(async (progress: Progress) => {
      if (server.down) throw new AccountError('No signal', 0);
      server.saved = withAccountResults(progress, server.saved);
      return server.saved;
    }),
    leaderboard: vi.fn(async () => board),
  };
  return { api, server };
}

/** Day 2, at ten in the morning. */
const clock = () => new Date(2026, 11, 7, 10);

async function open(api: AccountApi | null, storage: StorageLike) {
  render(<DailyApp accountApi={api} storage={storage} clock={clock} />);
  await act(async () => {});
}

const stored = (progress: Progress) => ({ [PROGRESS_STORAGE_KEY]: JSON.stringify(progress) });
const sudokuDays = (storage: StorageLike) => Object.keys(loadProgress(storage).sudoku.results);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

async function fillIn(name: string, password = 'a good password') {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  const submit = document.querySelector<HTMLButtonElement>('form button[type=submit]')!;
  await act(async () => void fireEvent.click(submit));
}

describe('without an account', () => {
  test('every game can be played, and the home screen offers signing in', async () => {
    await open(fakeApi().api, memoryStorage(stored(withSudoku())));
    expect(screen.getAllByRole('button', { name: /^Play: / })).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  test('sharing goes to the sign-in screen, then back to the same results', async () => {
    const storage = memoryStorage(stored(withSudoku(2)));
    await open(fakeApi().api, storage);
    click(/: Sudoku$/);
    click('Sign in to share');
    expect(screen.getByText(/Sharing a score needs an account/)).toBeTruthy();
    await fillIn('Maggie');
    expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
    expect(sudokuDays(storage)).toEqual(['2']);
  });

  test('the leaderboard goes to the sign-in screen, then opens', async () => {
    await open(fakeApi().api, memoryStorage(stored(withSudoku())));
    click('Leaderboard');
    expect(screen.getByText(/The leaderboard needs an account/)).toBeTruthy();
    await fillIn('Maggie');
    expect(await screen.findByText('420')).toBeTruthy();
    expect(screen.getByText('4-day streak')).toBeTruthy();
  });
});

describe('on a site with no account server', () => {
  test.each([['no API', null], ['a server that does not answer', { ...fakeApi().api, status: async () => null }]])(
    'with %s, sharing just works and accounts are not mentioned',
    async (_name, api) => {
      await open(api, memoryStorage(stored(withSudoku(2))));
      expect(screen.queryByRole('button', { name: 'Leaderboard' })).toBeNull();
      click(/: Sudoku$/);
      expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
    },
  );
});

describe('signing in', () => {
  test('scores already on the phone go to the new account, and the account brings its own', async () => {
    const { api, server } = fakeApi(withSudoku(1));
    const storage = memoryStorage(stored(withSudoku(2)));
    await open(api, storage);
    click('Sign in');
    await fillIn('Maggie');
    await waitFor(() => expect(sudokuDays(storage)).toEqual(['1', '2']));
    expect(Object.keys(server.saved.sudoku.results)).toEqual(['1', '2']);
  });

  test("someone else's scores on the phone are not added to the account", async () => {
    const { api, server } = fakeApi();
    const storage = memoryStorage({ ...stored(withSudoku(1, 2)), [ACCOUNT_OWNER_KEY]: 'Elmin' });
    await open(api, storage);
    click('Sign in');
    await fillIn('Maggie');
    expect(sudokuDays(storage)).toEqual([]);
    expect(Object.keys(server.saved.sudoku.results)).toEqual([]);
    expect(storage.getItem(ACCOUNT_OWNER_KEY)).toBe('Maggie');
  });

  test('a refusal says why and keeps what was typed', async () => {
    const { api } = fakeApi();
    api.signUp = async () => {
      throw new AccountError('That name is taken.', 409);
    };
    await open(api, memoryStorage(stored(withSudoku())));
    click('Sign in');
    await fillIn('Maggie');
    expect(screen.getByRole('alert').textContent).toBe('That name is taken.');
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Maggie');
  });

  test('short passwords are caught before anything is sent', async () => {
    const { api } = fakeApi();
    await open(api, memoryStorage(stored(withSudoku())));
    click('Sign in');
    await fillIn('Maggie', 'short');
    expect(screen.getByRole('alert').textContent).toMatch(/at least 8/);
    expect(api.signUp).not.toHaveBeenCalled();
  });
});

describe('signing out', () => {
  test('saves first, then clears the phone', async () => {
    const { api, server } = fakeApi(emptyProgress(), 'Maggie');
    const storage = memoryStorage({ ...stored(withSudoku(1, 2)), [ACCOUNT_OWNER_KEY]: 'Maggie' });
    await open(api, storage);
    click('Your account: Maggie');
    await act(async () => click('Sign out'));
    expect(Object.keys(server.saved.sudoku.results)).toEqual(['1', '2']);
    expect(sudokuDays(storage)).toEqual([]);
    expect(storage.getItem(ACCOUNT_OWNER_KEY)).toBeNull();
    expect(loadProgress(storage).greetingSeen).toBe(true);
  });

  test('with no signal it stays signed in and loses nothing', async () => {
    const { api, server } = fakeApi(emptyProgress(), 'Maggie');
    const storage = memoryStorage({ ...stored(withSudoku(1, 2)), [ACCOUNT_OWNER_KEY]: 'Maggie' });
    await open(api, storage);
    server.down = true;
    click('Your account: Maggie');
    await act(async () => click('Sign out'));
    expect(screen.getByRole('alert').textContent).toBe('No signal');
    expect(api.signOut).not.toHaveBeenCalled();
    expect(sudokuDays(storage)).toEqual(['1', '2']);
  });

  test('deleting the account leaves the scores on the phone', async () => {
    const { api } = fakeApi(emptyProgress(), 'Maggie');
    const storage = memoryStorage({ ...stored(withSudoku(1)), [ACCOUNT_OWNER_KEY]: 'Maggie' });
    await open(api, storage);
    click('Your account: Maggie');
    click('Delete account');
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'a good password' } });
    await act(async () => click('Delete for good'));
    expect(api.deleteAccount).toHaveBeenCalledWith('a good password');
    expect(sudokuDays(storage)).toEqual(['1']);
  });
});
