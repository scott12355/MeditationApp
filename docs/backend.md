# Backend

The backend signs people in, keeps their check-ins and breathing history, and makes the meditations. It is written with AWS CDK in the private repo [aws-meditation-cdk](https://github.com/scott12355/aws-meditation-cdk). This page says how it fits together. Deploying it and looking after it are in [that repo's operations page](https://github.com/scott12355/aws-meditation-cdk/blob/main/docs/operations.md).

There are two separate copies, test and live, each with its own accounts and data. [App](app.md#run-it) says which one a build uses.

## What does what

| Job | AWS service |
|---|---|
| Accounts and sign-in, with email and password | Cognito |
| The API the app talks to (GraphQL) | AppSync, with Lambda functions behind it |
| Check-ins, breathing sessions and the list of meditations | DynamoDB |
| Recordings and music | S3 |
| Making a meditation, and deleting an account | Step Functions |

## How a meditation is made

1. The app sends today's check-in, then asks for a meditation. The backend records it as `REQUESTED`.
2. **Script.** DeepSeek writes 700 to 1,400 words from the check-ins of the last 7 days.
3. **Voice.** Amazon Polly reads it in "Amy", a British voice, slowly.
4. **Music.** The voice is mixed with a backing track chosen at random from those longer than it. The music plays at half volume and fades out.
5. The meditation becomes `COMPLETED`, and the app downloads it through a link that works for an hour.

If a step reports a problem, the meditation becomes `FAILED` and the app offers to try again. The whole thing is stopped after 15 minutes.

- **Length:** the longest backing track is listed as 10 minutes 30 seconds. A reading longer than that fails, because no track is long enough.
- **A new backing track** goes in `assets/music/` in the backend repo, and in the list in `joinSpeechMusicLambda.ts` with its length in seconds.
- **The wording** given to DeepSeek is in `generateScript-deepseek.ts`. The folder also has an older version that used Amazon's own model. It isn't in use.

## What the app asks for

| Request | What it does |
|---|---|
| `addUserDailyInsights` | Saves a day's mood and note, replacing what was there |
| `listUserDailyInsights` | Gets the check-ins |
| `createMeditationSession` | Starts making a meditation, if Lucen+ or a free one allows it |
| `getMeditationAllowance` | Says how many free meditations are left, or when the next one comes, and which AI the person agreed to |
| `setAgreedWriter` | Saves which AI the person agreed to, or takes it back |
| `getMeditationSessionStatus` | Says whether it is ready |
| `getMeditationSessionPresignedUrl` | Gives the download link |
| `listUserMeditationSessions` | Lists past meditations |
| `syncBreathingSessions` | Saves breathing sessions. Sending one twice does no harm |
| `listUserBreathingSessions` | Gets the breathing history, a page at a time |
| `deleteUserAccount` | Starts deleting the account |

`createBreathingSession` and `getUserBreathingStats` are there too, but version 3 doesn't use them. It works out streaks and totals on the phone.

The full list is `src/graphQL/schema.graphql` in the backend repo. The app's side is `mobile/src/api/lucen.ts`.

**People don't all update at once**, so a change must keep working for older versions of the app. Add a field rather than renaming or removing one.

## Deleting an account

The backend deletes the person's records from every table, then their recordings and scripts, then the account itself. It can't be undone.
