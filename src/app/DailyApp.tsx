// The real app: works out what today is, shows the right screen, and saves
// progress on every change.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dateForDay } from '../daily/calendar';
import { loadLevels } from '../daily/levels';
import {
  loadProgress,
  markGreetingSeen,
  recordCompletion,
  resultFor,
  saveInProgress,
  saveProgress,
  type Progress,
  type StorageLike,
} from '../daily/progress';
import { resultsForDay } from '../daily/results';
import { currentStreak, resolveToday, type Today } from '../daily/today';
import type { LevelResults as LevelResultsData, PlayState } from '../game/play';
import type { Level } from '../levels/types';
import { LevelResults, PlayLevel } from '../screens';
import { Button, Text } from '../ui';
import { systemClock, type Clock } from './clock';
import { CountdownScreen, EarlierDaysScreen, GreetingScreen, NappingScreen, StartScreen } from './DailyScreens';
import { GREETING } from './greeting';
import { WORDS, dayDateLabel, savedScoreLabel } from './labels';
import { rewardPhotoFor } from './rewardPhotos';
import { browserStorage } from './storage';
import './daily.css';

interface DailyAppProps {
  /** Levels by day. Defaults to the bundled ones. */
  levels?: ReadonlyMap<number, Level>;
  /** Where progress lives. Defaults to localStorage; null keeps it for this session only. */
  storage?: StorageLike | null;
  /** Wall-clock time. Defaults to the system clock. */
  clock?: Clock;
}

/** What shows on top of today's state. `home` is whatever today calls for. */
type View =
  | { kind: 'home' }
  /** Today's Daily Level, being played for her score. */
  | { kind: 'play-today'; day: number; level: Level; initial: PlayState | null }
  | { kind: 'earlier-days' }
  /** The saved results of an earlier day. */
  | { kind: 'saved'; day: number }
  /** An earlier day being played: the first play counts, a replay does not. */
  | { kind: 'play-earlier'; day: number; level: Level; counts: boolean }
  | { kind: 'play-earlier-results'; day: number; results: LevelResultsData; counted: boolean };

const HOME: View = { kind: 'home' };

/** setTimeout cannot wait longer than this. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export function DailyApp({ levels: levelsProp, storage: storageProp, clock = systemClock }: DailyAppProps) {
  const levels = useMemo(() => levelsProp ?? loadLevels(), [levelsProp]);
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
  const today = useMemo(() => resolveToday({ now, levels, progress }), [now, levels, progress]);
  useRefreshWhenTheDayChanges(today, clock, refresh);

  const [view, setViewState] = useState<View>(HOME);
  const setView = useCallback((next: View) => {
    setViewState(next);
    // A new screen starts at the top, not where the long results list was scrolled to.
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  // While she plays a Level the page drops its fruit scatter, so the Prompts stay calm.
  const playing = view.kind === 'play-today' || view.kind === 'play-earlier';
  useEffect(() => {
    document.body.classList.toggle('bb-page--calm', playing);
    return () => document.body.classList.remove('bb-page--calm');
  }, [playing]);

  const playToday = useCallback(
    (day: number, level: Level, initial: PlayState | null) => setView({ kind: 'play-today', day, level, initial }),
    [setView],
  );

  const goHome = useCallback(() => setView(HOME), [setView]);
  const showEarlierDays = useCallback(() => setView({ kind: 'earlier-days' }), [setView]);

  const openEarlierDay = useCallback(
    (day: number) => {
      const level = levels.get(day);
      if (!level) return;
      if (resultFor(progressRef.current, day)) setView({ kind: 'saved', day });
      else setView({ kind: 'play-earlier', day, level, counts: true });
    },
    [levels, setView],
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
        // Today's results come from the saved record. If midnight passed while
        // she played, "home" is already the next day, so show the day she played.
        onFinished={() => setView(today.kind !== 'countdown' && day === today.day ? HOME : { kind: 'saved', day })}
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

  // --- Everything else needs the Birthday to have come. ---

  if (today.kind === 'countdown') return <CountdownScreen countdown={today.countdown} />;

  if (today.kind === 'greeting') {
    const after = today.then;
    return (
      <GreetingScreen
        content={GREETING}
        onContinue={() => {
          updateProgress(markGreetingSeen);
          if (after.kind === 'play') playToday(after.day, after.level, after.resume);
          else goHome();
        }}
      />
    );
  }

  const earlierDays = today.replayable.length > 0 ? showEarlierDays : undefined;

  if (view.kind === 'earlier-days') {
    return <EarlierDaysScreen days={today.replayable} onOpen={openEarlierDay} onBack={goHome} />;
  }

  if (view.kind === 'saved') {
    const { day } = view;
    const level = levels.get(day);
    const result = resultFor(progress, day);
    if (level && result) {
      const backToList = day < today.day;
      return (
        <LevelResults
          results={resultsForDay(level, result)}
          footer={
            <ResultsFooter day={day}>
              <Text size="sm" muted center>
                {WORDS.replayNote}
              </Text>
              <Button block onClick={() => setView({ kind: 'play-earlier', day, level, counts: false })}>
                {WORDS.playAgain}
              </Button>
              <Button block variant="secondary" onClick={backToList ? showEarlierDays : goHome}>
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
              <>
                <Text size="sm" muted center>
                  {WORDS.replayNote}. Your score for Day {day} stays {savedScoreLabel(resultFor(progress, day))}.
                </Text>
              </>
            )}
            <Button block variant="secondary" onClick={showEarlierDays}>
              {WORDS.back}
            </Button>
          </ResultsFooter>
        }
      />
    );
  }

  // --- Home: today's Daily Level, its results, or the Napping Screen. ---

  if (today.kind === 'play') {
    return (
      <StartScreen
        day={today.day}
        resuming={today.resume !== null}
        streak={currentStreak(progress, today.day)}
        onPlay={() => playToday(today.day, today.level, today.resume)}
        onEarlierDays={earlierDays}
      />
    );
  }

  if (today.kind === 'done') {
    return (
      <LevelResults
        results={resultsForDay(today.level, today.result)}
        footer={
          <ResultsFooter day={today.day}>
            <Text center>{WORDS.nextUnlock}</Text>
            {earlierDays && (
              <Button block variant="secondary" onClick={earlierDays}>
                {WORDS.earlierDays}
              </Button>
            )}
          </ResultsFooter>
        }
      />
    );
  }

  return <NappingScreen onEarlierDays={earlierDays} />;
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
