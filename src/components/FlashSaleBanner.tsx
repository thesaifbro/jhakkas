import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { Zap, X } from "lucide-react";

interface FlashSale {
  id: string;
  name: string;
  banner_text: string;
  starts_at: string;
  ends_at: string;
  active: boolean;
  show_global_banner: boolean;
}

function fmt(n: number) {
  return String(n).padStart(2, "0");
}

export function FlashSaleBanner() {
  const [sale, setSale] = useState<FlashSale | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await mongo
        .from("flash_sales" as never)
        .select("*")
        .eq("active", true)
        .eq("show_global_banner", true)
        .order("starts_at", { ascending: false })
        .limit(1);
      const arr = (data as FlashSale[]) || [];
      const active = arr.find((s) => {
        const t = Date.now();
        return new Date(s.starts_at).getTime() <= t && new Date(s.ends_at).getTime() > t;
      });
      setSale(active || null);
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const endsAt = sale?.ends_at;
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sale?.ends_at]);

  if (!sale || closed) return null;

  const remainMs = new Date(sale.ends_at).getTime() - now;
  if (remainMs <= 0) return null;

  const totalSec = Math.floor(remainMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  return (
    <div className="fixed top-0 left-0 right-0 z-[55] bg-orng text-ink shadow-md">
      <div className="max-w-[1500px] mx-auto px-4 py-2 flex items-center justify-center gap-2 md:gap-4 text-center">
        <Zap size={14} strokeWidth={2.5} className="shrink-0" />
        <p className="font-mono-street text-[10px] md:text-xs tracking-[0.15em] uppercase font-bold truncate">
          <span className="hidden sm:inline">{sale.banner_text || sale.name} — </span>
          <span className="sm:hidden">{sale.name} </span>
          <span className="font-mono-street">
            {days > 0 && `${days}D `}
            {fmt(hours)}:{fmt(mins)}:{fmt(secs)}
          </span>
        </p>
        <button
          onClick={() => setClosed(true)}
          aria-label="Close"
          className="shrink-0 p-1 hover:bg-ink/10 rounded-full"
        >
          <X size={13} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
