// The real app: works out what today is, shows the right screen, and saves
// progress on every change.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dateForDay } from '../daily/calendar';
import { loadLevels } from '../daily/levels';
import {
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
import { allNapping, currentStreak, resolveToday, sudokuResumeFor, type HomeToday, type Today } from '../daily/today';
import type { LevelResults as LevelResultsData, PlayState } from '../game/play';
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
import { GREETING } from './greeting';
import { WORDS, dayDateLabel, savedScoreLabel, sudokuDetail, sudokuTimeLabel } from './labels';
import { rewardPhotoFor } from './rewardPhotos';
import { browserStorage } from './storage';
import './daily.css';

interface DailyAppProps {
  /** Rare Answers Levels by day. Defaults to the bundled ones. */
  levels?: ReadonlyMap<number, Level>;
  /** Sudoku Levels by day. Defaults to the bundled ones. */
  sudokuLevels?: ReadonlyMap<number, SudokuLevel>;
  /** Where progress lives. Defaults to localStorage; null keeps it for this session only. */
  storage?: StorageLike | null;
  /** Wall-clock time. Defaults to the system clock. */
  clock?: Clock;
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
  | { kind: 'sudoku-replayed'; day: number; difficulty: Difficulty; elapsedMs: number };

const HOME: View = { kind: 'home' };

/** setTimeout cannot wait longer than this. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export function DailyApp({
  levels: levelsProp,
  sudokuLevels: sudokuLevelsProp,
  storage: storageProp,
  clock = systemClock,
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
  const today = useMemo(() => resolveToday({ now, levels, sudokuLevels, progress }), [now, levels, sudokuLevels, progress]);
  useRefreshWhenTheDayChanges(today, clock, refresh);

  const [view, setViewState] = useState<View>(HOME);
  const setView = useCallback((next: View) => {
    setViewState(next);
    // A new screen starts at the top, not where the long results list was scrolled to.
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  // While she plays a Level the page drops its fruit scatter, so the screen stays calm.
  // The service worker also reads this class: it never reloads the page mid-Level.
  const playing = view.kind === 'play-today' || view.kind === 'play-earlier' || view.kind === 'sudoku-play';
  useEffect(() => {
    document.body.classList.toggle('bb-page--calm', playing);
    return () => document.body.classList.remove('bb-page--calm');
  }, [playing]);

  // The earlier days list remembers which Game it showed last.
  const [earlierGame, setEarlierGame] = useState<GameId>('rare-answers');

  const goHome = useCallback(() => setView(HOME), [setView]);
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

  const hasEarlierDays = today.replayable.length > 0 || today.sudokuReplayable.length > 0;
  // Open the list on the Game she looked at last, unless only the other one has earlier days.
  const listGame: GameId =
    earlierGame === 'sudoku' ? (today.sudokuReplayable.length > 0 ? 'sudoku' : 'rare-answers') : today.replayable.length > 0 ? 'rare-answers' : 'sudoku';
  const earlierDays = hasEarlierDays ? () => showEarlierDays(listGame) : undefined;

  if (view.kind === 'earlier-days') {
    const both = today.replayable.length > 0 && today.sudokuReplayable.length > 0;
    return (
      <EarlierDaysScreen
        game={view.game}
        rows={view.game === 'sudoku' ? sudokuRows(today) : rareAnswersRows(today)}
        onGameChange={both ? showEarlierDays : undefined}
        onOpen={view.game === 'sudoku' ? openEarlierSudokuDay : openEarlierDay}
        onBack={goHome}
      />
    );
  }

  if (view.kind === 'saved') {
    const { day } = view;
    const level = levels.get(day);
    const result = resultFor(progress, day);
    if (level && result) {
      const isToday = day === today.day;
      return (
        <LevelResults
          results={resultsForDay(level, result)}
          footer={
            <ResultsFooter day={day}>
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
          <ResultsFooter day={day}>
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
            <ResultsFooter day={day}>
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
          <ResultsFooter day={day}>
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

  // --- Home: each Game's Daily Level, or the Napping Screen when neither has one. ---

  if (allNapping(today)) return <NappingScreen onEarlierDays={earlierDays} />;

  return (
    <HomeScreen
      day={today.day}
      streak={currentStreak(progress, today.day)}
      games={[rareAnswersEntry(today, setView), sudokuEntry(today, setView, playSudoku)]}
      onEarlierDays={earlierDays}
    />
  );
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
function ResultsFooter({ day, children }: { day: number; children: ReactNode }) {
  const photo = rewardPhotoFor(day);
  return (
    <div className="daily-results-footer">
      {photo && <img className="bb-frame daily-photo" src={photo.src} alt={photo.alt} />}
      <Text size="sm" muted center>
        Day {day}, {dayDateLabel(day)}
      </Text>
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
