import { useEffect, useState } from 'react';
import { Button, Heading, Panel, Screen, Text } from '../ui';
import { cx } from '../ui/cx';
import type { AccountApi } from './client';
import { LEADERBOARD_TABS, type Leaderboard, type LeaderboardRow, type LeaderboardTab } from './types';
import './account.css';

const TAB_NAMES: Readonly<Record<LeaderboardTab, string>> = { today: 'Today', week: 'Week', all: 'All time', streak: 'Streaks' };

const NOTES: Readonly<Record<LeaderboardTab, string>> = {
  today: 'Up to 100 points a game, 500 a day.',
  week: 'Points from the last 7 days.',
  all: 'Every point since Day 1.',
  streak: 'Days in a row with at least one game finished.',
};

const EMPTY: Readonly<Record<LeaderboardTab, string>> = {
  today: 'Nobody has finished a game today. Go first!',
  week: 'Nobody has finished a game this week.',
  all: 'Nobody has finished a game yet.',
  streak: 'No streaks going right now.',
};

const days = (count: number) => (count === 1 ? '1 day' : `${count} days`);

interface LeaderboardScreenProps {
  api: AccountApi;
  onBack: () => void;
}

export function LeaderboardScreen({ api, onBack }: LeaderboardScreenProps) {
  const [tab, setTab] = useState<LeaderboardTab>('today');
  const [attempt, setAttempt] = useState(0);
  const [board, setBoard] = useState<Leaderboard | 'failed' | null>(null);

  useEffect(() => {
    let live = true;
    setBoard(null);
    api.leaderboard(tab).then(
      (next) => live && setBoard(next),
      () => live && setBoard('failed'),
    );
    return () => {
      live = false;
    };
  }, [api, tab, attempt]);

  return (
    <Screen className="daily-screen">
      <Heading level={1} size="lg" className="account-title">
        Leaderboard
      </Heading>
      <div className="daily-tabs" role="group" aria-label="Leaderboard">
        {LEADERBOARD_TABS.map((option) => (
          <Button key={option} variant={tab === option ? 'primary' : 'secondary'} aria-pressed={tab === option} onClick={() => setTab(option)}>
            {TAB_NAMES[option]}
          </Button>
        ))}
      </div>
      <Panel>
        {board === null ? (
          <Text center>Loading...</Text>
        ) : board === 'failed' ? (
          <div className="account-form">
            <Text center>The leaderboard did not load.</Text>
            <Button block onClick={() => setAttempt((count) => count + 1)}>
              Try again
            </Button>
          </div>
        ) : board.rows.length === 0 ? (
          <Text center>{EMPTY[tab]}</Text>
        ) : (
          <>
            <ol className="leaderboard" aria-label={TAB_NAMES[tab]}>
              {board.rows.map((row) => (
                <Row key={row.username} row={row} tab={tab} />
              ))}
            </ol>
            {board.you && (
              <ol className="leaderboard leaderboard--you" aria-label="You">
                <Row row={board.you} tab={tab} />
              </ol>
            )}
          </>
        )}
      </Panel>
      <Text size="sm" muted center>
        {NOTES[tab]} Only games played on their own day count.
      </Text>
      <Button block variant="secondary" onClick={onBack}>
        Back
      </Button>
    </Screen>
  );
}

function Row({ row, tab }: { row: LeaderboardRow; tab: LeaderboardTab }) {
  const streakTab = tab === 'streak';
  return (
    <li className={cx('leaderboard__row', row.isYou && 'leaderboard__row--you')} aria-current={row.isYou || undefined}>
      <span className="leaderboard__rank">{row.rank}</span>
      <span className="leaderboard__who">
        <span className="leaderboard__name">{row.username}</span>
        {(streakTab || row.streak >= 2) && (
          <span className="leaderboard__detail">{streakTab ? `Best: ${days(row.bestStreak)}` : `${row.streak}-day streak`}</span>
        )}
      </span>
      <span className="leaderboard__score">{streakTab ? days(row.streak) : row.points}</span>
    </li>
  );
}
