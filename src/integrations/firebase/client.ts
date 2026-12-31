import { getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  sendEmailVerification,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  confirmPasswordReset,
  GoogleAuthProvider,
  type ConfirmationResult,
  type User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const firebaseAppName = "jhakkas-firebase-auth";
const backendUrl = (
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV ? "http://localhost:8081" : "https://jhakkasbd.fly.dev")
).replace(/\/+$/, "");

export type AppUser = {
  id: string;
  firebaseUid: string;
  email: string | null;
  phone: string | null;
  displayName: string | null;
  user_metadata: { full_name?: string };
};

type DatabaseSession = {
  access_token: string;
  user_id: string;
  expires_at: number;
};

let cachedSession: (DatabaseSession & { firebaseUid: string }) | null = null;
let sessionRequest: Promise<DatabaseSession & { firebaseUid: string }> | null = null;
let sessionRequestUid: string | null = null;
let phoneConfirmation: ConfirmationResult | null = null;
let phoneRecaptcha: RecaptchaVerifier | null = null;

export function getFirebaseAuth() {
  if (!Object.values(firebaseConfig).every((value) => Boolean(value?.trim()))) {
    throw new Error(
      "Firebase is not configured. Set the VITE_FIREBASE_* variables and reload the app.",
    );
  }
  const app =
    getApps().find((existingApp) => existingApp.name === firebaseAppName) ??
    initializeApp(firebaseConfig, firebaseAppName);
  return getAuth(app);
}

export function getBackendUrl() {
  if (!backendUrl) throw new Error("Set VITE_BACKEND_URL to your Fly.io backend URL.");
  return backendUrl;
}

function toAppUser(user: User, userId: string): AppUser {
  return {
    id: userId,
    firebaseUid: user.uid,
    email: user.email,
    phone: user.phoneNumber,
    displayName: user.displayName,
    user_metadata: user.displayName ? { full_name: user.displayName } : {},
  };
}

export async function getDatabaseSession(
  user: User,
): Promise<DatabaseSession & { firebaseUid: string }> {
  if (
    cachedSession?.firebaseUid === user.uid &&
    cachedSession.expires_at * 1000 > Date.now() + 60_000
  ) {
    return cachedSession;
  }
  if (sessionRequest && sessionRequestUid === user.uid) return sessionRequest;

  sessionRequestUid = user.uid;
  sessionRequest = (async () => {
    const firebaseToken = await user.getIdToken();
    const response = await fetch(`${getBackendUrl()}/auth/session`, {
      method: "POST",
      headers: { Authorization: `Bearer ${firebaseToken}` },
    });
    const payload: unknown = await response.json();
    if (!response.ok) {
      if (response.status === 503) {
        const tokenPayload = JSON.parse(
          decodeURIComponent(
            atob(firebaseToken.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/") ?? "")
              .split("")
              .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`)
              .join(""),
          ),
        ) as { exp?: number };
        const fallbackSession = {
          access_token: firebaseToken,
          user_id: user.uid,
          expires_at:
            typeof tokenPayload.exp === "number"
              ? tokenPayload.exp
              : Math.floor((Date.now() + 55 * 60 * 1000) / 1000),
          firebaseUid: user.uid,
        };
        cachedSession = fallbackSession;
        return fallbackSession;
      }
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "Could not connect your Firebase account to the database.";
      throw new Error(message);
    }
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("user_id" in payload) ||
      typeof payload.user_id !== "string" ||
      !("expires_at" in payload) ||
      typeof payload.expires_at !== "number"
    ) {
      throw new Error("The authentication server returned an invalid session.");
    }
    const session = {
      access_token: firebaseToken,
      user_id: payload.user_id,
      expires_at: payload.expires_at,
      firebaseUid: user.uid,
    } as DatabaseSession & {
      firebaseUid: string;
    };
    cachedSession = session;
    return session;
  })();

  try {
    return await sessionRequest;
  } finally {
    if (sessionRequestUid === user.uid) {
      sessionRequest = null;
      sessionRequestUid = null;
    }
  }
}

export async function getDatabaseAccessToken() {
  if (typeof window === "undefined") return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  return (await getDatabaseSession(user)).access_token;
}

export function listenToFirebaseAuth(callback: (user: AppUser | null, error?: Error) => void) {
  let active = true;
  let currentUid: string | null = null;
  let unsubscribe: (() => void) | undefined;

  try {
    unsubscribe = onAuthStateChanged(getFirebaseAuth(), async (firebaseUser) => {
      currentUid = firebaseUser?.uid ?? null;
      cachedSession = null;
      sessionRequest = null;
      if (!firebaseUser) {
        callback(null);
        return;
      }

      try {
        const session = await getDatabaseSession(firebaseUser);
        if (active && currentUid === firebaseUser.uid) {
          callback(toAppUser(firebaseUser, session.user_id));
        }
      } catch (error) {
        if (active && currentUid === firebaseUser.uid) {
          callback(
            null,
            error instanceof Error
              ? error
              : new Error("Could not initialize the database session."),
          );
        }
      }
    });
  } catch (error) {
    callback(
      null,
      error instanceof Error ? error : new Error("Could not initialize Firebase authentication."),
    );
  }

  return () => {
    active = false;
    unsubscribe?.();
  };
}

export async function createFirebaseEmailAccount(
  email: string,
  password: string,
  fullName: string,
) {
  const result = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
  await updateProfile(result.user, { displayName: fullName });
  await sendEmailVerification(result.user, {
    url: `${window.location.origin}/login`,
  });
  await signOut(getFirebaseAuth());
}

export async function signInWithFirebaseEmail(email: string, password: string) {
  const result = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  await getDatabaseSession(result.user);
}

export async function startFirebasePhoneSignUp(phone: string) {
  const auth = getFirebaseAuth();
  const container = document.getElementById("firebase-phone-recaptcha");
  if (!container)
    throw new Error("Phone verification is unavailable. Please reload and try again.");
  phoneRecaptcha?.clear();
  phoneRecaptcha = new RecaptchaVerifier(auth, container, { size: "invisible" });
  try {
    phoneConfirmation = await signInWithPhoneNumber(auth, phone, phoneRecaptcha);
  } catch (error) {
    phoneRecaptcha.clear();
    phoneRecaptcha = null;
    throw error;
  }
}

export async function verifyFirebasePhoneSignup(code: string, fullName: string) {
  if (!phoneConfirmation) throw new Error("Start phone verification again to receive a new code.");
  const result = await phoneConfirmation.confirm(code);
  if (fullName.trim()) await updateProfile(result.user, { displayName: fullName.trim() });
  phoneConfirmation = null;
  phoneRecaptcha?.clear();
  phoneRecaptcha = null;

  cachedSession = null;
  await getDatabaseSession(result.user);
}

export async function setFirebasePhonePassword(password: string) {
  const user = getFirebaseAuth().currentUser;
  if (!user?.phoneNumber) throw new Error("Verify your phone number before setting a password.");
  const response = await fetch(`${getBackendUrl()}/auth/phone/password/register`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Phone was verified, but password setup failed. Please sign in with Google or contact support.";
    throw new Error(message);
  }
  cachedSession = null;
  await getDatabaseSession(user);
}

export async function signInWithFirebasePhonePassword(phone: string, password: string) {
  const response = await fetch(`${getBackendUrl()}/auth/phone/password/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password }),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Phone sign-in is temporarily unavailable.";
    throw new Error(message);
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("custom_token" in payload) ||
    typeof payload.custom_token !== "string"
  ) {
    throw new Error("The authentication server returned an invalid response.");
  }
  const result = await signInWithCustomToken(getFirebaseAuth(), payload.custom_token);
  cachedSession = null;
  await getDatabaseSession(result.user);
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const auth = getFirebaseAuth();
  try {
    const result = await signInWithPopup(auth, provider);
    cachedSession = null;
    await getDatabaseSession(result.user);
  } catch (error: unknown) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : "";
    if (code === "auth/popup-blocked" || code === "auth/popup-closed-by-user") {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw error;
  }
}

export async function sendFirebasePasswordReset(email: string) {
  await sendPasswordResetEmail(getFirebaseAuth(), email);
}

export async function resendFirebaseEmailVerification() {
  const user = getFirebaseAuth().currentUser;
  if (!user || user.emailVerified) {
    throw new Error("Sign in with your email and password before requesting verification.");
  }
  await sendEmailVerification(user, {
    url: `${window.location.origin}/login`,
  });
}

export async function verifyFirebasePasswordResetCode(code: string) {
  return verifyPasswordResetCode(getFirebaseAuth(), code);
}

export async function confirmFirebasePasswordReset(code: string, password: string) {
  await confirmPasswordReset(getFirebaseAuth(), code, password);
}

export async function updateFirebasePassword(password: string) {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again before changing your password.");
  await updatePassword(user, password);
}

export async function signOutFirebaseUser() {
  cachedSession = null;
  sessionRequest = null;
  await signOut(getFirebaseAuth());
}

export function mapFirebaseUser(user: User, session: DatabaseSession & { firebaseUid: string }) {
  return toAppUser(user, session.user_id);
}
