# Lucen handbook

Start here. This page says what there is, where it lives and which page explains it. Written from the code on 25 December 2026.

**This repo and its wiki are public.** No passwords, keys or customer details go in these files. Accounts, renewals and backend deploys are in the [private backend repo](https://github.com/scott12355/aws-meditation-cdk/blob/main/docs/operations.md).

## Pages

| Page | Open it when you want to |
|---|---|
| [App](app.md) | Run the app, find your way around it, or change something in it |
| [Backend](backend.md) | See how a meditation is made and where data is kept |
| [Website](website.md) | Change lucen.uk, the privacy policy or the terms |
| [Analytics](analytics.md) | Read the usage statistics, or add something to count |
| [Releases](releases.md) | Get a new version into the App Store |
| [Store privacy form](store-privacy-form.md) | Answer Apple's privacy questions |
| [Decisions](decisions.md) | Remember what was chosen and why |

## The parts

| Part | Built with | Runs on |
|---|---|---|
| The app | Expo SDK 58, React Native, TypeScript | The phone. It works offline, except for signing in and making a meditation |
| The backend | AWS CDK, TypeScript | AWS in Ireland, `eu-west-1`. The voice is made in `us-east-1` |
| The website | SvelteKit | Cloudflare Pages |
| Subscriptions | RevenueCat | RevenueCat and the App Store |
| Statistics | Umami | Scott's own server |

## Addresses

| Address | What it is |
|---|---|
| [App Store](https://apps.apple.com/app/id6746693050) | Lucen's listing |
| [lucen.uk](https://lucen.uk) | The website, with the [privacy policy](https://lucen.uk/privacy-policy) and [terms](https://lucen.uk/terms-and-conditions). The app links to both, so they must keep working |
| [lucen-meditation.com](https://lucen-meditation.com) | The same website at another address. See [Website](website.md#two-addresses) |
| [lucen-app-preview.pages.dev](https://lucen-app-preview.pages.dev) | The app in a browser, for testing. It uses the test backend |
| [analytics.scott12355.uk](https://analytics.scott12355.uk) | Umami. Lucen is "Lucen app" |

## Code

| Where | What |
|---|---|
| [scott12355/MeditationApp](https://github.com/scott12355/MeditationApp) (public) | The app and this handbook |
| [scott12355/aws-meditation-cdk](https://github.com/scott12355/aws-meditation-cdk) (private) | The backend |
| [scott12355/Lucen.uk](https://github.com/scott12355/Lucen.uk) (private) | The website |

## Keeping this up to date

- Change the page in the same pull request as the work it describes.
- For a change made outside the repos, such as a setting in App Store Connect, edit the page the same day.
- Search for "To fill in" to find the gaps.
- Edit the pages here, not in the [wiki](https://github.com/scott12355/MeditationApp/wiki). A push to `main` that changes them copies them there and replaces anything typed into the wiki (`.github/workflows/wiki.yml`).
