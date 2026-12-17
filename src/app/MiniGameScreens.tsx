// Runs a game from src/games/ inside the daily app: hands it her saved place, keeps what it saves,
// and clears that once the day is finished.
import { useState, type ReactNode } from 'react';
import type { StorageLike } from '../daily/progress';
import { bandFor } from '../games/band';
import type { MiniGame } from '../games/types';

interface MiniGamePlayProps {
  game: MiniGame;
  day: number;
  puzzle: number;
  /** The same storage as the progress record (a rehearsal wraps it), or null. */
  storage: StorageLike | null;
  saveKey: string;
  onFinished: (detail: unknown) => void;
  onBack: () => void;
}

export function MiniGamePlay({ game, day, puzzle, storage, saveKey, onFinished, onBack }: MiniGamePlayProps) {
  const [saved] = useState(() => {
    try {
      return storage?.getItem(saveKey) ?? null;
    } catch {
      return null;
    }
  });
  const { Play } = game;
  return (
    <Play
      day={day}
      puzzle={puzzle}
      saved={saved}
      onSave={(text) => {
        try {
          storage?.setItem(saveKey, text);
        } catch {
          // Full or blocked storage: the game goes on, it just will not be there after a reload.
        }
      }}
      onFinished={(detail) => {
        try {
          storage?.removeItem?.(saveKey);
        } catch {
          // Nothing to clear.
        }
        onFinished(detail);
      }}
      onBack={onBack}
    />
  );
}

interface MiniGameResultProps {
  game: MiniGame;
  day: number;
  puzzle: number;
  detail: unknown;
  footer: ReactNode;
}

export function MiniGameResult({ game, day, puzzle, detail, footer }: MiniGameResultProps) {
  const { Result } = game;
  return <Result day={day} puzzle={puzzle} detail={detail} band={bandFor(game.points(detail))} footer={footer} />;
}
