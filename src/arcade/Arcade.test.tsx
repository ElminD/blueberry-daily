import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { lazy } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeScreen } from '../app/DailyScreens';
import { FakeStorage } from '../daily/test-helpers';
import Arcade from './Arcade';
import { ARCADE_GAMES, type ArcadeGame, type ArcadeGameProps } from './games';
import LemonadeStand from './lemonade/LemonadeStand';
import { LEMONADE_STORAGE_KEY, NEW_SAVE, loadLemonade, saveLemonade } from './lemonade/shop';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function advance(ms: number, step = 33) {
  for (let t = 0; t < ms; t += step) {
    act(() => {
      vi.advanceTimersByTime(step);
    });
  }
}

/** A tiny game for the list, loaded straight away so tests need not wait for a chunk. */
function TestGame({ onExit }: ArcadeGameProps) {
  return (
    <main>
      <h1>A test game</h1>
      <button type="button" onClick={onExit}>
        Leave
      </button>
    </main>
  );
}

const GAMES: readonly ArcadeGame[] = [
  { id: 'test', name: 'Test Game', blurb: 'For tests.', component: lazy(() => Promise.resolve({ default: TestGame })) },
  { id: 'later', name: 'Later Game', blurb: 'Not built yet.' },
];

describe("Lemon's Arcade", () => {
  it('is reached from a door on the home screen', () => {
    const onArcade = vi.fn();
    render(<HomeScreen day={3} streak={1} games={[]} onArcade={onArcade} />);
    fireEvent.click(screen.getByRole('button', { name: "Open Lemon's Arcade" }));
    expect(onArcade).toHaveBeenCalledTimes(1);
  });

  it('has no door where there is no arcade to go to', () => {
    render(<HomeScreen day={3} streak={1} games={[]} />);
    expect(screen.queryByRole('button', { name: "Open Lemon's Arcade" })).toBeNull();
  });

  it('is hosted by Lemon and lists its games, with a coming soon card for one not built yet', () => {
    render(<Arcade storage={null} onBack={() => {}} games={GAMES} />);
    expect(screen.getByRole('heading', { level: 1, name: "Lemon's Arcade" })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Lemon in her pink hoodie/ })).toBeTruthy();
    const list = screen.getByRole('list', { name: 'Arcade games' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByRole('button', { name: 'Play: Test Game' })).toBeTruthy();
    const later = within(list).getByText('Later Game').closest('li')!;
    expect(within(later).getByText('Coming soon')).toBeTruthy();
    expect(within(later).queryByRole('button')).toBeNull();
  });

  it('lists the Lemonade Stand and the Salon, both ready to play', () => {
    expect(ARCADE_GAMES.map((game) => game.name)).toEqual(["Lemon's Lemonade Stand", "Lemon's Salon"]);
    for (const game of ARCADE_GAMES) expect(game.component, game.name).toBeDefined();
    expect(new Set(ARCADE_GAMES.map((game) => game.id)).size).toBe(ARCADE_GAMES.length);
  });

  it('opens a game and comes back to the list', async () => {
    render(<Arcade storage={null} onBack={() => {}} games={GAMES} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play: Test Game' }));
    // The game is loaded lazily: give its promise a turn.
    await act(async () => {});
    expect(screen.getByRole('heading', { name: 'A test game' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('heading', { level: 1, name: "Lemon's Arcade" })).toBeTruthy();
  });

  it('goes back to the home screen', () => {
    const onBack = vi.fn();
    render(<Arcade storage={null} onBack={onBack} games={GAMES} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Blueberry Daily' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('turns the page pink while it is open', () => {
    const { unmount } = render(<Arcade storage={null} onBack={() => {}} games={GAMES} />);
    expect(document.body.classList.contains('bb-page--arcade')).toBe(true);
    unmount();
    expect(document.body.classList.contains('bb-page--arcade')).toBe(false);
  });

  it('has light strips that are only decoration', () => {
    const { container } = render(<Arcade storage={null} onBack={() => {}} games={GAMES} />);
    const strips = container.querySelectorAll('.arcade-lights');
    expect(strips.length).toBeGreaterThan(0);
    for (const strip of strips) {
      expect(strip.getAttribute('aria-hidden')).toBe('true');
      expect(strip.querySelectorAll('.arcade-lights__bulb').length).toBeGreaterThan(8);
    }
  });
});

describe("Lemon's Lemonade Stand, on screen", () => {
  const open = (storage: FakeStorage, onExit = () => {}) => render(<LemonadeStand storage={storage} onExit={onExit} seed={1} />);

  it('opens on the front of the stand, with how to play the first time', () => {
    open(new FakeStorage());
    expect(screen.getByRole('heading', { level: 1, name: "Lemon's Lemonade Stand" })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open the stand' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeTruthy();
    expect(screen.getByLabelText('Tip jar: 0 dollars')).toBeTruthy();
  });

  it('sells upgrades and hires out of the tip jar, and remembers them', () => {
    const storage = new FakeStorage();
    saveLemonade(storage, { ...NEW_SAVE, money: 200, runs: 1 });
    open(storage);
    const squeezer = screen.getByRole('button', { name: 'Buy Turbo Squeezer for 30 dollars' });
    const bench = screen.getByRole('button', { name: 'Buy Comfy Bench for 60 dollars' });
    expect((squeezer as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(squeezer);
    expect(screen.getByLabelText('Tip jar: 170 dollars')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buy Turbo Squeezer for 70 dollars' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hire Blueberry for 140 dollars' }));
    expect(screen.getByText('Hired')).toBeTruthy();
    // 30 left: the bench is out of reach now.
    expect((bench as HTMLButtonElement).disabled).toBe(true);
    expect(loadLemonade(storage)).toMatchObject({ money: 30, hires: ['blueberry'], upgrades: { squeezer: 1 } });
  });

  it('plays a drink from order to tip with taps and a held squeeze', () => {
    open(new FakeStorage());
    fireEvent.click(screen.getByRole('button', { name: 'Open the stand' }));
    advance(1500);
    const line = screen.getByRole('list', { name: 'Cats in line' });
    const cat = within(line).getByRole('button', { name: /Take order/ });
    fireEvent.click(cat);
    expect(screen.getByRole('heading', { name: 'Squeeze station' })).toBeTruthy();
    const order = screen.getByRole('list', { name: /^Order:/ }).getAttribute('aria-label')!;
    const lemons = Number(/(\d) lemon/.exec(order)![1]);
    const sugar = Number(/(\d) sugar/.exec(order)?.[1] ?? 0);

    const squeeze = screen.getByRole('button', { name: 'Hold to squeeze lemons' });
    fireEvent.pointerDown(squeeze);
    advance((lemons / 0.9) * 1000);
    fireEvent.pointerUp(window);
    expect(screen.getByRole('img', { name: new RegExp(`The glass: ${lemons}\\.\\d lemons of juice`) })).toBeTruthy();
    // Letting go stops the juice.
    const glass = () => screen.getByRole('img', { name: /^The glass/ }).getAttribute('aria-label');
    const poured = glass();
    advance(300);
    expect(glass()).toBe(poured);

    fireEvent.click(screen.getByRole('button', { name: 'Mix station' }));
    for (let i = 0; i < sugar; i++) fireEvent.click(screen.getByRole('button', { name: 'Add a spoon of sugar' }));
    if (/, ice/.test(order)) fireEvent.click(screen.getByRole('button', { name: 'Add ice' }));
    if (/pink/.test(order)) fireEvent.click(screen.getByRole('button', { name: 'Add pink sparkle' }));

    fireEvent.click(screen.getByRole('button', { name: 'Serve station' }));
    fireEvent.click(screen.getByRole('button', { name: /^Serve (?!station)/ }));
    expect(screen.getByRole('status').textContent).toMatch(/^Perfect! \+\$\d+$/);
    expect(screen.getByLabelText('Cats served: 1')).toBeTruthy();
  });

  it('closes up on a second tap, banks the tips and offers another day', () => {
    const storage = new FakeStorage();
    open(storage);
    fireEvent.click(screen.getByRole('button', { name: 'Open the stand' }));
    advance(500);
    fireEvent.click(screen.getByRole('button', { name: 'Close up' }));
    expect(screen.getByRole('heading', { name: 'Order station' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sure?' }));
    expect(screen.getByRole('heading', { name: 'Closed for the day' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play again' })).toBeTruthy();
    expect(loadLemonade(storage).runs).toBe(1);
    expect(storage.getItem(LEMONADE_STORAGE_KEY)).not.toBeNull();
  });

  it('closes by itself when too many cats leave unhappy, and shows the day', () => {
    const storage = new FakeStorage();
    open(storage);
    fireEvent.click(screen.getByRole('button', { name: 'Open the stand' }));
    advance(120000, 120);
    expect(screen.getByRole('heading', { name: 'Closing time!' })).toBeTruthy();
    expect(screen.getByText('$0 in tips from 0 cats')).toBeTruthy();
    expect(loadLemonade(storage)).toMatchObject({ runs: 1, money: 0 });
  });

  it('gives every control on the stand a name', () => {
    open(new FakeStorage());
    fireEvent.click(screen.getByRole('button', { name: 'Open the stand' }));
    advance(1500);
    fireEvent.click(within(screen.getByRole('list', { name: 'Cats in line' })).getByRole('button'));
    for (const station of ['Order', 'Squeeze', 'Mix', 'Serve']) {
      fireEvent.click(screen.getByRole('button', { name: `${station} station` }));
      for (const button of screen.getAllByRole('button')) {
        expect((button.getAttribute('aria-label') ?? button.textContent ?? '').trim()).not.toBe('');
      }
    }
  });

  it('leaves for the arcade', () => {
    const onExit = vi.fn();
    open(new FakeStorage(), onExit);
    fireEvent.click(screen.getByRole('button', { name: 'Back to the arcade' }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
