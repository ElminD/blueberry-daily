// Lemon's Arcade: her side of the app. Pink where the rest is blue, with an RGB light strip and a
// corner of her dressing room. It lists the arcade games (src/arcade/games.ts) and opens one at a
// time. Arcade games are not daily: no day number, no streak, playable any time, as often as she likes.
import { Suspense, useEffect, useMemo, useState } from 'react';
import type { StorageLike } from '../daily/progress';
import { LemonSprite } from '../sprites';
import { Badge, Button, Heading, Panel, Screen, Text } from '../ui';
import { clothesRailSprite, handbagSprite, mirrorSprite, sparkleSprite } from './decor';
import { ARCADE_GAMES, type ArcadeGame } from './games';
import { LightStrip } from './LightStrip';
import { ColorImage } from './pixels';
import './arcade.css';

export interface ArcadeProps {
  /** Where arcade games keep their saves. Null keeps them for this session only. */
  storage: StorageLike | null;
  /** Back to the home screen. */
  onBack: () => void;
  /** The games to list. Defaults to the real ones. */
  games?: readonly ArcadeGame[];
}

/** Turns the whole page pink while the arcade is open, and back when she leaves. */
function usePinkPage() {
  useEffect(() => {
    document.body.classList.add('bb-page--arcade');
    return () => document.body.classList.remove('bb-page--arcade');
  }, []);
}

export default function Arcade({ storage, onBack, games = ARCADE_GAMES }: ArcadeProps) {
  usePinkPage();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = games.find((game) => game.id === openId);

  // A new screen starts at the top.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [openId]);

  if (open?.component) {
    const Game = open.component;
    return (
      <div className="arcade">
        <Suspense fallback={null}>
          <Game storage={storage} onExit={() => setOpenId(null)} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="arcade">
      <Screen className="arcade-lobby">
        <Panel tone="blue" centered className="arcade-marquee">
          <LightStrip />
          <div className="arcade-marquee__row">
            <LemonSprite outfit="hoodie" scale={3} label="Lemon in her pink hoodie, your host" />
            <div className="arcade-marquee__text">
              <Heading level={1} size="lg">
                Lemon's Arcade
              </Heading>
              <Text size="sm">Her side of the app. Play any time, as often as you like.</Text>
            </div>
          </div>
          <LightStrip />
        </Panel>
        <DressingRoom />
        <ul className="arcade-games" aria-label="Arcade games">
          {games.map((game) => (
            <li key={game.id}>
              <Panel as="section" className="arcade-game">
                <Heading level={2} size="md">
                  {game.name}
                </Heading>
                <Text size="sm" muted>
                  {game.blurb}
                </Text>
                {game.component ? (
                  <Button className="arcade-game__action" aria-label={`Play: ${game.name}`} onClick={() => setOpenId(game.id)}>
                    Play
                  </Button>
                ) : (
                  <Badge className="arcade-game__soon">Coming soon</Badge>
                )}
              </Panel>
            </li>
          ))}
        </ul>
        <Button block variant="secondary" onClick={onBack}>
          Back to Blueberry Daily
        </Button>
      </Screen>
    </div>
  );
}

/** A strip of her dressing room: the mirror, the clothes rail and a handbag, with a few sparkles. */
function DressingRoom() {
  const sprites = useMemo(
    () => ({
      mirror: mirrorSprite(),
      rail: clothesRailSprite(),
      bag: handbagSprite(),
      gold: sparkleSprite(),
      pink: sparkleSprite('#f08cb6'),
    }),
    [],
  );
  return (
    <div className="arcade-room" aria-hidden="true">
      <ColorImage sprite={sprites.gold} scale={2} className="arcade-sparkle arcade-sparkle--a" />
      <ColorImage sprite={sprites.mirror} scale={3} />
      <ColorImage sprite={sprites.pink} scale={2} className="arcade-sparkle arcade-sparkle--b" />
      <ColorImage sprite={sprites.rail} scale={3} />
      <ColorImage sprite={sprites.bag} scale={3} />
      <ColorImage sprite={sprites.gold} scale={2} className="arcade-sparkle arcade-sparkle--c" />
    </div>
  );
}
