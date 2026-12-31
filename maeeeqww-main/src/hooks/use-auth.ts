import { useCallback, useSyncExternalStore } from "react";
import {
  confirmFirebasePasswordReset,
  createFirebaseEmailAccount,
  listenToFirebaseAuth,
  resendFirebaseEmailVerification,
  sendFirebasePasswordReset,
  setFirebasePhonePassword,
  signInWithFirebaseEmail,
  signInWithFirebasePhonePassword,
  signInWithGoogle as firebaseGoogleSignIn,
  signOutFirebaseUser,
  startFirebasePhoneSignUp,
  updateFirebasePassword,
  verifyFirebasePhoneSignup,
  verifyFirebasePasswordResetCode,
  type AppUser,
} from "@/integrations/firebase/client";

type AuthState = {
  user: AppUser | null;
  loading: boolean;
  error: string | null;
};

let state: AuthState = { user: null, loading: true, error: null };
const listeners = new Set<() => void>();
let initialized = false;
let stopAuthListener: (() => void) | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function setState(next: AuthState) {
  state = next;
  emit();
}

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  stopAuthListener = listenToFirebaseAuth((user, error) => {
    setState({
      user,
      loading: false,
      error: error?.message ?? null,
    });
  });
}

function subscribe(listener: () => void) {
  init();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopAuthListener?.();
      stopAuthListener = null;
      initialized = false;
    }
  };
}

function getSnapshot() {
  return state;
}

const SERVER_STATE: AuthState = { user: null, loading: true, error: null };
function getServerSnapshot() {
  return SERVER_STATE;
}

export function useAuth() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const signUp = useCallback(async (identifier: string, password: string, fullName: string) => {
    if (identifier.includes("@")) {
      await createFirebaseEmailAccount(identifier, password, fullName);
      return { needsPhoneVerification: false };
    }
    await startFirebasePhoneSignUp(identifier);
    return { needsPhoneVerification: true };
  }, []);

  const verifyPhoneSignUp = useCallback(async (code: string, fullName: string) => {
    await verifyFirebasePhoneSignup(code, fullName);
  }, []);

  const setPhonePassword = useCallback(async (password: string) => {
    await setFirebasePhonePassword(password);
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    if (identifier.includes("@")) {
      await signInWithFirebaseEmail(identifier, password);
    } else {
      await signInWithFirebasePhonePassword(identifier, password);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await firebaseGoogleSignIn();
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendFirebasePasswordReset(email);
  }, []);

  const resendEmailVerification = useCallback(async () => {
    await resendFirebaseEmailVerification();
  }, []);

  const verifyPasswordResetCode = useCallback(async (code: string) => {
    return verifyFirebasePasswordResetCode(code);
  }, []);

  const confirmPasswordReset = useCallback(async (code: string, password: string) => {
    await confirmFirebasePasswordReset(code, password);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    await updateFirebasePassword(password);
  }, []);

  const signOut = useCallback(async () => {
    await signOutFirebaseUser();
  }, []);

  return {
    ...current,
    signUp,
    signIn,
    verifyPhoneSignUp,
    setPhonePassword,
    signInWithGoogle,
    resetPassword,
    resendEmailVerification,
    verifyPasswordResetCode,
    confirmPasswordReset,
    updatePassword,
    signOut,
  };
}
