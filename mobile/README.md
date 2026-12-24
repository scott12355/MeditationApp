# Lucen for iPhone

The React Native version of Lucen. It uses the same AWS backend, the same RevenueCat products and the same bundle id (`com.lucen.ios`) as the .NET MAUI app beside it, so it ships as an update to that app.

## Run it

```sh
npm install
npx expo run:ios        # simulator, or add --device for a plugged-in iPhone. Needs a Mac with Xcode
npm run web             # quick look in a browser, with a pretend App Store
npm run build:web       # the same as a site in dist/, for Cloudflare Pages
npm run check           # types and tests
```

Development builds use the **test** backend and release builds use the **live** one. Set `EXPO_PUBLIC_LUCEN_STAGE=test` or `live` when building to choose (`src/config.ts`).

## Release it

```sh
npx eas-cli@latest init             # once, links the project to an Expo account
npx eas-cli@latest build -p ios     # builds and signs in the cloud
npx eas-cli@latest submit -p ios    # sends it to App Store Connect
```

Or open `ios/Lucen.xcworkspace` after `npx expo prebuild -p ios` and archive from Xcode. Check that `version` in `app.json` is higher than the last one in App Store Connect.

## How it fits together

| Folder | What's there |
| --- | --- |
| `src/app` | Screens and navigation |
| `src/ui` | Shared pieces, colours and artwork |
| `src/state` | Who is signed in, their data, audio and today's meditation |
| `src/api` | Cognito sign-in and the AppSync client |
| `src/db` | On-phone database, syncing, and the import from the old app |
| `src/platform` | Anything that touches iOS: keychain, files, notifications, purchases |
| `src/lib` | Dates, breathing, statistics and rules, with no dependencies |

Check-ins and breathing sessions are written to the phone first and sent when there's a connection. Sending always comes before fetching, so an older copy from the server can't replace something newer on the phone.

## Moving over from the old app

The first time someone signs in, `src/db/legacy.ts` reads the old app's databases and brings over check-ins and breathing sessions that were never uploaded. The old files are left alone. People sign in once after updating, because the old app's saved sign-in can't be read from here.

## Usage counts

Release builds on the live backend count screens and a few events in Umami, under "Lucen app" (`src/api/umami.ts`, address and website ID in `src/config.ts`). Test builds, the browser preview and the automated tour send nothing. People can turn it off in Settings.

The `Events` type lists everything that can be sent. Moods, notes, names, emails and account ids must never be added to it, and screen names come from file names so that nothing typed or looked up can slip in. If you add a kind of data, check the App Store privacy answers and the privacy policy too.

## Automated tour

`.github/workflows/mobile.yml` builds the app and walks through it on a simulator with the flows in `.maestro/`, against the stand-in backend in `e2e/server.mjs`. The screenshots are attached to each run.
