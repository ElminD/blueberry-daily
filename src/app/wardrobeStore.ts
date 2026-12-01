// What Blueberry, Lemon, Coconut and Fig are wearing, remembered on this phone. The countdown screen and the
// Rare Answers dive both read and change it, so an outfit picked in one shows up in the other.
// It is only a nicety: if storage is unavailable they simply start out with no outfit.
import { LEMON_OUTFIT_NAMES, OUTFIT_NAMES, REACTION_NAMES, type ReactionName } from '../sprites';
import { browserStorage } from './storage';

export const WARDROBE_STORAGE_KEY = 'blueberry-daily:wardrobe';

/** 'none' first, then each outfit in order. */
export const BLUEBERRY_LOOKS = ['none', ...OUTFIT_NAMES] as const;
export const LEMON_LOOKS = ['none', ...LEMON_OUTFIT_NAMES] as const;
/** Coconut's looks: her pink cowboy hat, her finger-trap toy (red and white, or orange), or both. */
export const COCONUT_LOOKS = ['toy', 'hat', 'hat-toy', 'toy-orange', 'hat-toy-orange', 'none'] as const;
export type CoconutLook = (typeof COCONUT_LOOKS)[number];
/** Fig's outfits. She starts in her harness, ready to go outside. */
export const FIG_LOOKS = ['harness', 'sweater', 'pumpkin', 'cowboy-hat', 'bow-tie', 'none'] as const;
export type FigLook = (typeof FIG_LOOKS)[number];

export interface Worn {
  blueberry: string;
  lemon: string;
  /** Blueberry's face on the countdown. */
  face: ReactionName;
  /** Coconut's look on the home screen. She starts out with her toy. */
  coconut: CoconutLook;
  /** Fig's outfit on the home screen. */
  fig: FigLook;
}

export const START_WORN: Worn = { blueberry: 'none', lemon: 'none', face: 'awe', coconut: 'toy', fig: 'harness' };

export function loadWorn(): Worn {
  try {
    const saved = JSON.parse(browserStorage()?.getItem(WARDROBE_STORAGE_KEY) ?? '{}') as Partial<Worn>;
    return {
      blueberry: BLUEBERRY_LOOKS.includes(saved.blueberry as never) ? saved.blueberry! : START_WORN.blueberry,
      lemon: LEMON_LOOKS.includes(saved.lemon as never) ? saved.lemon! : START_WORN.lemon,
      face: REACTION_NAMES.includes(saved.face as never) ? saved.face! : START_WORN.face,
      coconut: COCONUT_LOOKS.includes(saved.coconut as never) ? saved.coconut! : START_WORN.coconut,
      fig: FIG_LOOKS.includes(saved.fig as never) ? saved.fig! : START_WORN.fig,
    };
  } catch {
    return START_WORN;
  }
}

export function saveWorn(worn: Worn): void {
  try {
    browserStorage()?.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(worn));
  } catch {
    // Not worth bothering her about; the choice just won't be remembered.
  }
}

/** The item `step` places along a list from `current`, wrapping round. */
export const next = <T,>(list: readonly T[], current: T, step: number): T =>
  list[(list.indexOf(current) + step + list.length) % list.length]!;

/** A look as an outfit name for the sprite, or undefined for no outfit. */
export const outfitOf = <T extends string>(look: string) => (look === 'none' ? undefined : (look as T));

/** The same wardrobe with one cat in their next outfit. */
export function wearNext(worn: Worn, cat: 'blueberry' | 'lemon'): Worn {
  const looks: readonly string[] = cat === 'blueberry' ? BLUEBERRY_LOOKS : LEMON_LOOKS;
  return { ...worn, [cat]: next(looks, worn[cat], 1) };
}
