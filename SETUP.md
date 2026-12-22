# ShyText MVP setup

Venue check-in. People at the same place become visible only after they check in. You send a ShyText to one person. Chat starts only if they accept. Exact GPS is never shown to other users.

## 1. Folder structure

```text
app/                    Expo Router screens
  (auth)/               welcome, sign-in, create-account, profile-setup
  (tabs)/               nearby, chats, profile
  venue/[venueId].tsx
  shytext/              create, [shytextId]
  chat/[chatId].tsx
  requests/index.tsx
  settings/             privacy, blocked-users
components/
hooks/
services/               Firebase, venues, shytexts, chat, places
types/
utils/
firestore.rules
firestore.indexes.json
eas.json
```

## 2. Local setup

```bash
npm install
cp .env.example .env
npx expo start --dev-client
```

This app is **not** designed for Expo Go. Use a development build.

Run `npm test` (Node 22.18+ or 24+) and `npm run typecheck` before release. With the marketing repo checked out next to this one as `shytext.com`, the tests also compare its privacy and terms text to `src/lib/legal.ts`. See `APP_STORE_REVIEW.md` for the separate 18+ store rating override and App Privacy review.

Set `EXPO_PUBLIC_DEV_MODE=true` in `.env` for demo venues (Paddy's Corner) and seeded ShyTexts. This is ignored on a production EAS channel.

## 3. Firebase

1. Open the Firebase project (`myshytext` or a new one).
2. Enable **Authentication → Phone** (SMS). Optionally add test phone numbers for local work. Real SMS requires the Blaze plan. Do not use Google, Apple, or email for sign-in in the app.
3. Enable **Cloud Firestore** (this MVP uses Firestore, not Realtime Database).
4. Enable **Storage** only if you add profile photos later.
5. Deploy rules and indexes:

```bash
npx firebase deploy --only firestore:rules,firestore:indexes
```

6. Phone auth uses native Firebase Auth (`@react-native-firebase/auth`) so iOS can verify via **silent APNs** and SMS can show **ShyText** (App Store name). Browser reCAPTCHA at `https://auth.shytext.com/phone-recaptcha.html` remains a fallback. Deploy hosting with `npx firebase deploy --only hosting --project myshytext`.

### Custom auth domain (`auth.shytext.com`)

Used for the reCAPTCHA fallback URL and Auth authorized domains.

Already done in Firebase:
- Hosting custom domain: `auth.shytext.com` (A → `199.36.158.100`, TXT `hosting-site=myshytext`)
- Auth authorized domains include `auth.shytext.com` and `shytext.com`
- Native iOS/Android apps registered (`GoogleService-Info.plist`, `google-services.json`)

### iOS SMS verification

The app parses phone numbers against the selected calling code, shows the normalized international number, and sends that destination for verification and resends. Keep `libphonenumber-js` metadata current as carriers allocate ranges. The SDK can verify via silent APNs without requesting permission for visible notifications, or use reCAPTCHA. Neither the SMS branding nor a browser prompt establishes the cause of a delivery failure.

1. Apple Developer → Keys → create (or reuse) an **Apple Push Notifications service (APNs)** `.p8` key.
2. Firebase Console → Project settings → **Cloud Messaging** → your iOS app → **APNs authentication key** → Upload (`.p8` + Key ID + Team ID `5ZFG6BQDFL`).
3. Test on a **physical device** with Background App Refresh on and off (Simulator uses reCAPTCHA).
4. Confirm the fallback returns to the app and a slow native response does not cause an automatic second SMS.
5. Ship a native build that includes `@react-native-firebase/auth` (already required). After the APNs key is uploaded, you usually do **not** need another rebuild — just retry phone login.

Leave the apex `shytext.com` on your marketing host — only `auth` goes to Firebase Hosting.

## 4. Environment variables

Client (`.env` / EAS env):

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_PLACES_PROXY_URL` (example: `https://your-site.netlify.app/api/places`)
- `EXPO_PUBLIC_VENUE_IMAGE_PROXY_URL` (optional; defaults to same Netlify host as places)
- `EXPO_PUBLIC_PHONE_RECAPTCHA_URL` (optional; defaults to Firebase Hosting)
- `EXPO_PUBLIC_DEV_MODE`

Server / Netlify secrets (never ship in the app):

- `SERPER_API_KEY` (Serper Maps + Images; server only — https://serper.dev)
- `FIREBASE_SERVICE_ACCOUNT` (JSON service account — Firestore read for `/api/notify` private push tokens)
- `FIREBASE_WEB_API_KEY` (verify Firebase ID tokens in Netlify functions; can match client web key)
- `RESEND_API_KEY` (email reports from `/api/report` to `REPORT_INBOX`)
- `REPORT_INBOX` (default `hello@shytext.com`)
- `REPORT_FROM` (optional Resend from address)
- `GOOGLE_MAPS_API_KEY` (legacy; unused once Serper is set)
- `APPLE_MAPS_TEAM_ID` (optional legacy; no longer used for discovery)
- `APPLE_MAPS_KEY_ID`
- `APPLE_MAPS_PRIVATE_KEY` (Maps `.p8` key contents; `\n` escaped is fine)

Client also needs:

- `EXPO_PUBLIC_API_BASE` (example: `https://shytextapi.netlify.app`) for `/api/notify` and `/api/report`

## 5. Firestore collections

- `users` (public profile — no push token)
- `users/{uid}/private/profile` (owner-only PII)
- `users/{uid}/private/device` (owner-only Expo push token)
- `venues`
- `checkins`
- `shytexts`
- `chatRequests`
- `conversations`
- `conversations/{id}/messages`
- `reports`
- `blocks`

## 6. Security rules

See `firestore.rules`. Users can only edit their own profile, post/delete their own ShyTexts, send requests as themselves, and read chats they participate in. There is no `allow read, write: if true`.

## 7. Indexes

See `firestore.indexes.json`. Important composites:

- `shytexts`: `venueId` + `status` + `expiresAt` + `createdAt`
- `chatRequests`: `receiverId` + `status` + `createdAt`
- `conversations`: `participantIds` (array) + `lastMessageAt`

## 8. Serper venue discovery

Nearby / search send an authenticated JSON `POST /api/places` to `netlify/functions/places.ts` using **Serper Maps** (`POST https://google.serper.dev/maps`). Publish the function first. It still accepts GET from previous releases; don't fall back to placing GPS or search terms in URLs on new clients.

1. Create a key at [serper.dev](https://serper.dev).
2. Set Netlify env: `SERPER_API_KEY`.
3. Deploy Netlify functions.
4. Keep `EXPO_PUBLIC_PLACES_PROXY_URL` pointing at `https://your-site.netlify.app/api/places`.

The client rounds coordinates to 3 decimal places before sending. The proxy rounds again for existing GET clients. This can still identify a small area. Nearby runs a small batch of category queries (cafe/bar/restaurant/pub/park/hotel); typed search uses a single query. The proxy keeps candidates within 180 m of the rounded center to cover up to 79 m of rounding error. On each lookup the device ranks against its actual fix, filters to **100 m**, clusters within 22 m and takes the nearest five. Profile city selection is manual, optional and independent of check-in.

### Cost

Serper bills per request (batch nearby = one HTTP call with several queries / credits). Function (90s) and client (45s) caches reuse area candidates only for untyped searches. Do not put `SERPER_API_KEY` in `EXPO_PUBLIC_*`.

If the proxy is missing, the app uses demo venues (Paddy's Corner, Campus Library, Riverside Park). There is no map UI — only a list of venue names.

## 8b. Serper venue photos

Venue cards prefer the Maps `thumbnailUrl` from Serper (proxied via `/api/venue-image?thumb=…`). If missing, `/api/venue-image` falls back to **Serper Images** with the venue name/address.

1. Same `SERPER_API_KEY` as places.
2. Deploy `venue-image.ts` at `/api/venue-image`.
3. If `EXPO_PUBLIC_PLACES_PROXY_URL` is set, images use the same host automatically.

The proxy streams remote image bytes (does not permanently rehost). Maps thumbs avoid an extra Images credit when available.

## 9. iOS development build

```bash
npx eas-cli login
npx eas-cli build --profile development --platform ios
```

Install the build on a device, then:

```bash
npx expo start --dev-client
```

If Apple returns 403, accept the latest Paid Apps / Developer agreements in App Store Connect, then rebuild so credentials can regenerate.

Bundle ID: `com.rahimrady.myshytext`

## 10. Android development build

```bash
npx eas-cli build --profile development --platform android
```

Then `npx expo start --dev-client`.

Package: `com.rahimrady.myshytext`

Preview APK: `--profile preview`.

## 11. Known limitations

- Chat is text only.
- Venue coordinates may be stored for proximity checks; they are never shown as another user's location.
- Rate limits are enforced in the client SDK plus rules; a function can harden this further.
- Demo check-in distance bypass is development/preview only.
- Report email requires `RESEND_API_KEY` on Netlify; reports always land in Firestore regardless.
- Push requires `FIREBASE_SERVICE_ACCOUNT` on Netlify so `/api/notify` can read `users/{uid}/private/device`.

## 12. MVP test

On two phones, with Firestore enabled:

1. User A creates an account, allows location, checks into a venue (or Paddy's Corner in DEV mode).
2. A is still invisible. A taps Go visible, chooses Coffee, optional message, 30 min.
3. User B checks into the same venue and sees A (profile + intent + message).
4. B taps Say hi and sends an optional intro.
5. A opens Chats → Requests, accepts.
6. Both chat in realtime.
7. A stops visibility or the ShyText expires. A disappears from the venue; the private chat remains.
8. Neither user ever sees the other's GPS. Checked-in invisible users never appear.
