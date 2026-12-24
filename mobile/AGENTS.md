# Lucen for iPhone (Expo, React Native)

- Expo SDK 58. APIs change between releases, so check the docs for this version before using one.
- `ios/` is generated from `app.json` and `plugins/`, and committed because Xcode Cloud builds from it. Never edit it by hand. After changing `app.json`, a plugin, the icon, the splash image or a native package, run `npm run prebuild:ios` on a Mac and commit `ios/`. Never run plain `npx expo prebuild`: it deletes and recreates the folder, including `ios/ci_scripts`.
- Xcode Cloud runs `ios/ci_scripts/ci_post_clone.sh`. Keep its name, place and executable bit. It runs `npm ci`, so `package-lock.json` has to match `package.json`.
- Install packages with `npx expo install <package>` so versions match the SDK.
- `react-native-purchases` stays on version 11. Version 12 needs Swift Package Manager, which Expo SDK 58 only previews.
- Before finishing, run `npm run check`.
- Screens are in `src/app/`. Logic that can be tested without a phone is in `src/lib`, `src/api`, `src/db` and `src/state`, with tests beside it.
- `*.web.ts(x)` files only serve the browser preview.
- Screens lay themselves out with `useLayout()` (`src/ui/useLayout.ts`), from the space they have right now and never from the device's name. iPhone Duo changes size as it opens, so a screen must keep its state when `wide` flips: keep text fields and running sessions in the same place in the tree.
