// Firebase error codes never reach a person. Each one becomes a plain sentence.
const MESSAGES: Record<string, string> = {
  "auth/invalid-email": "That email address does not look right.",
  "auth/user-disabled": "This account has been switched off. Please contact support.",
  "auth/user-not-found": "Email or password is not correct.",
  "auth/wrong-password": "Email or password is not correct.",
  "auth/invalid-credential": "Email or password is not correct.",
  "auth/invalid-login-credentials": "Email or password is not correct.",
  "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
  "auth/weak-password": "Please choose a stronger password with at least 8 characters.",
  "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
  "auth/network-request-failed": "No internet connection. Please check it and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before signing in.",
  "auth/cancelled-popup-request": "The Google window was closed before signing in.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/account-exists-with-different-credential": "This email is already used with another sign-in method.",
  "auth/requires-recent-login": "Please sign in again to do that.",
  "auth/unauthorized-domain": "Sign-in is not allowed on this address yet.",
  "auth/operation-not-allowed": "This sign-in method is not switched on yet.",
};

export function authError(e: unknown): string {
  const code = typeof e === "object" && e && "code" in e ? String((e as { code: unknown }).code) : "";
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
