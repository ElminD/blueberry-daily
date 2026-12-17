// The API behind accounts and leaderboards, as a plain Request -> Response function. Playing never
// needs any of this: it exists for signing in, keeping progress on an account, and the leaderboards.
//
// The phone sends its whole progress record and the server takes what it does not have yet. The
// first result saved for a Level stands, as on the phone. Points are worked out here, never taken
// from the phone. The result itself is still the phone's word, so this is a leaderboard for friends.
import { scoredResults, streaksOf, type CoreGame } from '../src/account/scoring';
import {
  LEADERBOARD_TABS,
  MAX_PASSWORD,
  MIN_PASSWORD,
  USERNAME_PATTERN,
  type AccountStatus,
  type Leaderboard,
  type LeaderboardRow,
  type LeaderboardTab,
  type SyncReply,
} from '../src/account/types';
import { BIRTHDAY } from '../src/daily/calendar';
import { emptyProgress, loadProgress, type Progress } from '../src/daily/progress';
import { RateLimit, endSession, hashPassword, readSessionToken, sessionCookie, startSession, userForSession, verifyPassword, type User } from './auth';
import type { Db } from './db';

export interface ApiOptions {
  /** Null when the server has no database: the app then plays on without accounts. */
  db: Db | null;
  /** When set, signing up needs this code. */
  signupCode?: string;
  /** Mark cookies Secure. On for anything served over https. */
  secureCookies?: boolean;
  now?: () => Date;
}

const ROWS_SHOWN = 50;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** How far ahead of the server a phone's clock may run. */
const CLOCK_SLACK_MS = 10 * MINUTE_MS;

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  // A form on another site cannot send JSON without asking first, which this server never allows.
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new ApiError(415, 'Send JSON.');
  try {
    const body: unknown = await request.json();
    if (typeof body === 'object' && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // Falls through to the error below.
  }
  throw new ApiError(400, 'That request could not be read.');
}

/** Minutes behind UTC, as Date.getTimezoneOffset gives it; anything impossible reads as UTC. */
function readOffset(value: unknown): number {
  const offset = Number(value);
  return Number.isFinite(offset) && offset >= -14 * 60 && offset <= 12 * 60 ? offset : 0;
}

/** The Daily Level day a moment falls on for someone at that offset. */
export function dayAt(at: Date, offsetMinutes: number): number {
  const birthday = Date.UTC(BIRTHDAY.year, BIRTHDAY.month - 1, BIRTHDAY.day);
  return 1 + Math.floor((at.getTime() - offsetMinutes * MINUTE_MS - birthday) / DAY_MS);
}

/** Runs the phone's record through the same checks the app uses on its own saves. */
function readProgress(value: unknown): Progress {
  const raw = JSON.stringify(value ?? null);
  return loadProgress({ getItem: () => raw, setItem: () => {} });
}

async function saveResults(db: Db, user: User, progress: Progress, offset: number, now: Date): Promise<void> {
  const results = scoredResults(progress).filter(({ day, completedAt }) => {
    const at = Date.parse(completedAt);
    return Number.isFinite(at) && at <= now.getTime() + CLOCK_SLACK_MS && day >= 1 && day <= dayAt(new Date(at), offset);
  });
  if (results.length === 0) return;
  const rows = results.map((r) => ({
    game: r.game,
    day: r.day,
    points: r.points,
    on_time: dayAt(new Date(r.completedAt), offset) === r.day,
    completed_at: r.completedAt,
    result: r.result,
  }));
  await db.query(
    `insert into results (user_id, game, day, points, on_time, completed_at, result)
     select $1::bigint, game, day, points, on_time, completed_at, result
     from jsonb_to_recordset($2::jsonb)
       as r(game text, day integer, points integer, on_time boolean, completed_at timestamptz, result jsonb)
     on conflict (user_id, game, day) do nothing`,
    [user.id, JSON.stringify(rows)],
  );
}

async function progressFor(db: Db, user: User): Promise<Progress> {
  const rows = await db.query<{ game: string; day: number; result: unknown }>(
    `select game, day, result from results where user_id = $1`,
    [user.id],
  );
  const sections: Record<CoreGame, Record<string, unknown>> = { rare: {}, sudoku: {}, word: {}, map: {}, show: {} };
  const games: Record<string, { results: Record<string, unknown> }> = {};
  for (const { game, day, result } of rows) {
    const results = game in sections ? sections[game as CoreGame] : (games[game] ??= { results: {} }).results;
    results[String(day)] = result;
  }
  return readProgress({
    ...emptyProgress(),
    greetingSeen: true,
    rareAnswers: { results: sections.rare, inProgress: null },
    sudoku: { results: sections.sudoku, inProgress: {} },
    word: { results: sections.word },
    map: { results: sections.map },
    show: { results: sections.show },
    games,
  });
}

async function leaderboardFor(db: Db, user: User, tab: LeaderboardTab, today: number): Promise<Leaderboard> {
  const from = tab === 'today' ? today : tab === 'week' ? today - 6 : 1;
  const rows = await db.query<{ id: string; username: string; points: number; days: number[] }>(
    `select users.id::text as id, users.username,
       coalesce(sum(results.points) filter (where results.day >= $1), 0)::int as points,
       array_agg(distinct results.day) as days
     from users join results on results.user_id = users.id
     where results.on_time and results.day <= $2
     group by users.id, users.username`,
    [from, today],
  );
  const players = rows
    .map((row) => {
      const streaks = streaksOf(row.days, today);
      const inRange = row.days.some((day) => day >= from);
      return { id: row.id, username: row.username, points: row.points, streak: streaks.current, bestStreak: streaks.best, inRange };
    })
    .filter((player) => (tab === 'streak' ? player.streak > 0 : player.inRange))
    .sort((a, b) =>
      tab === 'streak'
        ? b.streak - a.streak || b.bestStreak - a.bestStreak || b.points - a.points || a.username.localeCompare(b.username)
        : b.points - a.points || b.streak - a.streak || a.username.localeCompare(b.username),
    );
  const score = (player: (typeof players)[number]) => (tab === 'streak' ? player.streak : player.points);
  let rank = 0;
  const ranked: LeaderboardRow[] = players.map((player, index) => {
    // Level scores share a rank, and the next one down skips: 1, 2, 2, 4.
    if (index === 0 || score(player) !== score(players[index - 1]!)) rank = index + 1;
    const { username, points, streak, bestStreak } = player;
    return { rank, username, points, streak, bestStreak, isYou: player.id === user.id };
  });
  const shown = ranked.slice(0, ROWS_SHOWN);
  return { tab, rows: shown, you: shown.some((row) => row.isYou) ? null : (ranked.find((row) => row.isYou) ?? null) };
}

export function createApi({ db, signupCode = '', secureCookies = true, now = () => new Date() }: ApiOptions) {
  // Sign-in tries are limited per address and per name, so neither one can be hammered.
  const perAddress = new RateLimit(30, 15 * MINUTE_MS);
  const perName = new RateLimit(10, 15 * MINUTE_MS);
  const signups = new RateLimit(10, 60 * MINUTE_MS);
  // Checked when a name does not exist, so a wrong name takes as long as a wrong password.
  const decoy = hashPassword('no such player');

  const signedIn = async (request: Request, database: Db): Promise<User> => {
    const user = await userForSession(database, readSessionToken(request));
    if (!user) throw new ApiError(401, 'Sign in first.');
    return user;
  };

  const status = (username: string | null): AccountStatus => ({ accounts: db !== null, codeRequired: signupCode !== '', username });

  const withSession = async (database: Db, user: User) =>
    json(status(user.username), 200, { 'set-cookie': sessionCookie(await startSession(database, user.id), secureCookies) });

  async function route(request: Request, address: string): Promise<Response> {
    const url = new URL(request.url);
    const key = `${request.method} ${url.pathname}`;

    if (key === 'GET /api/health') {
      if (db) await db.query('select 1');
      return json({ ok: true, accounts: db !== null });
    }
    if (key === 'GET /api/me') {
      const user = db ? await userForSession(db, readSessionToken(request)) : null;
      return json(status(user?.username ?? null));
    }
    if (!db) throw new ApiError(503, 'Accounts are not set up on this site.');

    switch (key) {
      case 'POST /api/signup': {
        const { username, password, code } = await readBody(request);
        if (typeof username !== 'string' || !USERNAME_PATTERN.test(username)) {
          throw new ApiError(400, 'Names are 3 to 16 letters, numbers or underscores.');
        }
        if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
          throw new ApiError(400, `Passwords need at least ${MIN_PASSWORD} characters.`);
        }
        if (!signups.allow(address)) throw new ApiError(429, 'Too many tries. Wait a while and try again.');
        if (signupCode !== '' && code !== signupCode) throw new ApiError(403, 'That invite code is not right.');
        const [user] = await db.query<User>(
          `insert into users (username, username_key, password_hash) values ($1, $2, $3)
           on conflict (username_key) do nothing returning id::text as id, username`,
          [username, username.toLowerCase(), await hashPassword(password)],
        );
        if (!user) throw new ApiError(409, 'That name is taken.');
        return withSession(db, user);
      }

      case 'POST /api/login': {
        const { username, password } = await readBody(request);
        if (typeof username !== 'string' || typeof password !== 'string' || password.length > MAX_PASSWORD) {
          throw new ApiError(400, 'Enter your name and password.');
        }
        const nameKey = username.trim().toLowerCase();
        if (!perAddress.allow(address) || !perName.allow(nameKey)) throw new ApiError(429, 'Too many tries. Wait a while and try again.');
        const [found] = await db.query<User & { password_hash: string }>(
          `select id::text as id, username, password_hash from users where username_key = $1`,
          [nameKey],
        );
        const matches = await verifyPassword(password, found?.password_hash ?? (await decoy));
        if (!found || !matches) throw new ApiError(401, 'That name and password do not match.');
        perName.clear(nameKey);
        return withSession(db, found);
      }

      case 'POST /api/logout': {
        await readBody(request);
        const token = readSessionToken(request);
        if (token) await endSession(db, token);
        return json(status(null), 200, { 'set-cookie': sessionCookie(null, secureCookies) });
      }

      case 'POST /api/delete-account': {
        const user = await signedIn(request, db);
        const { password } = await readBody(request);
        if (!perName.allow(user.username.toLowerCase())) throw new ApiError(429, 'Too many tries. Wait a while and try again.');
        const [found] = await db.query<{ password_hash: string }>(`select password_hash from users where id = $1`, [user.id]);
        if (typeof password !== 'string' || !found || !(await verifyPassword(password, found.password_hash))) {
          throw new ApiError(403, 'That password is not right.');
        }
        await db.query(`delete from users where id = $1`, [user.id]);
        return json(status(null), 200, { 'set-cookie': sessionCookie(null, secureCookies) });
      }

      case 'POST /api/sync': {
        const user = await signedIn(request, db);
        const body = await readBody(request);
        await saveResults(db, user, readProgress(body.progress), readOffset(body.offset), now());
        const reply: SyncReply = { progress: await progressFor(db, user) };
        return json(reply);
      }

      case 'GET /api/leaderboard': {
        const user = await signedIn(request, db);
        const tab = LEADERBOARD_TABS.find((name) => name === url.searchParams.get('tab')) ?? 'today';
        return json(await leaderboardFor(db, user, tab, dayAt(now(), readOffset(url.searchParams.get('offset')))));
      }
    }
    throw new ApiError(404, 'Not found.');
  }

  return async function handle(request: Request, address: string): Promise<Response> {
    try {
      return await route(request, address);
    } catch (error) {
      if (error instanceof ApiError) return json({ error: error.message }, error.status);
      console.error('API error', error);
      return json({ error: 'Something went wrong. Try again.' }, 500);
    }
  };
}

/** For the owner: there is no email on accounts, so a forgotten password is reset from the server. */
export async function setPassword(db: Db, username: string, password: string): Promise<boolean> {
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) throw new Error(`Passwords need ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`);
  const [user] = await db.query<{ id: string }>(`update users set password_hash = $2 where username_key = $1 returning id::text as id`, [
    username.toLowerCase(),
    await hashPassword(password),
  ]);
  if (!user) return false;
  await db.query(`delete from sessions where user_id = $1`, [user.id]);
  return true;
}
