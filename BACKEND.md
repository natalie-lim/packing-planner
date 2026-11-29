# Backend (Firebase)

```
app (Expo)  ──►  src/services/items.ts  ──►  Cloud Function `analyzeItemPhoto`  ──►  Claude Haiku 5.5
                         │
                         └──────────────►  Firestore  users/{uid}/trips/{tripId}/items/{itemId}
```

- **Frontend** (`src/`): `src/lib/firebase.ts` (init + auth session), `src/services/auth.ts` (`signUp`, `logIn`, `logOut`; sign-up writes `users/{uid}` `{ name, createdAt }`), `src/services/items.ts`
  (`analyzePhoto`, `addItem`, `subscribeItems`). Screens never talk to Firebase directly.
- **Backend** (`functions/`, `firestore.rules`, `firebase.json`): one callable function. It receives a
  downsized photo (768px JPEG), makes **one** `claude-haiku-5-5` call with a JSON schema, and returns
  `{ name, size, quantity, weightKg }`. The Anthropic key lives only in Firebase secrets.
- **Data**: `items` docs hold `{ name, size, quantity, weightKg (per item), createdAt }`.
  Rules limit each user to their own `users/{uid}/**`.

## Setup

1. Create a Firebase project; enable **Authentication → Email/Password** and **Firestore**; upgrade to Blaze
   (required for Cloud Functions).
2. Copy `.env.example` to `.env` and fill in the web app config.
3. `firebase use <project-id>`, then:
   ```
   firebase functions:secrets:set ANTHROPIC_API_KEY
   firebase deploy --only firestore:rules,functions
   ```
4. `npx expo start`.
