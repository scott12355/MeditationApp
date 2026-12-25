# App previews

The videos at the top of Lucen's App Store page. The videos themselves are too big for git, so this folder has what it takes to make them.

| Video | Size | App Store Connect |
| --- | --- | --- |
| iPhone | 886 x 1920 | Previews and Screenshots > iPhone, large display (smaller iPhones use it too) |
| iPhone Duo | 1920 x 886 | Previews and Screenshots > iPhone Duo |
| iPad | 1600 x 1200 | Previews and Screenshots > iPad 13" display |

[Apple's rules](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications/): 15 to 30 seconds, at most 30 frames a second and 500 MB, H.264 at 10 to 12 Mbps, stereo AAC. [Only the app itself](https://developer.apple.com/app-store/app-previews/) may be shown, features that need a subscription have to say so, and prices and dates that will age stay out.

## Film the takes

Film the real app on a simulator, not the browser build. Use a throwaway checkout.

1. `node app-store/previews/shift-date.mjs`, so the app shows a date with no season to it.
2. Build the app for the simulator as `.github/workflows/mobile.yml` does, with the same two `EXPO_PUBLIC_` settings.
3. `node --import ./e2e/shift.mjs e2e/server.mjs` in `mobile/`. Restart it before each device, so there is no meditation yet today.
4. On an iPhone Pro Max, an iPhone Duo held open, and a 13" iPad on its side: sign in as `alex@example.com` with `Abcdef1!`, start the pretend trial from Settings > See plans, and answer any question iOS asks.
5. `xcrun simctl status_bar <device> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`
6. Film three takes with `xcrun simctl io <device> recordVideo --codec h264`, named `iphone-today.mov` and so on:

| Take | What happens |
| --- | --- |
| `today` | On Today with nothing chosen, wait 2 s. Tap Low, Great, then Good, 2 s apart. Tap the note and type "A walk at lunch helped. Ready to switch off." Wait 1 s. Tap Create my meditation. Leave it until it is ready (about 30 s) and 5 s more. Tap Play, wait 5 s, tap forward 15 seconds twice, 2 s apart, wait 3 s. |
| `breathe` | On Breathe, wait 2 s. Tap Box Breathing, wait 2 s, tap Relaxing Breath, wait 2 s. Tap Start Relaxing Breath, wait 2 s, tap Start, leave it for 24 s. |
| `history` | On History, wait 2 s. Tap four days with different moods, 2 s apart, ending on a sunny one. |
