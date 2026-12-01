// Blueberry hosting The Blueberry Show: the sit pose in his tie, standing behind a
// pixel host stand that hides everything below his tie knot.
import { composeLayers, type ComposedSprite, type Grid, type Layer } from '../sprites/compose';
import { blueberryLabel, blueberryLayers, SPRITE_SIZE, type ReactionName } from '../sprites/blueberry';

/** The host stand canvas is wider than Blueberry so the desk top reaches past his sides. */
export const HOST_STAND_WIDTH = 40;

/** How far right Blueberry sits on the host stand canvas, so he stands in its middle. */
export const HOST_X = (HOST_STAND_WIDTH - SPRITE_SIZE) / 2;

/** The row of the Blueberry canvas where the desk top starts: just under the tie knot (row 21 and 22). */
export const HOST_STAND_Y = 23;

/**
 * A TV quiz show host stand: a gold desk top, a navy front with gold trim and a gold
 * star in the middle, and a wide gold base. Every pixel inside the outline is filled,
 * so nothing of Blueberry shows through.
 */
export const HOST_STAND: Grid = [
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK', // desk top
  'KYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYK',
  'KyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyK',
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
  '...KSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSK...', // front, light edge under the desk top
  '...KNYNNNNNNNNNNNNNJJNNNNNNNNNNNNNYNK...', // star
  '...KNYNNNNNNNNNNNNJYYJNNNNNNNNNNNNYNK...',
  '...KNYNNNNNNNNNNJJJYYJJJNNNNNNNNNNYNK...',
  '...KNYNNNNNNNNNNJYYYYYYJNNNNNNNNNNYNK...',
  '...KNYNNNNNNNNNNNJYYYYJNNNNNNNNNNNYNK...',
  '...KNYNNNNNNNNNNNJYJJYJNNNNNNNNNNNYNK...',
  '...KNYNNNNNNNNNNNJJNNJJNNNNNNNNNNNYNK...',
  '...KnYnnnnnnnnnnnnnnnnnnnnnnnnnnnnYnK...',
  '..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..', // base
  '.KyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyK.',
  '.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.',
];

/** The full host canvas: Blueberry's 32 rows down to the desk top, then the stand. */
export const HOST_HEIGHT = HOST_STAND_Y + HOST_STAND.length;

/** Every layer of Blueberry behind his stand, bottom to top. */
export function hostLayers(reaction: ReactionName): Layer[] {
  const blueberry = blueberryLayers({ pose: 'sit', reaction, outfit: 'tie' }).map((layer) => ({ ...layer, x: (layer.x ?? 0) + HOST_X }));
  return [...blueberry, { grid: HOST_STAND, y: HOST_STAND_Y }];
}

/** Composes Blueberry behind his host stand. */
export function composeHost(reaction: ReactionName): ComposedSprite {
  return composeLayers(HOST_STAND_WIDTH, HOST_HEIGHT, hostLayers(reaction));
}

/** e.g. "Blueberry sitting, calm, wearing a navy tie, behind his host stand". */
export function hostLabel(reaction: ReactionName): string {
  return `${blueberryLabel({ pose: 'sit', reaction, outfit: 'tie' })}, behind his host stand`;
}
