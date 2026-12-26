# Releases

Version 2.3 is in the App Store. Version 3.0.0, the React Native app, is ready to go through TestFlight. This page is the order to do things in. It isn't legal advice.

[mobile/README.md](../mobile/README.md#release-it) has the steps for making a build and setting up Xcode Cloud.

## Before 3.0.0

Test on a real iPhone, through TestFlight:

- [ ] Update over version 2.3 and sign in. Check-ins and breathing sessions the old app hadn't uploaded should appear
- [ ] Make a free meditation without Lucen+, and see the number left go down
- [ ] Buy Lucen+, cancel partway through buying, and restore it on a fresh install. TestFlight charges nothing
- [ ] Check in, make a meditation, leave the app while it is being made, then play it
- [ ] Lock screen: artwork, pause and the 15-second skips
- [ ] The daily reminder arrives at the time set
- [ ] Breathe with each background sound, with the phone on silent
- [ ] Flight mode: check in, do a breathing exercise, play an old meditation, then reconnect
- [ ] Delete a test account

Test on a real iPad too, in both directions and in a small window. iPad support is on in `main`, and Apple doesn't let a released app drop it later. To leave it out of 3.0.0, turn off `supportsTablet` in `mobile/app.json` before releasing.

In App Store Connect:

- [ ] Fill in the [privacy form](store-privacy-form.md)
- [ ] Add the header, search results image, and the iPhone, iPad and iPhone Duo screenshots. They are in `app-store/`, and its README says where each one goes
- [ ] Write what's new, and say that people need to sign in once after updating
- [ ] Give App Review a test account, because the app can't be used without signing in. They can buy Lucen+ without being charged

On the website:

- [ ] Change the [home page](website.md#out-of-date), which says the app isn't available

In the backend:

- [ ] Release the backend that counts free meditations to live **before** testing 3.0.0 through TestFlight. Without it, 3.0.0 can't make a meditation
- [ ] Read the [private operations page](https://github.com/scott12355/aws-meditation-cdk/blob/main/docs/operations.md) and deploy anything the release needs

## Every release

```mermaid
flowchart TB
  accTitle: From a change to the App Store
  accDescr: A pull request is checked on GitHub and merged into main. Xcode Cloud builds it for TestFlight, and it is submitted to App Review by hand.
  pr["<b>Pull request</b><br/>GitHub checks it"] --> main["<b>main</b>"]
  main --> xcode["<b>Xcode Cloud</b><br/>Builds the iPhone app"]
  main --> preview["<b>Cloudflare Pages</b><br/>Browser preview, test backend"]
  xcode --> testflight["<b>TestFlight</b><br/>Try it on a real iPhone"]
  testflight -->|"Submit by hand"| review["<b>App Review</b>"]
  review --> store(["<b>App Store</b>"])
```

1. Raise `version` in `mobile/app.json`, run `npm run prebuild:ios` on a Mac and commit `mobile/ios`.
2. If the app needs a backend change, release the backend first.
3. Run `npm run check`, then merge into `main`.
4. Try that exact build through TestFlight.
5. Submit it in App Store Connect.
6. Tag the commit, so you can find what was released.

### Automatic builds

Xcode Cloud builds the app after a merge into `main` that changes `mobile/`. It never sends anything to App Store review.

The first build worked on 24 December 2026, started by hand. Two things haven't been seen working yet: a merge starting a build by itself, and a build arriving in TestFlight. If a merge starts nothing, open App Store Connect, then Xcode Cloud, and start the build there.

- **If a build fails,** the log is in App Store Connect under Xcode Cloud, Builds.
- **Test builds** set to "TestFlight (Internal Testing Only)" can't be submitted. Change the workflow to "TestFlight and App Store" before building the version you will submit.
- **To skip a build,** put `[ci skip]` in the commit message.

## Once it is out

- [ ] Watch App Store reviews and crash reports in App Store Connect
- [ ] Look at [the statistics](analytics.md) for the new version's tag

**Never change** the bundle ID, the breathing exercises' IDs and names, or the tables in `mobile/src/db/store.ts` without moving people's data across. Their history is saved under them.
