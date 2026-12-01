// Lemon, the household's second cat: a tortoiseshell who appears as a cameo beside Blueberry.
// Same 32x32 canvas and palette as Blueberry. Her head is drawn in the same frame as his, so
// his calm eye layer fits her face.
import { REACTIONS } from '../blueberry/reactions';
import { composeLayers, type ComposedSprite, type Layer } from '../compose';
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

export const LEMON_SPRITE_SIZE = 32;

export const LEMON_POSE_NAMES = ['sit', 'loaf', 'sleep-curled'] as const;
export type LemonPoseName = (typeof LEMON_POSE_NAMES)[number];

/**
 * Blueberry's reactions that suit her face: only calm so far. The others draw his white muzzle,
 * and closed-eye lash lines disappear against her black side.
 */
export const LEMON_REACTION_NAMES = ['calm'] as const;
export type LemonReactionName = (typeof LEMON_REACTION_NAMES)[number];

interface LemonPose {
  readonly label: string;
  readonly layers: readonly Layer[];
  /** Where her head goes; the sleeping pose has its face drawn in and takes no reactions. */
  readonly headY?: number;
}

const POSES: Readonly<Record<LemonPoseName, LemonPose>> = {
  sit: { label: 'sitting', layers: [{ grid: LEMON_SIT_BODY }], headY: 0 },
  loaf: { label: 'sitting as a loaf', layers: [{ grid: LEMON_LOAF_BODY }], headY: LEMON_LOAF_HEAD_Y },
  'sleep-curled': {
    label: 'curled up asleep',
    layers: [{ grid: LEMON_SLEEP_CURLED }, { grid: LEMON_SLEEPING_HEAD, x: LEMON_CURLED_HEAD_X, y: LEMON_CURLED_HEAD_Y }],
  },
};

export interface LemonOptions {
  readonly pose?: LemonPoseName;
  /** Only for poses with the front head (sit, loaf). Defaults to calm. */
  readonly reaction?: LemonReactionName;
}

/** The reactions a pose accepts (none for the sleeping pose). */
export function lemonReactionsFor(pose: LemonPoseName): readonly LemonReactionName[] {
  return POSES[pose].headY === undefined ? [] : LEMON_REACTION_NAMES;
}

/** The layers that make up one Lemon sprite, bottom to top. Throws on a combination that is not drawn. */
export function lemonLayers({ pose = 'sit', reaction }: LemonOptions = {}): Layer[] {
  const def = POSES[pose];
  if (!def) throw new Error(`Unknown Lemon pose "${pose}"`);
  const layers: Layer[] = [...def.layers];
  if (def.headY !== undefined) {
    const face = reaction ?? 'calm';
    if (!LEMON_REACTION_NAMES.includes(face)) throw new Error(`Lemon has no "${face}" reaction`);
    layers.push({ grid: LEMON_HEAD, y: def.headY });
    for (const layer of REACTIONS[face]) {
      layers.push({ grid: layer.grid, x: layer.x ?? 0, y: (layer.y ?? 0) + def.headY });
    }
  } else if (reaction !== undefined) {
    throw new Error(`Lemon's ${pose} pose has no reactions`);
  }
  return layers;
}

export function composeLemon(options: LemonOptions = {}): ComposedSprite {
  return composeLayers(LEMON_SPRITE_SIZE, LEMON_SPRITE_SIZE, lemonLayers(options));
}

/** A readable description for screen readers, e.g. "Lemon sitting, calm". */
export function lemonLabel({ pose = 'sit', reaction }: LemonOptions = {}): string {
  const def = POSES[pose];
  const face = def.headY === undefined ? undefined : (reaction ?? 'calm');
  return face ? `Lemon ${def.label}, ${face}` : `Lemon ${def.label}`;
}

/** Every pose and reaction worth previewing, in contact sheet order. */
export function allLemonVariations(): LemonOptions[] {
  return LEMON_POSE_NAMES.map((pose) => ({ pose }));
}

/** Every raw grid, for format tests. */
export const ALL_LEMON_GRIDS = {
  base: { LEMON_SIT_BODY, LEMON_LOAF_BODY, LEMON_SLEEP_CURLED, LEMON_HEAD },
  overlay: { LEMON_SLEEPING_HEAD },
} as const;
