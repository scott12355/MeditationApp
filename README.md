# Lucen

A daily meditation app for iPhone and iPad. You check in with your mood and a few lines about your day, and Lucen makes a meditation from them. It also has guided breathing exercises and a diary to look back on.

| Folder | What's there |
|---|---|
| [`mobile/`](mobile/README.md) | The current app, version 3, in Expo and React Native |
| `MeditationApp/`, `MeditationApp.Tests/` | The version 2 app, in .NET MAUI. Kept for reference |
| [`docs/`](docs/README.md) | The handbook |

## Run it

Use Node 24 (see `mobile/.node-version`).

```bash
cd mobile
npm install
npm run web        # in a browser, with a pretend App Store
npm run ios        # native build, needs a Mac with Xcode
npm run check      # types and tests
```

The [handbook](docs/README.md) covers the app, backend, website, statistics and releases. `mobile/AGENTS.md` has the rules for changing the code.
