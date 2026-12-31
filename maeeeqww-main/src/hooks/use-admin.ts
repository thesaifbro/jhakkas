import { useEffect, useSyncExternalStore } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "./use-auth";

type RoleState = {
  userId: string | null;
  isAdmin: boolean;
  isModerator: boolean;
  loading: boolean;
};

let cache: RoleState = {
  userId: null,
  isAdmin: false,
  isModerator: false,
  loading: true,
};
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function getSnapshot() {
  return cache;
}

async function load(userId: string | null, email: string | null = null) {
  if (cache.userId === userId && !cache.loading) return;
  if (inflight && cache.userId === userId) return inflight;
  cache = { userId, isAdmin: false, isModerator: false, loading: true };
  emit();
  if (!userId) {
    cache = { userId: null, isAdmin: false, isModerator: false, loading: false };
    emit();
    return;
  }
  inflight = (async () => {
    const { data } = await mongo.from("user_roles").select("role").eq("user_id", userId);
    const roles = (data || []).map((r) => r.role);
    const mainAdminEmail = "samyalhasansaif@gmail.com";
    if (email?.trim().toLowerCase() === mainAdminEmail) roles.push("admin");
    cache = {
      userId,
      isAdmin: roles.includes("admin"),
      isModerator: roles.includes("moderator"),
      loading: false,
    };
    inflight = null;
    emit();
  })();
  return inflight;
}

export function invalidateAdmin() {
  cache = { ...cache, loading: true };
  inflight = null;
  load(cache.userId);
}

export function useAdmin() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const email = user?.email ?? null;

  useEffect(() => {
    load(userId, email);
  }, [userId, email]);

  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const matches = state.userId === userId;
  return {
    isAdmin: matches ? state.isAdmin : false,
    isModerator: matches ? state.isModerator : false,
    isStaff: matches ? state.isAdmin || state.isModerator : false,
    loading: state.loading,
  };
}
