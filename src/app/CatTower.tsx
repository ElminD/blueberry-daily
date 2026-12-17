// The cat tower under the game cards: a blue-grey carpeted cat tree that keeps going for as long as
// she scrolls. It is built from floor tiles (see src/sprites/tower): three posts and two bays a
// floor, each bay with its own thing in it. The cats are scattered over it doing cat things: out on
// a board, loafing in the doorway of a house, looking out of a round window, asleep in a hammock,
// sat in a cardboard box, curled up in a pink bed, raking a rope post, or hanging off a shelf with the rest of them dangling.
// No cat is ever on screen twice (see towerPlan). Every cat can be tapped. Coconut's hammock is
// barely holding. Nothing here is saved or scored.
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  LemonSprite,
  PixelImage,
  PixelPicture,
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
  BAY_W,
  BAY_X,
  BOARD_Y,
  BOX_HEAD_Y,
  CAT_X,
  DOOR,
  FLOOR_HEIGHT,
  HANG_BODY_Y,
  HANG_HEAD_Y,
  POST_W,
  POST_X,
  SCRATCH_FRAMES,
  SCRATCH_HEIGHT,
  SCRATCH_SPINE,
  TOWER_WIDTH,
  WINDOW_HEAD_Y,
  WINDOW_HOLE,
  composeHangingBody,
  composeScratching,
  composeTowerHead,
  hammockHeadY,
  spriteBottom,
  towerBack,
  towerFront,
  towerPompom,
  towerRip,
  type BayIndex,
  type BayKind,
  type TowerCat,
} from '../sprites/tower';
import { coconutLookOptions } from './CoconutCorner';
import { isOldSafari } from './oldSafari';
import { MIN_GAP, createTowerPlan, type PerchPose, type TowerFloor } from './towerPlan';
import { loadWorn, outfitOf, type Worn } from './wardrobeStore';
import './CatTower.css';

const NAMES: Readonly<Record<TowerCat, string>> = { blueberry: 'Blueberry', lemon: 'Lemon', coconut: 'Coconut', fig: 'Fig' };
const their = (cat: TowerCat) => (cat === 'blueberry' ? 'his' : 'her');

const POSE_WORDS: Readonly<Record<PerchPose, string>> = {
  sit: 'sitting',
  loaf: 'loafing',
  'sleep-curled': 'curled up asleep',
  'sleep-belly-up': 'asleep belly up',
};

/**
 * One piece of the tower. Drawn as SVG it comes to thousands of elements, which is more than an old
 * iPhone can scroll, so in an old Safari each piece is a single image instead. They look the same.
 */
function TowerPicture({ sprite, scale }: { sprite: ComposedSprite; scale: number }) {
  const asImage = useContext(DrawAsImages);
  return asImage ? <PixelPicture sprite={sprite} scale={scale} /> : <PixelImage sprite={sprite} scale={scale} decorative />;
}

const DrawAsImages = createContext(false);

/** How long each tap animation runs; these match CatTower.css. */
export const POKE_MS = { perch: 900, hammock: 1200, sag: 1800, hide: 1600, scratch: 1400, hang: 1200, pompom: 1500 } as const;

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

/**
 * With Reduce Motion on, the tricks do not play, so a tap on a cat that has no heart of its own shows
 * this one instead. Otherwise it stays hidden.
 */
function QuietHeart({ floor, count, scale }: { floor: TowerFloor; count: number; scale: number }) {
  return (
    <span className="cat-tower__mark cat-tower__mark--quiet" style={at({ x: CAT_X[floor.bay] + 16, y: 8, scale })}>
      <Heart count={count} />
    </span>
  );
}

/** One cat as a button, somewhere on its floor. */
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

/** The sprite a cat is measured by, so their feet land on the board whatever the pose. */
function posedSprite(cat: TowerCat, pose: PerchPose): ComposedSprite {
  if (cat === 'blueberry') return composeBlueberry({ pose });
  if (cat === 'lemon') return composeLemon({ pose: pose as 'sit' });
  if (cat === 'coconut') return composeCoconut({ pose: pose as 'sit' });
  return composeFig({ pose: pose as 'sit' });
}

/** How far down a floor a cat in a pose goes, to stand on the board. */
const standingY = (cat: TowerCat, pose: PerchPose) => BOARD_Y - 1 - spriteBottom(posedSprite(cat, pose));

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
  return <TowerPicture sprite={sprite!} scale={scale} />;
}

/** The front of one bay on its own (the other bay left out), so it can move with the cat in it. */
function BayFront({ kind, bay, cat, scale, className = '' }: { kind: BayKind; bay: BayIndex; cat?: TowerCat; scale: number; className?: string }) {
  const sprite = towerFront({ bays: bay === 0 ? [kind, 'open'] : ['open', kind] }, cat && { bay, cat });
  if (!sprite) return null;
  return (
    <div className={`cat-tower__front ${className}`}>
      <TowerPicture sprite={sprite} scale={scale} />
    </div>
  );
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
  const asleep = pose.startsWith('sleep');
  return (
    <CatButton
      spot="perch"
      label={`${NAMES[cat]}, ${POSE_WORDS[pose]} on the cat tower. Tap for a ${pose === 'sleep-belly-up' ? 'belly rub' : 'heart'}`}
      place={{ x: CAT_X[floor.bay], y: standingY(cat, pose), scale }}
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

/** A window onto part of a floor: whatever is inside is cut off at its edges. */
function Clip({ x, y, w, h, scale, children }: { x: number; y: number; w: number; h: number; scale: number; children: ReactNode }) {
  return (
    <div className="cat-tower__clip" style={{ ...at({ x, y, scale }), width: w * scale, height: h * scale }}>
      {children}
    </div>
  );
}

function Door({ floor, cat, scale, worn }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.hide);
  const bx = BAY_X[floor.bay];
  return (
    <>
      <Clip x={bx + DOOR.x} y={DOOR.y} w={DOOR.w} h={DOOR.h} scale={scale}>
        <CatButton
          spot="door"
          label={`${NAMES[cat]}, loafing in the doorway of ${their(cat)} little house. Tap to play peekaboo`}
          place={{ x: CAT_X[floor.bay] - bx - DOOR.x, y: standingY(cat, 'loaf') - DOOR.y, scale }}
          active={active}
          onPoke={poke}
        >
          <PosedCat cat={cat} pose="loaf" scale={scale} worn={worn} />
        </CatButton>
      </Clip>
      <BayFront kind="door" bay={floor.bay} scale={scale} />
      <QuietHeart floor={floor} count={count} scale={scale} />
    </>
  );
}

function Window({ floor, cat, scale }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.hide);
  const bx = BAY_X[floor.bay];
  return (
    <>
      <Clip x={bx + WINDOW_HOLE.x} y={WINDOW_HOLE.y} w={WINDOW_HOLE.w} h={WINDOW_HOLE.h} scale={scale}>
        <CatButton
          spot="window"
          label={`${NAMES[cat]}, looking out of the round window. Tap to play peekaboo`}
          place={{ x: CAT_X[floor.bay] - bx - WINDOW_HOLE.x, y: WINDOW_HEAD_Y - WINDOW_HOLE.y, scale }}
          active={active}
          onPoke={poke}
        >
          <TowerPicture sprite={composeTowerHead(cat, { reaction: active ? 'wide-eyed' : 'calm' })} scale={scale} />
        </CatButton>
      </Clip>
      <BayFront kind="window" bay={floor.bay} scale={scale} />
      <QuietHeart floor={floor} count={count} scale={scale} />
    </>
  );
}

function Box({ floor, cat, scale }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.hide);
  const bx = BAY_X[floor.bay];
  return (
    <>
      <Clip x={bx} y={0} w={BAY_W} h={BOARD_Y} scale={scale}>
        <CatButton
          spot="box"
          label={`${NAMES[cat]}, sat in a cardboard box. If it fits, ${cat === 'blueberry' ? 'he' : 'she'} sits. Tap and ${cat === 'blueberry' ? 'he' : 'she'} ducks`}
          place={{ x: CAT_X[floor.bay] - bx, y: BOX_HEAD_Y, scale }}
          active={active}
          onPoke={poke}
        >
          <TowerPicture sprite={composeTowerHead(cat, { reaction: active ? 'wide-eyed' : 'calm' })} scale={scale} />
        </CatButton>
      </Clip>
      <BayFront kind="box" bay={floor.bay} cat={cat} scale={scale} />
      <span className="cat-tower__mark" style={at({ x: CAT_X[floor.bay] + 16, y: BOX_HEAD_Y, scale })}>
        <Heart count={count} />
      </span>
    </>
  );
}

/** Curled up in the cushioned bed, behind its plump front. Cats with no curled-up pose loaf instead. */
function Bed({ floor, cat, scale, worn }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.perch);
  const pose: PerchPose = cat === 'blueberry' || cat === 'lemon' ? 'sleep-curled' : 'loaf';
  return (
    <>
      <CatButton
        spot="bed"
        label={`${NAMES[cat]}, ${POSE_WORDS[pose]} in the pink bed. Tap for a heart`}
        place={{ x: CAT_X[floor.bay], y: standingY(cat, pose) - 2, scale }}
        active={active}
        onPoke={poke}
      >
        <PosedCat cat={cat} pose={pose} scale={scale} worn={worn} />
        <Heart count={count} />
      </CatButton>
      <BayFront kind="bed" bay={floor.bay} scale={scale} />
    </>
  );
}

function Hammock({ floor, cat, scale }: SpotProps) {
  const kind = floor.bays[floor.bay];
  const heavy = kind === 'heavy-hammock';
  const { active, count, poke } = usePoke(heavy ? POKE_MS.sag : POKE_MS.hammock);
  const head = composeTowerHead(cat, { reaction: heavy && active ? 'wide-eyed' : 'blissful' });
  const label = heavy
    ? `${NAMES[cat]}, asleep in a hammock that is barely holding. Tap it if you dare`
    : `${NAMES[cat]}, ${cat === 'lemon' ? 'lounging' : 'asleep'} in a hammock. Tap for a heart`;
  return (
    <div className={`cat-tower__sling${heavy ? ' cat-tower__sling--heavy' : ''}${active ? ' cat-tower__sling--poked' : ''}`}>
      <CatButton spot="hammock" label={label} place={{ x: CAT_X[floor.bay], y: hammockHeadY(heavy), scale }} active={active} onPoke={poke}>
        <TowerPicture sprite={head} scale={scale} />
        {!heavy && <Heart count={count} />}
      </CatButton>
      <BayFront kind={kind} bay={floor.bay} cat={cat} scale={scale} />
      {heavy && (
        <div className="cat-tower__front cat-tower__rip" style={at({ x: BAY_X[floor.bay], y: 0, scale })}>
          <TowerPicture sprite={towerRip()} scale={scale} />
        </div>
      )}
      {heavy && <QuietHeart floor={floor} count={count} scale={scale} />}
    </div>
  );
}

function Scratch({ floor, cat, scale }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.scratch);
  const post = floor.sisal ?? 1;
  // Stood square in front of the post, seen from behind.
  return (
    <>
      <CatButton
        spot="scratch"
        label={`${NAMES[cat]}, stretched up the scratching post with ${their(cat)} back to us. Tap for a good scratch`}
        place={{ x: POST_X[post] + POST_W / 2 - SCRATCH_SPINE - 0.5, y: BOARD_Y - SCRATCH_HEIGHT, scale }}
        active={active}
        onPoke={poke}
      >
        <span className="cat-tower__body">
          {SCRATCH_FRAMES.map((frame) => (
            <span key={frame} className={`cat-tower__rake cat-tower__rake--${frame}`}>
              <TowerPicture sprite={composeScratching(cat, frame)} scale={scale} />
            </span>
          ))}
        </span>
      </CatButton>
      <QuietHeart floor={floor} count={count} scale={scale} />
    </>
  );
}

function Hang({ floor, cat, scale }: SpotProps) {
  const { active, count, poke } = usePoke(POKE_MS.hang);
  return (
    <>
      <CatButton
        spot="hang"
        label={`${NAMES[cat]}, hanging off a shelf by ${their(cat)} front paws, the rest of ${cat === 'blueberry' ? 'him' : 'her'} dangling. Tap for a scrabble`}
        place={{ x: CAT_X[floor.bay], y: HANG_HEAD_Y, scale }}
        active={active}
        onPoke={poke}
      >
        <TowerPicture sprite={composeTowerHead(cat, { reaction: active ? 'wide-eyed' : 'calm' })} scale={scale} />
        <span className="cat-tower__dangle" style={{ top: (HANG_BODY_Y - HANG_HEAD_Y) * scale }}>
          <TowerPicture sprite={composeHangingBody(cat)} scale={scale} />
        </span>
      </CatButton>
      <BayFront kind="shelf" bay={floor.bay} cat={cat} scale={scale} className={active ? 'cat-tower__grip cat-tower__grip--poked' : 'cat-tower__grip'} />
      <QuietHeart floor={floor} count={count} scale={scale} />
    </>
  );
}

function Pompom({ bay, scale }: { bay: BayIndex; scale: number }) {
  const { active, poke } = usePoke(POKE_MS.pompom);
  return (
    <button
      type="button"
      className={`cat-tower__pompom${active ? ' cat-tower__pompom--poked' : ''}`}
      style={at({ x: BAY_X[bay] + (bay === 0 ? 5 : BAY_W - 12), y: 0, scale })}
      aria-label="A pompom on a string. Tap to bat it"
      data-poked={active || undefined}
      onClick={poke}
    >
      <TowerPicture sprite={towerPompom()} scale={scale} />
    </button>
  );
}

const SPOTS = { perch: Perch, door: Door, window: Window, box: Box, bed: Bed, hammock: Hammock, scratch: Scratch, hang: Hang } as const;

const Floor = memo(function Floor({ floor, scale, worn }: { floor: TowerFloor; scale: number; worn: Worn }) {
  const Spot = floor.cat && floor.spot ? SPOTS[floor.spot] : undefined;
  return (
    <div
      className="cat-tower__floor"
      data-floor={floor.index}
      data-cat={floor.cat}
      data-spot={floor.spot}
      data-bays={floor.bays.join(' ')}
      style={{ top: floor.index * FLOOR_HEIGHT * scale, height: FLOOR_HEIGHT * scale }}
    >
      <TowerPicture sprite={towerBack({ bays: floor.bays, sisal: floor.sisal, top: floor.index === 0 })} scale={scale} />
      {([0, 1] as const).map((bay) => (Spot && floor.bay === bay ? null : <BayFront key={bay} kind={floor.bays[bay]} bay={bay} scale={scale} />))}
      {Spot && floor.cat && <Spot floor={floor} cat={floor.cat} scale={scale} worn={worn} />}
      {floor.pompom !== undefined && <Pompom bay={floor.pompom} scale={scale} />}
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
  const [asImages] = useState(() => typeof navigator !== 'undefined' && isOldSafari(navigator.userAgent));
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
      <DrawAsImages.Provider value={asImages}>
        {shown.map((floor) => (
          <Floor key={floor.index} floor={floor} scale={scale} worn={worn} />
        ))}
      </DrawAsImages.Provider>
    </div>
  );
}
