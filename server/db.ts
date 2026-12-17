// The database. Everything goes through the small `Db` interface, so the tests run the same SQL
// against an in-process Postgres (PGlite) that production runs against Railway's.

export interface Db {
  query<Row>(sql: string, params?: unknown[]): Promise<Row[]>;
}

/** Safe to run on every start: it only creates what is missing. */
const SCHEMA = [
  `create table if not exists users (
    id bigint generated always as identity primary key,
    username text not null,
    username_key text not null unique,
    password_hash text not null,
    created_at timestamptz not null default now()
  )`,
  // Only a hash of each session token is kept, so a leaked table cannot be used to sign in.
  `create table if not exists sessions (
    token_hash text primary key,
    user_id bigint not null references users(id) on delete cascade,
    expires_at timestamptz not null
  )`,
  `create index if not exists sessions_user on sessions (user_id)`,
  // One row per Level finished. on_time: finished on its own day, which is what leaderboards and
  // streaks count. Catching up on an earlier day is saved, but earns neither.
  `create table if not exists results (
    user_id bigint not null references users(id) on delete cascade,
    game text not null,
    day integer not null,
    points integer not null,
    on_time boolean not null,
    completed_at timestamptz not null,
    result jsonb not null,
    primary key (user_id, game, day)
  )`,
  `create index if not exists results_day on results (day) where on_time`,
];

export async function migrate(db: Db): Promise<void> {
  for (const statement of SCHEMA) await db.query(statement);
}
