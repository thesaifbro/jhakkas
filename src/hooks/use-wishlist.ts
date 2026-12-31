import { useEffect, useSyncExternalStore, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";

export interface WishlistItem {
  id: string;
  product_id: string;
  created_at: string;
}

// ============= Global shared store (single source of truth) =============
let items: WishlistItem[] = [];
let loading = false;
let currentUserId: string | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function loadFor(userId: string | null) {
  if (userId === currentUserId && (items.length > 0 || !loading)) {
    // already loaded for this user (or empty and not currently loading)
    if (!loading) return;
  }
  if (userId !== currentUserId) {
    currentUserId = userId;
    items = [];
    emit();
  }
  if (!userId) {
    loading = false;
    inflight = null;
    return;
  }
  if (inflight) return inflight;
  loading = true;
  emit();
  inflight = (async () => {
    const { data } = await mongo
      .from("wishlists")
      .select("id, product_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    items = data || [];
    loading = false;
    inflight = null;
    emit();
  })();
  return inflight;
}

const snapshot = { items, loading };
function getSnapshot() {
  // Return stable reference when nothing changed
  if (snapshot.items !== items || snapshot.loading !== loading) {
    snapshot.items = items;
    snapshot.loading = loading;
  }
  return snapshot;
}

export function useWishlist() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  useEffect(() => {
    loadFor(userId);
  }, [userId]);

  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const isInWishlist = useCallback(
    (productId: string) => state.items.some((i) => i.product_id === productId),
    [state.items],
  );

  const toggle = useCallback(
    async (productId: string) => {
      if (!userId) return { ok: false, reason: "auth" as const };
      const existing = items.find((i) => i.product_id === productId);
      if (existing) {
        await mongo.from("wishlists").delete().eq("id", existing.id);
        items = items.filter((i) => i.id !== existing.id);
        emit();
        return { ok: true, added: false };
      }
      const { data } = await mongo
        .from("wishlists")
        .insert({ user_id: userId, product_id: productId })
        .select("id, product_id, created_at")
        .single();
      if (data) {
        items = [data, ...items];
        emit();
      }
      return { ok: true, added: true };
    },
    [userId],
  );

  const remove = useCallback(
    async (productId: string) => {
      if (!userId) return;
      const existing = items.find((i) => i.product_id === productId);
      if (!existing) return;
      await mongo.from("wishlists").delete().eq("id", existing.id);
      items = items.filter((i) => i.id !== existing.id);
      emit();
    },
    [userId],
  );

  const refresh = useCallback(() => loadFor(userId), [userId]);

  return {
    items: state.items,
    loading: state.loading,
    isInWishlist,
    toggle,
    remove,
    refresh,
    count: state.items.length,
  };
}
