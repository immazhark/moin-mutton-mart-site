# Firebase setup (Spark plan, no billing)

Nothing here has been done yet: no Firebase project exists. These steps were written against the
local emulator (46 emulator tests pass) and are **unverified against a real project**.

## 1. Create the project

1. Firebase console, create a project on the **Spark** (free) plan. Do not link a billing account.
2. Build, then Firestore Database, create in **production mode**, region near Hyderabad (asia-south1).
3. Build, Authentication, enable the **Google** provider.
4. Authentication, Settings, Authorized domains: add the real site domain (and any preview domain).
5. Project settings, Your apps, add a **Web app**. Copy `apiKey`, `authDomain`, `projectId`.

## 2. Configure the site

Copy `.env.example` to `.env.local` and fill the three `PUBLIC_FIREBASE_*` values. For hosted builds set the
same variables in the host's build settings. They are public identifiers, not secrets.

## 3. Publish the rules

```
npx firebase login
npx firebase deploy --only firestore:rules --project <projectId>
```

`firestore.rules` is generated: after changing `src/data/products.ts` run `npm run rules:gen` and `npm run test:rules`.

## 4. Seed the starting data (once)

The owner signs in to the editor once (it will say the account is not approved). Their user id is shown in
Authentication, Users. Then, as the project owner:

```
GOOGLE_OAUTH_ACCESS_TOKEN=$(gcloud auth print-access-token) node scripts/seed.ts <projectId> --admin <owner-uid>
```

This creates `public/catalogue` (every product offered, nothing priced, availability "ask the shop") and
`admins/<uid>`. It never overwrites existing documents. To add or revoke an admin later, create or edit
`admins/<uid>` with `active: true/false` in the console; clients can never write it.

## 5. Check

- Open the site: the range loads and the browser makes one request to `firestore.googleapis.com`.
- Open `/admin/`, sign in with the owner account, change one availability, save, reload the storefront.
- Sign in with a non-admin Google account: it must say it is not approved and show no editor.

## Known limits

- One save can reprice all 13 products and change availability on 7 (tested). Heavier edits in one save are
  not guaranteed under the Rules expression limit; split them. Re-test after adding products.
- Google sign-in uses a popup with a redirect fallback. It has **not** been tried on a phone browser.
- The admin page's content security policy allows `apis.google.com`, `accounts.google.com` and the auth
  domain for sign-in. This is unverified against the real sign-in flow; if sign-in is blocked, check the
  browser console for the blocked origin.
