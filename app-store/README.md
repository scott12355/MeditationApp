# App Store artwork

Images for Lucen's product page. Nothing here is part of the app.

| File | Where it goes in App Store Connect |
| --- | --- |
| `lucen-header-3840x1646.png` | Product Page Information > Header and Search Results > Header |
| `lucen-search-results-3840x2560.png` | Product Page Information > Header and Search Results > Search Results |

Sizes and safe areas come from [Apple's creative assets specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/).

## Redraw them

```sh
npm install
npx playwright install chromium
npm run draw
```

`draw.mjs` takes the figure from `mobile/src/ui/artwork.ts`. The colours and the player are copied from `mobile/src/ui/theme.ts` and `mobile/src/app/player.tsx`, so update them here if those change.
