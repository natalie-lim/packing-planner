# Packing Planner

Packing Planner is an Expo/React Native mobile app for planning trips, creating packing lists, photographing items, estimating item details with AI, organizing suitcase compartments, and tracking weight. It uses Expo Router, Firebase Authentication, Firestore, and a Firebase Cloud Function backed by Anthropic.

## Tech stack

- Expo SDK 58 and React Native 0.88
- Expo Router
- React 19 / React Native Web
- NativeWind and Tailwind CSS
- Firebase Authentication and Firestore
- Firebase Callable Functions
- Anthropic Claude API for item photo identification
- TypeScript

## Prerequisites

Install the following before running the project:

- **Node.js 22** (required by Expo SDK 58 and the Firebase Functions package)
- **npm** (a `package-lock.json` is included)
- A **Firebase project**
- An **Anthropic API key** if you want photo identification to work
- One of the following to run the app:
  - A physical iOS or Android device with **Expo Go**
  - Xcode and iOS Simulator on macOS
  - Android Studio and an Android Emulator
  - A modern browser for the web version

Optional tools:

- Firebase CLI: `npm install -g firebase-tools`
- Java and Android Studio SDK for Android development

No native `ios/` or `android/` directories are required. Expo uses its managed workflow and generates native projects when needed.

## 1. Clone and install dependencies

```bash
cd "packing planner"
npm install
```

Install the Firebase Functions dependencies separately:

```bash
cd functions
npm install
cd ..
```

## 2. Create a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. In **Authentication > Sign-in method**, enable **Email/Password**.
3. In **Firestore Database**, create a database in your preferred location.
4. In **Project settings > General > Your apps**, add a **Web app**.
5. Copy the web app configuration values.

## 3. Configure the Expo app

Create the local environment file:

```bash
cp .env.example .env
```

Add the Firebase web app values to `.env`:

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

These variables are public Firebase identifiers. Security is enforced by Firebase Authentication and `firestore.rules`; never place a private Anthropic key in this file or in Expo code.

## 4. Deploy Firebase rules and the Cloud Function

The app needs Firestore, Authentication, and the `identifyItem` callable Cloud Function.

Log in to Firebase and select the project:

```bash
firebase login
firebase use --add
firebase use your-project-id
```

Firebase Cloud Functions require the **Blaze** billing plan.

Set the Anthropic API key as a Firebase secret:

```bash
firebase functions:secrets:set ANTHROPIC_API_KEY
```

Enter the key when prompted. It is stored by Google Cloud Secret Manager and is not exposed to the Expo app.

Deploy the backend and security rules:

```bash
firebase deploy --only firestore:rules,functions
```

The deployed callable function is named `identifyItem` and runs in the `us-central1` region.

## 5. Start the Expo development server

From the project root:

```bash
npm start
```

This opens the Expo CLI. From the terminal or browser menu, choose:

- **Web:** press `w`, or run `npm run web`
- **Android:** press `a`, or run `npm run android`
- **iOS:** press `i`, or run `npm run ios`
- **Scan the QR code:** open it in Expo Go on a physical device

You can also start directly with:

```bash
npx expo start
```

The Expo SDK package versions are compatible with the checked-in dependencies. Do not use `npm add`, `yarn add`, or `pnpm add` for Expo packages; use `npx expo install <package>` when adding or fixing Expo dependencies.

## Running on a physical device

1. Install Expo Go from the Apple App Store or Google Play Store.
2. Start `npx expo start`.
3. Scan the QR code using the device camera or Expo Go.
4. Make sure the computer and phone are on the same network.

Use Expo Go for normal UI and Firebase development. Camera permissions are configured in `app.json`. Device camera support for Expo Go should be verified with the Expo SDK 58-compatible build installed on the device.

## Running locally on simulators or emulators

### iOS Simulator (macOS only)

Install Xcode and its iOS Simulator components, then run:

```bash
npm run ios
```

### Android Emulator

Install Android Studio, set up an Android Virtual Device, and start it. Then run:

```bash
npm run android
```

If Android cannot find your installed SDK, configure `ANDROID_HOME` or the Android SDK settings in Android Studio.

## Running the web app

```bash
npm run web
```

Expo will open the app locally in a browser. Web support is useful for account, trip, and list development. Camera behavior differs by browser and may require HTTPS or localhost permissions.

## Local Firebase emulator status

The Firebase emulators and emulator packages can be started with:

```bash
cd functions
npm run serve
```

This builds the Functions package and starts Firebase Authentication, Firestore, and Functions emulators. However, the app source does **not** currently call `connectAuthEmulator`, `connectFirestoreEmulator`, or `connectFunctionsEmulator`. Therefore, the Expo app still uses the deployed Firebase project unless emulator connection code is added to `src/lib/firebase.ts`.

To use local emulators, add emulator connections behind a development-only environment check and configure emulator-compatible ports such as:

- Authentication: `9099`
- Firestore: `8080`
- Functions: `5001`
- Emulator UI: `4000`

Without emulator connection code, use the deployed Firebase project for local app testing.

## Available scripts

| Command                  | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `npm start`              | Start the Expo development server         |
| `npm run android`        | Start and open the app on Android         |
| `npm run ios`            | Start and open the app on iOS             |
| `npm run web`            | Start the web app                         |
| `npm run lint`           | Run Expo ESLint                           |
| `npx tsc --noEmit`       | Run the TypeScript type checker           |
| `npx expo install --fix` | Fix Expo dependency version compatibility |
| `npx expo-doctor`        | Diagnose Expo project dependency issues   |

Run validation before submitting changes:

```bash
npm run lint
npx tsc --noEmit
```

## Backend development

The Cloud Function source is in `functions/src/`. The generated JavaScript in `functions/lib/` is ignored by Git and should not be edited directly.

Build the Functions TypeScript:

```bash
cd functions
npm run build
```

Redeploy after backend changes:

```bash
firebase deploy --only functions
```

Redeploy security rules after changes:

```bash
firebase deploy --only firestore:rules
```

A request to the item-identification function must include an authenticated Firebase user and a downsized JPEG image encoded as base64.

## Data and security

Firestore data is scoped under:

```text
users/{uid}/trips/{tripId}/items/{itemId}
```

`firestore.rules` allows signed-in users to read and modify only data under their own UID.

The app stores:

- User profiles
- Trips and trip requirements
- Packing activities and needed items
- Suitcase compartments and placement layers
- Item weight and airport-liquid/laptop flags

## Common troubleshooting

### Firebase configuration errors

- Confirm `.env` exists at the project root.
- Confirm every `EXPO_PUBLIC_FIREBASE_*` variable has a value.
- Restart Expo after editing environment variables:

  ```bash
  npx expo start --clear
  ```

- Confirm the Firebase project matches `EXPO_PUBLIC_FIREBASE_PROJECT_ID`.
- Confirm Email/Password authentication and Firestore are enabled.

### Authentication is disabled or sign-up fails

Enable **Email/Password** in Firebase Console under **Authentication > Sign-in method**.

### Photo identification fails

- Confirm `ANTHROPIC_API_KEY` was set with `firebase functions:secrets:set ANTHROPIC_API_KEY`.
- Redeploy Functions after setting the secret.
- Confirm the Firebase project is on the Blaze plan.
- Confirm the user is signed in.
- Review Firebase Function logs:

  ```bash
  firebase functions:log
  ```

### Expo dependency mismatch

```bash
npx expo install --fix
npx expo-doctor
```

Do not manually downgrade or mix Expo package versions.

### Metro cache issues

```bash
npx expo start --clear
```

If dependencies were reinstalled, stop Expo and clear caches with:

```bash
rm -rf node_modules/.cache
npm start -- --clear
```

### iOS Simulator says Developer Mode is required

Open **Settings > Privacy & Security > Developer Mode** on the simulator or physical iOS device and enable it, then retry the app.

### Native directories or files are missing

Do not create or edit `ios/` or `android/` manually for this project. Native behavior should be configured through `app.json` and Expo config plugins. Expo generates native directories when a local prebuild or run workflow requires them.

## Project structure

```text
src/app/           Expo Router screens and layouts
src/components/    Reusable UI components
src/constants/     Theme and app constants
src/hooks/         React hooks
src/lib/           Firebase and packing logic
src/services/      Authentication, trips, and items data services
functions/src/     Firebase Callable Function TypeScript
functions/lib/     Generated backend JavaScript
assets/            App icons and images
firestore.rules    Firestore authorization rules
app.json           Expo app configuration
.env.example       Required Firebase environment variable names
```

## Additional backend documentation

See `BACKEND.md` for the architecture, Firestore schema, data flow, and backend setup summary.

## AI use and code attribution

- **Claude Code (Anthropic)** was used throughout development of the app: screens, Firebase services, the Cloud Function, auto-pack logic, and the README's setup sections.
- **Claude (Anthropic)** helped write later features, marked in the code with comments like "(Written with help from Claude, Anthropic.)"
- **Reused code:** the project started from Expo's `create-expo` template.
