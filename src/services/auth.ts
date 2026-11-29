import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

/** Rejects if `p` hasn't settled in `ms`, so a stuck Firestore write can't fail silently. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(
      () =>
        reject({ code: "unavailable", message: "Firestore write timed out" }),
      ms,
    );
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

/** Writes users/{uid} { displayName, email, createdAt }. */
async function createProfile(user: User, displayName: string) {
  try {
    await withTimeout(
      setDoc(doc(db, "users", user.uid), {
        displayName: displayName.trim(),
        email: user.email ?? "",
        createdAt: serverTimestamp(),
      }),
      10000,
    );
  } catch (e) {
    console.error("Could not write users/" + user.uid, e);
    throw e;
  }
}

/** Backfills users/{uid} for accounts that don't have one yet. */
export async function ensureProfile(user: User) {
  const profileRef = doc(db, "users", user.uid);
  const snap = await getDoc(profileRef);
  if (!snap.exists()) {
    await createProfile(
      user,
      user.displayName ?? user.email?.split("@")[0] ?? "",
    );
    return;
  }

  const existing = snap.data();
  const displayName =
    user.displayName ??
    existing.displayName ??
    existing.name ??
    user.email?.split("@")[0] ??
    "";
  await setDoc(
    profileRef,
    {
      displayName,
      email: user.email ?? existing.email ?? "",
      name: deleteField(),
    },
    { merge: true },
  );
}

export async function signUp(
  displayName: string,
  email: string,
  password: string,
) {
  const cred = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  await updateProfile(cred.user, { displayName: displayName.trim() });
  await createProfile(cred.user, displayName);
  return cred.user;
}

export async function logIn(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  // Backfills the profile for accounts created before it was being saved.
  ensureProfile(cred.user).catch((e) =>
    console.error("ensureProfile failed", e),
  );
  return cred.user;
}

export const logOut = () => signOut(auth);

export const subscribeAuth = (cb: (user: User | null) => void) =>
  onAuthStateChanged(auth, cb);

/** Turns Firebase auth error codes into messages a person can act on. */
export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/missing-password":
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/email-already-in-use":
      return "An account with that email already exists. Try logging in.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "permission-denied":
      return "Account created, but saving your profile was blocked by Firestore rules. Deploy firestore.rules.";
    case "unavailable":
      return "Account created, but Firestore couldn't be reached. Is the database created?";
    case "auth/network-request-failed":
      return "Network error. Check your connection.";
    default:
      return "Something went wrong. Please try again.";
  }
}
