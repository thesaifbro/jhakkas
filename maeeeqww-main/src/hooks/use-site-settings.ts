import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";

export type SiteSettings = Record<string, string>;

let cache: SiteSettings | null = null;
let inflight: Promise<SiteSettings> | null = null;

async function loadSettings(): Promise<SiteSettings> {
  if (cache) return cache;
  if (inflight) return inflight;
  inflight = (async () => {
    const { data } = await mongo.from("site_settings").select("key, value");
    const out: SiteSettings = {};
    (data || []).forEach((row) => {
      if (typeof row.value === "string") out[row.key] = row.value;
      else if (row.value != null) out[row.key] = JSON.stringify(row.value);
    });
    cache = out;
    inflight = null;
    return out;
  })();
  return inflight;
}

export function invalidateSiteSettings() {
  cache = null;
  inflight = null;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(cache || {});
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let mounted = true;
    loadSettings().then((s) => {
      if (mounted) {
        setSettings(s);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return { settings, loading };
}

export function getSetting(settings: SiteSettings, key: string, fallback: string): string {
  return settings[key] && settings[key].trim() ? settings[key] : fallback;
}
