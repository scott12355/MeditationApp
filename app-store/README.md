# App Store artwork

Images for Lucen's product page. Nothing here is part of the app.

| File | Where it goes in App Store Connect |
| --- | --- |
| `lucen-header-3840x1646.png` | Product Page Information > Header and Search Results > Header |
| `lucen-search-results-3840x2560.png` | Product Page Information > Header and Search Results > Search Results |
| `screenshots/iphone-6.3/` (1206 x 2622) | Previews and Screenshots > iPhone 6.3" display |
| `screenshots/iphone-6.9/` (1320 x 2868) | Previews and Screenshots > iPhone 6.9" display |

The screenshots are numbered in the order they should appear. Sizes and safe areas come from [Apple's creative assets specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/) and [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).

## Redraw them

```sh
npm install
npx playwright install chromium
npm run draw
```

`draw.mjs` takes the figure from `mobile/src/ui/artwork.ts`. The colours and the player are copied from `mobile/src/ui/theme.ts` and `mobile/src/app/player.tsx`, so update them here if those change.

`captures/` holds the real screens, taken by the simulator tour in `.github/workflows/mobile.yml` with made-up data. To refresh them, download that run's `screenshots` and copy over 04-today, 05-breathe, 06-breathing, 07b-practice and 08-history. The status bar is redrawn on top.
