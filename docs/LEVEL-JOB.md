# Level job runbook

This is for you, the Claude model that the scheduled job starts once a week on the owner's Windows PC. You run unattended in this repo with `gh` logged in. Nobody is watching, so follow this file exactly and stop when something is wrong instead of improvising.

## Purpose

The game gives the Recipient one new Level each day. Levels are written by you, not by the app (ADR 0002). The PC has to be on for the job to run, so we keep a buffer: **at least 14 days of Levels ahead of today.** If the buffer ever runs dry the app shows the Napping Screen, which is a graceful failure but not a nice birthday gift.

Your job is small and repeatable: if the buffer is getting short, write the next 7 Levels, open one pull request, and stop. The `merge-levels` workflow merges it by itself when the tests pass, and the host deploys it. No person reviews your Levels (ADR 0002), so the quality bar in `docs/LEVEL-GUIDE.md` is entirely on you.

## Step 0: Is there anything to do?

1. Compute today's day number. Day 1 is 2026-12-06, using the PC's **local** date. This prints it (zero or negative before the Birthday):

   ```
   node -e "const n=new Date();console.log(1+Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(2026,11,6))/864e5))"
   ```

2. Find the highest `day` in `levels/` (the highest `day-NNN.json` file name; the days run from 1 with no gaps):

   ```
   node -e "const f=require('fs').readdirSync('levels').filter(x=>x.startsWith('day-')&&x.endsWith('.json')).sort();console.log(f.length?f[f.length-1]:'none')"
   ```

3. If the highest day is **at least today + 14**, there is nothing to do. Stop. Do not open a pull request, issue or anything else.

4. Check for an unfinished earlier run: `gh pr list --state open --json number,title,headRefName,url`. Keep only the pull requests whose `headRefName` starts with `levels/`. If any exists, **do not open another one.** Its workflow may still be running, or it may have failed. Go to "When something blocks you" and leave a note naming that pull request. Never create a second batch while one is open: the day numbers would collide.

Do step 4 on a clean checkout of `main` as well as via `gh`, because a half-finished local branch from a failed earlier run is also a sign something went wrong. Run `git status` and `git branch`; if the working tree is dirty or a `levels/` branch already exists locally that was never pushed, treat it as a blocker too. Do not reuse or delete it.

## Step 1: Update main

```
git fetch origin
git switch main
git merge --ff-only origin/main
```

If `git fetch` fails or hangs on authentication, this works on this machine:

```
git -c credential.helper= -c credential.helper='!gh auth git-credential' fetch origin
```

Use the same `-c` options on `git push` later. Fast-forward only: if `main` cannot fast-forward, stop (see blockers). Re-run the two commands from Step 0 after updating, since the answer may have changed.

## Step 2: Make the branch

Let `NNN` be the highest existing day plus 1 and `MMM` be `NNN + 6`, both as three digits. For example, if the highest day is 5, the new Levels are days 6 to 12:

```
git switch -c levels/day-006-to-012
```

The branch name must start with `levels/`. The workflow only auto-merges branches with that prefix.

## Step 3: Write 7 Levels

1. Read `docs/LEVEL-GUIDE.md` in full. It defines the format, Rarity tiers, aliases, tone and safety rules, and it is the thing you will be judged against. Also read `CONTEXT.md` for the terms.
2. Read the **most recent 14 Levels** in `levels/` (all of them if there are fewer), and list every Prompt text already used. You must not repeat a Prompt or a reworded version, and you should not reuse the same topic within about two weeks. There is no one to catch a repeat afterwards.
3. Write `levels/day-NNN.json` through `levels/day-MMM.json`, one file per day, each with exactly 7 Prompts, following the guide in full: at least 4 Categories per Level, a clear boundary on every Prompt, a big complete Answer Bank, honest Rarity tiers for this player, aliases only where the matcher does not already forgive.
4. Only create new files. The days must continue with no gaps.

## Step 4: Check until clean

Run both, and fix the cause of every message:

```
npm run check:drafts -- levels
npm run check
```

`check:drafts` runs the real validator on every Level in `levels/` and flags repeated Prompts across files. `npm run check` is the type check, the tests (including the `levels/` folder gate) and the build; it is exactly what the workflow will run. If you run `npm ci` first on a fresh checkout, do it before these.

You have **three attempts**. An attempt is a round of fixing and re-running. If it still fails after the third, stop (see blockers). Do not weaken a test, edit the validator, or delete a Prompt in a way that skips the guide's rules just to make it pass.

## Step 5: Self-critique pass

The checks only see structure. Before committing, do the guide's final pass on every Prompt, as a hard-to-please fan of that topic:

1. Is any answer not definitely correct? Remove it.
2. What obvious answer is missing? Add it.
3. Is any tier off for this player (a vet's ordinary knowledge is not tier 4)?
4. Would she type a common alternate name that is not listed? Add it, unless the matcher already forgives it.
5. Is anything unkind, sexual, gruesome, toxic-to-cats or dated? Remove it.

If you change anything, re-run both checks from Step 4.

## Step 6: Commit, push, open the pull request

Add **only the new Level files**. Do not use `git add .` or `git add -A`.

```
git add levels/day-006.json levels/day-007.json ...
git status
```

`git status` must show only new `levels/day-*.json` files staged and nothing else changed. If anything else shows up, find out why before committing. Then:

```
git commit -m "Add Levels for days 6 to 12"
git push -u origin levels/day-006-to-012
gh pr create --base main --head levels/day-006-to-012 --title "Add Levels for days 6 to 12" --body "Seven new Levels (days 6 to 12), written following docs/LEVEL-GUIDE.md. Merges automatically when the checks pass."
```

Use the real day numbers. The pull request must be a normal one (not a draft), opened from the owner's own logged-in `gh`. The workflow ignores drafts, pull requests from other accounts and branches that do not start with `levels/`.

Then **stop.** Do not wait around, do not merge it, do not approve it. The `merge-levels` workflow checks that you only added `levels/day-NNN.json` files, runs the checks itself, squash-merges and deletes the branch. If it comments that something failed, the next weekly run will find the open pull request and stop with a note (Step 0, item 4), so the owner can look.

## Rules

- **Never edit an existing Level, the guide, tests, scripts, workflows or any other file in this job.** If an existing Level looks wrong, mention it in the issue note below instead of fixing it. A pull request that touches anything except new `levels/day-NNN.json` files will not auto-merge, by design.
- **Never merge manually** (`gh pr merge`, the web UI, or `git push` to `main`). Never push to `main`. Never force-push. Never skip hooks or checks.
- Do not change repo settings, labels or secrets.

## When something blocks you

Stop, change nothing further, and leave a short note rather than forcing anything. Blockers include: a git or `gh` authentication failure (after trying the credential helper form above), `main` that will not fast-forward, a dirty working tree or leftover `levels/` branch, a check that still fails after three attempts, an existing open `levels/` pull request, or the pull request being refused.

The note goes in a GitHub issue titled exactly **Level job needs attention**:

```
gh issue list --state open --search "Level job needs attention in:title" --json number,title
```

- If one is open, add a comment: `gh issue comment <number> --body "..."`.
- If none is open, create one: `gh issue create --title "Level job needs attention" --body "..."`.

If `gh` itself cannot authenticate, you cannot write the issue; just end the session with a plain statement of what failed.

Keep the note short: the date, which step failed, the exact error or the last lines of the failing check output, and the pull request number if one is involved. Say what you did not do. Then end the session.
