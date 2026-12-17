# Accounts and leaderboards

Anyone can play every Game without an account. An account is needed to share a score and to see the leaderboard, and it carries finished Levels from one device to another.

## Setting it up on Railway

The app is one Node service that serves both the built site and the API. `railway.json` holds the build command, the start command and the health check.

1. In the Railway project, add a database: **Create**, **Database**, **PostgreSQL**.
2. On the Blueberry Daily service, open **Variables** and add `DATABASE_URL` with the value `${{Postgres.DATABASE_URL}}`.
3. Optional: add `SIGNUP_CODE`. Only people who type that code can sign up.
4. Deploy. The log should say `Blueberry Daily on port ..., with accounts`.

The tables are created on start. Without `DATABASE_URL` the app still runs, and shows no sign of accounts. The GitHub Pages copy has no server, so it always behaves that way.

## Forgotten passwords

Accounts have no email address, so there is no reset link. The owner sets a new password, which also signs that person out everywhere:

```
npm run build
npm start -- set-password <name> <new password>
```

Run it with `DATABASE_URL` set to the database's public URL.

## Points and streaks

- Every Game is worth up to 100 points a day, 500 in all. Rare Answers, Where's Blueberry? and The Blueberry Show pay the share of the top score. Blueberry's Word pays 100 for one guess, 12 less for each more, and 10 less for the hint. Sudoku pays 100 for a fast solve, down to 40 for a slow one. The rules are in `src/account/scoring.ts`.
- Only a Level finished on its own day counts, for points and for streaks. Earlier days can still be played and are still saved.
- The streak on the home screen counts any day with a finished Level, even one caught up on later, so it can be longer than the one on the leaderboard.
- The first result saved for a Level stands.

The server works out the points, but it takes the device's word for the result itself. Someone who knows how could send a made-up score. That is fine among friends; it is not a fair contest among strangers.

## What is stored

For each account: the name, a scrypt hash of the password, and the finished Levels. Sessions are kept as hashes of random tokens and last 180 days. Deleting an account from the account screen deletes all of it. Levels in progress never leave the device.

## Working on it

`npm run dev:server` runs the API on port 8787 with an in-process Postgres that starts empty, and `npm run dev` sends `/api` to it. The tests in `server/` run the same SQL against the same kind of database.
