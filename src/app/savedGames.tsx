// The Games that load only when played and keep their own part-played saves:
// Blueberry's Word, Where's Blueberry?, The Blueberry Show and every game in src/games/. Everything the
// daily flow needs to know about one of them is in its entry below; DailyApp
// treats them all alike (card, earlier days, play, results, replays).
//
// A new game goes in src/games/ (see types.ts there) and needs nothing here.
import { lazy, type ReactNode } from 'react';
import {
  gameResultFor,
  mapResultFor,
  recordGameCompletion,
  recordMapCompletion,
  recordShowCompletion,
  recordWordCompletion,
  showResultFor,
  wordResultFor,
  type GameDayResult,
  type MapDayResult,
  type Progress,
  type ShowDayResult,
  type StorageLike,
  type WordDayResult,
} from '../daily/progress';
import type { HomeToday, ReplayableSavedDay, SavedGameToday } from '../daily/today';
import { GAMES } from '../games';
import type { MiniGame } from '../games/types';
import type { MapLevelResult } from '../map/types';
import type { ShowResult } from '../show/play';
import type { WordResult } from '../word/rules';
import { WORDS, mapScoreLabel, showScoreLabel, wordResultLabel } from './labels';
import { miniGameSaveKey } from './gameSaves';
import { MiniGamePlay, MiniGameResult } from './MiniGameScreens';
import { gameShare, mapShare, showShare, wordShare } from './share';

const WordPlayScreen = lazy(() => import('./WordGameScreens').then((m) => ({ default: m.WordPlayScreen })));
const WordResultScreen = lazy(() => import('./WordGameScreens').then((m) => ({ default: m.WordResultScreen })));
const MapPlayScreen = lazy(() => import('./MapGameScreens').then((m) => ({ default: m.MapPlayScreen })));
const MapResultScreen = lazy(() => import('./MapGameScreens').then((m) => ({ default: m.MapResultScreen })));
const ShowPlayScreen = lazy(() => import('./ShowGameScreens').then((m) => ({ default: m.ShowPlayScreen })));
const ShowResultScreen = lazy(() => import('./ShowGameScreens').then((m) => ({ default: m.ShowResultScreen })));

/** 'word', 'map', 'show', or the id of a game in src/games/. */
export type SavedGameId = string;

/** A saved result of any of these Games. */
export type SavedResult = WordDayResult | MapDayResult | ShowDayResult | GameDayResult;

export interface SavedPlayProps {
  day: number;
  storage: StorageLike | null;
  /** A replay of a day she already finished. */
  replay: boolean;
  /** Called once when the Level ends, with how to record it. */
  onFinished: (record: (progress: Progress, completedAt: Date) => Progress) => void;
  onBack: () => void;
}

export interface SavedGame {
  id: SavedGameId;
  name: string;
  /** The line on its home card. */
  detail: string;
  replayNote: string;
  /** Shows as a small tile under the main cards. */
  small?: boolean;
  /** What her saved outcome is called: "Saved as your score for Day 5." */
  resultWord: 'score' | 'result';
  /** The badge text for a saved result, e.g. "Solved in 4" or "372 of 500". */
  label(result: SavedResult): string;
  resultFor(progress: Progress, day: number): SavedResult | null;
  /** Null before the game's first day. */
  today(home: HomeToday): SavedGameToday<SavedResult> | null;
  earlier(home: HomeToday): ReplayableSavedDay<SavedResult>[];
  renderPlay(props: SavedPlayProps): ReactNode;
  renderResult(day: number, result: SavedResult, footer: ReactNode): ReactNode;
  /** What the Share button copies for a result of a day. */
  share(day: number, result: SavedResult): string;
}

/** A game in src/games/ as the daily flow sees it. */
function fromMiniGame(game: MiniGame): SavedGame {
  const detailOf = (result: SavedResult) => game.read((result as GameDayResult).detail);
  const puzzle = (day: number) => day - game.firstDay + 1;
  return {
    id: game.id,
    name: game.name,
    detail: game.line,
    replayNote: WORDS.wordReplayNote,
    resultWord: 'result',
    small: true,
    label: (result) => game.label(detailOf(result)),
    resultFor: (progress, day) => gameResultFor(progress, game.id, day),
    today: (home) => home.games[game.id]?.today ?? null,
    earlier: (home) => home.games[game.id]?.earlier ?? [],
    renderPlay: ({ day, storage, onFinished, onBack }) => (
      <MiniGamePlay
        game={game}
        day={day}
        puzzle={puzzle(day)}
        storage={storage}
        saveKey={miniGameSaveKey(game.id, day)}
        onBack={onBack}
        onFinished={(detail) => onFinished((progress, at) => recordGameCompletion(progress, game.id, day, detail, at))}
      />
    ),
    renderResult: (day, result, footer) => <MiniGameResult game={game} day={day} puzzle={puzzle(day)} detail={detailOf(result)} footer={footer} />,
    share: (day, result) => gameShare(game.name, day, game.share(detailOf(result))),
  };
}

const FIRST_GAMES: Readonly<Record<string, SavedGame>> = {
  word: {
    id: 'word',
    name: WORDS.word,
    detail: WORDS.wordLine,
    replayNote: WORDS.wordReplayNote,
    resultWord: 'result',
    label: (result) => wordResultLabel(result as WordDayResult),
    resultFor: wordResultFor,
    today: (home) => home.word,
    earlier: (home) => home.wordReplayable,
    renderPlay: ({ day, storage, replay, onFinished, onBack }) => (
      <WordPlayScreen
        day={day}
        storage={storage}
        replay={replay}
        onBack={onBack}
        onFinished={(result: WordResult, guesses: readonly string[]) =>
          onFinished((progress, at) => recordWordCompletion(progress, day, result, guesses, at))
        }
      />
    ),
    renderResult: (day, result, footer) => <WordResultScreen day={day} result={result as WordDayResult} footer={footer} />,
    share: (day, result) => wordShare(day, result as WordDayResult),
  },
  map: {
    id: 'map',
    name: WORDS.map,
    detail: WORDS.mapLine,
    replayNote: WORDS.replayNote,
    resultWord: 'score',
    label: (result) => mapScoreLabel(result as MapDayResult),
    resultFor: mapResultFor,
    today: (home) => home.map,
    earlier: (home) => home.mapReplayable,
    renderPlay: ({ day, storage, onFinished, onBack }) => (
      <MapPlayScreen
        day={day}
        storage={storage}
        onBack={onBack}
        onFinished={(result: MapLevelResult) => onFinished((progress, at) => recordMapCompletion(progress, day, result, at))}
      />
    ),
    renderResult: (day, result, footer) => <MapResultScreen day={day} result={result as MapDayResult} footer={footer} />,
    share: (day, result) => mapShare(day, result as MapDayResult),
  },
  show: {
    id: 'show',
    name: WORDS.show,
    detail: WORDS.showLine,
    replayNote: WORDS.replayNote,
    resultWord: 'score',
    label: (result) => showScoreLabel(result as ShowDayResult),
    resultFor: showResultFor,
    today: (home) => home.show,
    earlier: (home) => home.showReplayable,
    renderPlay: ({ day, storage, replay, onFinished, onBack }) => (
      <ShowPlayScreen
        day={day}
        storage={storage}
        replay={replay}
        onBack={onBack}
        onFinished={(result: ShowResult) => onFinished((progress, at) => recordShowCompletion(progress, day, result, at))}
      />
    ),
    renderResult: (day, result, footer) => <ShowResultScreen day={day} result={result as ShowDayResult} footer={footer} />,
    share: (day, result) => showShare(day, result as ShowDayResult),
  },
};

export const SAVED_GAMES: Readonly<Record<SavedGameId, SavedGame>> = {
  ...FIRST_GAMES,
  ...Object.fromEntries(GAMES.map((game) => [game.id, fromMiniGame(game)])),
};

/** Home screen order. */
export const SAVED_GAME_ORDER: readonly SavedGameId[] = Object.keys(SAVED_GAMES);
