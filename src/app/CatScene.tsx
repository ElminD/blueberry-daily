// The cats at the bottom of the home screen. Each day has its own scene, so who shows up and what
// they are doing changes: the usual hangout (which Blueberry can clear out), a cuddle puddle of all
// four, Blueberry asleep belly up, Blueberry and Lemon curled up together, just the sisters, or a
// line of loaves. Nothing here is saved or scored (outfits aside), and words are for screen readers.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { LemonSprite, PixelImage, Sprite, composeCoconut, composeFig } from '../sprites';
import { CoconutCorner } from './CoconutCorner';
import { FigCorner } from './FigCorner';
import { LemonVisit, type LemonPhase } from './LemonVisit';
import './CatScene.css';

export const CAT_SCENES = ['hangout', 'puddle', 'belly-up', 'cuddle', 'sisters', 'loaves'] as const;
export type CatSceneName = (typeof CAT_SCENES)[number];

/** The scene for a day. Day 1 is the hangout, then it works through the rest in turn. */
export function catSceneFor(day: number): CatSceneName {
  const count = CAT_SCENES.length;
  return CAT_SCENES[(((day - 1) % count) + count) % count]!;
}

/** A group of sleepy cats that is one big button: every tap floats a heart up. */
function HeartTap({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  const [hearts, setHearts] = useState(0);
  return (
    <button type="button" className={`cat-scene__tap ${className}`} aria-label={label} onClick={() => setHearts((count) => count + 1)}>
      {children}
      {hearts > 0 && <span key={hearts} className="cat-scene__heart" aria-hidden />}
    </button>
  );
}

function CoconutLoaf({ scale }: { scale: number }) {
  const sprite = useMemo(() => composeCoconut({ pose: 'loaf', reaction: 'blissful' }), []);
  return <PixelImage sprite={sprite} scale={scale} label="Coconut, loafing" />;
}

function FigLoaf({ scale }: { scale: number }) {
  const sprite = useMemo(() => composeFig({ pose: 'loaf', reaction: 'blissful' }), []);
  return <PixelImage sprite={sprite} scale={scale} label="Fig, loafing" />;
}

/** How long Blueberry takes to stroll back before he lies down; matches CatScene.css. */
export const RETURN_MS = 1800;

/**
 * The usual three, hanging out. Tap Lemon and Blueberry chases her, the sisters bolt too, and once
 * the row is empty he strolls back and goes to sleep in it. He stays asleep; a tap gets a heart.
 */
function Hangout() {
  const [stage, setStage] = useState<'cats' | 'running' | 'returning' | 'asleep'>('cats');
  const onPhase = (phase: LemonPhase) => {
    if (phase === 'chased') setStage('running');
    if (phase === 'gone') setStage('returning');
  };
  useEffect(() => {
    if (stage !== 'returning') return;
    const id = setTimeout(() => setStage('asleep'), RETURN_MS);
    return () => clearTimeout(id);
  }, [stage]);

  if (stage === 'returning') {
    return <Sprite name="sit" reaction="blissful" scale={3} label="Blueberry, strolling back" className="cat-scene__returning" />;
  }
  if (stage === 'asleep') {
    return (
      <HeartTap label="Blueberry, asleep in the spot he won. Tap for a heart" className="cat-scene__winner">
        <Sprite name="sleep-curled" scale={3} label="Blueberry, curled up asleep" />
      </HeartTap>
    );
  }
  return (
    <div className={stage === 'running' ? 'cat-scene__row cat-scene__row--running' : 'cat-scene__row'}>
      <LemonVisit mood="visiting" onPhase={onPhase} />
      <CoconutCorner />
      <FigCorner />
    </div>
  );
}

export function CatScene({ day }: { day: number }) {
  const scene = catSceneFor(day);
  return (
    <div className={`daily-cats cat-scene cat-scene--${scene}`} data-scene={scene}>
      {scene === 'hangout' && <Hangout />}
      {scene === 'puddle' && (
        <HeartTap label="A cuddle puddle of all four cats. Tap for a heart" className="cat-scene__puddle">
          <CoconutLoaf scale={3} />
          <Sprite name="sleep-curled" scale={3} label="Blueberry, curled up asleep" />
          <LemonSprite name="sleep-curled" scale={3} label="Lemon, curled up asleep" />
          <FigLoaf scale={3} />
        </HeartTap>
      )}
      {scene === 'belly-up' && (
        <>
          <CoconutCorner />
          <HeartTap label="Blueberry, asleep belly up. Tap for a belly rub" className="cat-scene__belly">
            <Sprite name="sleep-belly-up" scale={3} label="Blueberry, asleep belly up" />
          </HeartTap>
          <FigCorner />
        </>
      )}
      {scene === 'cuddle' && (
        <>
          <LemonVisit mood="cuddling" />
          <CoconutCorner />
          <FigCorner />
        </>
      )}
      {scene === 'sisters' && (
        <>
          <CoconutCorner />
          <FigCorner />
        </>
      )}
      {scene === 'loaves' && (
        <HeartTap label="Four loaves in a row. Tap for a heart" className="cat-scene__loaves">
          <Sprite name="loaf" reaction="blissful" scale={2} label="Blueberry, loafing" />
          <LemonSprite name="loaf" scale={2} label="Lemon, loafing" />
          <CoconutLoaf scale={2} />
          <FigLoaf scale={2} />
        </HeartTap>
      )}
    </div>
  );
}
