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

```mermaid
flowchart TB
  accTitle: The backend's services
  accDescr: The app signs in with Cognito, then asks AppSync, which runs Lambda functions. They use DynamoDB, and start Step Functions for longer jobs, which use Claude, Polly and S3.
  app["<b>Lucen app</b>"]
  app -->|"Signs in"| cognito["<b>Cognito</b><br/>Accounts"]
  app -->|"Asks, with its sign-in"| appsync["<b>AppSync</b><br/>GraphQL API"]
  appsync --> lambda["<b>Lambda</b><br/>Answers each request"]
  lambda <--> dynamo[("<b>DynamoDB</b><br/>Check-ins, breathing,<br/>meditations")]
  lambda -->|"Starts longer jobs"| steps["<b>Step Functions</b><br/>Make a meditation,<br/>delete an account"]
  steps --> dynamo
  steps --> bedrock["<b>Bedrock</b><br/>Claude writes"]
  steps --> polly["<b>Polly</b><br/>Reads aloud"]
  steps <--> s3[("<b>S3</b><br/>Recordings, music")]
```

## How a meditation is made

This is the backend that 3.0.0 needs. Until it is released, the live one still writes with DeepSeek.

```mermaid
sequenceDiagram
  accTitle: How a meditation is made
  accDescr: The app sends the check-in and asks for a meditation. The backend writes a script with Claude, reads it with Polly, adds music, and the app downloads the recording.
  participant app as App
  participant api as Backend
  participant steps as Step Functions
  participant claude as Claude
  participant polly as Polly
  app->>api: Today's check-in
  app->>api: Make a meditation
  api->>steps: Start
  api-->>app: REQUESTED
  par While it is made
    steps->>claude: Moods and notes of the last week
    claude-->>steps: Script, as sentences and pauses
    steps->>polly: Script
    polly-->>steps: Voice
    steps->>steps: Mix with music, save as COMPLETED
  and About every 3 seconds
    app->>api: Is it ready?
    api-->>app: REQUESTED
  end
  app->>api: Is it ready?
  api-->>app: COMPLETED
  app->>api: Where is it?
  api-->>app: Link that works for an hour
  app->>app: Download and keep the recording
```

1. The app sends today's check-in, then asks for a meditation. The backend records it as `REQUESTED`.
2. **Script.** Claude Haiku, on Amazon Bedrock, writes 700 to 1,400 words from the check-ins of the last 7 days. It is also told the themes of recent meditations, so that the next one is different. It isn't given the person's name or ID. A script that breaks the rules is written once more.
3. **Voice.** Amazon Polly reads it in "Amy", a British voice, slowly.
4. **Music.** The voice is mixed with a backing track chosen at random from those long enough. If none is, the longest one repeats. The music plays at half volume and fades out 20 seconds after the last words.
5. The meditation becomes `COMPLETED`, and the app downloads it through a link that works for an hour.

A step that breaks is tried again. If it still can't be done, the meditation becomes `FAILED` and the app offers to try again. The whole thing is stopped after 15 minutes.

- **Where it is written:** London first, then elsewhere in the EU.
- **A new backing track** goes in `assets/music/` in the backend repo, and in the list in `joinSpeechMusicLambda.ts` with its length in seconds.
- **The wording** given to Claude is in `writer.ts`, and the rules a script has to pass are in `script.ts`.

## Who can make one

The backend decides, each time someone asks.

```mermaid
flowchart TD
  accTitle: Who can make a meditation
  accDescr: One a day at most. Lucen+ allows one every day. Without it, there are five free ones and then one a week.
  ask(["Someone asks for a meditation"]) --> today["Already made one today,<br/>or making one now?"]
  today -->|Yes| made(["Not until tomorrow"])
  today -->|No| plus["Does Apple's signed record<br/>show Lucen+?"]
  plus -->|Yes| make(["Make it"])
  plus -->|No| free["Any of the five<br/>free ones left?"]
  free -->|Yes| make
  free -->|No| week["Seven days since<br/>the last free one?"]
  week -->|Yes| make
  week -->|No| wait(["Not yet: say when,<br/>and offer Lucen+"])
```

One that fails isn't counted.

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
