// The real app: works out what today is, shows the right screen, and saves
// progress on every change.
import { Fragment, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccountScreen, type SignInReason } from '../account/AccountScreen';
import { LeaderboardScreen } from '../account/LeaderboardScreen';
import type { AccountApi } from '../account/client';
import { useAccount } from '../account/useAccount';
import { dateForDay, dayNumberFor } from '../daily/calendar';
import { loadLevels } from '../daily/levels';
import {
  emptyProgress,
  loadProgress,
  markGreetingSeen,
  recordCompletion,
  recordSudokuCompletion,
  resultFor,
  saveInProgress,
  saveProgress,
  saveSudokuInProgress,
  sudokuResultFor,
  type Progress,
  type StorageLike,
} from '../daily/progress';
import { resultsForDay } from '../daily/results';
import { allNapping, currentStreak, resolveToday, sudokuResumeFor, type DaySource, type HomeToday, type Today } from '../daily/today';
import type { LevelResults as LevelResultsData, PlayState } from '../game/play';
import { GAMES } from '../games';
import type { Level } from '../levels/types';
import { LevelResults, PlayLevel, SudokuPlay, SudokuResults } from '../screens';
import type { Difficulty } from '../sudoku/difficulty';
import { loadSudokuLevels } from '../sudoku/levels';
import { formatDuration, type SudokuPlayState } from '../sudoku/play';
import type { SudokuLevel } from '../sudoku/types';
import { Button, Text } from '../ui';
import { systemClock, type Clock } from './clock';
import {
  CountdownScreen,
  EarlierDaysScreen,
  GreetingScreen,
  HomeScreen,
  NappingScreen,
  type EarlierDayRow,
  type GameEntry,
  type GameId,
} from './DailyScreens';
import { hasMapLevel, hasSave, hasShowLevel, hasWordLevel, mapSaveKey, miniGameSaveKey, showSaveKey, wordSaveKey } from './gameSaves';
import { SAVED_GAMES, SAVED_GAME_ORDER, type SavedGame, type SavedGameId, type SavedResult } from './savedGames';
import { GREETING } from './greeting';
import { WORDS, dayDateLabel, savedScoreLabel, sudokuDetail, sudokuTimeLabel } from './labels';
import { rewardPhotoFor } from './rewardPhotos';
import { rareAnswersShare, sudokuShare } from './share';
import { ShareButton } from './ShareButton';
import { browserStorage } from './storage';
import './daily.css';

// Lemon's Arcade is its own chunk: it loads the first time she opens it.
const Arcade = lazy(() => import('../arcade'));

interface DailyAppProps {
  /** Rare Answers Levels by day. Defaults to the bundled ones. */
  levels?: ReadonlyMap<number, Level>;
  /** Sudoku Levels by day. Defaults to the bundled ones. */
  sudokuLevels?: ReadonlyMap<number, SudokuLevel>;
  /** Where progress lives. Defaults to localStorage; null keeps it for this session only. */
  storage?: StorageLike | null;
  /** Wall-clock time. Defaults to the system clock. */
  clock?: Clock;
  /** Which days have a Blueberry's Word Level. Defaults to every day. */
  wordDays?: (day: number) => boolean;
  /** Which days have a Where's Blueberry? Level. Defaults to the bundled ones. */
  mapDays?: (day: number) => boolean;
  /** Which days have a Blueberry Show Level. Defaults to the bundled ones. */
  showDays?: (day: number) => boolean;
  /** Whether the games in src/games/ show. On unless a sample run or a test says otherwise. */
  miniGames?: boolean;
  /** The account server. Left out, the app has no accounts, as in a rehearsal. */
  accountApi?: AccountApi | null;
}

/** What shows on top of today's state. `home` is whatever today calls for. */
type View =
  | { kind: 'home' }
  /** Today's Rare Answers Daily Level, being played for her score. */
  | { kind: 'play-today'; day: number; level: Level; initial: PlayState | null }
  | { kind: 'earlier-days'; game: GameId }
  /** The saved Rare Answers results of a day. */
  | { kind: 'saved'; day: number }
  /** An earlier Rare Answers day being played: the first play counts, a replay does not. */
  | { kind: 'play-earlier'; day: number; level: Level; counts: boolean }
  | { kind: 'play-earlier-results'; day: number; results: LevelResultsData; counted: boolean }
  /** A Sudoku being played (any day); `counts` is false for a replay of a solved day. */
  | { kind: 'sudoku-play'; day: number; level: SudokuLevel; initial: SudokuPlayState | null; counts: boolean }
  /** The saved Sudoku result of a day; `justSolved` right after the solve that set it. */
  | { kind: 'sudoku-saved'; day: number; justSolved: boolean }
  /** A replay just solved: its own time, while the saved one stays. */
  | { kind: 'sudoku-replayed'; day: number; difficulty: Difficulty; elapsedMs: number }
  /** Blueberry's Word, Where's Blueberry? or The Blueberry Show being played (any day); `counts` is false for a replay. */
  | { kind: 'saved-play'; game: SavedGameId; day: number; counts: boolean }
  /** The saved result of such a Game, or with `replay` a replay's own result while the saved one stays. */
  | { kind: 'saved-result'; game: SavedGameId; day: number; justSolved: boolean; replay: SavedResult | null }
  /** Lemon's Arcade: games that are not daily, opened from the home screen. */
  | { kind: 'arcade' }
  /** Signing in, or the account once signed in. `then` is where to go after, `back` where she came from. */
  | { kind: 'account'; reason?: SignInReason; back: View; then: View }
  | { kind: 'leaderboard' };

const HOME: View = { kind: 'home' };

/** setTimeout cannot wait longer than this. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export function DailyApp({
  levels: levelsProp,
  sudokuLevels: sudokuLevelsProp,
  storage: storageProp,
  clock = systemClock,
  wordDays = hasWordLevel,
  mapDays = hasMapLevel,
  showDays = hasShowLevel,
  miniGames = true,
  accountApi = null,
}: DailyAppProps) {
  const levels = useMemo(() => levelsProp ?? loadLevels(), [levelsProp]);
  const sudokuLevels = useMemo(() => sudokuLevelsProp ?? loadSudokuLevels(), [sudokuLevelsProp]);
  const storage = useMemo(() => (storageProp === undefined ? browserStorage() : storageProp), [storageProp]);

  const [progress, setProgress] = useState<Progress>(() => loadProgress(storage));
  const progressRef = useRef(progress);
  const updateProgress = useCallback(
    (change: (progress: Progress) => Progress) => {
      const next = change(progressRef.current);
      if (next === progressRef.current) return;
      progressRef.current = next;
      saveProgress(storage, next);
      setProgress(next);
    },
    [storage],
  );

  const [now, setNow] = useState(() => clock());
  const refresh = useCallback(() => setNow(clock()), [clock]);
  const [view, setViewState] = useState<View>(HOME);
  // These Games keep their own saves, so whether one is started is read from storage;
  // `view` is a dependency so it is read again whenever she comes back from a Level.
  const today = useMemo(() => {
    const source = (has: (day: number) => boolean, key: (day: number) => string): DaySource => ({
      has,
      started: (day) => hasSave(storage, key(day)),
    });
    return resolveToday({
      now,
      levels,
      sudokuLevels,
      word: source(wordDays, wordSaveKey),
      map: source(mapDays, mapSaveKey),
      show: source(showDays, showSaveKey),
      games: miniGames
        ? Object.fromEntries(
            GAMES.map(({ id, firstDay, puzzles }) => [
              id,
              { firstDay, ...source((day) => day >= firstDay && day < firstDay + puzzles, (day) => miniGameSaveKey(id, day)) },
            ]),
          )
        : {},
      progress,
    });
  }, [now, levels, sudokuLevels, progress, storage, wordDays, mapDays, showDays, miniGames, view]);
  useRefreshWhenTheDayChanges(today, clock, refresh);

  // The Games' own part-played saves, for every day so far.
  const clearStarted = useCallback(() => {
    for (let day = dayNumberFor(clock()); day >= 1; day -= 1) {
      const keys = [wordSaveKey(day), mapSaveKey(day), showSaveKey(day), ...GAMES.map(({ id }) => miniGameSaveKey(id, day))];
      for (const key of keys) storage?.removeItem?.(key);
    }
  }, [clock, storage]);
  const account = useAccount({ api: accountApi, storage, progress, progressRef, updateProgress, clearStarted });
  const signedIn = account.status !== null && account.status.username !== null;

  const setView = useCallback((next: View) => {
    setViewState(next);
    // A new screen starts at the top, not where the long results list was scrolled to.
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  // While she plays a Level the page drops its fruit scatter, so the screen stays calm.
  // The service worker also reads this class: it never reloads the page mid-Level.
  // The arcade counts too: a stand in full swing should not be reloaded either.
  const playing =
    view.kind === 'play-today' ||
    view.kind === 'play-earlier' ||
    view.kind === 'sudoku-play' ||
    view.kind === 'saved-play' ||
    view.kind === 'arcade';
  useEffect(() => {
    document.body.classList.toggle('bb-page--calm', playing);
    return () => document.body.classList.remove('bb-page--calm');
  }, [playing]);

  // The earlier days list remembers which Game it showed last.
  const [earlierGame, setEarlierGame] = useState<GameId>('rare-answers');

  const goHome = useCallback(() => setView(HOME), [setView]);
  // Playing is open to everyone; sharing a score needs an account, on a site that has them.
  const signInToShare =
    account.status !== null && !signedIn ? () => setView({ kind: 'account', reason: 'share', back: view, then: view }) : undefined;
  const showEarlierDays = useCallback((game: GameId) => {
    setEarlierGame(game);
    setView({ kind: 'earlier-days', game });
  }, [setView]);

  const openEarlierDay = useCallback(
    (day: number) => {
      const level = levels.get(day);
      if (!level) return;
      if (resultFor(progressRef.current, day)) setView({ kind: 'saved', day });
      else setView({ kind: 'play-earlier', day, level, counts: true });
    },
    [levels, setView],
  );

  const playSudoku = useCallback(
    (level: SudokuLevel) => {
      const current = progressRef.current;
      setView({
        kind: 'sudoku-play',
        day: level.day,
        level,
        initial: sudokuResumeFor(current, level),
        counts: sudokuResultFor(current, level.day) === null,
      });
    },
    [setView],
  );

  const openEarlierSudokuDay = useCallback(
    (day: number) => {
      const level = sudokuLevels.get(day);
      if (!level) return;
      if (sudokuResultFor(progressRef.current, day)) setView({ kind: 'sudoku-saved', day, justSolved: false });
      else playSudoku(level);
    },
    [sudokuLevels, setView, playSudoku],
  );

  const openSavedDay = useCallback(
    (game: SavedGame, day: number) => {
      if (game.resultFor(progressRef.current, day)) setView({ kind: 'saved-result', game: game.id, day, justSolved: false, replay: null });
      else setView({ kind: 'saved-play', game: game.id, day, counts: true });
    },
    [setView],
  );

  // --- Play views: these stay up even if the day changes mid-Level. ---

  if (view.kind === 'play-today') {
    const { day, level, initial } = view;
    return (
      <PlayLevel
        key={day}
        level={level}
        initialState={initial ?? undefined}
        onStateChange={(state) =>
          updateProgress((p) =>
            state.phase === 'finished' ? recordCompletion(p, day, state, clock()) : saveInProgress(p, day, state),
          )
        }
        onFinished={() => setView({ kind: 'saved', day })}
        // Progress is saved on every change, so leaving keeps her place and time left.
        onBack={goHome}
      />
    );
  }

  if (view.kind === 'play-earlier') {
    const { day, level, counts } = view;
    return (
      <PlayLevel
        key={`earlier-${day}`}
        level={level}
        onStateChange={(state) => {
          if (state.phase === 'finished') updateProgress((p) => recordCompletion(p, day, state, clock()));
        }}
        onFinished={(results) => setView({ kind: 'play-earlier-results', day, results, counted: counts })}
        // An earlier day is not resumable: leaving drops this play-through and nothing is saved.
        onBack={() => showEarlierDays('rare-answers')}
      />
    );
  }

  if (view.kind === 'sudoku-play') {
    const { day, level, initial, counts } = view;
    const isToday = today.kind !== 'countdown' && day === today.day;
    return (
      <SudokuPlay
        key={`sudoku-${day}`}
        level={level}
        initialState={initial}
        onSave={(state) => updateProgress((p) => saveSudokuInProgress(p, day, state))}
        onFinished={(state) => {
          updateProgress((p) => recordSudokuCompletion(p, day, state, clock()));
          setView(
            counts
              ? { kind: 'sudoku-saved', day, justSolved: true }
              : { kind: 'sudoku-replayed', day, difficulty: state.difficulty, elapsedMs: state.elapsedMs },
          );
        }}
        onBack={() => (isToday ? goHome() : showEarlierDays('sudoku'))}
      />
    );
  }

  if (view.kind === 'saved-play') {
    const { game: id, day, counts } = view;
    const game = SAVED_GAMES[id]!;
    const isToday = today.kind !== 'countdown' && day === today.day;
    return (
      <Suspense fallback={null}>
        <Fragment key={`${id}-${day}`}>
          {game.renderPlay({
            day,
            storage,
            replay: !counts,
            onBack: () => (isToday ? goHome() : showEarlierDays(id)),
            onFinished: (record) => {
              const at = clock();
              // A replay's own result, worked out the same way as a saved one.
              const replay = counts ? null : game.resultFor(record(emptyProgress(), at), day);
              updateProgress((p) => record(p, at));
              setView({ kind: 'saved-result', game: id, day, justSolved: counts, replay });
            },
          })}
        </Fragment>
      </Suspense>
    );
  }

  if (view.kind === 'arcade') {
    return (
      <Suspense fallback={null}>
        <Arcade storage={storage} onBack={goHome} />
      </Suspense>
    );
  }

  // --- Everything else needs the Birthday to have come. ---

  if (today.kind === 'countdown') return <CountdownScreen countdown={today.countdown} />;

  if (today.kind === 'greeting') {
    return (
      <GreetingScreen
        content={GREETING}
        onContinue={() => {
          updateProgress(markGreetingSeen);
          goHome();
        }}
      />
    );
  }

  if (view.kind === 'account' && account.status !== null) {
    const { reason, back, then } = view;
    return (
      <AccountScreen account={account} reason={reason} onBack={() => setView(back)} onSignedIn={() => setView(then)} />
    );
  }

  if (view.kind === 'leaderboard' && accountApi && signedIn) return <LeaderboardScreen api={accountApi} onBack={goHome} />;

  // --- Every Game, in home screen order: its card today and its earlier days. ---
  const games: GameDescriptor[] = [
    {
      id: 'rare-answers',
      name: WORDS.rareAnswers,
      replayNote: WORDS.replayNote,
      card: rareAnswersEntry(today, setView),
      rows: rareAnswersRows(today),
      openEarlier: openEarlierDay,
    },
    {
      id: 'sudoku',
      name: WORDS.sudoku,
      replayNote: WORDS.sudokuReplayNote,
      card: sudokuEntry(today, setView, playSudoku),
      rows: sudokuRows(today),
      openEarlier: openEarlierSudokuDay,
    },
    ...SAVED_GAME_ORDER.map((id) => savedGameDescriptor(SAVED_GAMES[id]!, today, setView, openSavedDay)).filter((game) => game !== null),
  ];

  const withEarlierDays = games.filter((game) => game.rows.length > 0);
  // Open the list on the Game she looked at last, unless that one has no earlier days.
  const listGame = withEarlierDays.find((game) => game.id === earlierGame) ?? withEarlierDays[0];
  const earlierDays = listGame ? () => showEarlierDays(listGame.id) : undefined;

  if (view.kind === 'earlier-days') {
    const game = games.find((g) => g.id === view.game) ?? games[0]!;
    return (
      <EarlierDaysScreen
        game={game}
        rows={game.rows}
        replayNote={game.replayNote}
        tabs={withEarlierDays}
        onGameChange={showEarlierDays}
        onOpen={game.openEarlier}
        onBack={goHome}
      />
    );
  }

  if (view.kind === 'saved-result') {
    const { game: id, day, justSolved, replay } = view;
    const game = SAVED_GAMES[id]!;
    const saved = game.resultFor(progress, day);
    const isToday = day === today.day;
    const back = (
      <Button block variant="secondary" onClick={isToday ? goHome : () => showEarlierDays(id)}>
        {WORDS.back}
      </Button>
    );
    const shown = replay ?? saved;
    if (shown) {
      const share = game.share(day, shown);
      let footer: ReactNode;
      if (replay) {
        footer = (
          <ResultsFooter day={day} share={share} onSignIn={signInToShare}>
            <Text size="sm" muted center>
              {game.replayNote}.{saved && ` Your ${game.resultWord} for Day ${day} stays ${game.label(saved)}.`}
            </Text>
            {back}
          </ResultsFooter>
        );
      } else {
        footer = (
          <ResultsFooter day={day} share={share} onSignIn={signInToShare}>
            {isToday ? (
              <Text center>{WORDS.nextUnlock}</Text>
            ) : justSolved ? (
              <Text size="sm" muted center>
                Saved as your {game.resultWord} for Day {day}.
              </Text>
            ) : (
              <>
                <Text size="sm" muted center>
                  {game.replayNote}
                </Text>
                <Button block onClick={() => setView({ kind: 'saved-play', game: id, day, counts: false })}>
                  {WORDS.playAgain}
                </Button>
              </>
            )}
            {back}
          </ResultsFooter>
        );
      }
      return <Suspense fallback={null}>{game.renderResult(day, shown, footer)}</Suspense>;
    }
  }

  if (view.kind === 'saved') {
    const { day } = view;
    const level = levels.get(day);
    const result = resultFor(progress, day);
    if (level && result) {
      const isToday = day === today.day;
      const results = resultsForDay(level, result);
      return (
        <LevelResults
          results={results}
          footer={
            <ResultsFooter day={day} share={rareAnswersShare(day, results)} onSignIn={signInToShare}>
              {isToday ? (
                <Text center>{WORDS.nextUnlock}</Text>
              ) : (
                <>
                  <Text size="sm" muted center>
                    {WORDS.replayNote}
                  </Text>
                  <Button block onClick={() => setView({ kind: 'play-earlier', day, level, counts: false })}>
                    {WORDS.playAgain}
                  </Button>
                </>
              )}
              <Button block variant="secondary" onClick={isToday ? goHome : () => showEarlierDays('rare-answers')}>
                {WORDS.back}
              </Button>
            </ResultsFooter>
          }
        />
      );
    }
  }

  if (view.kind === 'play-earlier-results') {
    const { day, results, counted } = view;
    return (
      <LevelResults
        results={results}
        footer={
          <ResultsFooter day={day} share={rareAnswersShare(day, results)} onSignIn={signInToShare}>
            {counted ? (
              <Text size="sm" muted center>
                Saved as your score for Day {day}.
              </Text>
            ) : (
              <Text size="sm" muted center>
                {WORDS.replayNote}. Your score for Day {day} stays {savedScoreLabel(resultFor(progress, day))}.
              </Text>
            )}
            <Button block variant="secondary" onClick={() => showEarlierDays('rare-answers')}>
              {WORDS.back}
            </Button>
          </ResultsFooter>
        }
      />
    );
  }

  if (view.kind === 'sudoku-saved') {
    const { day, justSolved } = view;
    const level = sudokuLevels.get(day);
    const result = sudokuResultFor(progress, day);
    if (level && result) {
      const isToday = day === today.day;
      return (
        <SudokuResults
          difficulty={result.difficulty}
          elapsedMs={result.elapsedMs}
          footer={
            <ResultsFooter day={day} share={sudokuShare(day, result)} onSignIn={signInToShare}>
              {isToday ? (
                <Text center>{WORDS.nextUnlock}</Text>
              ) : justSolved ? (
                <Text size="sm" muted center>
                  Saved as your time for Day {day}.
                </Text>
              ) : (
                <>
                  <Text size="sm" muted center>
                    {WORDS.sudokuReplayNote}
                  </Text>
                  <Button block onClick={() => setView({ kind: 'sudoku-play', day, level, initial: sudokuResumeFor(progress, level), counts: false })}>
                    {WORDS.playAgain}
                  </Button>
                </>
              )}
              <Button block variant="secondary" onClick={isToday ? goHome : () => showEarlierDays('sudoku')}>
                {WORDS.back}
              </Button>
            </ResultsFooter>
          }
        />
      );
    }
  }

  if (view.kind === 'sudoku-replayed') {
    const { day, difficulty, elapsedMs } = view;
    const saved = sudokuResultFor(progress, day);
    return (
      <SudokuResults
        difficulty={difficulty}
        elapsedMs={elapsedMs}
        footer={
          <ResultsFooter day={day} share={sudokuShare(day, { difficulty, elapsedMs })} onSignIn={signInToShare}>
            <Text size="sm" muted center>
              {WORDS.sudokuReplayNote}.{saved && ` Your time for Day ${day} stays ${formatDuration(saved.elapsedMs)}.`}
            </Text>
            <Button block variant="secondary" onClick={day === today.day ? goHome : () => showEarlierDays('sudoku')}>
              {WORDS.back}
            </Button>
          </ResultsFooter>
        }
      />
    );
  }

  // --- Home: each Game's Daily Level, or the Napping Screen when no Game has one. ---

  if (allNapping(today)) return <NappingScreen onEarlierDays={earlierDays} />;

  return (
    <HomeScreen
      day={today.day}
      streak={currentStreak(progress, today.day)}
      games={games.map((game) => game.card)}
      onEarlierDays={earlierDays}
      onArcade={() => setView({ kind: 'arcade' })}
      account={
        account.status === null
          ? undefined
          : {
              username: account.status.username,
              onAccount: () => setView({ kind: 'account', back: HOME, then: HOME }),
              onLeaderboard: () =>
                setView(
                  signedIn
                    ? { kind: 'leaderboard' }
                    : { kind: 'account', reason: 'leaderboard', back: HOME, then: { kind: 'leaderboard' } },
                ),
            }
      }
    />
  );
}

/** One Game as the home screen and the earlier days list see it. */
interface GameDescriptor {
  id: GameId;
  name: string;
  replayNote: string;
  /** Its card on the home screen today. */
  card: GameEntry;
  /** Its earlier Daily Levels, oldest first. */
  rows: EarlierDayRow[];
  openEarlier: (day: number) => void;
}

function savedGameDescriptor(
  game: SavedGame,
  today: HomeToday,
  setView: (view: View) => void,
  openDay: (game: SavedGame, day: number) => void,
): GameDescriptor | null {
  const base = { name: game.name, detail: game.detail, small: game.small };
  const state = game.today(today);
  if (state === null) return null;
  const card: GameEntry =
    state.kind === 'napping'
      ? { ...base, status: 'napping' }
      : state.kind === 'done'
        ? {
            ...base,
            status: 'done',
            doneLabel: game.label(state.result),
            onOpen: () => setView({ kind: 'saved-result', game: game.id, day: today.day, justSolved: false, replay: null }),
          }
        : {
            ...base,
            status: state.started ? 'in-progress' : 'new',
            onOpen: () => setView({ kind: 'saved-play', game: game.id, day: today.day, counts: true }),
          };
  const rows = game.earlier(today).map(({ day, result, started }) => ({
    day,
    label: result ? game.label(result) : started ? WORDS.inProgress : WORDS.notPlayed,
    done: result !== null,
  }));
  return { id: game.id, name: game.name, replayNote: game.replayNote, card, rows, openEarlier: (day) => openDay(game, day) };
}

function rareAnswersEntry(today: HomeToday, setView: (view: View) => void): GameEntry {
  const base = { name: WORDS.rareAnswers, detail: WORDS.promptsLine };
  const game = today.rareAnswers;
  switch (game.kind) {
    case 'napping':
      return { ...base, status: 'napping' };
    case 'done':
      return { ...base, status: 'done', doneLabel: savedScoreLabel(game.result), onOpen: () => setView({ kind: 'saved', day: today.day }) };
    case 'play':
      return {
        ...base,
        status: game.resume ? 'in-progress' : 'new',
        onOpen: () => setView({ kind: 'play-today', day: today.day, level: game.level, initial: game.resume }),
      };
  }
}

function sudokuEntry(today: HomeToday, setView: (view: View) => void, playSudoku: (level: SudokuLevel) => void): GameEntry {
  const game = today.sudoku;
  const base = { name: WORDS.sudoku, detail: game.kind === 'napping' ? '' : sudokuDetail(game.level.difficulty) };
  switch (game.kind) {
    case 'napping':
      return { ...base, status: 'napping' };
    case 'done':
      return {
        ...base,
        status: 'done',
        doneLabel: sudokuTimeLabel(game.result),
        onOpen: () => setView({ kind: 'sudoku-saved', day: today.day, justSolved: false }),
      };
    case 'play':
      return { ...base, status: game.resume ? 'in-progress' : 'new', onOpen: () => playSudoku(game.level) };
  }
}

function rareAnswersRows(today: HomeToday): EarlierDayRow[] {
  return today.replayable.map(({ day, result }) => ({ day, label: savedScoreLabel(result), done: result !== null }));
}

function sudokuRows(today: HomeToday): EarlierDayRow[] {
  return today.sudokuReplayable.map(({ day, result, started }) => ({
    day,
    label: result ? sudokuTimeLabel(result) : started ? WORDS.inProgress : WORDS.notPlayed,
    done: result !== null,
  }));
}

/** The day's Reward Photo (if there is one) and its name, above the actions under a results screen. */
function ResultsFooter({ day, share, onSignIn, children }: { day: number; share: string; onSignIn?: () => void; children: ReactNode }) {
  const photo = rewardPhotoFor(day);
  return (
    <div className="daily-results-footer">
      {photo && <img className="bb-frame daily-photo" src={photo.src} alt={photo.alt} />}
      <Text size="sm" muted center>
        Day {day}, {dayDateLabel(day)}
      </Text>
      <ShareButton text={share} onSignIn={onSignIn} />
      {children}
    </div>
  );
}

/**
 * Re-reads the clock every second while the countdown shows, at the next
 * local midnight otherwise, and whenever the page becomes visible again (a
 * phone suspends timers in the background, so this is what catches a new day
 * after reopening from the home screen).
 */
function useRefreshWhenTheDayChanges(today: Today, clock: Clock, refresh: () => void): void {
  const counting = today.kind === 'countdown';
  const day = today.kind === 'countdown' ? 0 : today.day;

  useEffect(() => {
    if (counting) {
      const id = setInterval(refresh, 1000);
      return () => clearInterval(id);
    }
    const untilMidnight = dateForDay(day + 1).getTime() - clock().getTime();
    const id = setTimeout(refresh, Math.min(Math.max(untilMidnight, 0) + 50, MAX_TIMEOUT_MS));
    return () => clearTimeout(id);
  }, [counting, day, clock, refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);
}
