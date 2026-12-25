# ShyText

**An iPhone app to start a conversation with someone in the same place, without the awkward part.**

[On the App Store](https://apps.apple.com/app/shytext/id6745570237) · version 1.1.4 · 18+ · English, French, German, Spanish and Portuguese

<p>
  <img src="store/out/appstore-card-2.png" width="200" alt="List of nearby places">
  <img src="store/out/appstore-card-3.png" width="200" alt="People who are open to a chat in one place">
  <img src="store/out/appstore-card-5.png" width="200" alt="An accepted conversation">
</p>

## How it works

1. You are in a café and slide to say you are open to a chat. Until you do, nobody sees you.
2. Someone else who did the same in that café sends you one short note.
3. If you accept, a chat opens. If you don't, nothing happens.

Nobody appears on a map, and exact positions are never shown to other people. Being visible ends by itself after 30 quiet minutes.

## What is inside

| Part | How it is built |
|---|---|
| App | TypeScript, React Native, Expo SDK 57, Expo Router |
| iOS extras | Live Activity on the lock screen, Siri shortcut in Swift |
| Sign-in | Firebase phone verification |
| Data | Cloud Firestore, with about 300 lines of access rules |
| Server | Netlify functions: token check, rate limits, text filter, place search |
| Safety | Block, report, suspended accounts, 18+ check |
| Quality | Automated tests for age, phone numbers, place search and legal texts, strict type check, crash reports |

I design, build and release ShyText on my own. I write a lot of the code with Cursor and Claude, and I review and test it before each release.

## Run it

You need Node 22.18 or newer and a development build. Expo Go does not work.

```bash
npm install
cp .env.example .env
npx expo start --dev-client
```

```bash
npm test
npm run typecheck
```

The full setup, with Firebase and the App Store build, is in [SETUP.md](SETUP.md). The product rules are in [PRODUCT.md](PRODUCT.md) and the design rules in [DESIGN.md](DESIGN.md).
