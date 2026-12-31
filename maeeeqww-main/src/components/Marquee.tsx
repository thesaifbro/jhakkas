import { useEffect, useState } from "react";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";

const DEFAULT_TEXT =
  "✦ LIMITED EDITION ✦ FREE SHIPPING ✦ HANDCRAFTED ✦ EXCLUSIVE DROPS ✦ 10% DISCOUNT";
const DEFAULT_SPEED = 40;

export function Marquee({
  variant = "compact",
  speedKey,
}: {
  variant?: "compact" | "huge" | "luxury";
  /** Optional setting key to read speed from. Defaults to "marquee_speed". */
  speedKey?: string;
} = {}) {
  const { settings } = useSiteSettings();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const enabled = getSetting(settings, "marquee_enabled", "true") !== "false";
  const key = speedKey || "marquee_speed";
  const speedRaw = getSetting(settings, key, String(DEFAULT_SPEED));
  const speedNum = Math.max(4, Math.min(120, Number(speedRaw) || DEFAULT_SPEED));

  const adminText = getSetting(settings, "marquee_text", DEFAULT_TEXT);
  const text = mounted ? adminText : DEFAULT_TEXT;

  const effectiveDuration = mounted ? speedNum : DEFAULT_SPEED;
  const durationStyle = {
    ["--marquee-duration" as never]: `${effectiveDuration}s`,
  } as React.CSSProperties;

  if (!enabled) return null;

  if (variant === "luxury") {
    // Minimal, premium thin marquee — for under hero. Editorial fashion style.
    const chunks = text
      .split(/\s*[★✦●·•|]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    return (
      <div className="bg-ink text-bone/85 overflow-hidden border-y border-white/5">
        <div className="ticker-track py-3.5 md:py-4" style={durationStyle} suppressHydrationWarning>
          {Array.from({ length: 10 }).map((_, i) => (
            <span
              key={i}
              className="font-sans-tight text-[10px] md:text-[11px] tracking-[0.32em] uppercase inline-flex items-center whitespace-nowrap"
              suppressHydrationWarning
            >
              {chunks.map((chunk, j) => (
                <span key={j} className="inline-flex items-center">
                  <span className="mx-8 md:mx-12">{chunk}</span>
                  <span className="text-blu/70 text-[6px]">●</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "huge") {
    return (
      <div className="bg-ink text-bone overflow-hidden border-y-2 border-ink py-4 md:py-6">
        <div
          className="ticker-track ticker-track-fast"
          style={durationStyle}
          suppressHydrationWarning
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="font-display text-[14vw] md:text-[10vw] leading-none mx-6 inline-flex items-center gap-6 uppercase"
              suppressHydrationWarning
            >
              {text}
              <span className="text-orng">●</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ink text-bone overflow-hidden border-b border-white/10">
      <div
        className="ticker-track ticker-track-fast py-2.5"
        style={durationStyle}
        suppressHydrationWarning
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <span
            key={i}
            className="font-mono-street text-[11px] tracking-[0.2em] uppercase mx-6 inline-flex items-center gap-3 whitespace-nowrap"
            suppressHydrationWarning
          >
            <span className="text-orng">★</span>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
