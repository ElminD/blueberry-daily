// Coconut, the household's third cat: a torbie (tortoiseshell colors with tabby stripes), a little
// fatter than the others (the same height, but wide). Same 32x32 canvas and palette. Her head is drawn in Blueberry's
// frame, so his eye and mouth layers fit her face. She can wear the pink cowboy hat and carry her
// favorite toy, a woven finger trap, in her mouth.
import { REACTIONS } from '../blueberry/reactions';
import { composeLayers, type ComposedSprite, type Grid, type Layer } from '../compose';
import { LEMON_COWBOY_HAT } from '../lemon/outfits';
import {
  COCONUT_GROWL_LEFT,
  COCONUT_GROWL_RIGHT,
  COCONUT_HEAD,
  COCONUT_LOAF_BODY,
  COCONUT_LOAF_HEAD_Y,
  COCONUT_SIT_BODY,
  COCONUT_TEETH,
  COCONUT_TOY_ORANGE,
  COCONUT_TOY_RED,
  COCONUT_TOY_Y,
} from './grids';

export const COCONUT_SPRITE_SIZE = 32;

export const COCONUT_POSE_NAMES = ['sit', 'loaf'] as const;
export type CoconutPoseName = (typeof COCONUT_POSE_NAMES)[number];

/** Blueberry's faces that suit her: she has his white chin, so the open-mouth ones work too. */
export const COCONUT_REACTION_NAMES = ['calm', 'wide-eyed', 'awe', 'blissful'] as const;
export type CoconutReactionName = (typeof COCONUT_REACTION_NAMES)[number];

export const COCONUT_TOY_NAMES = ['red', 'orange'] as const;
export type CoconutToyName = (typeof COCONUT_TOY_NAMES)[number];

const TOYS: Readonly<Record<CoconutToyName, { readonly label: string; readonly grid: Grid }>> = {
  red: { label: 'her red and white finger trap', grid: COCONUT_TOY_RED },
  orange: { label: 'her orange finger trap', grid: COCONUT_TOY_ORANGE },
};

interface CoconutPose {
  readonly label: string;
  readonly body: Grid;
  readonly headY: number;
  /** The hat is drawn for the sitting head position only. */
  readonly hat: boolean;
}

const POSES: Readonly<Record<CoconutPoseName, CoconutPose>> = {
  sit: { label: 'sitting', body: COCONUT_SIT_BODY, headY: 0, hat: true },
  loaf: { label: 'sitting as a loaf', body: COCONUT_LOAF_BODY, headY: COCONUT_LOAF_HEAD_Y, hat: false },
};

export interface CoconutOptions {
  readonly pose?: CoconutPoseName;
  readonly reaction?: CoconutReactionName;
  /** The pink cowboy hat. Sitting only. */
  readonly hat?: boolean;
  /** The finger trap she carries in her mouth. */
  readonly toy?: CoconutToyName;
}

/** The layers that make up one Coconut sprite, bottom to top. Throws on a combination that is not drawn. */
export function coconutLayers({ pose = 'sit', reaction = 'calm', hat = false, toy }: CoconutOptions = {}): Layer[] {
  const def = POSES[pose];
  if (!def) throw new Error(`Unknown Coconut pose "${pose}"`);
  if (!COCONUT_REACTION_NAMES.includes(reaction)) throw new Error(`Coconut has no "${reaction}" reaction`);
  if (hat && !def.hat) throw new Error(`Coconut's ${pose} pose has no hat`);
  const layers: Layer[] = [{ grid: def.body }, { grid: COCONUT_HEAD, y: def.headY }];
  if (toy !== undefined) {
    if (!TOYS[toy]) throw new Error(`Unknown Coconut toy "${toy}"`);
    // She growls when she has her toy: slanted lids, the toy across her mouth, teeth bared round it.
    layers.push({ grid: COCONUT_GROWL_LEFT, x: 8, y: 6 + def.headY });
    layers.push({ grid: COCONUT_GROWL_RIGHT, x: 17, y: 6 + def.headY });
    layers.push({ grid: TOYS[toy].grid, y: COCONUT_TOY_Y + def.headY });
    layers.push({ grid: COCONUT_TEETH, y: COCONUT_TOY_Y + def.headY });
  } else {
    for (const layer of REACTIONS[reaction]) {
      layers.push({ grid: layer.grid, x: layer.x ?? 0, y: (layer.y ?? 0) + def.headY });
    }
  }
  if (hat) layers.push({ grid: LEMON_COWBOY_HAT });
  return layers;
}

export function composeCoconut(options: CoconutOptions = {}): ComposedSprite {
  return composeLayers(COCONUT_SPRITE_SIZE, COCONUT_SPRITE_SIZE, coconutLayers(options));
}

/** A readable description for screen readers, e.g. "Coconut sitting, growling, in a pink cowboy hat, carrying her orange finger trap". */
export function coconutLabel({ pose = 'sit', reaction = 'calm', hat = false, toy }: CoconutOptions = {}): string {
  // With her toy she is always growling, whatever face was asked for.
  let label = `Coconut ${POSES[pose].label}, ${toy ? 'growling' : reaction}`;
  if (hat) label += ', in a pink cowboy hat';
  if (toy) label += `, carrying ${TOYS[toy].label}`;
  return label;
}

/** Every look worth previewing, in contact sheet order. */
export function allCoconutVariations(): CoconutOptions[] {
  return [
    { pose: 'sit' },
    { pose: 'loaf' },
    { pose: 'sit', hat: true },
    { pose: 'sit', toy: 'red' },
    { pose: 'sit', hat: true, toy: 'orange' },
    { pose: 'loaf', toy: 'red' },
    { pose: 'sit', reaction: 'blissful' },
  ];
}

/** Every raw grid, for format tests. */
export const ALL_COCONUT_GRIDS = {
  base: { COCONUT_SIT_BODY, COCONUT_LOAF_BODY, COCONUT_HEAD },
  overlay: { COCONUT_TOY_RED, COCONUT_TOY_ORANGE, COCONUT_TEETH, COCONUT_GROWL_LEFT, COCONUT_GROWL_RIGHT },
} as const;
