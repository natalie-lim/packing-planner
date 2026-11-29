# Backend (Firebase)

```
app (Expo)  ──►  src/services/items.ts  ──►  Cloud Function `analyzeItemPhoto`  ──►  Claude Haiku 5.5
                         │
                         └──────────────►  Firestore  users/{uid}/trips/{tripId}/items/{itemId}
```

- **Frontend** (`src/`): `src/lib/firebase.ts` (init + auth session), `src/services/auth.ts` (`signUp`, `logIn`, `logOut`; sign-up writes `users/{uid}` `{ displayName, email, createdAt }`), `src/services/trips.ts`
  (`createTrip`, `getOrCreateCurrentTripId`, `subscribeTrip`), `src/services/items.ts`
  (`analyzePhoto`, `addItem`, `subscribeItems`). Screens never talk to Firebase directly.
- **Backend** (`functions/`, `firestore.rules`, `firebase.json`): one callable function. It receives a
  downsized photo (768px JPEG), makes **one** `claude-haiku-5-5` call with a JSON schema, and returns
  `{ name, size, quantity, weightLbsEach }`. The Anthropic key lives only in Firebase secrets.
- **Data**: see the schema below. Rules limit each user to their own `users/{uid}/**`.
- **Trip IDs** are Firestore auto-IDs generated on the client by `createTrip`
  (`doc(collection(...))`). Screens pass `tripId` as a route param (pack → takephoto → confirmitem → pack).
  When pack opens with no `tripId` (e.g. after login), it loads the most recently updated trip, or creates
  a first one if the user has none.

## Firestore schema

```
users/{uid}
  displayName: string           // "Natalie Lim"
  email: string                 // "nat@example.com"
  createdAt: timestamp

users/{uid}/trips/{tripId}
  name: string                  // "Weekend trip"
  numDays: int64                // 3
  weightLimitLbs: double        // 15
  totalWeightLbs: double        // 17.2
  compartments: array
    [0]: map
      id: string                // "main"
      label: string             // "Main"
      layers: array             // ["bottom","middle","top"], only on main
  createdAt: timestamp
  updatedAt: timestamp

users/{uid}/trips/{tripId}/items/{itemId}
  name: string                  // "T-shirt"
  size: string | null           // "XL"
  quantity: int64               // 1
  weightLbsEach: double         // 0.44
  photoPath: string | null      // "users/uid/items/abc.jpg"
  category: string              // clothes | shoes | toiletries | electronics…
  flags: map
    laptop: boolean
    liquid: boolean
  placement: map | null         // null = not packed yet
    compartmentId: string       // "main"
    layer: int64                // 3
  neededFor: array              // ["activityId1", "night1"]
  createdAt: timestamp

users/{uid}/trips/{tripId}/activities/{activityId}
  day: int64                    // 1
  slot: string                  // "morning" | "afternoon" | "night"
  title: string                 // "Flight"
  itemIds: array                // ["…"]
  order: int64                  // 0
```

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
