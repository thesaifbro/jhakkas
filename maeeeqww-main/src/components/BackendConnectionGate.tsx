import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";

const backendUrl = (
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV ? "http://localhost:8081" : "https://jhakkasbd.fly.dev")
).replace(/\/+$/, "");

export function BackendConnectionGate() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const checkConnection = async () => {
      if (!backendUrl) {
        retryTimer = setTimeout(checkConnection, 2500);
        return;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);

      try {
        const response = await fetch(`${backendUrl}/health`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Backend health returned ${response.status}`);
        const health: unknown = await response.json();
        if (
          !health ||
          typeof health !== "object" ||
          !("status" in health) ||
          health.status !== "ok"
        ) {
          throw new Error("Backend health response is invalid");
        }
        if (active) {
          retryTimer = setTimeout(() => setConnected(true), 700);
        }
      } catch {
        if (active) {
          setConnected(false);
          retryTimer = setTimeout(checkConnection, 2500);
        }
      } finally {
        clearTimeout(timeout);
      }
    };

    void checkConnection();
    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  if (connected) return null;

  return (
    <div className="store-connection-gate" role="status" aria-live="polite" aria-busy="true">
      <div className="store-loading-orbit" aria-hidden="true">
        <div className="store-loading-medallion">
          <span className="store-loading-star store-loading-star-top">✦</span>
          <BrandLogo
            compact
            variant="dark"
            className="store-loading-logo"
          />
          <span className="store-loading-spark store-loading-spark-one">✦</span>
          <span className="store-loading-spark store-loading-spark-two">✦</span>
        </div>
        <span className="store-loading-ring store-loading-ring-outer" />
        <span className="store-loading-ring store-loading-ring-inner" />
        <span className="store-loading-orb store-loading-orb-one" />
        <span className="store-loading-orb store-loading-orb-two" />
        <span className="store-loading-orb store-loading-orb-three" />
      </div>
    </div>
  );
}
