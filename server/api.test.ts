// @vitest-environment node
// The account API against a real Postgres (PGlite), through the same Request -> Response function
// production serves.
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import type { AccountStatus, Leaderboard, SyncReply } from '../src/account/types';
import { emptyProgress, type Progress } from '../src/daily/progress';
import { createApi, dayAt, setPassword, type ApiOptions } from './api';
import { hashPassword, verifyPassword } from './auth';
import { migrate, type Db } from './db';

let lite: PGlite;
let db: Db;
/** Noon UTC on Day 10 (December 15, 2026). */
const NOW = new Date('2026-12-15T12:00:00Z');

beforeAll(async () => {
  lite = new PGlite();
  db = { query: async <Row>(sql: string, params?: unknown[]) => (await lite.query<Row>(sql, params)).rows };
  await migrate(db);
  // Running it again on the next start must be harmless.
  await migrate(db);
}, 60_000);
afterAll(() => lite.close());
beforeEach(() => db.query('delete from users'));

/** One browser: keeps its cookie between calls. */
function browser(options: Partial<ApiOptions> = {}, address = '1.1.1.1') {
  const api = createApi({ db, now: () => NOW, ...options });
  let cookie = '';
  async function call<T = { error: string }>(path: string, body?: unknown, headers: Record<string, string> = {}) {
    const response = await api(
      new Request(`http://app/api/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { cookie, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      address,
    );
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0]!;
    return { status: response.status, data: (await response.json()) as T, setCookie: set };
  }
  return { call, cookie: () => cookie };
}

/** A Where's Blueberry? result is the smallest one that scores. */
const mapResult = (total: number, completedAt: string) => ({ total, max: 100, band: 'good' as const, places: [], completedAt });
const noonOn = (day: number) => new Date(Date.UTC(2026, 11, 5 + day, 12)).toISOString();
function playedMap(days: Record<number, number>, at: (day: number) => string = noonOn): Progress {
  return { ...emptyProgress(), map: { results: Object.fromEntries(Object.entries(days).map(([day, total]) => [day, mapResult(total, at(Number(day)))])) } };
}

async function player(username: string, days: Record<number, number> = {}) {
  const phone = browser();
  expect((await phone.call('signup', { username, password: 'a good password' })).status).toBe(200);
  await phone.call('sync', { progress: playedMap(days), offset: 0 });
  return phone;
}

describe('accounts', () => {
  test('signing up signs you in, with a cookie scripts cannot read', async () => {
    const phone = browser();
    const { data, setCookie } = await phone.call<AccountStatus>('signup', { username: 'Maggie', password: 'a good password' });
    expect(data).toEqual({ accounts: true, codeRequired: false, username: 'Maggie' });
    expect(setCookie).toMatch(/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
    expect((await phone.call<AccountStatus>('me')).data.username).toBe('Maggie');
  });

  test('neither the password nor the session token is stored', async () => {
    const phone = await player('Maggie');
    const token = phone.cookie().split('=')[1]!;
    const stored = JSON.stringify([await db.query('select * from users'), await db.query('select * from sessions')]);
    expect(stored).not.toContain('a good password');
    expect(stored).not.toContain(token);
  });

  test('a name is taken whatever its capitals', async () => {
    await player('Maggie');
    const { status, data } = await browser().call('signup', { username: 'maggie', password: 'another password' });
    expect([status, data.error]).toEqual([409, 'That name is taken.']);
  });

  test.each([
    [{ username: 'ab', password: 'a good password' }],
    [{ username: 'has space', password: 'a good password' }],
    [{ username: '<script>', password: 'a good password' }],
    [{ username: 'Maggie', password: 'short' }],
    [{ username: 'Maggie' }],
  ])('turns down %j', async (body) => {
    expect((await browser().call('signup', body)).status).toBe(400);
  });

  test('signing in, and the same answer for a wrong name as for a wrong password', async () => {
    await player('Maggie');
    expect((await browser().call('login', { username: 'maggie', password: 'a good password' })).status).toBe(200);
    const wrongPassword = await browser().call('login', { username: 'Maggie', password: 'not it at all' });
    const wrongName = await browser().call('login', { username: 'Nobody', password: 'not it at all' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongName).toEqual(wrongPassword);
  });

  test('guessing a password is cut off', async () => {
    await player('Maggie');
    const guesser = browser();
    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await guesser.call('login', { username: 'Maggie', password: `guess number ${i}` })).status);
    expect(statuses.slice(0, 10).every((status) => status === 401)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
  }, 20_000);

  test('signing out ends the session on the server too', async () => {
    const phone = await player('Maggie');
    const old = phone.cookie();
    await phone.call('logout', {});
    expect((await phone.call<AccountStatus>('me')).data.username).toBeNull();
    expect((await browser().call<AccountStatus>('me', undefined, { cookie: old })).data.username).toBeNull();
  });

  test('an invite code, where the site asks for one', async () => {
    const guest = browser({ signupCode: 'sesame' });
    expect((await guest.call<AccountStatus>('me')).data.codeRequired).toBe(true);
    expect((await guest.call('signup', { username: 'Guest', password: 'a good password', code: 'wrong' })).status).toBe(403);
    expect((await guest.call('signup', { username: 'Guest', password: 'a good password', code: 'sesame' })).status).toBe(200);
  });

  test('a form on another site cannot post', async () => {
    const phone = await player('Maggie');
    expect((await phone.call('logout', {}, { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await phone.call<AccountStatus>('me')).data.username).toBe('Maggie');
  });

  test('deleting an account needs the password and removes everything', async () => {
    const phone = await player('Maggie', { 10: 50 });
    expect((await phone.call('delete-account', { password: 'wrong one' })).status).toBe(403);
    expect((await phone.call('delete-account', { password: 'a good password' })).status).toBe(200);
    expect(await db.query('select 1 from users union all select 1 from sessions union all select 1 from results')).toEqual([]);
  });

  test('the owner can reset a password, which signs them out everywhere', async () => {
    const phone = await player('Maggie');
    expect(await setPassword(db, 'MAGGIE', 'a new password')).toBe(true);
    expect(await setPassword(db, 'nobody', 'a new password')).toBe(false);
    expect((await phone.call<AccountStatus>('me')).data.username).toBeNull();
    expect((await browser().call('login', { username: 'Maggie', password: 'a new password' })).status).toBe(200);
  });

  test('password hashes are salted', async () => {
    const [a, b] = [await hashPassword('same words'), await hashPassword('same words')];
    expect(a).not.toBe(b);
    expect(await verifyPassword('same words', a)).toBe(true);
    expect(await verifyPassword('other words', a)).toBe(false);
  });

  test('without a database the app still gets an answer', async () => {
    const phone = browser({ db: null });
    expect((await phone.call<AccountStatus>('me')).data).toEqual({ accounts: false, codeRequired: false, username: null });
    expect((await phone.call('health')).status).toBe(200);
    expect((await phone.call('signup', { username: 'Maggie', password: 'a good password' })).status).toBe(503);
  });
});

describe('saving progress', () => {
  test('a second phone gets what the first one finished', async () => {
    await player('Maggie', { 9: 40, 10: 70 });
    const second = browser();
    await second.call('login', { username: 'Maggie', password: 'a good password' });
    const { data } = await second.call<SyncReply>('sync', { progress: emptyProgress(), offset: 0 });
    expect(Object.keys(data.progress.map.results)).toEqual(['9', '10']);
    expect(data.progress.map.results['10']).toEqual(mapResult(70, noonOn(10)));
  });

  test('the first result for a Level stands', async () => {
    const phone = await player('Maggie', { 10: 40 });
    const { data } = await phone.call<SyncReply>('sync', { progress: playedMap({ 10: 100 }), offset: 0 });
    expect(data.progress.map.results['10']!.total).toBe(40);
  });

  test('junk, days that have not come and times in the future are left out', async () => {
    const phone = await player('Maggie');
    const progress = { ...playedMap({ 3: 50, 11: 50, 12: 50 }), word: { results: { 4: { answer: 5 } } } };
    progress.map.results['12']!.completedAt = new Date(NOW.getTime() - 1000).toISOString();
    const { data } = await phone.call<SyncReply>('sync', { progress, offset: 0 });
    expect(Object.keys(data.progress.map.results)).toEqual(['3']);
    expect(data.progress.word.results).toEqual({});
    expect((await phone.call('sync', { progress: 'nonsense' })).status).toBe(200);
  });

  test('needs signing in', async () => {
    expect((await browser().call('sync', { progress: emptyProgress() })).status).toBe(401);
    expect((await browser().call('leaderboard')).status).toBe(401);
  });

  test('a day is the one where the player is', () => {
    // 11:30 at night on Day 10 in Iowa is already Day 11 in UTC.
    const late = new Date('2026-12-16T05:30:00Z');
    expect(dayAt(late, 0)).toBe(11);
    expect(dayAt(late, 360)).toBe(10);
  });
});

describe('the games in src/games/', () => {
  test('a result comes back on another phone and scores; a made-up one is turned away', async () => {
    const now = () => new Date(noonOn(12));
    const phone = browser({ now });
    await phone.call('signup', { username: 'Maggie', password: 'a good password' });
    const progress: Progress = {
      ...emptyProgress(),
      games: {
        quick: { results: { 12: { detail: { marks: '3333333333' }, completedAt: noonOn(12) } } },
        groups: { results: { 12: { detail: { solved: true, rows: [] }, completedAt: noonOn(12) } } },
        nothing: { results: { 12: { detail: {}, completedAt: noonOn(12) } } },
      },
    };
    await phone.call('sync', { progress, offset: 0 });
    const second = browser({ now });
    await second.call('login', { username: 'Maggie', password: 'a good password' });
    const { data } = await second.call<SyncReply>('sync', { progress: emptyProgress(), offset: 0 });
    expect(Object.keys(data.progress.games)).toEqual(['quick']);
    expect(data.progress.games.quick!.results['12']!.detail).toEqual({ marks: '3333333333' });
    const board = await second.call<Leaderboard>('leaderboard?tab=today&offset=0');
    expect(board.data.rows[0]).toMatchObject({ username: 'Maggie', points: 100 });
  });
});

describe('leaderboards', () => {
  const board = async (phone: ReturnType<typeof browser>, tab: string) => (await phone.call<Leaderboard>(`leaderboard?tab=${tab}&offset=0`)).data;

  test('today, the week, all time and streaks', async () => {
    await player('Ann', { 10: 90 });
    await player('Bea', { 1: 100, 2: 100, 9: 50, 10: 60 });
    const cat = await player('Cat', { 7: 10, 8: 10, 9: 10 });
    const summary = async (tab: string) => (await board(cat, tab)).rows.map((row) => [row.rank, row.username, tab === 'streak' ? row.streak : row.points]);
    expect(await summary('today')).toEqual([[1, 'Ann', 90], [2, 'Bea', 60]]);
    expect(await summary('week')).toEqual([[1, 'Bea', 110], [2, 'Ann', 90], [3, 'Cat', 30]]);
    expect(await summary('all')).toEqual([[1, 'Bea', 310], [2, 'Ann', 90], [3, 'Cat', 30]]);
    // Cat has not played today yet, and the streak holds until the day is over.
    expect(await summary('streak')).toEqual([[1, 'Cat', 3], [2, 'Bea', 2], [3, 'Ann', 1]]);
    expect((await board(cat, 'all')).rows.find((row) => row.isYou)?.username).toBe('Cat');
  });

  test('catching up on an earlier day earns no points and mends no streak', async () => {
    const phone = await player('Maggie', { 10: 80 });
    await phone.call('sync', { progress: playedMap({ 8: 100, 9: 100 }, () => noonOn(10)), offset: 0 });
    const [row] = (await board(phone, 'all')).rows;
    expect([row!.points, row!.streak]).toEqual([80, 1]);
  });

  test('level scores share a place', async () => {
    await player('Ann', { 10: 90 });
    await player('Bea', { 10: 70 });
    await player('Cat', { 10: 70 });
    const phone = await player('Dot', { 10: 10 });
    expect((await board(phone, 'today')).rows.map((row) => row.rank)).toEqual([1, 2, 2, 4]);
  });

  test('your own row comes along when it is below the fifty shown', async () => {
    const phone = await player('Last', { 10: 1 });
    await db.query(`insert into users (username, username_key, password_hash) select 'p' || n, 'p' || n, 'x' from generate_series(1, 50) n`);
    await db.query(
      `insert into results (user_id, game, day, points, on_time, completed_at, result)
       select id, 'map', 10, 50, true, now(), '{}' from users where username_key like 'p%'`,
    );
    const { rows, you } = await board(phone, 'today');
    expect(rows).toHaveLength(50);
    expect(you).toMatchObject({ rank: 51, username: 'Last', isYou: true });
  });
});
