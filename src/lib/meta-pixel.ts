export type MetaPixelEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase";

type MetaPixelData = Record<string, string | number | string[]>;
type MetaFbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: (...args: unknown[]) => void;
  loaded: boolean;
  version: string;
};

const pendingEvents: Array<{
  event: MetaPixelEvent;
  data?: MetaPixelData;
  eventId: string;
}> = [];
let pixelActive = false;
let capiActive = false;
let metaPixelId = "";
const backendUrl = (
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV ? "http://localhost:8081" : "https://jhakkasbd.fly.dev")
).replace(/\/+$/, "");

declare global {
  interface Window {
    fbq?: MetaFbq;
    _fbq?: MetaFbq;
  }
}

export const META_PIXEL_CONSENT_KEY = "jhakkas_meta_pixel_consent";

export function setMetaPixelActive(active: boolean) {
  pixelActive = active;
  if (!active) pendingEvents.length = 0;
}

export function configureMetaConversionsApi(active: boolean, pixelId = "") {
  capiActive = active;
  metaPixelId = pixelId.trim();
}

function createEventId(event: MetaPixelEvent) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${event}_${crypto.randomUUID()}`;
  }
  return `${event}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function sendConversionsApiEvent(
  event: MetaPixelEvent,
  data: MetaPixelData | undefined,
  eventId: string,
) {
  if (!capiActive || !backendUrl) return;
  try {
    await fetch(`${backendUrl}/meta/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_name: event,
        event_id: eventId,
        pixel_id: metaPixelId || undefined,
        event_source_url:
          typeof window !== "undefined" ? window.location.href : undefined,
        custom_data: data,
      }),
    });
  } catch (error) {
    console.warn("Meta Conversions API event failed", error);
  }
}

export function hasMetaPixelConsent() {
  return (
    typeof window !== "undefined" &&
    window.localStorage.getItem(META_PIXEL_CONSENT_KEY) === "granted"
  );
}

export function trackMetaEvent(event: MetaPixelEvent, data?: MetaPixelData) {
  if (!hasMetaPixelConsent()) return;
  const eventId = createEventId(event);

  if (!pixelActive || !window.fbq) {
    pendingEvents.push({ event, data, eventId });
  } else {
    if (data) window.fbq("track", event, data, { eventID: eventId });
    else window.fbq("track", event, undefined, { eventID: eventId });
  }
  void sendConversionsApiEvent(event, data, eventId);
}

export function setMetaPixelConsent(consent: "granted" | "denied") {
  window.localStorage.setItem(META_PIXEL_CONSENT_KEY, consent);
  if (consent === "granted") {
    window.fbq?.("consent", "grant");
  } else {
    setMetaPixelActive(false);
    window.fbq?.("consent", "revoke");
    for (const cookie of ["_fbp", "_fbc"]) {
      document.cookie = `${cookie}=; Max-Age=0; path=/; SameSite=Lax`;
    }
  }
  window.dispatchEvent(new Event("meta-pixel-consent-change"));
}

export function initializeMetaPixel(pixelId: string) {
  if (typeof window === "undefined" || !/^\d+$/.test(pixelId)) return;

  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as MetaFbq;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  window.fbq("init", pixelId);
  while (pendingEvents.length > 0) {
    const pending = pendingEvents.shift();
    if (!pending) continue;
    if (pending.data) {
      window.fbq("track", pending.event, pending.data, { eventID: pending.eventId });
    } else {
      window.fbq("track", pending.event, undefined, { eventID: pending.eventId });
    }
  }
}
