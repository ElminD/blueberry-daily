// The account API for local work: `npm run dev:server`, next to `npm run dev`. It uses an in-process
// Postgres that starts empty each time, so there is nothing to install and nothing to clean up.
import { PGlite } from '@electric-sql/pglite';
import { createApi } from './api';
import { migrate, type Db } from './db';
import { createAppServer } from './http';

const lite = new PGlite();
const db: Db = { query: async <Row>(sql: string, params?: unknown[]) => (await lite.query<Row>(sql, params)).rows };
await migrate(db);

createAppServer(createApi({ db, signupCode: process.env.SIGNUP_CODE, secureCookies: false }), 'dist').listen(8787, () => {
  console.log('Account API on http://localhost:8787 (in-memory database)');
});
