export const PRIVACY_POLICY_TEXT = `Last updated: December 16, 2026

ShyText is a venue check-in app for adults (18+), operated by an independent developer (hello@shytext.com). You choose when to be visible at a venue. You can send a note to one other person checked in there. Chat opens only if they accept.

1. Account and activity
- We use your phone number for SMS sign-in and account verification. Google Firebase receives and stores the number for authentication and abuse prevention. ShyText does not display it to other users.
- We store an account ID, display name and private birth date for age eligibility. You can add a photo, bio and private details such as gender, email, city and country.
- We process venue check-ins, notes, chats, blocks, reports and support requests to provide the service and handle safety concerns.
- Language, notification preferences and a device push token help deliver alerts. App verification and crash diagnostics help prevent abuse and investigate failures.

2. Location and venue search
Nearby and check-in require location access while you use the app. To find places, ShyText sends latitude and longitude rounded to three decimal places, your search terms and language through our Netlify service to Serper. This can still identify a small area. Older versions may send unrounded coordinates in the request URL.

Your device checks distance for check-in and can end a Shyne when you reopen the app away from the venue. ShyText does not track your location in the background. We store venue details including the venue’s coordinates, check-in and expiry times, and counts by venue. A check-in links your account to the venue, not to a personal GPS pin.

3. What other people see
People who Shyne at the same place can see your display name, photo, vibe and status while you are visible. This reveals the venue, not your device coordinates. Notes and chats are directed to the other participant, not posted publicly. Content may be processed for moderation or safety reports.

4. Notifications and Lock Screen
- New ShyText alerts omit the note. Chat alerts can show a short message preview. Arrival alerts can include a display name and venue.
- An iOS Live Activity can show the venue and time left on the Lock Screen and Dynamic Island. Dismissing it does not end your Shyne. Choose Shy Out to stop being visible.

5. Service providers
We use Google Firebase (Authentication, Cloud Firestore, Storage, App Check and Crashlytics), Netlify for app services, Serper for venue and image search, and Expo for notifications. Resend can deliver reports and EmailJS handles the website support form. Providers may process data outside your country, including in the United States.

6. Retention and deletion
Your Shyne expires after about 30 minutes of inactivity. Returning to or using the app can extend it. Expiry ends visibility; it does not erase records or close accepted chats. Deleting your account removes your sign-in, profile, private profile details, avatar and device push token and ends your active Shyne. Existing messages may remain visible to the other participant. We may retain reports for safety review.

7. Your choices and rights
You can change location and notification permissions in device settings. Without location, you can still use existing chats and manage your account. To delete your account, go to Profile → Settings → Delete account and confirm by SMS. For access, correction or deletion requests, email hello@shytext.com. GDPR and CCPA rights apply where those laws apply.

8. Age
ShyText is for adults only. If you believe someone under 18 is using ShyText, report the account or contact us.

9. Contact
hello@shytext.com`;

export const COMMUNITY_GUIDELINES_TEXT = `Last updated: September 21, 2026

ShyText is for adults (18+) who want a low-pressure way to say hi at a place they are already in. These guidelines keep the room safe.

1. Be respectful
No harassment, hate, threats, stalking, or unwanted sexual content. A ShyText is an invitation, not an obligation — accept "no" and move on.

2. No exploitation
Do not solicit nudes, money, or personal data. Do not impersonate someone else. Do not share another person's private information.

3. Stay real
You must be physically at the venue when you Shyne. Fake presence, spam, or bots are not allowed.

4. Meet carefully
If you meet in person, choose public spaces and trust your judgment. ShyText does not arrange meetings and is not responsible for what happens offline.

5. Reporting
Use Report and Block in the app. We review reports sent to hello@shytext.com and may suspend or delete accounts that break these rules or the law.

6. Age
ShyText is 18+. If you believe someone under 18 is using the app, report them immediately.

Contact: hello@shytext.com`;

export const TERMS_OF_SERVICE_TEXT = `Last updated: December 16, 2026

By using ShyText you agree to these terms.

1. The service
ShyText lets people 18 or older check into a venue and send a short ShyText to someone else checked in there. Chat starts only if they accept. It is not a dating, hookup, or anonymous chat service.

2. Accounts
You must be at least 18 to use ShyText. Use your own mobile number for SMS verification and provide an accurate birth date. You are responsible for activity on your account. You may delete your account in the app at any time.

3. Conduct
Do not harass, threaten, impersonate, spam, solicit sex, share others' private information, or use the app for illegal activity. We may remove content and accounts that break these rules.

4. Safety
You can block and report users. We review reports at hello@shytext.com. We are not responsible for other users' conduct, including if you choose to meet in person. Meet in public and use your judgment.

5. Content
You own your notes and messages. You grant us a limited license to host and deliver them so the product works. Private chats can continue after a Shyne ends. Do not post anything you do not have the right to share.

6. Location
Nearby and check-in require foreground location access. Venue searches send rounded coordinates and search terms through Netlify to Serper. Your device checks distance to the venue. Other users see the venue when you Shyne, not your GPS coordinates. Choosing a profile city does not check you in.

7. Disclaimer
The service is provided as-is. We do not guarantee that someone will be at a venue or that a note will receive a reply.

8. Contact
hello@shytext.com`;
