# Build plan: live by Sunday, December 6

Terms are defined in [CONTEXT.md](../CONTEXT.md). Decisions are in [docs/adr](adr/).

## Build order

Each step merges through the pipeline once step 1 exists.

1. **Factory skeleton (Mon)**: git repo, private GitHub repo, Vite + TypeScript, Vitest, a GitHub Actions check, auto-merge enabled, Cloudflare Pages connected with PR previews. Deploy a "hello Blueberry" page and add it to your iPhone home screen.
2. **Level format and gate tests (Mon/Tue)**: the data shape for a Level (7 Prompts, each with a Category and an Answer Bank with Rarity tiers) and strict validation tests. These tests are the only merge gate (ADR 0002), so they come before any content.
3. **Rare Answers Game (Tue/Wed)**: Prompt screen, 30-second timer, typo-forgiving matching with retry, scoring (1/2/3/5), results screen.
4. **Daily flow (Wed)**: unlock at her local midnight, Birthday countdown, Birthday Greeting, replay of past Daily Levels, Napping Screen when the buffer is empty. Tested with a fake clock.
5. **Look (Wed/Thu)**: cozy pixel UI (frames, buttons, pixel font, blueberry-purple and tabby palette), the Blueberry Sprite sheet drawn from your photos (idle, happy, sad, sleeping), app icon, Score Reactions, Reward Photos in pixel frames. Silent.
6. **Home-screen install (Thu)**: web app manifest, iPhone icons and full-screen settings, works offline once loaded.
7. **Content (Thu/Fri)**: Level 1 hand-picked with you for her Birthday, then about 30 Levels generated with Claude Code through the pipeline.
8. **Automation (Fri)**: a weekly scheduled Claude Code job on your PC that keeps 14 days of Levels ready, opens a PR, and lets auto-merge ship it.
9. **Dry run (Sat)**: on your iPhone, fake the date through Birthday, day 2 and an empty buffer. Fix anything that looks off. Freeze changes Saturday night.

## What I need from you

- **Photos**: about 30 for Reward Photos, 1 for the Birthday Greeting, and 5 to 8 clear shots of Blueberry (side, front, sitting, lying down) to draw the Sprite from.
- **Birthday Greeting text**: the message you want her to see first.
- **Cloudflare account**: you sign in and connect the GitHub repo (I'll show you where). I can't create accounts for you.
- **Level 1 review**: we pick its 7 Prompts together.

## Open item

The old files in this folder (`server/`, `shared/`, `package.json`, `docs/DECISIONS.md`) are being ignored. Before step 1 we either move them into an `old/` folder or delete them, since the new project needs its own `package.json`.
