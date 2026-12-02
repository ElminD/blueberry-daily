// Who comes in for a wig. The family are regulars, drawn with their own sprites and faces. A client is
// just a name, a label and a sprite, so cats from a generator (other breeds and colors) can walk in too.
import { composeBlueberry } from '../../sprites/blueberry';
import { composeCoconut } from '../../sprites/coconut';
import type { ComposedSprite } from '../../sprites/compose';
import { composeFig } from '../../sprites/fig';
import type { ClientMood } from './rules';

/**
 * A cat in the salon chair. `sprite` is a 32x32 cat, sitting and facing front, with its head in the
 * shared head frame (ears on the top rows, eyes from row 6) so the wigs fit.
 */
export interface SalonClient {
  /** Shown on screen, e.g. "Coconut". */
  readonly name: string;
  /** For screen readers, e.g. "Coconut, a torbie". */
  readonly label: string;
  readonly sprite: ComposedSprite;
  /** The same cat making other faces. Any that are missing fall back to `sprite`. */
  readonly faces?: Partial<Readonly<Record<ClientMood, ComposedSprite>>>;
}

/** The client's sprite for a mood. */
export function clientFace(client: SalonClient, mood: ClientMood): ComposedSprite {
  return client.faces?.[mood] ?? client.sprite;
}

const blueberry: SalonClient = {
  name: 'Blueberry',
  label: 'Blueberry, a brown tabby',
  sprite: composeBlueberry({ pose: 'sit', reaction: 'calm' }),
  faces: {
    happy: composeBlueberry({ pose: 'sit', reaction: 'smug' }),
    thrilled: composeBlueberry({ pose: 'sit', reaction: 'awe' }),
    shocked: composeBlueberry({ pose: 'sit', reaction: 'wide-eyed' }),
    unimpressed: composeBlueberry({ pose: 'sit', reaction: 'unimpressed' }),
  },
};

const coconut: SalonClient = {
  name: 'Coconut',
  label: 'Coconut, a torbie',
  sprite: composeCoconut({ pose: 'sit', reaction: 'calm' }),
  faces: {
    happy: composeCoconut({ pose: 'sit', reaction: 'blissful' }),
    thrilled: composeCoconut({ pose: 'sit', reaction: 'awe' }),
    shocked: composeCoconut({ pose: 'sit', reaction: 'wide-eyed' }),
  },
};

const fig: SalonClient = {
  name: 'Fig',
  label: 'Fig, a dilute tortoiseshell',
  sprite: composeFig({ pose: 'sit', reaction: 'calm' }),
  faces: {
    happy: composeFig({ pose: 'sit', reaction: 'blissful' }),
    thrilled: composeFig({ pose: 'sit', reaction: 'awe' }),
    shocked: composeFig({ pose: 'sit', reaction: 'wide-eyed' }),
  },
};

/** The family, who are always first through the door. */
export const FAMILY_CLIENTS: readonly SalonClient[] = [blueberry, coconut, fig];

/** Redraws a sprite with some palette characters swapped for others. */
export function recolor(sprite: ComposedSprite, swap: Readonly<Record<string, string>>): ComposedSprite {
  return { ...sprite, pixels: sprite.pixels.map((ch) => (ch === null ? null : (swap[ch] ?? ch))) };
}

/** A walk-in: one of the family's sprites in another coat, until the real customer generator is plugged in. */
function walkIn(name: string, label: string, from: SalonClient, swap: Readonly<Record<string, string>>): SalonClient {
  const faces: Partial<Record<ClientMood, ComposedSprite>> = {};
  for (const [mood, sprite] of Object.entries(from.faces ?? {})) faces[mood as ClientMood] = recolor(sprite, swap);
  return { name, label, sprite: recolor(from.sprite, swap), faces };
}

/** A few walk-ins so the chair is not always family. */
export const WALK_IN_CLIENTS: readonly SalonClient[] = [
  walkIn('Mango', 'Mango, an orange tabby', blueberry, { G: 'g', D: 'd', L: 'o', A: 'd', T: 'o', t: 'g' }),
  walkIn('Pepper', 'Pepper, a black cat', fig, { '1': 'm', '2': 'm', '3': 'M', '4': 'm', '5': 'm' }),
  walkIn('Pearl', 'Pearl, a white cat', fig, { '1': 'W', '2': 'W', '3': 'W', '4': 'W', '5': 'w' }),
];

export const DEFAULT_CLIENTS: readonly SalonClient[] = [...FAMILY_CLIENTS, ...WALK_IN_CLIENTS];

/**
 * Who is in the chair for the nth client of a shift. The first `family` clients come in order (so
 * Blueberry always opens the show); after that it is anyone but the cat who just left.
 */
export function pickClient(rng: () => number, clients: readonly SalonClient[], clientIndex: number, previous: number | null): number {
  if (clients.length <= 1) return 0;
  if (clientIndex < Math.min(3, clients.length)) return clientIndex;
  let choice = Math.floor(rng() * (clients.length - 1));
  if (previous !== null && choice >= previous) choice++;
  return Math.min(clients.length - 1, choice);
}
