"use client";

import { create } from "zustand";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { SUPERADMIN_EMAIL, firebase } from "./firebase";
import type { Role } from "./roles";

export interface AuthUser { uid: string; email: string; name: string; photo: string | null; verified: boolean }

interface AuthState {
  ready: boolean;
  user: AuthUser | null;
  /** Stored role from the profile document. The superadmin is decided separately, by verified email. */
  storedRole: Role;
  set: (p: Partial<AuthState>) => void;
}

export const useAuth = create<AuthState>()((set) => ({ ready: false, user: null, storedRole: "user", set: (p) => set(p) }));

export const toAuthUser = (u: User): AuthUser => ({ uid: u.uid, email: (u.email ?? "").toLowerCase(), name: u.displayName ?? (u.email ?? "").split("@")[0], photo: u.photoURL, verified: u.emailVerified });

/** The role the app shows. The superadmin email only counts when it is verified, the same test the Firestore rules use. */
export const roleOf = (user: AuthUser | null, stored: Role): Role =>
  user?.verified && user.email === SUPERADMIN_EMAIL ? "superadmin" : user?.verified ? stored : "user";

const need = () => {
  const fb = firebase();
  if (!fb) throw Object.assign(new Error("not configured"), { code: "auth/operation-not-allowed" });
  return fb;
};

/** Creates the profile on first verified sign-in and keeps the basics up to date afterwards. */
export async function ensureProfile(user: User) {
  const fb = firebase();
  if (!fb || !user.emailVerified) return;
  const ref = doc(fb.db, "users", user.uid);
  const existing = await getDoc(ref).catch(() => null);
  if (existing && !existing.exists()) {
    await setDoc(ref, {
      displayName: user.displayName ?? (user.email ?? "").split("@")[0],
      email: (user.email ?? "").toLowerCase(),
      photoURL: user.photoURL ?? null,
      provider: user.providerData[0]?.providerId === "google.com" ? "google" : "email",
      emailVerified: true,
      role: "user",
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    }).catch(() => undefined);
  } else if (existing) {
    await updateDoc(ref, { lastLoginAt: serverTimestamp(), emailVerified: true, displayName: user.displayName ?? existing.data().displayName ?? "", photoURL: user.photoURL ?? null }).catch(() => undefined);
  }
}

export async function signInGoogle() {
  const { auth } = need();
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  return toAuthUser(result.user);
}

export async function signInEmail(email: string, password: string) {
  const { auth } = need();
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toAuthUser(result.user);
}

/** Creates the account, sends the verification email and keeps the person signed in so the verify screen can check on it. */
export async function registerEmail(name: string, email: string, password: string) {
  const { auth } = need();
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(result.user, { displayName: name.trim() });
  await sendEmailVerification(result.user, { url: `${window.location.origin}/login` });
  return toAuthUser(result.user);
}

export async function resendVerification() {
  const { auth } = need();
  if (!auth.currentUser) throw Object.assign(new Error("signed out"), { code: "auth/requires-recent-login" });
  await sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/login` });
}

/** Asks Firebase for the latest state, for the "I have verified" button. Returns whether the email is verified now. */
export async function checkVerified() {
  const { auth } = need();
  if (!auth.currentUser) return false;
  await reload(auth.currentUser);
  await auth.currentUser.getIdToken(true); // the new token carries email_verified for the Firestore rules
  const u = auth.currentUser;
  useAuth.getState().set({ user: toAuthUser(u) });
  if (u.emailVerified) await ensureProfile(u);
  return u.emailVerified;
}

export async function sendReset(email: string) {
  const { auth } = need();
  await sendPasswordResetEmail(auth, email.trim(), { url: `${window.location.origin}/login` });
}

export async function signOutUser() {
  const fb = firebase();
  if (fb) await fbSignOut(fb.auth);
}
