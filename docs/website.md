# Website

The website is a SvelteKit site in the private repo [Lucen.uk](https://github.com/scott12355/Lucen.uk), on Cloudflare Pages as the project `lucen-uk`.

| Page | File |
|---|---|
| Home | `src/routes/+page.svelte` |
| [Privacy policy](https://lucen.uk/privacy-policy) | `src/routes/privacy-policy/+page.svelte` |
| [Terms](https://lucen.uk/terms-and-conditions) | `src/routes/terms-and-conditions/+page.svelte` |
| Keynote, a presentation about the project | `src/routes/keynote/+page.svelte` and `static/keynote/` |

## Change it

You need Node 20 or later.

```bash
npm install
npm run dev      # opens it on your Mac
npm run check    # checks the types
npm run build
```

A push to `main` puts it live through Cloudflare. If a bad version goes live, open the project in Cloudflare, then Deployments, and roll back to the last good one. Then fix or revert the change on `main`, or the next push brings it back.

## Privacy policy and terms

- The app links to `https://lucen.uk/privacy-policy` and `https://lucen.uk/terms-and-conditions`. Those addresses are fixed inside each release, so never move or rename the pages.
- When you change either one, update its "effective as of" date near the bottom.
- The policy covers the AI that writes meditations, Claude on Amazon Bedrock, and the usage statistics. The app names Claude too, on its [data page](app.md#permission-for-ai), so keep them saying the same. If the app starts collecting something new, change the policy, the [store privacy form](store-privacy-form.md) and the app together.
- The policy gives `scott@scott12355.uk` as the contact. The sign-up email gives `help@lucen-meditation.com`. Whether that one still reaches Scott: to fill in.

## Two addresses

lucen.uk and lucen-meditation.com both show this site. The code doesn't agree on which is the main one: the site map and the pages' own "main address" tags say lucen-meditation.com, while the app uses lucen.uk. Which one to keep as the main one: to fill in. Whichever it is, lucen.uk has to keep working for the app.

## Out of date

The home page still says the app is no longer available on the App Store. It is back, so the wording needs changing, and the screenshots there are of version 2.
