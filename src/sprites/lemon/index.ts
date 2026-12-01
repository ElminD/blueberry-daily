// Lemon, the household's second cat: a tortoiseshell who appears as a cameo beside Blueberry.
// Same 32x32 canvas and palette as Blueberry. Her head is drawn in the same frame as his, so
// his calm eye layer fits her face.
import { TIE } from '../blueberry/outfits';
import { CLOSED_EYES, REACTIONS, isEyeLayer } from '../blueberry/reactions';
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
import { composeLayers, type ComposedSprite, type Grid, type Layer } from '../compose';
import {
  LEMON_CURLED_HEAD_X,
  LEMON_CURLED_HEAD_Y,
  LEMON_HEAD,
  LEMON_LOAF_BODY,
  LEMON_LOAF_HEAD_Y,
  LEMON_SIT_BODY,
  LEMON_SLEEPING_HEAD,
  LEMON_SLEEP_CURLED,
} from './grids';
import { LEMON_BANDANA, LEMON_COWBOY_HAT, LEMON_HOODIE } from './outfits';

export const LEMON_SPRITE_SIZE = 32;

export const LEMON_POSE_NAMES = ['sit', 'loaf', 'sleep-curled'] as const;
export type LemonPoseName = (typeof LEMON_POSE_NAMES)[number];

/**
 * Blueberry's reactions that suit her face: only calm so far. The others draw his white muzzle,
 * and closed-eye lash lines disappear against her black side.
 */
export const LEMON_REACTION_NAMES = ['calm'] as const;
export type LemonReactionName = (typeof LEMON_REACTION_NAMES)[number];

export const LEMON_OUTFIT_NAMES = ['tie', 'bandana', 'hoodie', 'cowboy-hat'] as const;
export type LemonOutfitName = (typeof LEMON_OUTFIT_NAMES)[number];

const OUTFITS: Readonly<Record<LemonOutfitName, { readonly label: string; readonly grid: Grid }>> = {
  tie: { label: 'a navy tie', grid: TIE },
  bandana: { label: 'a red bandana', grid: LEMON_BANDANA },
  hoodie: { label: 'a pink hoodie', grid: LEMON_HOODIE },
  'cowboy-hat': { label: 'a pink cowboy hat', grid: LEMON_COWBOY_HAT },
};

interface LemonPose {
  readonly label: string;
  readonly layers: readonly Layer[];
  /** Where her head goes; the sleeping pose has its face drawn in and takes no reactions. */
  readonly headY?: number;
  readonly outfits: readonly LemonOutfitName[];
}

const POSES: Readonly<Record<LemonPoseName, LemonPose>> = {
  sit: {
    label: 'sitting',
    layers: [{ grid: LEMON_SIT_BODY }],
    headY: 0,
    outfits: LEMON_OUTFIT_NAMES,
  },
  loaf: {
    label: 'sitting as a loaf',
    layers: [{ grid: LEMON_LOAF_BODY }],
    headY: LEMON_LOAF_HEAD_Y,
    outfits: [],
  },
  'sleep-curled': {
    label: 'curled up asleep',
    layers: [
      { grid: LEMON_SLEEP_CURLED },
      {
        grid: LEMON_SLEEPING_HEAD,
        x: LEMON_CURLED_HEAD_X,
        y: LEMON_CURLED_HEAD_Y,
      },
    ],
    outfits: [],
  },
};

export interface LemonOptions {
  readonly pose?: LemonPoseName;
  /** Only for poses with the front head (sit, loaf). Defaults to calm. */
  readonly reaction?: LemonReactionName;
  /** Only for the sit pose. */
  readonly outfit?: LemonOutfitName;
}

/** The outfits a pose accepts. */
export function lemonOutfitsFor(pose: LemonPoseName): readonly LemonOutfitName[] {
  return POSES[pose].outfits;
}

/** The reactions a pose accepts (none for the sleeping pose). */
export function lemonReactionsFor(pose: LemonPoseName): readonly LemonReactionName[] {
  return POSES[pose].headY === undefined ? [] : LEMON_REACTION_NAMES;
}

/** The layers that make up one Lemon sprite, bottom to top. Throws on a combination that is not drawn. */
export function lemonLayers(options: LemonOptions = {}): Layer[] {
  return layersOf(options, false);
}

function layersOf({ pose = 'sit', reaction, outfit }: LemonOptions, eyesClosed: boolean): Layer[] {
  const def = POSES[pose];
  if (!def) throw new Error(`Unknown Lemon pose "${pose}"`);
  const layers: Layer[] = [...def.layers];
  if (def.headY !== undefined) {
    const face = reaction ?? 'calm';
    if (!LEMON_REACTION_NAMES.includes(face)) throw new Error(`Lemon has no "${face}" reaction`);
    layers.push({ grid: LEMON_HEAD, y: def.headY });
    const faceLayers = eyesClosed ? [...REACTIONS[face].filter((l) => !isEyeLayer(l)), ...CLOSED_EYES] : REACTIONS[face];
    for (const layer of faceLayers) {
      layers.push({
        grid: layer.grid,
        x: layer.x ?? 0,
        y: (layer.y ?? 0) + def.headY,
      });
    }
  } else if (reaction !== undefined) {
    throw new Error(`Lemon's ${pose} pose has no reactions`);
  }
  if (outfit !== undefined) {
    if (!OUTFITS[outfit]) throw new Error(`Unknown Lemon outfit "${outfit}"`);
    if (!def.outfits.includes(outfit)) throw new Error(`Lemon's ${pose} pose has no ${outfit} outfit`);
    layers.push({ grid: OUTFITS[outfit].grid });
  }
  return layers;
}

export function composeLemon(options: LemonOptions = {}): ComposedSprite {
  return composeLayers(LEMON_SPRITE_SIZE, LEMON_SPRITE_SIZE, lemonLayers(options));
}

/** Her idle animations: a blink, an ear twitch (unless her hat covers her ears), a tail flick, z's when asleep. */
export function lemonMotion(options: LemonOptions = {}): SpriteMotion {
  const { pose = 'sit', outfit } = options;
  const def = POSES[pose];
  const frame = (name: SpriteFrame['name'], extra: readonly Layer[], eyesClosed = false): SpriteFrame => ({
    name,
    sprite: composeLayers(LEMON_SPRITE_SIZE, LEMON_SPRITE_SIZE, [...layersOf(options, eyesClosed), ...extra]),
  });
  if (def.headY === undefined) {
    const { z1, z2 } = zLayers('sleep-curled');
    return { mood: 'asleep', frames: [frame('z1', [z1]), frame('z2', [z2])] };
  }
  const frames: SpriteFrame[] = [frame('blink', [], true)];
  if (outfit !== 'cowboy-hat') frames.push(frame('ear', [{ grid: EAR_TWITCH, x: EAR_TWITCH_X, y: def.headY }]));
  if (pose === 'sit') frames.push(frame('tail', [{ grid: tailFlick('d'), x: TAIL_FLICK_X, y: TAIL_FLICK_Y }]));
  return { mood: 'awake', frames };
}

/** A readable description for screen readers, e.g. "Lemon sitting, calm, wearing a red bandana". */
export function lemonLabel({ pose = 'sit', reaction, outfit }: LemonOptions = {}): string {
  const def = POSES[pose];
  const face = def.headY === undefined ? undefined : (reaction ?? 'calm');
  let label = `Lemon ${def.label}`;
  if (face) label += `, ${face}`;
  if (outfit) label += `, wearing ${OUTFITS[outfit].label}`;
  return label;
}

/** Every pose and reaction worth previewing, in contact sheet order. */
export function allLemonVariations(): LemonOptions[] {
  return [
    ...LEMON_POSE_NAMES.map((pose) => ({ pose })),
    ...LEMON_OUTFIT_NAMES.map((outfit) => ({ pose: 'sit' as const, outfit })),
  ];
}

/** Every raw grid, for format tests. */
export const ALL_LEMON_GRIDS = {
  base: { LEMON_SIT_BODY, LEMON_LOAF_BODY, LEMON_SLEEP_CURLED, LEMON_HEAD },
  overlay: {
    LEMON_SLEEPING_HEAD,
    LEMON_BANDANA,
    LEMON_HOODIE,
    LEMON_COWBOY_HAT,
  },
} as const;
