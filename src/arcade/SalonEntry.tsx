// Lemon's Salon as the arcade opens it: the salon's own game, handed the arcade's storage and exit,
// with the family first through the door and then walk-ins from the customer generator, so the
// chair sees the same street of cats as the lemonade stand.
import { useMemo } from 'react';
import { composeCustomer, customerLabel, describeCustomer, type CustomerMood } from './customers';
import type { ArcadeGameProps } from './games';
import { Rng } from './random';
import { FAMILY_CLIENTS, SalonGame, type SalonClient } from './salon';

/** How many walk-ins are in town on one visit to the salon. */
export const WALK_IN_COUNT = 12;

/** The salon's faces, as the customer generator's moods. */
const FACES: Readonly<Record<keyof NonNullable<SalonClient['faces']>, CustomerMood>> = {
  calm: 'calm',
  happy: 'happy',
  thrilled: 'happy',
  shocked: 'sad',
  unimpressed: 'grumpy',
};

/** One generated customer as a salon client. The sprite carries its colors itself (see ComposedSprite). */
export function walkInClient(seed: number): SalonClient {
  const faces = Object.fromEntries(Object.entries(FACES).map(([face, mood]) => [face, composeCustomer(seed, mood)]));
  return { name: describeCustomer(seed).name, label: customerLabel(seed), sprite: composeCustomer(seed), faces };
}

/** `count` walk-ins from one seed, no two with the same name, so a review is never mistaken for another cat's. */
export function walkInClients(seed: number, count = WALK_IN_COUNT): SalonClient[] {
  const rng = new Rng(seed);
  const taken = new Set(FAMILY_CLIENTS.map((client) => client.name));
  const clients: SalonClient[] = [];
  for (let tries = 0; clients.length < count && tries < count * 20; tries++) {
    const client = walkInClient(rng.int(1, 0x7ffffffe));
    if (taken.has(client.name)) continue;
    taken.add(client.name);
    clients.push(client);
  }
  return clients;
}

interface SalonEntryProps extends ArcadeGameProps {
  /** A fixed seed for the walk-ins, for tests. Normally each visit gets fresh ones. */
  seed?: number;
}

export default function SalonEntry({ storage, onExit, seed }: SalonEntryProps) {
  const clients = useMemo(
    () => [...FAMILY_CLIENTS, ...walkInClients(seed ?? Math.floor(Math.random() * 0x7fffffff))],
    [seed],
  );
  return <SalonGame storage={storage} onExit={onExit} clients={clients} seed={seed} />;
}
