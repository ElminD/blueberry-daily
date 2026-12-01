// The inside of the Cheez-It bag as the whole Rare Answers play screen: crackers drift up past
// Blueberry the entire time, as if he is sinking through them, while he munches head down. The
// bag gets darker the deeper he is, and each new point makes him sink in a rush. Lemon dives beside
// him. Both wear what they wore on the countdown, and a tap on either cat changes their outfit.
// The scenery is hidden from screen readers and still when the phone asks for reduced motion.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { loadWorn, outfitOf, saveWorn, wearNext, type Worn } from '../app/wardrobeStore';
import { depthLabel, diveShare } from '../game/dive';
import { PixelImage, composeBlueberry, composeLemon, type LemonOutfitName, type OutfitName } from '../sprites';
import { cx } from '../ui/cx';
import './DiveScene.css';

interface DiveSceneProps {
  /** Points so far: how many crackers deep he is. */
  depth: number;
  /** The Level's maximum: the bottom of the bag. */
  max: number;
}

/** The least the screen must be covered from the bottom to count as the phone keyboard. */
export const KEYBOARD_MIN_PX = 150;

/** How long the rush lasts after new points; matches the dive on the results bag. */
export const SINK_MS = 900;

const TILE_WIDTH = 150;
const TILE_HEIGHT = 200;

/** One square cracker with a scalloped edge and a hole in the middle, turned a little. */
function cracker(x: number, y: number, size: number, turn: number): string {
  const half = size / 2;
  return (
    `<g transform="translate(${x} ${y}) rotate(${turn})">` +
    `<rect x="${-half}" y="${-half}" width="${size}" height="${size}" rx="2" fill="#f2a03a" stroke="#c9742a" stroke-width="2" stroke-dasharray="3 2"/>` +
    `<circle r="${size / 9}" fill="#c9742a"/></g>`
  );
}

/** A repeating tile of loose crackers, as a CSS url() value. */
function crackerTile(crackers: readonly (readonly [number, number, number, number])[]): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_WIDTH}" height="${TILE_HEIGHT}" viewBox="0 0 ${TILE_WIDTH} ${TILE_HEIGHT}">` +
    crackers.map(([x, y, size, turn]) => cracker(x, y, size, turn)).join('') +
    '</svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Big crackers close to us, and smaller ones further back that drift more slowly. */
const NEAR_TILE = crackerTile([
  [28, 30, 26, -14],
  [112, 74, 24, 10],
  [50, 128, 26, 22],
  [124, 170, 22, -8],
]);
const FAR_TILE = crackerTile([
  [20, 20, 14, 12],
  [84, 44, 12, -20],
  [132, 22, 14, 6],
  [48, 96, 12, 16],
  [108, 122, 14, -10],
  [22, 158, 12, -6],
  [76, 178, 14, 18],
]);

export function DiveScene({ depth, max }: DiveSceneProps) {
  // New points: a short rush downward.
  const [sinking, setSinking] = useState(false);
  const lastDepth = useRef(depth);
  useEffect(() => {
    if (depth === lastDepth.current) return;
    const deeper = depth > lastDepth.current;
    lastDepth.current = depth;
    if (!deeper) return;
    setSinking(true);
    const id = setTimeout(() => setSinking(false), SINK_MS);
    return () => clearTimeout(id);
  }, [depth]);

  // The phone keyboard covers the bottom of the screen while she types. Measure how much, so
  // Blueberry and the depth count can ride just above it instead of hiding behind it.
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return;
    const measure = () => {
      const covered = Math.round(window.innerHeight - viewport.height - viewport.offsetTop);
      // A keyboard is a few hundred pixels tall; anything small is a toolbar or a zoom, not a keyboard.
      setKeyboard(covered >= KEYBOARD_MIN_PX ? covered : 0);
    };
    measure();
    viewport.addEventListener('resize', measure);
    viewport.addEventListener('scroll', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      viewport.removeEventListener('scroll', measure);
    };
  }, []);

  // What the cats wear: shared with the countdown, and a tap on a cat here changes it too.
  const [worn, setWorn] = useState<Worn>(loadWorn);
  const change = (cat: 'blueberry' | 'lemon') =>
    setWorn((current) => {
      const updated = wearNext(current, cat);
      saveWorn(updated);
      return updated;
    });
  // Keeps the answer field focused (and the phone keyboard up) when a cat is tapped mid-Prompt.
  const keepFocus = (event: MouseEvent) => event.preventDefault();

  // Mouth shut and mouth open: swapping between them is the chewing.
  const outfit = outfitOf<OutfitName>(worn.blueberry);
  const closed = useMemo(() => composeBlueberry({ pose: 'sit', reaction: 'calm', outfit }), [outfit]);
  const open = useMemo(() => composeBlueberry({ pose: 'sit', reaction: 'awe', outfit }), [outfit]);
  const lemonOutfit = outfitOf<LemonOutfitName>(worn.lemon);
  const lemon = useMemo(() => composeLemon({ pose: 'sit', outfit: lemonOutfit }), [lemonOutfit]);
  const share = diveShare(depth, max);
  const style = {
    '--dive-share': share,
    '--dive-keyboard': `${keyboard}px`,
    '--near-tile': NEAR_TILE,
    '--far-tile': FAR_TILE,
  } as CSSProperties;

  return (
    <div className={cx('dive-scene', sinking && 'dive-scene--sinking')} style={style} data-testid="dive-scene" data-depth={depth}>
      <div className="dive-scene__crackers dive-scene__crackers--far" aria-hidden />
      <div className="dive-scene__crackers dive-scene__crackers--near" aria-hidden />
      {/* Lemon, a little smaller and further back, nibbling her own cracker. */}
      <button
        type="button"
        className="dive-scene__diver dive-scene__diver--lemon"
        aria-label="Change Lemon's outfit"
        data-outfit={worn.lemon}
        onMouseDown={keepFocus}
        onClick={() => change('lemon')}
      >
        <span className="dive-scene__body">
          <PixelImage sprite={lemon} scale={3} decorative className="dive-scene__face" />
        </span>
        <span className="dive-scene__bite" />
      </button>
      {/* Head first, so the sitting sprite is upside down: his mouth is at the bottom, where the crackers are. */}
      <button
        type="button"
        className="dive-scene__diver dive-scene__diver--blueberry"
        aria-label="Change Blueberry's outfit"
        data-outfit={worn.blueberry}
        onMouseDown={keepFocus}
        onClick={() => change('blueberry')}
      >
        <span className="dive-scene__body">
          <PixelImage sprite={closed} scale={4} decorative className="dive-scene__face dive-scene__face--closed" />
          <PixelImage sprite={open} scale={4} decorative className="dive-scene__face dive-scene__face--open" />
        </span>
        <span className="dive-scene__bite" />
        <span className="dive-scene__crumb dive-scene__crumb--left" />
        <span className="dive-scene__crumb dive-scene__crumb--right" />
      </button>
      {/* How deep he is: a marker down the side and the count. */}
      <div className="dive-scene__gauge" aria-hidden>
        <span className="dive-scene__marker" />
      </div>
      <p className="dive-scene__depth" aria-hidden>
        {depthLabel(depth)}
      </p>
    </div>
  );
}
