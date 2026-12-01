// Fig's spot on the home screen, beside her sister Coconut. Tap her to change her outfit (she
// starts in her blue and magenta harness, ready to go outside). A butterfly flutters by her: tap
// it and she pounces after it. The outfit is remembered with the other cats'; the hunt is just fun.
// Her caption is for screen readers only.
import { useEffect, useMemo, useState } from 'react';
import { PixelImage, composeButterfly, composeFig, figLabel, type FigOptions, type FigOutfitName } from '../sprites';
import { Text } from '../ui';
import { FIG_LOOKS, loadWorn, next, outfitOf, saveWorn, type FigLook } from './wardrobeStore';
import './FigCorner.css';

/** What each outfit is called under her. */
export const FIG_LOOK_WORDS: Readonly<Record<FigLook, string>> = {
  harness: 'In her harness',
  none: 'Just Fig',
  sweater: 'Christmas sweater',
  pumpkin: 'Pumpkin costume',
  'cowboy-hat': 'Pink cowboy hat',
  'bow-tie': 'Bow tie',
};

/** How long one pounce lasts; matches FigCorner.css. */
export const HUNT_MS = 1400;

const BUTTERFLY = composeButterfly();

export function FigCorner() {
  const [look, setLook] = useState<FigLook>(() => loadWorn().fig);
  const [hunting, setHunting] = useState(false);
  const [chased, setChased] = useState(0);
  /** The caption shows the count after a hunt, and the outfit again after she is dressed. */
  const [showCount, setShowCount] = useState(false);
  const options: FigOptions = useMemo(
    () => ({ pose: 'sit', reaction: hunting ? 'wide-eyed' : 'calm', outfit: outfitOf<FigOutfitName>(look) }),
    [look, hunting],
  );
  const sprite = useMemo(() => composeFig(options), [options]);

  useEffect(() => {
    if (!hunting) return;
    const id = setTimeout(() => setHunting(false), HUNT_MS);
    return () => clearTimeout(id);
  }, [hunting]);

  const change = () => {
    const updated = next(FIG_LOOKS, look, 1);
    setLook(updated);
    setShowCount(false);
    // Read the others fresh, so a change made elsewhere since this screen opened is kept.
    saveWorn({ ...loadWorn(), fig: updated });
  };
  const hunt = () => {
    if (hunting) return;
    setHunting(true);
    setShowCount(true);
    setChased((count) => count + 1);
  };

  return (
    <div className={hunting ? 'fig-corner fig-corner--hunting' : 'fig-corner'}>
      <div className="fig-corner__stage">
        <button type="button" className="fig-corner__butterfly" aria-label="A butterfly. Tap it and Fig hunts" onClick={hunt}>
          <PixelImage sprite={BUTTERFLY} scale={3} decorative />
        </button>
        <button type="button" className="fig-corner__tap" aria-label="Change Fig's outfit" data-look={look} onClick={change}>
          <PixelImage sprite={sprite} scale={3} label={figLabel(options)} />
        </button>
        {/* Her blue cord carries on across the floor from where it leaves her sprite. */}
        {look === 'harness' && <span className="fig-corner__cord" aria-hidden />}
      </div>
      <div aria-live="polite" className="bb-visually-hidden">
        <Text size="sm" center>
          {hunting ? 'Fig is hunting!' : showCount ? `Butterflies chased: ${chased}` : FIG_LOOK_WORDS[look]}
        </Text>
      </div>
    </div>
  );
}
