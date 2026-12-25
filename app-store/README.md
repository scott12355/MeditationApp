# App Store artwork

Images for Lucen's product page. Nothing here is part of the app.

| File | Where it goes in App Store Connect |
| --- | --- |
| `lucen-header-3840x1646.png` | Product Page Information > Header and Search Results > Header |
| `lucen-search-results-3840x2560.png` | Product Page Information > Header and Search Results > Search Results |
| `screenshots/iphone-6.3/` (1206 x 2622) | Previews and Screenshots > iPhone, medium display |
| `screenshots/iphone-6.9/` (1320 x 2868) | Previews and Screenshots > iPhone, large display |
| `screenshots/ipad-13/` (2752 x 2064) | Previews and Screenshots > iPad 13" display |
| `screenshots/iphone-duo-open/` (2853 x 2007) | Previews and Screenshots > iPhone Duo |
| `screenshots/iphone-duo-closed/` (1398 x 2034) | Previews and Screenshots > iPhone Duo, after the open ones |

The screenshots are numbered in the order they should appear. Sizes and safe areas come from [Apple's creative assets specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/) and [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).

## Redraw them

```sh
npm install
npx playwright install chromium
npm run draw
```

`draw.mjs` takes the figure from `mobile/src/ui/artwork.ts`. The colours and the player are copied from `mobile/src/ui/theme.ts` and `mobile/src/app/player.tsx`, so update them here if those change.

### Refresh the screens

`captures/` holds the app's screens, with made-up data.

- **iPhone:** real ones, from the simulator tour in `.github/workflows/mobile.yml`. Download that run's `screenshots` and copy 04-today, 05-breathe, 06-breathing, 07b-practice and 08-history into `captures/iphone/`. The status bar is redrawn on top.
- **iPad and iPhone Duo:** from the browser build, at the size and safe areas of each device. The tab bar is left out, because the browser's isn't Apple's. To take them again:

```sh
cd ../mobile && npm ci
EXPO_PUBLIC_LUCEN_STAGE=test EXPO_PUBLIC_LUCEN_MOCK_URL=http://localhost:9099 npm run build:web
cd ../app-store && node capture.mjs
```
