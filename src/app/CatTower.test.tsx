import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { FLOOR_HEIGHT } from '../sprites/tower';
import { CatTower, POKE_MS } from './CatTower';
import { createTowerPlan } from './towerPlan';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const floorsShown = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('.cat-tower__floor')];

/** As if she had scrolled until this floor was at the top of the screen. */
function scrollTo(tower: HTMLElement, index: number) {
  vi.spyOn(tower, 'getBoundingClientRect').mockReturnValue({ top: -index * FLOOR_HEIGHT * 3 } as DOMRect);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

/** The gap the tower uses on the test screen: more floors than fit on it. */
const testGap = () => Math.max(8, Math.ceil(window.innerHeight / (FLOOR_HEIGHT * 3)) + 2);

describe('CatTower', () => {
  test('draws the top of the tower, with a cat on the first floor', () => {
    const { container } = render(<CatTower day={1} />);
    const floors = floorsShown(container);
    expect(floors[0]!.dataset.floor).toBe('0');
    expect(floors[0]!.dataset.spot).toBe('perch');
    expect(screen.getByRole('group', { name: /cat tower/i })).toBeTruthy();
  });

  test('no cat is on screen twice (a couple of floors are also drawn off screen, ready to scroll in)', () => {
    const onScreen = Math.ceil(window.innerHeight / (FLOOR_HEIGHT * 3));
    for (const day of [1, 2, 3, 4, 5]) {
      const { container, unmount } = render(<CatTower day={day} />);
      const cats = floorsShown(container)
        .filter((floor) => Number(floor.dataset.floor) < onScreen)
        .map((floor) => floor.dataset.cat)
        .filter(Boolean);
      expect(new Set(cats).size).toBe(cats.length);
      unmount();
    }
  });

  test('scrolling down draws the floors further down and makes the tower longer', () => {
    const { container } = render(<CatTower day={1} />);
    const tower = container.querySelector<HTMLElement>('.cat-tower')!;
    const before = Number.parseInt(tower.style.height, 10);
    scrollTo(tower, 60);
    const shown = floorsShown(container).map((floor) => Number(floor.dataset.floor));
    expect(shown).toContain(60);
    expect(shown).not.toContain(0);
    expect(Number.parseInt(tower.style.height, 10)).toBeGreaterThan(before);
  });

  test('every kind of floor draws and its cat can be tapped', () => {
    vi.useFakeTimers();
    const plan = createTowerPlan(1, testGap());
    const seen = new Set<string>();
    const { container } = render(<CatTower day={1} />);
    const tower = container.querySelector<HTMLElement>('.cat-tower')!;
    for (let index = 0; index < 300 && seen.size < 5; index++) {
      const { spot } = plan.floor(index);
      if (!spot || seen.has(spot)) continue;
      scrollTo(tower, index);
      const floor = container.querySelector<HTMLElement>(`[data-floor="${index}"]`)!;
      expect(floor.dataset.spot).toBe(spot);
      const cat = floor.querySelector<HTMLElement>('.cat-tower__cat')!;
      expect(cat.getAttribute('aria-label')).toMatch(/Blueberry|Lemon|Coconut|Fig/);
      fireEvent.click(cat);
      expect(cat.dataset.poked ?? floor.querySelector('.cat-tower__sling--poked')).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(Math.max(...Object.values(POKE_MS)) + 50);
      });
      expect(cat.dataset.poked).toBeUndefined();
      seen.add(spot);
    }
    expect(seen.size).toBe(5);
  });

  test("Coconut's hammock tears when it is poked, then holds", () => {
    vi.useFakeTimers();
    const plan = createTowerPlan(1, testGap());
    let index = 0;
    while (plan.floor(index).structure !== 'heavy-hammock') index++;
    const { container } = render(<CatTower day={1} />);
    scrollTo(container.querySelector<HTMLElement>('.cat-tower')!, index);
    const floor = container.querySelector<HTMLElement>(`[data-floor="${index}"]`)!;
    expect(floor.dataset.cat).toBe('coconut');
    expect(floor.querySelector('.cat-tower__rip')).toBeTruthy();
    fireEvent.click(within(floor).getByRole('button', { name: /barely holding/ }));
    expect(floor.querySelector('.cat-tower__sling--poked')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(POKE_MS.sag + 50);
    });
    expect(floor.querySelector('.cat-tower__sling--poked')).toBeNull();
  });
});
