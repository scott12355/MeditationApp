# App

Lucen 3 is in `mobile/`: Expo SDK 58, React Native and TypeScript, for iPhone, iPhone Duo and iPad. It replaces the .NET MAUI app in `MeditationApp/`, which was version 2.3. Both have the bundle ID `com.lucen.ios`, so version 3 installs as an update.

This page covers what the app does and the everyday jobs. [mobile/README.md](../mobile/README.md) has the commands and folders, and [mobile/AGENTS.md](../mobile/AGENTS.md) has the rules for changing the code.

## What is in it

| Screen | What it does |
|---|---|
| Welcome | Three pages for someone new, ending with the daily reminder |
| Sign in, sign up, verify, reset | Accounts with an email address and password. Signing up sends a code by email |
| Today | The check-in: a mood from 1 (Very low) to 5 (Great) and a note. Then the day's meditation is made and played |
| Player | Plays a meditation, also from the lock screen, with 15-second skips |
| Breathe | Five breathing exercises, with background sounds |
| Your practice | A night sky with a sun for each day practised, then streaks, totals and milestones for breathing |
| History | A calendar of moods, notes and meditations. An empty today has a Check in button |
| Settings | Lucen+, profile, daily reminder, "Share anonymous usage", log out |
| Profile and account | Name, email, plan, and deleting the account |

### On iPhone Duo and iPad

Each screen has two parts, a scene and the words or controls. When the space is wider than tall, with at least 640 points to use, they sit side by side, split down the middle so that iPhone Duo folds between them. Otherwise they stack, in a column up to 520 points wide.

- **Lay out from the space, never the device's name.** `useLayout()` gives the sizes, and the rule is in `src/ui/arrange.ts`, with tests. The space changes while a screen is open, when a Duo is folded or an iPad window is resized.
- **Lucen+** opens full screen on iPhone Duo and iPad, and as a sheet on iPhone.
- iPhone Duo needs a build made with Xcode 27.1 or later, or the app won't fill its screens.

This has been checked on simulators, not yet on a real iPad or Duo.

### Movement

The sun breathes. That is the one idea behind the app's animation, so new movement should follow it or answer something the person did.

- **Today**: picking a mood moves the sun, the sky and the figure's mouth together, and the phone ticks. While a meditation is made, the sun rises for 4 seconds and sinks for 6, small lights are drawn into it on the in breath, and the figure breathes along. When the recording arrives, the last lights rush in, the sun gives off two rings of light and the phone taps.
- **Breathing session**: the sun follows the exercise, stars come out as it sets, and the land catches its light. The end is one last sunrise.
- **Breathe**: the sun crosses the hill in time with the chosen exercise. Choosing another reshapes the hill.
- **Player**: the sun rises when it opens, glides on a skip, and sets when the recording ends. **History**: the sky changes to the day's colour. **Your practice**: the week's suns come up once.
- **The figure** breathes by lengthening its chest. It is drawn in three bands that only move, so nothing is redrawn sixty times a second. The sun's glow follows half a second behind it.
- With Reduce Motion on, all of this stays still. The sums are in `src/ui/motion.ts` and `src/ui/breathHill.ts`, with tests, and the clock is in `src/ui/useClock.ts`. It rests while another tab is showing.

## Free and Lucen+

| | Free | Lucen+ |
|---|---|---|
| Check-ins and history | Yes | Yes |
| Making a meditation | Five to start with, then one a week. At most one a day | One a day |
| 4-7-8 Technique, Box Breathing | Yes | Yes |
| Equal Breathing, Relaxing Breath, Energizing Breath | No | Yes |
| Ambient sound | Yes | Yes |
| Nature, rain and ocean sounds | No | Yes |

The rules are in `src/lib/allowance.ts`, `src/lib/today.ts`, `src/lib/breathing.ts` and `src/lib/sounds.ts`.

**Free meditations.** The backend counts them and has the last word. The app shows what it was last told under "Create my meditation", and keeps that for when there is no connection. The next free one comes seven days after the last. When there isn't one to use, the button becomes "See Lucen+". A meditation that fails isn't counted.

**Lucen+.** The app buys straight from Apple with [expo-iap](https://github.com/hyodotdev/openiap), as Glass Class does (`src/platform/purchases.ts`). Prices and trials come from the App Store, so changing one needs no new version. The two plans' product IDs are `products` in `src/config.ts`, so a new plan does. Any current subscription in the app counts as Lucen+. It belongs to the Apple Account on the phone, whoever is signed in to Lucen.

With each request for a meditation the app sends Apple's signed record of the subscription, and the backend checks it. Automated tests and the browser preview use a pretend App Store.

## On a very low day

Picking "Very low" shows a line under the moods: "If today feels like too much, you can talk to someone." It opens [Befrienders Worldwide](https://befrienders.org/find-support-now/), a charity that lists free helplines by country. Everyone sees it, it holds nothing up, and tapping it isn't counted in the statistics. The address is `supportUrl` in `src/config.ts`.

## Permission for AI

Apple's [guideline 5.1.2(i)](https://developer.apple.com/app-store/review/guidelines/) wants a clear yes before personal data goes to another company's AI. So signing up has a tick box, empty to start with: "I accept how my data is used, including by AI." It links to a page in the app, `src/app/data-use.tsx`, which Settings links to as well. Nobody can make an account without ticking it.

**Today** shows the same box above "Create my meditation" to anyone who hasn't answered, such as someone who joined on version 2. Nothing is sent to the AI until it is ticked.

The [terms and privacy policy](website.md#privacy-policy-and-terms) have the detail.

- The answer is saved in the account, so a new phone doesn't ask again. Each phone keeps a copy, which counts at once and is sent when there is a connection (`src/db/agreement.ts`). "Meditations written by AI" in Settings changes it on every phone, the next time each one syncs.
- The AI named on the page and in Settings is `writer` in `mobile/src/config.ts`. It is fixed inside each release, while the backend decides who really writes. It says Claude, which the live backend must be using when 3.0.0 comes out. **If the backend changes writer, release an app that names the new one first or together.** Changing its `id` makes the app ask everyone again.
- The app asks, but the backend doesn't check the answer. Version 2 never asks.

## Inside the app

Each folder in `mobile/src` has one job. An arrow means "uses".

```mermaid
flowchart TB
  accTitle: Inside the app
  accDescr: Screens use shared drawing pieces and state. State uses the backend client, the phone's database and the parts that touch iOS.
  screens["<b>app</b><br/>Screens and navigation"]
  ui["<b>ui</b><br/>Shared pieces, colours, artwork"]
  state["<b>state</b><br/>Who is signed in, their data,<br/>audio, today's meditation"]
  api["<b>api</b><br/>Sign-in, backend, statistics"]
  db["<b>db</b><br/>Phone database, syncing,<br/>import from version 2"]
  platform["<b>platform</b><br/>Keychain, files, reminders,<br/>buying Lucen+"]
  screens --> ui
  screens --> state
  ui --> state
  state --> api
  state --> db
  state --> platform
  db --> api
```

`lib` isn't drawn because every folder uses it. It holds the rules for dates, breathing, streaks and free meditations, which is where most tests are.

## Run it

You need Node 24 (the version in `mobile/.node-version`).

```bash
cd mobile
npm install
npm run web                       # in a browser
npx expo run:ios                  # iPhone simulator, needs a Mac with Xcode
npx expo run:ios --device         # an iPhone connected to the Mac
```

- **Which backend:** development builds use the test backend and release builds use the live one. Set `EXPO_PUBLIC_LUCEN_STAGE` to `test` or `live` to choose. They have separate accounts, so a live account can't sign in to test.
- **In a browser** the App Store is pretend: choosing a plan switches Lucen+ on, with nothing charged.
- **Don't delete the app from a phone that had version 2** until someone has signed in to version 3 on it. Check-ins and breathing sessions the old app never uploaded exist only on that phone.

Before pushing, run `npm run check`. It checks the types and runs the tests.

## Branches

| Branch | What a push does |
|---|---|
| `main` | Runs the checks on GitHub, updates the browser preview, copies this handbook to the wiki, and is set to start an iPhone build in [Xcode Cloud](releases.md#automatic-builds) |
| Any other branch | Nothing until it has a pull request, which runs the same checks |

Work goes on its own short branch, then into `main` by pull request. There is no `develop` or `dev` branch for the app.

GitHub's checks are in `.github/workflows/mobile.yml`. One job runs the types and tests. The other builds the app, checks that `mobile/ios` matches `app.json`, then walks through the app on a simulator with a pretend backend (`mobile/e2e/server.mjs`). Its screenshots are attached to the run.

## How data moves

```mermaid
sequenceDiagram
  accTitle: How data moves between the phone and the account
  accDescr: A check-in is saved on the phone first, sent when there is a connection, and only then does the app fetch what the account holds.
  actor person as Person
  participant app as App
  participant db as Phone database
  participant backend as Backend
  person->>app: Checks in, or breathes
  app->>db: Save, marked as not sent
  Note over app,backend: Without a connection it waits here
  app->>backend: Send what hasn't been sent
  backend-->>app: Saved
  app->>db: Mark as sent
  app->>backend: Then fetch everything
  backend-->>app: Check-ins, breathing, meditations
  app->>db: Update, keeping anything not sent yet
```


- **The phone first.** Check-ins and breathing sessions are saved in `lucen.db` on the phone, then sent. Without a connection they wait, and go when there is one.
- **Sending before fetching.** An older copy from the server can't replace something newer on the phone.
- **One check-in a day**, by the phone's own calendar. Saving again replaces that day's note and mood.
- **Meditations** are downloaded and kept, so they play offline. A new one is asked about every 3 seconds until it is ready.
- **Sign-in** is kept in the iPhone's keychain. Losing the connection never signs anyone out.
- **Deleting an account** asks the backend to delete everything, then clears that person's data from the phone. It doesn't cancel a subscription, and the screen says so.

## Moving from version 2

At the first sign-in, `src/db/legacy.ts` copies over what the old app hadn't uploaded and leaves its files alone. People sign in once after updating. The daily reminder carries over if it was on.

## Common changes

| To change | Edit | Remember |
|---|---|---|
| Colours or moods | `src/ui/theme.ts` | The backend only accepts moods 1 to 5 |
| A breathing exercise | `src/lib/breathing.ts` | Keep the ID and name of an existing one. Saved sessions use both |
| Background sounds | `src/lib/sounds.ts` and `assets/audio/` | |
| The AI named on the data page | `writer` in `src/config.ts` | See [Permission for AI](#permission-for-ai) |
| Reminder wording | `src/platform/notifications.ts` | Keep the two identifiers, so a new reminder replaces the old app's |
| The backend's address | `src/config.ts` | It is fixed inside each release, so the old address must keep working |
| Name, icon, splash screen, plugins or a native package | `app.json`, `assets/`, `plugins/` | On a Mac, run `npm run prebuild:ios` and commit `mobile/ios` in the same pull request. GitHub's check fails otherwise |

Never edit `mobile/ios` by hand, and never run plain `npx expo prebuild`, which deletes the script Xcode Cloud needs.

## The version 2 app

`MeditationApp/` and `MeditationApp.Tests/` are the old .NET app. Nothing builds or releases them now. They are useful for seeing how something used to work. The `.md` files inside describe that app only.
