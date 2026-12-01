import { composeLayers, type ComposedSprite, type Grid, type Layer } from '../compose';
import {
  BEG_PAW,
  BEG_PAW_Y,
  BELLY_UP_BODY,
  CURLED_HEAD_X,
  CURLED_HEAD_Y,
  LOAF_BODY,
  LOAF_HEAD_Y,
  SIT_BODY,
  SLEEP_CURLED,
  SMALL_HEAD_X,
  SMALL_HEAD_Y,
  SMALL_SLEEPING_HEAD,
} from './bodies';
import { HEAD } from './head';
import { HOODIE, PAJAMAS, SWEATER, TIE } from './outfits';
import {
  EAR_TWITCH,
  EAR_TWITCH_X,
  TAIL_FLICK_X,
  TAIL_FLICK_Y,
  tailFlick,
  zLayers,
  type SpriteFrame,
  type SpriteMotion,
} from '../motion';
import { CLOSED_EYES, EYES_SHUT, REACTIONS, REACTION_NAMES, isEyeLayer, type ReactionName } from './reactions';

export { REACTION_NAMES, type ReactionName };

/** Every Blueberry sprite is drawn on a 32x32 canvas. */
export const SPRITE_SIZE = 32;

export const POSE_NAMES = ['sit', 'loaf', 'beg', 'sleep-curled', 'sleep-belly-up'] as const;
export type PoseName = (typeof POSE_NAMES)[number];

export const OUTFIT_NAMES = ['tie', 'pajamas', 'hoodie', 'sweater'] as const;
export type OutfitName = (typeof OUTFIT_NAMES)[number];

interface PoseDefinition {
  /** Words used in the accessible label, e.g. "sitting". */
  readonly label: string;
  /** Layers under the head. */
  readonly layers: readonly Layer[];
  /** Layers over the head and face, under the outfit. */
  readonly overLayers?: readonly Layer[];
  /** Where the shared HEAD goes; poses without it have their face drawn in and take no reactions. */
  readonly headY?: number;
  readonly defaultReaction?: ReactionName;
  readonly outfits: readonly OutfitName[];
}

const POSES: Readonly<Record<PoseName, PoseDefinition>> = {
  sit: {
    label: 'sitting',
    layers: [{ grid: SIT_BODY }],
    headY: 0,
    defaultReaction: 'calm',
    outfits: OUTFIT_NAMES,
  },
  loaf: {
    label: 'sitting as a loaf',
    layers: [{ grid: LOAF_BODY }],
    headY: LOAF_HEAD_Y,
    defaultReaction: 'calm',
    outfits: [],
  },
  beg: {
    label: 'begging',
    layers: [{ grid: SIT_BODY }],
    overLayers: [{ grid: BEG_PAW, y: BEG_PAW_Y }],
    headY: 0,
    defaultReaction: 'awe',
    outfits: [],
  },
  'sleep-curled': {
    label: 'curled up asleep',
    layers: [{ grid: SLEEP_CURLED }, { grid: SMALL_SLEEPING_HEAD, x: CURLED_HEAD_X, y: CURLED_HEAD_Y }],
    outfits: [],
  },
  'sleep-belly-up': {
    label: 'asleep belly up',
    layers: [{ grid: BELLY_UP_BODY }, { grid: SMALL_SLEEPING_HEAD, x: SMALL_HEAD_X, y: SMALL_HEAD_Y }],
    outfits: [],
  },
};

const OUTFITS: Readonly<Record<OutfitName, { readonly label: string; readonly grid: Grid }>> = {
  tie: { label: 'a navy tie', grid: TIE },
  pajamas: { label: 'red pajamas', grid: PAJAMAS },
  hoodie: { label: 'a coral hoodie', grid: HOODIE },
  sweater: { label: 'a Christmas sweater', grid: SWEATER },
};

export interface BlueberryOptions {
  readonly pose?: PoseName;
  /** A face reaction; only for poses with the shared head (sit, loaf, beg). */
  readonly reaction?: ReactionName;
  readonly outfit?: OutfitName;
}

/** The reactions a pose accepts (empty for poses with a drawn-in face). */
export function reactionsFor(pose: PoseName): readonly ReactionName[] {
  return POSES[pose].headY === undefined ? [] : REACTION_NAMES;
}

/** The outfits a pose accepts. */
export function outfitsFor(pose: PoseName): readonly OutfitName[] {
  return POSES[pose].outfits;
}

/** The layers that make up one Blueberry sprite, bottom to top. Throws on a combination that is not drawn. */
export function blueberryLayers(options: BlueberryOptions = {}): Layer[] {
  return layersOf(options, false);
}

function layersOf({ pose = 'sit', reaction, outfit }: BlueberryOptions, eyesClosed: boolean): Layer[] {
  const def = POSES[pose];
  if (!def) throw new Error(`Unknown pose "${pose}"`);
  const layers: Layer[] = [...def.layers];

  if (def.headY !== undefined) {
    const face = reaction ?? def.defaultReaction ?? 'calm';
    const reactionLayers = REACTIONS[face];
    if (!reactionLayers) throw new Error(`Unknown reaction "${face}"`);
    layers.push({ grid: HEAD, y: def.headY });
    const faceLayers = eyesClosed ? [...reactionLayers.filter((l) => !isEyeLayer(l)), ...CLOSED_EYES] : reactionLayers;
    for (const layer of faceLayers) {
      layers.push({ grid: layer.grid, x: layer.x ?? 0, y: (layer.y ?? 0) + def.headY });
    }
  } else if (reaction !== undefined) {
    throw new Error(`The ${pose} pose has no reactions`);
  }
  layers.push(...(def.overLayers ?? []));

  if (outfit !== undefined) {
    if (!OUTFITS[outfit]) throw new Error(`Unknown outfit "${outfit}"`);
    if (!def.outfits.includes(outfit)) throw new Error(`The ${pose} pose has no ${outfit} outfit`);
    layers.push({ grid: OUTFITS[outfit].grid });
  }
  return layers;
}

/** Composes one Blueberry sprite. */
export function composeBlueberry(options: BlueberryOptions = {}): ComposedSprite {
  return composeLayers(SPRITE_SIZE, SPRITE_SIZE, blueberryLayers(options));
}

/**
 * His idle animations: a blink for open eyes, an ear twitch, a tail flick when sitting, and
 * floating z's when asleep. Happy faces (awe, blissful) hop now and then.
 */
export function blueberryMotion(options: BlueberryOptions = {}): SpriteMotion {
  const { mood, frames } = blueberryMotionLayers(options);
  return {
    mood,
    frames: frames.map(({ name, layers }) => ({ name, sprite: composeLayers(SPRITE_SIZE, SPRITE_SIZE, layers) })),
  };
}

/** The layers of each of his animation frames, for sprites that place him on a bigger canvas (the Show's host stand). */
export function blueberryMotionLayers(options: BlueberryOptions = {}): {
  mood: SpriteMotion['mood'];
  frames: { name: SpriteFrame['name']; layers: Layer[] }[];
} {
  const { pose = 'sit', reaction } = options;
  const def = POSES[pose];
  const frame = (name: SpriteFrame['name'], extra: readonly Layer[], eyesClosed = false) => ({
    name,
    layers: [...layersOf(options, eyesClosed), ...extra],
  });
  if (def.headY === undefined) {
    const { z1, z2 } = zLayers(pose as 'sleep-curled' | 'sleep-belly-up');
    return { mood: 'asleep', frames: [frame('z1', [z1]), frame('z2', [z2])] };
  }
  const face = reaction ?? def.defaultReaction ?? 'calm';
  const frames = [];
  if (!EYES_SHUT.has(face)) frames.push(frame('blink', [], true));
  // The pounce face flattens the ears, so there is no ear tip to flick.
  if (face !== 'pounce') frames.push(frame('ear', [{ grid: EAR_TWITCH, x: EAR_TWITCH_X, y: def.headY }]));
  if (pose === 'sit' || pose === 'beg') {
    frames.push(frame('tail', [{ grid: tailFlick('D'), x: TAIL_FLICK_X, y: TAIL_FLICK_Y }]));
  }
  return { mood: face === 'awe' || face === 'blissful' ? 'happy' : 'awake', frames };
}

/** A readable description for screen readers, e.g. "Blueberry sitting, pounce, wearing a navy tie". */
export function blueberryLabel({ pose = 'sit', reaction, outfit }: BlueberryOptions = {}): string {
  const def = POSES[pose];
  const face = def.headY === undefined ? undefined : (reaction ?? def.defaultReaction);
  let label = `Blueberry ${def.label}`;
  if (face) label += `, ${face}`;
  if (outfit) label += `, wearing ${OUTFITS[outfit].label}`;
  return label;
}

/** Every pose, reaction and outfit combination worth previewing, in contact sheet order. */
export function allVariations(): BlueberryOptions[] {
  const list: BlueberryOptions[] = POSE_NAMES.map((pose) => ({ pose }));
  for (const reaction of REACTION_NAMES) list.push({ pose: 'sit', reaction });
  for (const outfit of OUTFIT_NAMES) list.push({ pose: 'sit', outfit });
  list.push({ pose: 'sit', reaction: 'wide-eyed', outfit: 'tie' });
  list.push({ pose: 'sit', reaction: 'wide-eyed', outfit: 'pajamas' });
  return list;
}

/** Every raw grid, for format tests. */
export const ALL_GRIDS = {
  base: { SIT_BODY, LOAF_BODY, SLEEP_CURLED, BELLY_UP_BODY, HEAD },
  overlay: { BEG_PAW, TIE, PAJAMAS, HOODIE, SWEATER, SMALL_SLEEPING_HEAD },
} as const;
