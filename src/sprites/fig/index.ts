// Fig, Coconut's sister and the household's fourth cat: a dilute tortoiseshell, blue-grey and cream.
// Same 32x32 canvas and palette. Her head is drawn in Blueberry's frame, so his eye and mouth layers
// fit her face. She loves her blue and magenta harness, going outside, and hunting.
import { SWEATER } from '../blueberry/outfits';
import { REACTIONS } from '../blueberry/reactions';
import { composeLayers, type ComposedSprite, type Grid, type Layer } from '../compose';
import { LEMON_COWBOY_HAT } from '../lemon/outfits';
import {
  FIG_BOW_TIE,
  FIG_BUTTERFLY,
  FIG_HARNESS,
  FIG_HEAD,
  FIG_LOAF_BODY,
  FIG_LOAF_HEAD_Y,
  FIG_PUMPKIN,
  FIG_SIT_BODY,
} from './grids';

export const FIG_SPRITE_SIZE = 32;

export const FIG_POSE_NAMES = ['sit', 'loaf'] as const;
export type FigPoseName = (typeof FIG_POSE_NAMES)[number];

/** Blueberry's faces that suit her (the ones that do not redraw his tabby ears). */
export const FIG_REACTION_NAMES = ['calm', 'wide-eyed', 'awe', 'blissful'] as const;
export type FigReactionName = (typeof FIG_REACTION_NAMES)[number];

export const FIG_OUTFIT_NAMES = ['harness', 'sweater', 'pumpkin', 'cowboy-hat', 'bow-tie'] as const;
export type FigOutfitName = (typeof FIG_OUTFIT_NAMES)[number];

const OUTFITS: Readonly<Record<FigOutfitName, { readonly label: string; readonly grid: Grid }>> = {
  harness: { label: 'her blue and magenta harness', grid: FIG_HARNESS },
  sweater: { label: 'a Christmas sweater', grid: SWEATER },
  pumpkin: { label: 'a pumpkin costume', grid: FIG_PUMPKIN },
  'cowboy-hat': { label: 'a pink cowboy hat', grid: LEMON_COWBOY_HAT },
  'bow-tie': { label: 'a blue bow tie', grid: FIG_BOW_TIE },
};

const POSES: Readonly<Record<FigPoseName, { readonly label: string; readonly body: Grid; readonly headY: number; readonly outfits: boolean }>> = {
  sit: { label: 'sitting', body: FIG_SIT_BODY, headY: 0, outfits: true },
  loaf: { label: 'sitting as a loaf', body: FIG_LOAF_BODY, headY: FIG_LOAF_HEAD_Y, outfits: false },
};

export interface FigOptions {
  readonly pose?: FigPoseName;
  readonly reaction?: FigReactionName;
  /** Sitting only. */
  readonly outfit?: FigOutfitName;
}

/** The layers that make up one Fig sprite, bottom to top. Throws on a combination that is not drawn. */
export function figLayers({ pose = 'sit', reaction = 'calm', outfit }: FigOptions = {}): Layer[] {
  const def = POSES[pose];
  if (!def) throw new Error(`Unknown Fig pose "${pose}"`);
  if (!FIG_REACTION_NAMES.includes(reaction)) throw new Error(`Fig has no "${reaction}" reaction`);
  const layers: Layer[] = [{ grid: def.body }, { grid: FIG_HEAD, y: def.headY }];
  for (const layer of REACTIONS[reaction]) {
    layers.push({ grid: layer.grid, x: layer.x ?? 0, y: (layer.y ?? 0) + def.headY });
  }
  if (outfit !== undefined) {
    if (!OUTFITS[outfit]) throw new Error(`Unknown Fig outfit "${outfit}"`);
    if (!def.outfits) throw new Error(`Fig's ${pose} pose has no outfits`);
    layers.push({ grid: OUTFITS[outfit].grid });
  }
  return layers;
}

export function composeFig(options: FigOptions = {}): ComposedSprite {
  return composeLayers(FIG_SPRITE_SIZE, FIG_SPRITE_SIZE, figLayers(options));
}

/** A readable description for screen readers, e.g. "Fig sitting, calm, wearing her blue and magenta harness". */
export function figLabel({ pose = 'sit', reaction = 'calm', outfit }: FigOptions = {}): string {
  let label = `Fig ${POSES[pose].label}, ${reaction}`;
  if (outfit) label += `, wearing ${OUTFITS[outfit].label}`;
  return label;
}

/** The butterfly she hunts, on its own small canvas. */
export function composeButterfly(): ComposedSprite {
  return composeLayers(FIG_BUTTERFLY[0]!.length, FIG_BUTTERFLY.length, [{ grid: FIG_BUTTERFLY }]);
}

/** Every look worth previewing, in contact sheet order. */
export function allFigVariations(): FigOptions[] {
  return [{ pose: 'sit' }, { pose: 'loaf' }, ...FIG_OUTFIT_NAMES.map((outfit) => ({ pose: 'sit' as const, outfit })), { pose: 'sit', reaction: 'wide-eyed', outfit: 'harness' }];
}

/** Every raw grid, for format tests. */
export const ALL_FIG_GRIDS = {
  base: { FIG_SIT_BODY, FIG_LOAF_BODY, FIG_HEAD },
  overlay: { FIG_HARNESS, FIG_BOW_TIE, FIG_PUMPKIN, FIG_BUTTERFLY },
} as const;
