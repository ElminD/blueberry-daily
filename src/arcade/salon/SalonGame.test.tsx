import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SalonGame } from '.';
import {
  LENGTH_ROWS,
  START_LENGTH,
  UNLOCKS,
  attachmentFor,
  describeRequest,
  generateJob,
  makeRng,
  unlockedAt,
  ATTACHMENT_NAME,
  COLOR_LABEL,
} from './rules';
import { EMPTY_SAVE, SALON_SAVE_KEY, loadSalon, recordClient, saveSalon } from './save';

const SEED = 7;

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (el: Element) => fireEvent.pointerDown(el);
const lift = (el: Element) => fireEvent.pointerUp(el);
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** Holds a button for a while, the way a finger would. */
function hold(name: string | RegExp, ms: number) {
  press(button(name));
  wait(ms);
  lift(button(name));
}

/** Plays the first client of a shift. `care` false does the least possible at every step. */
function playClient(job: ReturnType<typeof generateJob>, care: boolean) {
  const { request, difficulty, sweetSpots } = job;
  fireEvent.click(button(`Pick the ${COLOR_LABEL[request.color]} wig`));

  // Wash: lather every spot, rinse until clean, towel off.
  if (care) for (const spot of ['left side', 'top', 'right side']) for (let i = 0; i < 9; i++) fireEvent.click(button(new RegExp(`Scrub the ${spot}`)));
  fireEvent.click(button('Rinse'));
  hold('Hold to rinse', care ? 2400 : 40);
  fireEvent.click(button('Towel off'));

  // Trim: one tap is one snip.
  const snips = START_LENGTH - LENGTH_ROWS[request.length];
  if (care) {
    for (const lock of ['Left', 'Right']) {
      for (let i = 0; i < snips; i++) {
        press(button(new RegExp(`Cut lock ${lock}`)));
        lift(button(new RegExp(`Cut lock ${lock}`)));
      }
      expect(button(new RegExp(`Cut lock ${lock}`)).getAttribute('aria-label')).toContain('just right');
    }
  }
  fireEvent.click(button('Done trimming'));

  // Style: dry, swap heads, then hold each lock to the middle of its sweet spot.
  if (care) {
    hold('Hold to blow-dry', 2000);
    fireEvent.click(button(`Use the ${ATTACHMENT_NAME[attachmentFor(request.styles[0]!)]}`));
    ['Left', 'Right'].forEach((lock, i) => {
      const spot = sweetSpots[i]!;
      hold(new RegExp(`Style lock ${lock}`), ((spot.start + spot.end) / 2) * difficulty.heatMs);
      expect(button(new RegExp(`Style lock ${lock}`)).getAttribute('aria-label')).toContain(`now ${request.styles[i] === 'blowout' ? 'blow' : request.styles[i]}`);
    });
  }
  fireEvent.click(button('All done'));
}

describe('Lemon’s Salon', () => {
  test('the lobby shows the best shift and leaves through onExit', () => {
    const onExit = vi.fn();
    const storage = fakeStorage({ [SALON_SAVE_KEY]: JSON.stringify({ bestTips: 42, stars: 5, clients: 2 }) });
    render(<SalonGame onExit={onExit} seed={SEED} storage={storage} />);
    expect(screen.getByRole('heading', { name: "Lemon's Salon" })).toBeTruthy();
    expect(screen.getByText('$42 in tips')).toBeTruthy();
    expect(screen.getByText(/Next unlock at 9 stars/)).toBeTruthy();
    fireEvent.click(button('Back to the arcade'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  test('a careful visit: Blueberry gets the look, five stars, a tip, and it is saved', () => {
    const storage = fakeStorage();
    const job = generateJob(makeRng(SEED), 0, unlockedAt(0));
    render(<SalonGame onExit={() => {}} seed={SEED} storage={storage} />);
    fireEvent.click(button('Open the salon'));
    // The request is shown as a picture and in words.
    expect(screen.getByText(describeRequest(job.request))).toBeTruthy();
    expect(screen.getByRole('img', { name: `The look Blueberry wants: ${describeRequest(job.request)}` })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Blueberry, a brown tabby, looking calm, in no wig yet/ })).toBeTruthy();

    playClient(job, true);

    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Before: Blueberry/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^After: Blueberry/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Blueberry, a brown tabby, looking thrilled/ })).toBeTruthy();
    expect(screen.getByText(`Unlocked: ${UNLOCKS[0]!.label}`)).toBeTruthy();
    const saved = loadSalon(storage);
    expect(saved.stars).toBe(5);
    expect(saved.clients).toBe(1);
    expect(saved.bestTips).toBeGreaterThanOrEqual(19);
    expect(screen.getByLabelText('3 of 3 hearts left')).toBeTruthy();

    // The next client is Coconut, with a new request.
    fireEvent.click(button('Next client'));
    expect(screen.getByText('Coconut wants')).toBeTruthy();
    expect(screen.getByText('Client 2')).toBeTruthy();
  });

  test('a careless visit costs a heart but the shift goes on, and three of them close the salon', () => {
    const storage = fakeStorage();
    const rng = makeRng(SEED);
    render(<SalonGame onExit={() => {}} seed={SEED} storage={storage} />);
    fireEvent.click(button('Open the salon'));
    for (let i = 0; i < 3; i++) {
      // Stars stay too low to unlock anything, so the starting kit generates the same jobs the game does.
      playClient(generateJob(rng, i, unlockedAt(0)), false);
      expect(screen.getByRole('img', { name: '1 out of 5 stars' })).toBeTruthy();
      expect(screen.getByLabelText(`${2 - i} of 3 hearts left`)).toBeTruthy();
      if (i < 2) fireEvent.click(button('Next client'));
    }
    fireEvent.click(button('Close up'));
    expect(screen.getByRole('heading', { name: 'Closing time' })).toBeTruthy();
    expect(loadSalon(storage).clients).toBe(3);
    fireEvent.click(button('Open again'));
    expect(screen.getByText('Client 1')).toBeTruthy();
    expect(screen.getByLabelText('3 of 3 hearts left')).toBeTruthy();
  });

  test('cutting too short is funny, not fatal', () => {
    const job = generateJob(makeRng(SEED), 0, unlockedAt(0));
    render(<SalonGame onExit={() => {}} seed={SEED} storage={null} />);
    fireEvent.click(button('Open the salon'));
    fireEvent.click(button(`Pick the ${COLOR_LABEL[job.request.color]} wig`));
    fireEvent.click(button('Rinse'));
    hold('Hold to rinse', 2400);
    fireEvent.click(button('Towel off'));
    // Hold the scissors far too long.
    hold(/Cut lock Left/, 10000);
    expect(button(/Cut lock Left/).getAttribute('aria-label')).toContain('too short');
    expect(screen.getByRole('img', { name: /Blueberry, a brown tabby, looking shocked/ })).toBeTruthy();
    expect(screen.getByText(/breezy/)).toBeTruthy();
    // She can still finish the visit.
    fireEvent.click(button('Done trimming'));
    fireEvent.click(button('All done'));
    expect(screen.getByText(/Cut too short in one spot/)).toBeTruthy();
    expect(button('Next client')).toBeTruthy();
  });

  test('a heat meter held to the end scorches by itself, and locked attachments cannot be picked', () => {
    const job = generateJob(makeRng(SEED), 0, unlockedAt(0));
    render(<SalonGame onExit={() => {}} seed={SEED} storage={null} />);
    fireEvent.click(button('Open the salon'));
    fireEvent.click(button(`Pick the ${COLOR_LABEL[job.request.color]} wig`));
    fireEvent.click(button('Rinse'));
    hold('Hold to rinse', 100);
    fireEvent.click(button('Towel off'));
    fireEvent.click(button('Done trimming'));
    expect((button('The slim curling barrel is locked') as HTMLButtonElement).disabled).toBe(true);
    hold('Hold to blow-dry', 2000);
    fireEvent.click(button('Use the paddle brush'));
    press(button(/Style lock Left/));
    wait(job.difficulty.heatMs + 200);
    expect(button(/Style lock Left/).getAttribute('aria-label')).toContain('now frizz');
    expect(screen.getByText(/Too hot/)).toBeTruthy();
  });

  test('styling a wig that is still wet falls limp, and Lemon says why', () => {
    const job = generateJob(makeRng(SEED), 0, unlockedAt(0));
    render(<SalonGame onExit={() => {}} seed={SEED} storage={null} />);
    fireEvent.click(button('Open the salon'));
    fireEvent.click(button(`Pick the ${COLOR_LABEL[job.request.color]} wig`));
    fireEvent.click(button('Rinse'));
    hold('Hold to rinse', 100);
    fireEvent.click(button('Towel off'));
    fireEvent.click(button('Done trimming'));
    fireEvent.click(button('Use the paddle brush'));
    const spot = job.sweetSpots[0]!;
    hold(/Style lock Left/, ((spot.start + spot.end) / 2) * job.difficulty.heatMs);
    expect(button(/Style lock Left/).getAttribute('aria-label')).toContain('now limp');
    expect(screen.getByText(/Dry it first/)).toBeTruthy();
  });

  test('every button has a label, and no text uses an em dash', () => {
    const job = generateJob(makeRng(SEED), 0, unlockedAt(0));
    const { container } = render(<SalonGame onExit={() => {}} seed={SEED} storage={null} />);
    const check = () => {
      for (const b of container.querySelectorAll('button')) expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
      expect(container.textContent).not.toMatch(/—/);
    };
    check();
    fireEvent.click(button('Open the salon'));
    check();
    fireEvent.click(button(`Pick the ${COLOR_LABEL[job.request.color]} wig`));
    check();
    fireEvent.click(button('Rinse'));
    hold('Hold to rinse', 100);
    check();
    fireEvent.click(button('Towel off'));
    check();
    fireEvent.click(button('Done trimming'));
    check();
    fireEvent.click(button('All done'));
    check();
  });
});

describe('the salon save', () => {
  test('a record round-trips, and a broken or missing one starts fresh', () => {
    const storage = fakeStorage();
    expect(loadSalon(storage)).toEqual(EMPTY_SAVE);
    saveSalon(storage, { bestTips: 30, stars: 12, clients: 4 });
    expect(loadSalon(storage)).toEqual({ bestTips: 30, stars: 12, clients: 4 });
    expect(loadSalon(fakeStorage({ [SALON_SAVE_KEY]: '{nope' }))).toEqual(EMPTY_SAVE);
    expect(loadSalon(fakeStorage({ [SALON_SAVE_KEY]: '{"bestTips":-4,"stars":"x"}' }))).toEqual(EMPTY_SAVE);
    expect(loadSalon(null)).toEqual(EMPTY_SAVE);
    expect(() => saveSalon(null, EMPTY_SAVE)).not.toThrow();
    const broken = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(() => saveSalon(broken, EMPTY_SAVE)).not.toThrow();
  });

  test('each client banks their stars, and the best shift only ever goes up', () => {
    const one = recordClient(EMPTY_SAVE, 4, 16);
    expect(one).toEqual({ bestTips: 16, stars: 4, clients: 1 });
    expect(recordClient(one, 2, 9)).toEqual({ bestTips: 16, stars: 6, clients: 2 });
  });
});
