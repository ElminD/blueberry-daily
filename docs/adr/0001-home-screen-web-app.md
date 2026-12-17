# Home-screen web app, not a native iPhone app

Blueberry Daily is a static web app that the Recipient adds to her iPhone home screen. A native app would need an Apple developer account, TestFlight or App Store review, and manual reinstalls. A hosted web app ships every merged change to her phone automatically, which is what makes the "factory" possible. It is single-player with no backend or accounts: her progress lives only on her phone.

## Hosting

The app is hosted on GitHub Pages at https://elmind.github.io/blueberry-daily/, deployed by `.github/workflows/pages.yml` on every push to `main`. The repo is public, because GitHub Pages needs a public repo on the free plan. The owner accepted that the Answer Banks and future Levels are readable by anyone (December 1, 2026).

Because the site lives under `/blueberry-daily/`, the build reads its base path from the `BASE_PATH` environment variable (default `/`). The manifest uses relative paths, and the service worker works out its base from its own URL, so the same code also runs at a domain root.

## Considered Options

- **Cloudflare Pages**: the first choice, since it is free with a private repo and gives a preview link for every pull request. Replaced by GitHub Pages so everything lives in GitHub with no second account.
- **DigitalOcean** (already have an account): rejected because the free options need no server to maintain.

## Consequences

- If she clears Safari website data, her progress is gone. That's acceptable for a gift.
- Future Levels ship inside the app and the repo is public, so anyone could read upcoming answers. That's acceptable.
- Pull requests get no preview link. Use `npm run dev` locally instead.

Update, December 2026: the app moved to Railway at https://blueberry-daily-production.up.railway.app/, because accounts need a server. The old address serves `pages/`, which sends people on with the saves their browser kept there (`src/app/moveIn.ts`).
