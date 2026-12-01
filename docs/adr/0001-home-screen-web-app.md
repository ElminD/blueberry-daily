# Home-screen web app, not a native iPhone app

Blueberry Daily is a static web app hosted on Cloudflare Pages (free pages.dev address, code in a private GitHub repo) that the Recipient adds to her iPhone home screen. A native app would need an Apple developer account, TestFlight or App Store review, and manual reinstalls. A hosted web app ships every merged change to her phone automatically, which is what makes the "factory" possible. It is single-player with no backend or accounts: her progress lives only on her phone.

## Considered Options

- **GitHub Pages**: rejected because it needs a public repo on the free plan, and the Answer Banks would be public.
- **DigitalOcean** (already have an account): rejected because Cloudflare Pages is free and gives a preview link for every pull request.

## Consequences

- If she clears Safari website data, her progress is gone. That's acceptable for a gift.
- Future Levels ship inside the app, so a determined peek at the code could reveal them. That's acceptable.
