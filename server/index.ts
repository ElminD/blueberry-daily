// Starts the app on Railway (or anywhere with Node): `npm start` after `npm run build`.
//
//   PORT           set by Railway
//   DATABASE_URL   the Postgres to keep accounts in. Without it the app still plays, with no accounts.
//   SIGNUP_CODE    optional: only people with this code can sign up
//
// `npm start -- set-password <name> <new password>` resets a forgotten password.
import { resolve } from 'node:path';
import pg from 'pg';
import { createApi, setPassword } from './api';
import { migrate, type Db } from './db';
import { createAppServer } from './http';

function connect(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  // An idle connection dropping is normal; the pool opens another.
  pool.on('error', (error) => console.error('Database connection lost', error.message));
  return { query: async <Row>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as Row[] };
}

const url = process.env.DATABASE_URL;
const db = url ? connect(url) : null;
if (db) await migrate(db);

const [command, name, password] = process.argv.slice(2);
if (command === 'set-password') {
  if (!db || !name || !password) {
    console.error('Usage: npm start -- set-password <name> <new password>, with DATABASE_URL set');
    process.exit(1);
  }
  const found = await setPassword(db, name, password);
  console.log(found ? `Password changed for ${name}. They are signed out everywhere.` : `No account called ${name}.`);
  process.exit(found ? 0 : 1);
}

const port = Number(process.env.PORT ?? 8080);
const api = createApi({ db, signupCode: process.env.SIGNUP_CODE, secureCookies: process.env.INSECURE_COOKIES !== '1' });
createAppServer(api, resolve('dist')).listen(port, () => {
  console.log(`Blueberry Daily on port ${port}, ${db ? 'with accounts' : 'without accounts (no DATABASE_URL)'}`);
});
