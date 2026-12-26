# Lucen for iPhone

The React Native version of Lucen. It uses the same AWS backend, the same App Store subscriptions and the same bundle id (`com.lucen.ios`) as the .NET MAUI app beside it, so it ships as an update to that app.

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

1. Set `version` in `app.json` higher than the last one released, run `npm run prebuild:ios` on a Mac and commit `ios/`. Xcode Cloud sets the build number.
2. Merge into `main`. Xcode Cloud builds the app against the live backend and sends it to TestFlight.
3. Try that exact build through TestFlight.
4. Submit it for review in App Store Connect.
5. Tag the commit, so you can find what was released.

### Automatic builds

[Xcode Cloud](https://developer.apple.com/xcode-cloud/) builds the app on Apple's computers after every merge into `main` that changes `mobile/`. It never sends anything to App Store review. The [first 25 hours a month](https://developer.apple.com/xcode-cloud/get-started/) come with the developer membership.

The repo's part is the committed `ios/` project and `ios/ci_scripts/ci_post_clone.sh`, which installs Node, the npm packages and the Pods. It never looks up Swift package versions itself, so commit `ios/Lucen.xcworkspace/xcshareddata/swiftpm/Package.resolved` whenever Xcode changes it. The types and tests run on GitHub, on the pull request and again on `main`. The rest is set up once, on a Mac:

1. In `mobile/`, run `npm ci`, then `npx pod-install`, and open `ios/Lucen.xcworkspace` in Xcode. In the Report navigator, choose Cloud, then Get Started, and pick Lucen.
2. Choose Edit Workflow. Under Start Conditions, keep Branch Changes for `main`, and set Files and Folders to Custom Conditions: Start a Build, Any File, in `mobile`. Delete Pull Request Changes if it's there. Under Actions, keep Archive for iOS with the Lucen scheme, with Distribution Preparation on None for now. Under Environment, use the latest released Xcode. It has to be 27.1 or later, or the app won't fill the screens of iPhone Duo.
3. Save, then Grant Access and connect GitHub to `scott12355/MeditationApp`.
4. Start the first build by hand from a branch that has the script. This one only tests the setup. Commit `ios/Lucen.xcodeproj/xcshareddata/xcodecloud/manifest.json` if Xcode adds it.
5. Edit the workflow. Set the Archive action's Distribution Preparation to TestFlight (Internal Testing Only), and add a TestFlight Internal Testing post-action with your testing group. Change it to TestFlight and App Store before building the version you will submit.

- **Build numbers** start from 1. [Apple allows that](https://developer.apple.com/documentation/xcode/setting-the-next-build-number-for-xcode-cloud-builds) for a new version of an iPhone app, so 3.0.0 needs no change. If a 3.0.0 build was already uploaded another way, set a higher next number in App Store Connect, under Xcode Cloud, Settings, Build Number.
- **If a build fails,** the log is in App Store Connect under Xcode Cloud, Builds.
- **To skip a build,** put `[ci skip]` in the commit message.

To build by hand instead, open `ios/Lucen.xcworkspace`, choose Any iOS Device, then Product, Archive.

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
