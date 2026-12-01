// The cats on the countdown screen: Blueberry on top, with Lemon, Coconut and Fig in a row under
// him. Tap any cat to change their outfit; the arrows
// either side of Blueberry go through his faces. What they wore last is remembered on this phone;
// that is only a nicety, so if storage is unavailable they simply start out with no outfit.
import { useState } from 'react';
import {
  LEMON_OUTFIT_NAMES,
  LemonSprite,
  OUTFIT_NAMES,
  REACTION_NAMES,
  Sprite,
  type LemonOutfitName,
  type OutfitName,
  type ReactionName,
} from '../sprites';
import { Button, Text } from '../ui';
import { CoconutCorner } from './CoconutCorner';
import { FigCorner } from './FigCorner';
import { BLUEBERRY_LOOKS, LEMON_LOOKS, loadWorn, next, outfitOf, saveWorn, type Worn } from './wardrobeStore';
import './Wardrobe.css';

export { WARDROBE_STORAGE_KEY } from './wardrobeStore';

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

export function Wardrobe() {
  const [worn, setWorn] = useState<Worn>(loadWorn);
  const update = (change: (current: Worn) => Worn) =>
    setWorn((current) => {
      const updated = change(current);
      // Coconut and Fig save their own looks, so read those fresh instead of overwriting them.
      const { coconut, fig } = loadWorn();
      saveWorn({ ...updated, coconut, fig });
      return updated;
    });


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
              <Sprite name="sit" reaction={worn.face} outfit={outfitOf<OutfitName>(worn.blueberry)} scale={4} />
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
      </div>
      {/* The side characters: his sister Lemon, and the sisters Coconut and Fig. */}
      <div className="wardrobe__others">
        <section className="wardrobe__cat" aria-label="Lemon">
          <button
            type="button"
            className="wardrobe__tap"
            aria-label="Change Lemon's outfit"
            onClick={() => update((w) => ({ ...w, lemon: next(LEMON_LOOKS, w.lemon, 1) }))}
          >
            <LemonSprite name="sit" outfit={outfitOf<LemonOutfitName>(worn.lemon)} scale={3} />
          </button>
          <div aria-live="polite" className="bb-visually-hidden">
            <Text size="sm" center>
              {OUTFIT_WORDS[worn.lemon]}
            </Text>
          </div>
        </section>
        <CoconutCorner />
        <FigCorner />
      </div>
      <Text size="sm" muted center>
        Tap a cat to change their outfit
      </Text>
    </div>
  );
}
