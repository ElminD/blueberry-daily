import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeStorage } from '../daily/test-helpers';
import { toRgba, toRuns } from '../sprites/compose';
import { PALETTE } from '../sprites/palette';
import { FAMILY_CLIENTS, SALON_SAVE_KEY } from './salon';
import { composePortrait } from './salon/hair';
import { newWig } from './salon/rules';
import SalonEntry, { WALK_IN_COUNT, walkInClient, walkInClients } from './SalonEntry';

afterEach(cleanup);

const HEX = /^#[0-9a-f]{6}$/;

describe('walk-ins from the customer generator', () => {
  it('are the same cats for the same seed, and others for another', () => {
    const names = (seed: number) => walkInClients(seed).map((client) => client.label);
    expect(names(3)).toEqual(names(3));
    expect(names(3)).not.toEqual(names(4));
  });

  it('come as a full set with names of their own', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const clients = walkInClients(seed);
      expect(clients).toHaveLength(WALK_IN_COUNT);
      const names = [...FAMILY_CLIENTS, ...clients].map((client) => client.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('are 32x32 cats with a face for every mood the salon shows', () => {
    const client = walkInClient(42);
    expect(client.label.startsWith(`${client.name}, a`)).toBe(true);
    expect(client.sprite).toMatchObject({ width: 32, height: 32 });
    for (const face of ['calm', 'happy', 'thrilled', 'shocked', 'unimpressed'] as const) {
      expect(client.faces?.[face]).toMatchObject({ width: 32, height: 32 });
    }
    // An upset face is not the calm one.
    expect(client.faces!.shocked!.pixels).not.toEqual(client.sprite.pixels);
  });

  it('draw like any sprite: their own colors pass straight through', () => {
    const { sprite } = walkInClient(42);
    const runs = toRuns(sprite);
    expect(runs.length).toBeGreaterThan(50);
    for (const run of runs) expect(run.color).toMatch(HEX);
    const drawn = sprite.pixels.filter((ch) => ch !== null).length;
    const { data } = toRgba(sprite);
    let opaque = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] === 255) opaque++;
    expect(opaque).toBe(drawn);
  });

  it('leave palette sprites drawn exactly as before', () => {
    for (const run of toRuns(FAMILY_CLIENTS[0]!.sprite)) expect(Object.values(PALETTE)).toContain(run.color);
  });

  it('sit under a wig: the portrait mixes their colors with the wig palette', () => {
    for (const client of walkInClients(9, 6)) {
      const portrait = composePortrait({ cat: client.sprite, hair: newWig('pink', 4, true) });
      const colors = toRuns(portrait).map((run) => run.color);
      for (const color of colors) expect(color).toMatch(HEX);
      // Some of the cat still shows round the wig, and the wig is there too.
      const catColors = new Set(client.sprite.pixels.filter((ch): ch is string => ch !== null));
      expect(portrait.pixels.some((ch) => ch !== null && catColors.has(ch))).toBe(true);
      expect(portrait.pixels.some((ch) => ch !== null && ch in PALETTE)).toBe(true);
    }
  });
});

describe("Lemon's Salon, opened from the arcade", () => {
  it('opens on its lobby, seats the family first, and uses the storage it is handed', () => {
    const storage = new FakeStorage();
    render(<SalonEntry storage={storage} onExit={() => {}} seed={5} />);
    expect(screen.getByRole('heading', { level: 1, name: "Lemon's Salon" })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open the salon' }));
    expect(screen.getAllByText(/Blueberry/).length).toBeGreaterThan(0);
    // Nothing is written until a client is finished, and never to the real phone storage.
    expect([...storage.data.keys()].every((key) => key === SALON_SAVE_KEY)).toBe(true);
  });

  it('leaves for the arcade from the lobby and from the chair', () => {
    const onExit = vi.fn();
    render(<SalonEntry storage={null} onExit={onExit} seed={5} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to the arcade' }));
    expect(onExit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Open the salon' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave the salon' }));
    expect(onExit).toHaveBeenCalledTimes(2);
  });
});
