// The cat tower under the game cards: a blue-grey carpeted tower that keeps going for as long as she
// scrolls. It is built from floor tiles (see src/sprites/tower), and the cats are scattered over it
// doing cat things: sitting on a board, asleep in a hammock, peeking out of a cubby, hugging a rope
// post, or hanging off a ledge by their front paws. No cat is ever on screen twice (see towerPlan).
// Every cat can be tapped. Coconut's hammock is barely holding. Nothing here is saved or scored.
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  LemonSprite,
  PixelImage,
  Sprite,
  composeBlueberry,
  composeCoconut,
  composeFig,
  composeLemon,
  type ComposedSprite,
  type FigOutfitName,
  type LemonOutfitName,
  type OutfitName,
} from '../sprites';
import {
  BOARD_Y,
  CUBBY_HOLE,
  FLOOR_HEIGHT,
  HANGING_GRIP,
  POST_LEFT,
  POST_PAWS_Y,
  POST_RIGHT,
  POST_W,
  TOWER_WIDTH,
  composeHanging,
  composePostPaws,
  composeTowerHead,
  hammockHeadY,
  spriteBottom,
  towerBack,
  towerFront,
  towerPompom,
  towerRip,
  type TowerCat,
} from '../sprites/tower';
import { coconutLookOptions } from './CoconutCorner';
import { MIN_GAP, createTowerPlan, type PerchPose, type TowerFloor, type TowerSide } from './towerPlan';
import { loadWorn, outfitOf, type Worn } from './wardrobeStore';
import './CatTower.css';

const NAMES: Readonly<Record<TowerCat, string>> = { blueberry: 'Blueberry', lemon: 'Lemon', coconut: 'Coconut', fig: 'Fig' };

const POSE_WORDS: Readonly<Record<PerchPose, string>> = {
  sit: 'sitting',
  loaf: 'loafing',
  'sleep-curled': 'curled up asleep',
  'sleep-belly-up': 'asleep belly up',
};

/** Where a 32-wide cat goes along the board, in sprite pixels. */
const SIDE_X: Readonly<Record<TowerSide, number>> = { left: 6, center: 36, right: 66 };
const POMPOM_X: Readonly<Record<TowerSide, number>> = { left: 8, center: 49, right: 90 };

/** How long each tap animation runs; these match CatTower.css. */
export const POKE_MS = { perch: 900, hammock: 1200, sag: 1800, cubby: 1600, scratch: 1400, hang: 1200, pompom: 1500 } as const;

/** A tap that starts an animation and counts. Taps while it runs are ignored. */
function usePoke(ms: number): { active: boolean; count: number; poke: () => void } {
  const [state, setState] = useState({ active: false, count: 0 });
  useEffect(() => {
    if (!state.active) return;
    const id = setTimeout(() => setState((now) => ({ ...now, active: false })), ms);
    return () => clearTimeout(id);
  }, [state.active, ms]);
  return { ...state, poke: () => setState((now) => (now.active ? now : { active: true, count: now.count + 1 })) };
}

interface Place {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

/** Puts something on a floor at a spot given in sprite pixels. */
const at = ({ x, y, scale }: Place): CSSProperties => ({ left: x * scale, top: y * scale });

function Heart({ count }: { count: number }) {
  return count > 0 ? <span key={count} className="cat-tower__heart" aria-hidden /> : null;
}

/** One cat as a button, standing on its floor. */
function CatButton({
  spot,
  label,
  place,
  active,
  onPoke,
  children,
}: {
  spot: string;
  label: string;
  place: Place;
  active: boolean;
  onPoke: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`cat-tower__cat cat-tower__cat--${spot}${active ? ' cat-tower__cat--poked' : ''}`}
      style={at(place)}
      aria-label={label}
      data-poked={active || undefined}
      onClick={onPoke}
    >
      {children}
    </button>
  );
}

/** The sprite a cat on a board is measured by, so their feet land on the board whatever the pose. */
function perchSprite(cat: TowerCat, pose: PerchPose): ComposedSprite {
  if (cat === 'blueberry') return composeBlueberry({ pose });
  if (cat === 'lemon') return composeLemon({ pose: pose as 'sit' });
  if (cat === 'coconut') return composeCoconut({ pose: pose as 'sit' });
  return composeFig({ pose: pose as 'sit' });
}

/** A cat drawn in one of their usual poses. Sitting, they wear what they have on in the wardrobe. */
function PosedCat({ cat, pose, scale, worn }: { cat: TowerCat; pose: PerchPose; scale: number; worn: Worn }) {
  const sitting = pose === 'sit';
  const sprite = useMemo(() => {
    if (cat === 'coconut') return composeCoconut(sitting ? coconutLookOptions(worn.coconut) : { pose: 'loaf', reaction: 'blissful' });
    if (cat === 'fig') return composeFig(sitting ? { pose: 'sit', outfit: outfitOf<FigOutfitName>(worn.fig) } : { pose: 'loaf', reaction: 'blissful' });
    return undefined;
  }, [cat, sitting, worn]);
  if (cat === 'blueberry') {
    return <Sprite name={pose} outfit={sitting ? outfitOf<OutfitName>(worn.blueberry) : undefined} scale={scale} label="" />;
  }
  if (cat === 'lemon') {
    return <LemonSprite name={pose as 'sit'} outfit={sitting ? outfitOf<LemonOutfitName>(worn.lemon) : undefined} scale={scale} label="" />;
  }
  return <PixelImage sprite={sprite!} scale={scale} decorative />;
}

interface SpotProps {
  floor: TowerFloor;
  cat: TowerCat;
  scale: number;
  worn: Worn;
}

function Perch({ floor, cat, scale, worn }: SpotProps) {
  const pose = floor.pose ?? 'sit';
  const { active, count, poke } = usePoke(POKE_MS.perch);
  const y = BOARD_Y - 1 - spriteBottom(perchSprite(cat, pose));
  const asleep = pose.startsWith('sleep');
  return (
    <CatButton
      spot="perch"
      label={`${NAMES[cat]}, ${POSE_WORDS[pose]} on the cat tower. Tap for a ${pose === 'sleep-belly-up' ? 'belly rub' : 'heart'}`}
      place={{ x: SIDE_X[floor.side], y, scale }}
      active={active && !asleep}
      onPoke={poke}
    >
      <span className="cat-tower__body">
        <PosedCat cat={cat} pose={pose} scale={scale} worn={worn} />
      </span>
      <Heart count={count} />
    </CatButton>
  );
}

function Hammock({ floor, cat, scale }: SpotProps) {
  const heavy = floor.structure === 'heavy-hammock';
  const { active, count, poke } = usePoke(heavy ? POKE_MS.sag : POKE_MS.hammock);
  const head = composeTowerHead(cat, { reaction: heavy && active ? 'wide-eyed' : 'blissful' });
  const label = heavy
    ? `${NAMES[cat]}, asleep in a hammock that is barely holding. Tap it if you dare`
    : `${NAMES[cat]}, ${cat === 'lemon' ? 'lounging' : 'asleep'} in a hammock. Tap for a heart`;
  return (
    <div className={`cat-tower__sling${heavy ? ' cat-tower__sling--heavy' : ''}${active ? ' cat-tower__sling--poked' : ''}`}>
      <CatButton spot="hammock" label={label} place={{ x: SIDE_X.center, y: hammockHeadY(heavy), scale }} active={active} onPoke={poke}>
        <PixelImage sprite={head} scale={scale} decorative />
        {!heavy && <Heart count={count} />}
      </CatButton>
      <div className="cat-tower__front">
        <PixelImage sprite={towerFront(floor.structure, cat)!} scale={scale} decorative />
      </div>
      {heavy && (
        <div className="cat-tower__front cat-tower__rip">
          <PixelImage sprite={towerRip()} scale={scale} decorative />
        </div>
      )}
    </div>
  );
}

function Cubby({ floor, cat, scale }: SpotProps) {
  const { active, poke } = usePoke(POKE_MS.cubby);
  return (
    <>
      <div
        className="cat-tower__hole"
        style={{ ...at({ x: CUBBY_HOLE.x, y: CUBBY_HOLE.y, scale }), width: CUBBY_HOLE.w * scale, height: CUBBY_HOLE.h * scale }}
      >
        <CatButton
          spot="cubby"
          label={`${NAMES[cat]}, peeking out of the cubby. Tap to play peekaboo`}
          place={{ x: SIDE_X.center - CUBBY_HOLE.x, y: 11 - CUBBY_HOLE.y, scale }}
          active={active}
          onPoke={poke}
        >
          <PixelImage sprite={composeTowerHead(cat, { reaction: active ? 'wide-eyed' : 'calm' })} scale={scale} decorative />
        </CatButton>
      </div>
      <div className="cat-tower__front">
        <PixelImage sprite={towerFront(floor.structure)!} scale={scale} decorative />
      </div>
    </>
  );
}

function Scratch({ floor, cat, scale, worn }: SpotProps) {
  const { active, poke } = usePoke(POKE_MS.scratch);
  const left = floor.structure === 'sisal-left';
  const y = BOARD_Y - 1 - spriteBottom(perchSprite(cat, 'sit'));
  return (
    <>
      <CatButton
        spot="scratch"
        label={`${NAMES[cat]}, hugging the scratching post. Tap for a good scratch`}
        place={{ x: left ? POST_LEFT + 4 : POST_RIGHT + POST_W - 4 - 32, y, scale }}
        active={active}
        onPoke={poke}
      >
        <span className="cat-tower__body">
          <PosedCat cat={cat} pose="sit" scale={scale} worn={worn} />
        </span>
      </CatButton>
      <div className="cat-tower__front">
        <PixelImage sprite={towerFront(floor.structure)!} scale={scale} decorative />
      </div>
      <div
        className={`cat-tower__paws${active ? ' cat-tower__paws--poked' : ''}`}
        style={at({ x: left ? POST_LEFT + 1 : POST_RIGHT, y: POST_PAWS_Y, scale })}
      >
        <PixelImage sprite={composePostPaws(cat)} scale={scale} decorative />
      </div>
    </>
  );
}

function Hang({ floor, cat, scale }: SpotProps) {
  const { active, poke } = usePoke(POKE_MS.hang);
  return (
    <CatButton
      spot="hang"
      label={`${NAMES[cat]}, hanging off the ledge by ${cat === 'blueberry' ? 'his' : 'her'} front paws. Tap for a scrabble`}
      place={{ x: SIDE_X[floor.side], y: -HANGING_GRIP, scale }}
      active={active}
      onPoke={poke}
    >
      <span className="cat-tower__body">
        <PixelImage sprite={composeHanging(cat, { reaction: active ? 'wide-eyed' : 'calm' })} scale={scale} decorative />
      </span>
    </CatButton>
  );
}

function Pompom({ side, scale }: { side: TowerSide; scale: number }) {
  const { active, poke } = usePoke(POKE_MS.pompom);
  return (
    <button
      type="button"
      className={`cat-tower__pompom${active ? ' cat-tower__pompom--poked' : ''}`}
      style={at({ x: POMPOM_X[side], y: 0, scale })}
      aria-label="A pompom on a string. Tap to bat it"
      data-poked={active || undefined}
      onClick={poke}
    >
      <PixelImage sprite={towerPompom()} scale={scale} decorative />
    </button>
  );
}

const SPOTS = { perch: Perch, hammock: Hammock, cubby: Cubby, scratch: Scratch, hang: Hang } as const;

const Floor = memo(function Floor({ floor, scale, worn }: { floor: TowerFloor; scale: number; worn: Worn }) {
  const Spot = floor.spot && SPOTS[floor.spot];
  const front = floor.cat ? undefined : towerFront(floor.structure);
  return (
    <div
      className="cat-tower__floor"
      data-floor={floor.index}
      data-cat={floor.cat}
      data-spot={floor.spot}
      style={{ top: floor.index * FLOOR_HEIGHT * scale, height: FLOOR_HEIGHT * scale }}
    >
      <PixelImage sprite={towerBack(floor.structure, floor.index === 0)} scale={scale} decorative />
      {front && (
        <div className="cat-tower__front">
          <PixelImage sprite={front} scale={scale} decorative />
        </div>
      )}
      {Spot && floor.cat && <Spot floor={floor} cat={floor.cat} scale={scale} worn={worn} />}
      {floor.pompom && <Pompom side={floor.side} scale={scale} />}
    </div>
  );
});

/** Cats are drawn at 3 screen pixels a pixel, like the rest of the app; 2 on a phone too narrow for that. */
function towerScale(): number {
  return typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth < TOWER_WIDTH * 3 + 32 ? 2 : 3;
}

export function CatTower({ day }: { day: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale] = useState(towerScale);
  const floorPx = FLOOR_HEIGHT * scale;
  const [perScreen] = useState(() => Math.ceil((typeof window === 'undefined' ? 800 : window.innerHeight || 800) / floorPx));
  const plan = useMemo(() => createTowerPlan(day, Math.max(MIN_GAP, perScreen + 2)), [day, perScreen]);
  const [worn] = useState(loadWorn);
  // Only the floors near the screen are drawn. The tower always ends a screen below them, so there
  // is always further to scroll.
  const [range, setRange] = useState({ first: 0, last: perScreen + 1 });
  const [floors, setFloors] = useState(perScreen * 2 + 4);

  useEffect(() => {
    // Cheap enough to do on every scroll event: one measurement, and no redraw unless a floor came or went.
    const measure = () => {
      const top = ref.current?.getBoundingClientRect().top ?? 0;
      const first = Math.max(0, Math.floor(-top / floorPx) - 2);
      const last = Math.max(first + 1, Math.floor((window.innerHeight - top) / floorPx) + 2);
      setRange((now) => (now.first === first && now.last === last ? now : { first, last }));
      setFloors((now) => Math.max(now, last + perScreen + 4));
    };
    measure();
    // Capture, so it hears the scroll whichever element is the one scrolling.
    window.addEventListener('scroll', measure, { capture: true, passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure, { capture: true });
      window.removeEventListener('resize', measure);
    };
  }, [floorPx, perScreen]);

  const shown: TowerFloor[] = [];
  for (let index = range.first; index <= range.last; index++) shown.push(plan.floor(index));
  return (
    <div
      ref={ref}
      className="cat-tower"
      role="group"
      aria-label="The cat tower. It goes on as far as you scroll"
      style={{ width: TOWER_WIDTH * scale, height: floors * floorPx }}
    >
      {shown.map((floor) => (
        <Floor key={floor.index} floor={floor} scale={scale} worn={worn} />
      ))}
    </div>
  );
}
