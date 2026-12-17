// Passwords, sessions and sign-in limits. Passwords are hashed with scrypt and never stored or
// logged; a session is a random token in an HttpOnly cookie that page scripts cannot read.
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import type { Db } from './db';

const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;
const KEY_BYTES = 32;

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_BYTES, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, N, r, p, salt, key] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// --- Sessions ---

export const SESSION_COOKIE = 'bd_session';
const SESSION_DAYS = 180;
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function readSessionToken(request: Request): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === SESSION_COOKIE && value) return value;
  }
  return null;
}

/** The cookie for a token, or with null the one that clears it. */
export function sessionCookie(token: string | null, secure: boolean): string {
  const base = `${SESSION_COOKIE}=${token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? SESSION_SECONDS : 0}`;
  return secure ? `${base}; Secure` : base;
}

export async function startSession(db: Db, userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.query(`delete from sessions where expires_at < now()`);
  await db.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [
    hashToken(token),
    userId,
    SESSION_DAYS,
  ]);
  return token;
}

export async function endSession(db: Db, token: string): Promise<void> {
  await db.query(`delete from sessions where token_hash = $1`, [hashToken(token)]);
}

export interface User {
  id: string;
  username: string;
}

export async function userForSession(db: Db, token: string | null): Promise<User | null> {
  if (!token) return null;
  const [user] = await db.query<User>(
    `select users.id::text as id, users.username from sessions join users on users.id = sessions.user_id
     where sessions.token_hash = $1 and sessions.expires_at > now()`,
    [hashToken(token)],
  );
  return user ?? null;
}

// --- Limits ---

/** Allows `max` tries per key in each window. In memory: the app runs as one process. */
export class RateLimit {
  private readonly tries = new Map<string, { count: number; resetAt: number }>();
  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  allow(key: string): boolean {
    const now = this.now();
    if (this.tries.size > 5000) for (const [k, entry] of this.tries) if (entry.resetAt <= now) this.tries.delete(k);
    const entry = this.tries.get(key);
    if (!entry || entry.resetAt <= now) {
      this.tries.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= this.max;
  }

  clear(key: string): void {
    this.tries.delete(key);
  }
}
