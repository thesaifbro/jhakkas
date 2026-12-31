import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { useSiteSettings } from "@/hooks/use-site-settings";
import {
  initializeMetaPixel,
  META_PIXEL_CONSENT_KEY,
  configureMetaConversionsApi,
  setMetaPixelActive,
  setMetaPixelConsent,
  trackMetaEvent,
} from "@/lib/meta-pixel";

export function MetaPixelIntegration() {
  const { settings } = useSiteSettings();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [consent, setConsent] = useState<"granted" | "denied" | null>(null);
  const [showConsent, setShowConsent] = useState(false);
  const enabled = settings.meta_pixel_enabled === "true";
  const pixelId = settings.meta_pixel_id?.trim() ?? "";
  const capiEnabled = settings.meta_capi_enabled === "true";

  useEffect(() => {
    configureMetaConversionsApi(
      enabled && consent === "granted" && /^\d+$/.test(pixelId) && capiEnabled,
      pixelId,
    );
  }, [enabled, consent, pixelId, capiEnabled]);

  useEffect(() => {
    const readConsent = () => {
      const current = window.localStorage.getItem(META_PIXEL_CONSENT_KEY);
      setConsent(current === "granted" || current === "denied" ? current : null);
    };
    readConsent();
    window.addEventListener("meta-pixel-consent-change", readConsent);
    return () => window.removeEventListener("meta-pixel-consent-change", readConsent);
  }, []);

  useEffect(() => {
    setMetaPixelActive(enabled && consent === "granted" && /^\d+$/.test(pixelId));
  }, [enabled, consent, pixelId]);

  useEffect(() => {
    if (!enabled || consent !== "granted" || !/^\d+$/.test(pixelId)) return;
    initializeMetaPixel(pixelId);
  }, [enabled, consent, pixelId]);

  useEffect(() => {
    if (
      pathname !== "/admin" &&
      !pathname.startsWith("/admin/") &&
      enabled &&
      consent === "granted" &&
      /^\d+$/.test(pixelId)
    ) {
      trackMetaEvent("PageView");
    }
  }, [pathname, enabled, consent, pixelId]);

  useEffect(() => {
    if (consent === null) setShowConsent(true);
  }, [consent]);

  if (!enabled || !/^\d+$/.test(pixelId)) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[100] max-w-sm">
      {showConsent && (
        <section
          aria-label="Advertising cookies"
          className="mb-3 rounded-md border border-border bg-background p-4 shadow-xl"
        >
          <p className="text-sm font-medium text-foreground">Your privacy choices</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            With your permission, we use Meta Pixel to measure ads and improve product
            recommendations. You can change this choice at any time.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMetaPixelConsent("granted");
                setShowConsent(false);
              }}
              className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground"
            >
              Allow
            </button>
            <button
              type="button"
              onClick={() => {
                setMetaPixelConsent("denied");
                setShowConsent(false);
              }}
              className="rounded border border-border px-3 py-2 text-xs text-foreground"
            >
              Decline
            </button>
          </div>
        </section>
      )}
      {!showConsent && consent !== null && (
        <button
          type="button"
          onClick={() => setShowConsent(true)}
          className="rounded border border-border bg-background/95 px-3 py-2 text-xs text-foreground shadow"
        >
          Privacy choices
        </button>
      )}
    </div>
  );
}
