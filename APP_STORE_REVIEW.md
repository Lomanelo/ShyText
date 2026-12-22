# App Store / Play review notes

Use this when submitting via EAS / App Store Connect.

## What this app is

ShyText is a **Social Networking** venue check-in. People **Shyne** at a place, send a short ShyText to someone else who Shyned there, and chat only if they accept. It is **not** a dating app and has **no** public social feed or people map.

**Auth is phone SMS only.** There is no Sign in with Apple and no Google Login in the product.

### App Review reply — Guideline 2.3 (1.1.2) — paste in ASC

```
Hello App Review,

Thank you for the note on Guideline 2.3.

ShyText does not offer Sign in with Apple or Google Login. Authentication is phone number + SMS verification only (Firebase Auth). The review sign-in fields already use our Firebase test numbers (+1 650 555 3434 / 123456 and +1 650 555 3435 / 654321).

Any mention of Sign in with Apple or Google Login in App Privacy or elsewhere was incorrect leftover configuration, not an in-app feature. We have corrected App Privacy / capabilities accordingly. Description, screenshots, and What’s New do not advertise those login methods.

This update is a bug-fix / Live Activity submission. Please proceed with approval of version 1.1.2 under the Bug Fix Submissions path.

Thank you,
Rahim
```

### After reply (so the next build is clean)

1. **Apple Developer** → Identifiers → `com.rahimrady.myshytext` → turn **OFF** Sign in with Apple → Save.  
2. Regenerate iOS distribution profiles (`eas credentials` or next EAS build with `EXPO_NO_CAPABILITY_SYNC=1`).  
3. **App Store Connect → App Privacy** → ensure login methods do **not** list Sign in with Apple or Google; only phone number / app account.  
4. Confirm screenshots/description never mention Apple/Google login.

## Release gate: adults only (18+)

The US and French public listings for 1.1.3 still showed **4+** on December 22, 2026. App Store Connect now has the 18+ override saved for the next version. Changing Expo config or the terms does **not** change Apple's age rating. The live storefront updates after 1.1.4 is approved.

1. Open [ShyText in App Store Connect](https://appstoreconnect.apple.com/apps/6745570237/distribution/info) → **App Information → Age Ratings → Edit**. Review all answers against the shipping build.
2. Under **Age Categories and Override**, if the calculated rating is below 18+, select **Override to Higher Age Rating → 18+** and save. [Apple requires the override when the EULA minimum exceeds its calculated rating.](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)
3. Verify the regional and older-OS equivalents, including the [US](https://apps.apple.com/us/app/id6745570237) and [French](https://apps.apple.com/fr/app/id6745570237) storefronts after publication. Review [regional age-assurance requirements](https://developer.apple.com/support/age-assurance/) separately. The app checks a **self-declared** birth date, not a verified identity.

Questionnaire reminders:

- User-Generated Content: Yes
- Messaging and Chat: Yes
- Social Media (feed / amplify UGC to many users): **No**
- Social Media disabled under 13: do **not** claim this
- Minimum age under the terms: **18+**
- Unrestricted Web Access: No

## Guideline 1.2 checklist

- Content filter: client `services/moderation.ts` + Netlify `/api/moderate` and `/api/messages`
- Report: venue cards, chat header → Firestore `reports` + email via Netlify `/api/report` to **hello@shytext.com**
- Block: chat menu; blocked users are hidden at venues
- Community Guidelines: in-app **Settings → Community Guidelines** (`/legal/guidelines`)
- Contact: **Help & Support** on Profile and Settings → `mailto:hello@shytext.com`
- Report triage: monitor `hello@shytext.com` daily; suspend via Firebase Console (`users/{uid}.status = suspended`)

## Product facts (keep notes in sync)

- Venue discovery: **Serper** via authenticated Netlify `POST /api/places`. The app rounds latitude and longitude to 3 decimal places before sending. It applies the 100 m radius on-device. Legacy GET requests can contain unrounded values.
- Venue images: `/api/venue-image` (Auth required; Image uses `idToken` query)
- Presence: **Shyne** with a rolling **30-minute** idle window + heartbeat
- iOS Live Activity: shows **venue name** on Lock Screen / Dynamic Island while Shyned (Extend / Shy Out)
- Notifications (Settings): New ShyText, They accepted, Chat messages, Shyne ending, Someone Shynes here
- Push: New ShyText banners do **not** include the note; **chat** alerts may show a short message preview
- Push delivery: client calls `/api/notify` (peer-gated); Expo push token on `users/{uid}/private/device`
- Auth: **Phone SMS only** (native Firebase Auth + APNs for branded SMS). Client normalizes trunk `0` and Arabic-Indic digits to E.164 before send; iOS does **not** request visible-alert permission for silent APNs phone verify
- Icebreaker chips open a preview/edit step; Send is required (unedited suggestions still carry a translation key)
- App Check + Crashlytics: enabled in production native builds

## Demo for reviewers

1. Sign in with a test phone number. If setting up a new profile, enter a valid adult birth date and a display name. Photo, gender, email and city are optional.
2. On **Nearby**, allow location while using the app, open a venue then **Shyne**. A profile city is not venue access. Denying location still permits account management and existing chats.
3. Use a second test account at the same venue. Send a ShyText.
4. Accept from **Chats → Requests**.
5. Account deletion is Profile → Settings → Delete account.
6. Help & Support is Profile → Help & Support (or Settings).
7. Community Guidelines is Settings → Community Guidelines.

### Demo account

Add Firebase **test phone numbers** (Authentication → Sign-in method → Phone → Phone numbers for testing) before submit. Put the numbers and codes in App Review notes; do not commit them here.

A second test number lets reviewers try reply + chat.

## Privacy Nutrition Labels (ASC)

Reconcile [App Privacy](https://developer.apple.com/app-store/app-privacy-details/) with actual collection and retention by the app, SDKs and processors. Other guests not seeing a GPS pin does **not** mean no location is collected. Review data linked to the user for app functionality, safety and diagnostics:

- Name, User ID and Phone Number — account, SMS verification and abuse prevention
- Email Address, private birth date, optional profile details and city/country — check the relevant contact, location and other data categories
- Precise Location — venue discovery and check-in. Apple treats **three decimal places or more** as precise. Audit Netlify/Serper processing, logs, stored venue associations and past builds; assess the real-time request exception separately. Do not assume rounding alone qualifies as Coarse Location.
- Photos — App Functionality (avatar)
- Device ID / Push token — App Functionality (notifications)
- Crash Data — App Functionality (Crashlytics)
- User Content (messages / notes) — App Functionality
- Product Interaction — App Functionality (optional: Live Activity / venue name on Lock Screen)

## Pre-submit checklist (ops — confirm before build)

- [x] EAS production env has all `EXPO_PUBLIC_FIREBASE_*` secrets (set from local `.env`; no hardcoded fallbacks)
- [x] `EXPO_PUBLIC_DEV_MODE=false` on production profile
- [x] Do **not** set `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN` on production (local debug only)
- [x] Firestore + Storage rules deployed (`shytexts` co-venue read + conversation update lockdown)
- [ ] Firestore indexes deployed if changed (unchanged this round)
- [ ] App Check: App Attest / DeviceCheck (iOS) + Play Integrity (Android) enabled; turn **enforcement** on when TestFlight looks healthy
- [x] Netlify production: `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_WEB_API_KEY`, `SERPER_API_KEY`, `RESEND_API_KEY` present
- [ ] Confirm Firebase phone provider, SMS region settings, billing and quota. Sent/blocked counters are not delivery receipts or proof that a specific attempt reached Firebase.
- [ ] Verify the APNs key in Firebase Cloud Messaging and [test iOS phone auth](https://firebase.google.com/docs/auth/ios/phone-auth) on-device with alerts denied and Background App Refresh both on and off. Test numbers do not exercise real SMS delivery. Check domestic and international UAE, Saudi and French formats and Arabic-Indic digits with consenting test devices.
- [x] Two Firebase test phones + codes pasted into ASC Review Notes
- [x] Deploy the API supporting both POST and legacy GET **before** distributing the new client. Smoke-test both paths: production `POST` and `GET /api/places` return 401 without a token.
- [x] Publish both the API site (`public/privacy.html`, `public/terms.html`) and the separate `shytext.com` site. Verify [Privacy](https://shytext.com/privacy) and [Terms](https://shytext.com/terms) match `src/lib/legal.ts` (18+, Netlify/Serper location).
- [x] Save the 18+ override and update App Privacy in App Store Connect. Age ratings: 18+ for 173 countries or regions, Brazil A18, Korea 19+, older OS global rating 17+. App Privacy published with Precise Location, Phone Number, Name, User ID, Emails or Text Messages, and Photos or Videos. iOS **1.1.4 (39)** failed App Store Connect processing on December 22, 2026 because `NSMotionUsageDescription` was missing. **1.1.4 (40)** includes that purpose string, was uploaded the same day, and is **Waiting for Review**. Last live store version remains **1.1.3** until approval. Automatic release is selected.
- [ ] Submit **production** EAS profile only (never preview — DEV_MODE is on there). iOS **1.1.4 (40)** is submitted and Waiting for Review. Android submit is blocked until the Play account can publish.

## Google Play

Android production AAB **1.1.4 (versionCode 2)** is built: `9836cdb8-1821-4214-8502-233e11a30158`. Artifact: https://expo.dev/artifacts/eas/qgccUbwntAHS9a7oHwjlmHwEpVzzsiWiY9vi3gz0mv4.aab. The Play listing `com.rahimrady.myshytext` is still unpublished.

Play Console account **Rahim Ramadan** (`8949690407370209906`) cannot create or publish apps yet:

1. Google is verifying identity. Documents are uploaded; approval can take a few days.
2. Android device access is still required. On a real Android phone, open the Play Console app, sign in as `rahimrady@gmail.com`, choose Rahim Ramadan, and finish the device check.
3. Contact phone verification stays locked until identity is approved.
4. After those checks, create the app, complete the 18+ listing, privacy URL `https://shytext.com/privacy`, and screenshots, then upload the AAB to the internal track.
5. EAS Android submit also needs a Google Play service-account key on the Expo project. That key cannot be added in non-interactive mode. Do not use the Firebase Admin JSON as the Play key.

## Billing alerts (set before worldwide launch)

- Serper dashboard budget / spend alert
- Firebase Authentication SMS quota alert
- Google Cloud billing budget on project `myshytext`
- Resend spend alert
- Expo / EAS account billing email alerts
- Netlify bandwidth / function invocations alert

## Windows / TestFlight path

```
npm install
npx expo start --dev-client
npx eas build --platform ios --profile production
npx eas submit --platform ios --profile production
```

Publish Firestore rules from `firestore.rules` and Storage rules from `storage.rules` before TestFlight (redeploy after every rules change).

Enable Firebase App Check providers: **App Attest / DeviceCheck** (iOS) and **Play Integrity** (Android). Register debug tokens for internal builds only.

### Netlify secrets for push + report email + places

- `FIREBASE_SERVICE_ACCOUNT` — JSON service account with Firestore read/write (notify peer checks + `/api/messages`)
- `FIREBASE_WEB_API_KEY` — same as client web API key (verify ID tokens)
- `RESEND_API_KEY` — email reports to `REPORT_INBOX` (default `hello@shytext.com`)
- `REPORT_FROM` — verified Resend from-address (optional)
- `SERPER_API_KEY` — venue discovery

Set `EXPO_PUBLIC_API_BASE` to your Netlify site (EAS already uses `https://shytextapi.netlify.app`).

### EAS env (production)

All `EXPO_PUBLIC_FIREBASE_*` keys must be set in EAS secrets — the app refuses hardcoded Firebase fallbacks.
