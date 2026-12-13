import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  type User,
  type Unsubscribe,
} from "firebase/auth";
import { getFirebaseAuth } from "./firebase";
import { saveUserDoc } from "@/lib/services/userService";

export async function signIn(
  email: string,
  password: string,
  rememberMe = true
) {
  const auth = getFirebaseAuth();
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence
  );
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signUp(
  email: string,
  password: string,
  displayName?: string,
  isTestUser = false
) {
  const auth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const name = displayName?.trim() || email.split("@")[0];
  await updateProfile(cred.user, { displayName: name });
  await saveUserDoc({
    uid: cred.user.uid,
    displayName: name,
    email: cred.user.email || email,
    role: isTestUser ? "test" : "owner",
    isTestUser,
  });
  return cred;
}

export async function signOut() {
  const auth = getFirebaseAuth();
  return firebaseSignOut(auth);
}

export async function resetPassword(email: string) {
  const auth = getFirebaseAuth();
  return sendPasswordResetEmail(auth, email);
}

export async function updateUserProfile(data: {
  displayName?: string;
  photoURL?: string;
}) {
  const auth = getFirebaseAuth();
  if (!auth.currentUser) {
    throw new Error("No authenticated user");
  }
  return updateProfile(auth.currentUser, data);
}

export function subscribeToAuthChanges(
  callback: (user: User | null) => void
): Unsubscribe {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}
