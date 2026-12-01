import { expect, test } from 'vitest';
import { choiceOrder, correctPositions, FINAL_CLUE_NUMBER } from './order';

test('each position holds the correct choice two or three times per Level', () => {
  for (let day = 1; day <= 200; day += 1) {
    const positions = correctPositions(day);
    expect(positions).toHaveLength(10);
    for (const p of [0, 1, 2, 3]) {
      const count = positions.filter((x) => x === p).length;
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(3);
    }
  }
});

test('the order is a permutation with the answer at its planned position', () => {
  for (let day = 1; day <= 50; day += 1) {
    for (let clue = 0; clue <= FINAL_CLUE_NUMBER; clue += 1) {
      for (let answer = 0; answer < 4; answer += 1) {
        const order = choiceOrder(day, clue, answer);
        expect([...order].sort()).toEqual([0, 1, 2, 3]);
        expect(order.indexOf(answer)).toBe(correctPositions(day)[clue]);
      }
    }
  }
});

test('the order is stable and differs between days', () => {
  expect(choiceOrder(7, 4, 2)).toEqual(choiceOrder(7, 4, 2));
  const orders = new Set(Array.from({ length: 30 }, (_, d) => correctPositions(d + 1).join('')));
  expect(orders.size).toBeGreaterThan(20);
});
