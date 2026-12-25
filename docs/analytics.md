# Analytics

Lucen counts screens and a few events in Umami, on Scott's own server at [analytics.scott12355.uk](https://analytics.scott12355.uk), under "Lucen app". It is for the app only. The website has none.

It is on unless someone turns off "Share anonymous usage" in Settings.

## What sends

Only release builds on the live backend, on an iPhone or iPad. Development builds, test builds, the browser preview and the automated tour send nothing. A TestFlight build uses the live backend, so testers are counted too.

A count that can't be sent is dropped, not kept for later. Someone offline isn't counted.

## Events

The full list is `Events` in `mobile/src/api/umami.ts`.

| Event | When | Detail |
|---|---|---|
| `sign_up` | Someone enters the code from the sign-up email | |
| `sign_in` | Someone signs in | |
| `account_deleted` | Someone deletes their account | |
| `meditation_requested` | A meditation is asked for | |
| `meditation_played` | A meditation is started | |
| `meditation_finished` | A meditation plays to its end | |
| `breathing_started`, `breathing_finished` | A breathing exercise starts or ends | `technique` |
| `subscribed` | A plan is bought in the app | `plan` (year, month or other) and `trial` |
| Screen views | A screen opens, or the app comes back after 30 minutes | The kind of screen, never which one |

Each also carries the app version as its tag, the language, the screen size and the iOS version. The app always calls itself an iPhone, so tell iPads apart by screen size.

## Privacy

- **Never add** moods, notes, names, emails or account IDs. The privacy policy promises this.
- Nothing on the phone identifies it between launches. Umami tells visitors apart by itself and works out an approximate place from the internet address, so its visitor counts are estimates.
- Before counting something new, check the [privacy policy](website.md#privacy-policy-and-terms) and the [store privacy form](store-privacy-form.md).

## Still to check

- [ ] Counts arriving from an installed release build. This hasn't been seen yet.
- [ ] One event tagged `setup-test`, and a `/setup-test` page view, are from setting it up. Ignore them.
