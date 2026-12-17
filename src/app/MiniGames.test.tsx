// The games in src/games/ as a group: the record, accounts, points and the home screen.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { finishedCount, withAccountResults } from '../account/merge';
import { scoredResults } from '../account/scoring';
import { emptyProgress, gameResultFor, loadProgress, markGreetingSeen, recordGameCompletion, saveProgress } from '../daily/progress';
import { FakeStorage } from '../daily/test-helpers';
import { ALL_GAMES, GAMES } from '../games';
import { GAME_SCORES } from '../games/scores';
import { DailyApp } from './DailyApp';
import { gameSaveKeysToReset, miniGameSaveKey } from './gameSaves';

vi.mock('../games/scores', () => ({
  GAME_SCORES: [{ id: 'sample', read: (d: any) => (typeof d?.n === 'number' ? d : null), points: (d: any) => d.n }],
}));
vi.mock('../games', () => {
  const sample = {
    id: 'sample',
    read: (d: any) => (typeof d?.n === 'number' ? d : null),
    points: (d: any) => d.n,
    name: 'Sample Game',
    line: 'A test game',
    firstDay: 12,
    puzzles: 2,
    label: (d: any) => `${d.n} points`,
    share: (d: any) => [`Got ${d.n}`],
    Play: ({ puzzle, saved, onSave, onFinished }: any) => (
      <div>
        <p>{`Puzzle ${puzzle}, saved ${saved}`}</p>
        <button onClick={() => onSave('half')}>Move</button>
        <button onClick={() => onFinished({ n: 70 })}>Finish</button>
      </div>
    ),
    Result: ({ detail, band, footer }: any) => (
      <div>
        <p>{`Result ${detail.n} ${band}`}</p>
        {footer}
      </div>
    ),
  };
  return { ALL_GAMES: [sample], GAMES: [sample] };
});

afterEach(cleanup);
const at = new Date(2026, 11, 17, 9);

function open(day: number, storage: FakeStorage) {
  return render(<DailyApp storage={storage} clock={() => new Date(2026, 11, 5 + day, 9)} />);
}

describe('the games in src/games/', () => {
  it('keeps the first finish, and reads it back checked by the game', () => {
    const storage = new FakeStorage();
    let progress = recordGameCompletion(emptyProgress(), 'sample', 12, { n: 70 }, at);
    progress = recordGameCompletion(progress, 'sample', 12, { n: 100 }, at);
    progress = recordGameCompletion(progress, 'sample', 13, { wrong: true }, at);
    progress = recordGameCompletion(progress, 'unknown', 12, { n: 1 }, at);
    saveProgress(storage, progress);
    const loaded = loadProgress(storage);
    expect(gameResultFor(loaded, 'sample', 12)?.detail).toEqual({ n: 70 });
    expect(Object.keys(loaded.games)).toEqual(['sample']);
    expect(Object.keys(loaded.games.sample!.results)).toEqual(['12']);
  });

  it('counts for the account and the leaderboard', () => {
    const progress = recordGameCompletion(emptyProgress(), 'sample', 12, { n: 170 }, at);
    expect(finishedCount(progress)).toBe(1);
    expect(scoredResults(progress)).toMatchObject([{ game: 'sample', day: 12, points: 100 }]);
    expect(gameResultFor(withAccountResults(emptyProgress(), progress), 'sample', 12)).not.toBeNull();
    expect(GAMES).toHaveLength(ALL_GAMES.length);
    expect(GAME_SCORES).toHaveLength(1);
  });

  it('clears its saves with a reset, keeping rehearsals apart', () => {
    const key = miniGameSaveKey('sample', 12);
    expect(gameSaveKeysToReset([key, `${key}:rehearsal`], false)).toEqual([key]);
  });

  it('shows from its first day, resumes, and records the finish', async () => {
    const storage = new FakeStorage();
    saveProgress(storage, markGreetingSeen(emptyProgress()));
    open(11, storage);
    expect(screen.queryByText('Sample Game')).toBeNull();
    cleanup();

    open(13, storage);
    fireEvent.click(screen.getByRole('button', { name: 'Play: Sample Game' }));
    expect(await screen.findByText('Puzzle 2, saved null')).toBeTruthy();
    fireEvent.click(screen.getByText('Move'));
    cleanup();

    open(13, storage);
    fireEvent.click(screen.getByRole('button', { name: 'Continue: Sample Game' }));
    expect(await screen.findByText('Puzzle 2, saved half')).toBeTruthy();
    fireEvent.click(screen.getByText('Finish'));
    expect(await screen.findByText('Result 70 good')).toBeTruthy();
    expect(storage.getItem(miniGameSaveKey('sample', 13))).toBeNull();
    cleanup();

    open(13, storage);
    expect(screen.getByRole('button', { name: 'See results: Sample Game' }).textContent).toContain('70 points');
  });
});
