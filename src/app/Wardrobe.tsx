// Blueberry and Lemon on the countdown screen. Tap either cat to change their outfit; the arrows
// either side of Blueberry go through his faces. What they wore last is remembered on this phone;
// that is only a nicety, so if storage is unavailable they simply start out with no outfit.
import { useMemo, useState } from 'react';
import {
  LEMON_OUTFIT_NAMES,
  OUTFIT_NAMES,
  PixelImage,
  REACTION_NAMES,
  blueberryLabel,
  composeBlueberry,
  composeLemon,
  lemonLabel,
  type LemonOutfitName,
  type OutfitName,
  type ReactionName,
} from '../sprites';
import { Button, Text } from '../ui';
import { browserStorage } from './storage';
import './Wardrobe.css';

export const WARDROBE_STORAGE_KEY = 'blueberry-daily:wardrobe';

/** What each outfit is called under the cat. */
export const OUTFIT_WORDS: Readonly<Record<string, string>> = {
  none: 'No outfit',
  tie: 'Tie',
  pajamas: 'Red pajamas',
  hoodie: 'Hoodie',
  sweater: 'Christmas sweater',
  bandana: 'Bandana',
  'cowboy-hat': 'Cowboy hat',
};

/** What each of Blueberry's faces is called. */
export const FACE_WORDS: Readonly<Record<ReactionName, string>> = {
  calm: 'Calm',
  'wide-eyed': 'Wide-eyed',
  awe: 'Amazed',
  blissful: 'Blissful',
  smug: 'Smug',
  unimpressed: 'Unimpressed',
  pounce: 'Ready to pounce',
  sad: 'Sad',
  goofy: 'Goofy',
};

const BLUEBERRY_LOOKS = ['none', ...OUTFIT_NAMES] as const;
const LEMON_LOOKS = ['none', ...LEMON_OUTFIT_NAMES] as const;

interface Worn {
  blueberry: string;
  lemon: string;
  face: ReactionName;
}

const START: Worn = { blueberry: 'none', lemon: 'none', face: 'awe' };

function loadWorn(): Worn {
  try {
    const saved = JSON.parse(browserStorage()?.getItem(WARDROBE_STORAGE_KEY) ?? '{}') as Partial<Worn>;
    return {
      blueberry: BLUEBERRY_LOOKS.includes(saved.blueberry as never) ? saved.blueberry! : START.blueberry,
      lemon: LEMON_LOOKS.includes(saved.lemon as never) ? saved.lemon! : START.lemon,
      face: REACTION_NAMES.includes(saved.face as never) ? saved.face! : START.face,
    };
  } catch {
    return START;
  }
}

function saveWorn(worn: Worn) {
  try {
    browserStorage()?.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(worn));
  } catch {
    // Not worth bothering her about; the choice just won't be remembered.
  }
}

const next = <T,>(list: readonly T[], current: T, step: number): T =>
  list[(list.indexOf(current) + step + list.length) % list.length]!;

const outfitOf = <T extends string>(look: string) => (look === 'none' ? undefined : (look as T));

export function Wardrobe() {
  const [worn, setWorn] = useState<Worn>(loadWorn);
  const update = (change: (current: Worn) => Worn) =>
    setWorn((current) => {
      const updated = change(current);
      saveWorn(updated);
      return updated;
    });

  const blueberry = { pose: 'sit', reaction: worn.face, outfit: outfitOf<OutfitName>(worn.blueberry) } as const;
  const lemon = { pose: 'sit', outfit: outfitOf<LemonOutfitName>(worn.lemon) } as const;
  const blueberrySprite = useMemo(() => composeBlueberry(blueberry), [worn.face, worn.blueberry]);
  const lemonSprite = useMemo(() => composeLemon(lemon), [worn.lemon]);

  return (
    <div className="wardrobe">
      <div className="wardrobe__cats">
        <section className="wardrobe__cat" aria-label="Blueberry">
          <div className="wardrobe__row">
            <Button
              variant="secondary"
              className="wardrobe__arrow"
              aria-label="Blueberry's previous face"
              onClick={() => update((w) => ({ ...w, face: next(REACTION_NAMES, w.face, -1) }))}
            >
              {'<'}
            </Button>
            <button
              type="button"
              className="wardrobe__tap"
              aria-label="Change Blueberry's outfit"
              onClick={() => update((w) => ({ ...w, blueberry: next(BLUEBERRY_LOOKS, w.blueberry, 1) }))}
            >
              <PixelImage sprite={blueberrySprite} scale={4} label={blueberryLabel(blueberry)} />
            </button>
            <Button
              variant="secondary"
              className="wardrobe__arrow"
              aria-label="Blueberry's next face"
              onClick={() => update((w) => ({ ...w, face: next(REACTION_NAMES, w.face, 1) }))}
            >
              {'>'}
            </Button>
          </div>
          <div aria-live="polite">
            <Text size="sm" center>
              {FACE_WORDS[worn.face]}, {OUTFIT_WORDS[worn.blueberry]!.toLowerCase()}
            </Text>
          </div>
        </section>
        <section className="wardrobe__cat" aria-label="Lemon">
          <button
            type="button"
            className="wardrobe__tap"
            aria-label="Change Lemon's outfit"
            onClick={() => update((w) => ({ ...w, lemon: next(LEMON_LOOKS, w.lemon, 1) }))}
          >
            <PixelImage sprite={lemonSprite} scale={4} label={lemonLabel(lemon)} />
          </button>
          <div aria-live="polite">
            <Text size="sm" center>
              {OUTFIT_WORDS[worn.lemon]}
            </Text>
          </div>
        </section>
      </div>
      <Text size="sm" muted center>
        Tap a cat to change their outfit
      </Text>
    </div>
  );
}
