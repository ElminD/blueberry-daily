# Blueberry Daily

A small daily trivia game themed around a cat called Blueberry. It is a web app, built to be added to a phone home screen. A small server adds optional accounts and leaderboards; without it the app plays the same.

## Run it

```
npm install
npm run dev
npm run check
```

`npm run dev` starts the local dev server. `npm run check` runs the type check, the tests and a production build, which is also what CI runs.

## Docs

- `CONTEXT.md` defines the vocabulary used in the code and docs.
- `docs/ACCOUNTS.md` covers accounts, leaderboards and the Railway setup.
- `docs/adr/` holds the architecture decision records.
- `docs/PLAN.md` describes the build plan.

## UI pass

`scripts/ui/layout-audit.js` checks the screen that is showing for layout problems: sideways scrolling, things off the edge, clipped text, overlapping content, small tap targets, tiny text and buttons below the fold on play screens. Paste the whole file into the browser console (or the browser pane's JavaScript tool) at a phone size; it returns a list of issues with where each one is. The `blueberry-ui-pass` agent runs it on every screen at three iPhone sizes and fixes what it finds.
