# Decisions

What was chosen and why, newest first in each section. Add a line when something is decided. If a decision changes, say so here instead of deleting the old one.

These are Scott's choices unless the line says otherwise. "Not recorded" means no reason was written down, and a reason marked * is Claude's inference, so correct it if it's wrong.

## The app

| Date | Decision | Why |
|---|---|---|
| 24 Dec 2026 | Rebuild the app in React Native, with every feature of the .NET one and the same backend | The old app looked dated, and it should feel native |
| 25 Dec 2026 | Layouts for iPad and iPhone Duo, merged into `main` | Not recorded |
| 25 Dec 2026 | Five free meditations, then one a week. Lucen+ is one a day | People can try Lucen before paying * |
| 25 Dec 2026 | Buy Lucen+ straight from Apple instead of through RevenueCat | The same as Glass Class. Nobody had a subscription to move |
| 25 Dec 2026 | On a very low day, a line that leads to free helplines | Someone having a very bad day should be able to find a person to talk to * |
| 25 Dec 2026 | The helplines come from Befrienders Worldwide (Claude's choice) | The first pick, findahelpline.com, doesn't allow use by commercial apps |
| 24 Dec 2026 | Apple only for now, no Android launch | Not recorded |
| 24 Dec 2026 | Release it as an update to the existing App Store app (Claude's assumption, told to Scott) | Subscribers keep Lucen+, and people keep their history |
| 24 Dec 2026 | People sign in once after updating (Claude's choice) | The new app can't read the old app's saved sign-in |
| 24 Dec 2026 | Streaks and totals are worked out on the phone (Claude's choice) | They work offline * |

## Look

| Date | Decision | Why |
|---|---|---|
| 24 Dec 2026 | "Native frame, Lucen inside": Apple's own tabs, sheets and switches around Lucen's own scenes | It keeps Lucen's character and still feels like an iPhone app |
| 24 Dec 2026 | The "Sun and horizon" design, where the sun follows the mood, the breath and the meditation | Not recorded |
| 24 Dec 2026 | The "Sunrise" app icon: the figure on the hill in front of a full sun | Not recorded |

## Building and hosting

| Date | Decision | Why |
|---|---|---|
| 25 Dec 2026 | This handbook lives in `docs/` in the app repo and is copied to the wiki, as Glass Class does. Accounts and backend deploys are in the backend repo (Claude's choice) | This repo is public, and the backend's isn't |
| 24 Dec 2026 | Build the iPhone app with Xcode Cloud | The same as Glass Class |
| 24 Dec 2026 | The app has `main` and short-lived branches only. The backend keeps `dev` and `main` | `dev` is what updates the test backend |
| 24 Dec 2026 | Try the app in a browser, on Cloudflare Pages with the test backend | A quick way to look at a change without a phone * |

## Privacy

| Date | Decision | Why |
|---|---|---|
| 24 Dec 2026 | Count usage with Scott's own Umami, in the app and not on the website | Scott already runs it * |
| 24 Dec 2026 | On by default, with a switch in Settings, and nothing on the phone that identifies it (Claude's choices, told to Scott before merging) | Counts stay useful without saying who anyone is * |
| 25 Dec 2026 | Keep Umami's country and city breakdown, and declare it to Apple | Not recorded |
| 24 Dec 2026 | Take the location section out of the privacy policy | The app doesn't collect the phone's location |
