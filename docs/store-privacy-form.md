# Store privacy form

Suggested answers for Apple's App Privacy questions, for version 3.0.0. Worked out on 25 December 2026 from the app's code and [Apple's definitions](https://developer.apple.com/app-store/app-privacy-details/). Scott hasn't confirmed them, and this isn't legal advice. Read each question again when you fill it in.

- **Do you or your third-party partners collect data from this app?** Yes.
- **Privacy Policy URL:** https://lucen.uk/privacy-policy
- **Used for tracking?** No, for everything below. The app doesn't need Apple's "Ask App Not to Track" question.

| Data type | What it covers | Used for | Linked to the user |
|---|---|---|---|
| Contact Info: **Name** | First and last name, given at sign-up. Also sent to RevenueCat | App Functionality | Yes |
| Contact Info: **Email Address** | The sign-in address. Also sent to RevenueCat | App Functionality | Yes |
| Identifiers: **User ID** | The account ID. Also sent to RevenueCat | App Functionality | Yes |
| User Content: **Other User Content** | Moods and diary notes. The notes and moods of the last week go to Claude, which Amazon runs on Bedrock in the UK or EU, to write the meditation | App Functionality, Product Personalization | Yes |
| Purchases: **Purchase History** | Lucen+ subscriptions, through RevenueCat | App Functionality | Yes |
| Usage Data: **Product Interaction** (account) | Breathing sessions and meditations saved in the account | App Functionality | Yes |
| Usage Data: **Product Interaction** (statistics) | [Screens and events](analytics.md) in Umami | Analytics | No |
| Location: **Coarse Location** | The approximate place Umami works out from the internet address | Analytics | No |

Apple asks about each data type once. Product Interaction is in the table twice because the two uses differ. Give both purposes, and answer **Yes** to linked, because one of the uses is.

## To decide

- **Health.** Apple's Health type covers health or medical data that people type in. A mood and a diary note could be read that way. This table puts them under Other User Content. Scott's choice: to fill in.
- **RevenueCat.** Its [own guide](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy) says what to declare for it. Read it alongside this table.

- **Crash data.** The listing for the old app also declared crash data when it was last seen. Version 3 has no crash reporter, so it isn't in this table.

## Check on the day

- [ ] `Events` in `mobile/src/api/umami.ts` still matches [Analytics](analytics.md)
- [ ] The privacy policy says the same as this table
- [ ] The AI company here is the one in `writer` in `mobile/src/config.ts`, and the one the backend uses
- [ ] No new package in the app collects data
- [ ] `mobile/ios/Lucen/PrivacyInfo.xcprivacy` lists no collected data at the moment. Bring it into line through `app.json`, because that folder is generated
