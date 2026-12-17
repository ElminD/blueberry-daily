import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { FLOOR_HEIGHT } from '../sprites/tower';
import { CatTower, POKE_MS } from './CatTower';
import { TOWER_SPOTS, createTowerPlan } from './towerPlan';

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

/** How many floors fit on the test screen, and the gap the tower uses there: more floors than fit. */
const onScreen = () => Math.ceil(window.innerHeight / (FLOOR_HEIGHT * 3));
const testGap = () => Math.max(8, onScreen() + 2);

describe('CatTower', () => {
  test('draws the top of the tower, with a cat on the first floor', () => {
    const { container } = render(<CatTower day={1} />);
    const floors = floorsShown(container);
    expect(floors[0]!.dataset.floor).toBe('0');
    expect(floors[0]!.dataset.spot).toBe('perch');
    expect(screen.getByRole('group', { name: /cat tower/i })).toBeTruthy();
  });

  test('no cat is on screen twice (a couple of floors are also drawn off screen, ready to scroll in)', () => {
    for (const day of [1, 2, 3, 4, 5]) {
      const { container, unmount } = render(<CatTower day={day} />);
      const cats = floorsShown(container)
        .filter((floor) => Number(floor.dataset.floor) < onScreen())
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

  test('every kind of spot draws and its cat can be tapped', () => {
    vi.useFakeTimers();
    const plan = createTowerPlan(1, testGap());
    const seen = new Set<string>();
    const { container } = render(<CatTower day={1} />);
    const tower = container.querySelector<HTMLElement>('.cat-tower')!;
    for (let index = 0; index < 500 && seen.size < TOWER_SPOTS.length; index++) {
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
    expect([...seen].sort()).toEqual([...TOWER_SPOTS].sort());
  });

  test('an old Safari gets one image per piece, and the cats can still be tapped', () => {
    const { container: svg, unmount } = render(<CatTower day={1} />);
    expect(svg.querySelector('.cat-tower__floor > img')).toBeNull();
    const before = svg.querySelectorAll('*').length;
    unmount();
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    );
    const { container } = render(<CatTower day={1} />);
    expect(container.querySelector('.cat-tower__floor > img')).toBeTruthy();
    expect(container.querySelectorAll('*').length).toBeLessThan(before / 3);
    const cat = container.querySelector<HTMLElement>('.cat-tower__cat')!;
    fireEvent.click(cat);
    expect(container.querySelector('.cat-tower__heart')).toBeTruthy();
  });

  test('a floor shows what is in both of its bays', () => {
    const plan = createTowerPlan(1, testGap());
    let index = 1;
    while (!(plan.floor(index).bays.includes('door') && plan.floor(index).bays.includes('window'))) index++;
    const { container } = render(<CatTower day={1} />);
    scrollTo(container.querySelector<HTMLElement>('.cat-tower')!, index);
    const floor = container.querySelector<HTMLElement>(`[data-floor="${index}"]`)!;
    expect(floor.dataset.bays!.split(' ').sort()).toEqual(['door', 'window']);
    // Each house has its own front drawn over whoever is inside.
    expect(floor.querySelectorAll('.cat-tower__front').length).toBeGreaterThanOrEqual(2);
  });

  test("Coconut's hammock tears when it is poked, then holds", () => {
    vi.useFakeTimers();
    const plan = createTowerPlan(1, testGap());
    let index = 0;
    while (!plan.floor(index).bays.includes('heavy-hammock')) index++;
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
