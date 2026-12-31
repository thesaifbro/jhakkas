import { useCallback, useSyncExternalStore } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  slug: string;
}

const STORAGE_KEY = "jhakkas_cart";

function getStored(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

let items: CartItem[] = getStored();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function setItems(next: CartItem[]) {
  items = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function getSnapshot() {
  return items;
}
const EMPTY: CartItem[] = [];
function getServerSnapshot() {
  return EMPTY;
}

// Cross-tab sync
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      items = getStored();
      emit();
    }
  });
}

export function useCart() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const addItem = useCallback((item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
    const quantity = item.quantity || 1;
    trackMetaEvent("AddToCart", {
      content_ids: [item.productId],
      content_type: "product",
      content_name: item.name,
      value: item.price * quantity,
      currency: "BDT",
    });
    const existing = items.find(
      (i) => i.productId === item.productId && i.size === item.size && i.color === item.color,
    );
    if (existing) {
      setItems(items.map((i) => (i === existing ? { ...i, quantity: i.quantity + quantity } : i)));
    } else {
      setItems([...items, { ...item, quantity }]);
    }
  }, []);

  const removeItem = useCallback((productId: string, size: string, color: string) => {
    setItems(
      items.filter((i) => !(i.productId === productId && i.size === size && i.color === color)),
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, size: string, color: string, quantity: number) => {
      if (quantity <= 0) {
        setItems(
          items.filter((i) => !(i.productId === productId && i.size === size && i.color === color)),
        );
        return;
      }
      setItems(
        items.map((i) =>
          i.productId === productId && i.size === size && i.color === color
            ? { ...i, quantity }
            : i,
        ),
      );
    },
    [],
  );

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = state.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = state.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return {
    items: state,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice,
  };
}
