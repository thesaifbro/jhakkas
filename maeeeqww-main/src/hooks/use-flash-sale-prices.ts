import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";

interface FlashSaleProduct {
  product_id: string;
  sale_price: number;
}

// Returns: { [productId]: salePrice } for all currently active flash sales.
export function useFlashSalePrices() {
  const [map, setMap] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const nowIso = new Date().toISOString();
      const { data: sales } = await mongo
        .from("flash_sales" as never)
        .select("id, starts_at, ends_at, active")
        .eq("active", true)
        .lte("starts_at", nowIso)
        .gt("ends_at", nowIso);
      const ids = ((sales as Array<{ id: string }>) || []).map((s) => s.id);
      if (ids.length === 0) {
        if (!cancelled) setMap({});
        return;
      }
      const { data: links } = await mongo
        .from("flash_sale_products" as never)
        .select("product_id, sale_price")
        .in("flash_sale_id", ids);
      const next: Record<string, number> = {};
      ((links as FlashSaleProduct[]) || []).forEach((l) => {
        // Keep the lowest price across overlapping sales
        if (next[l.product_id] === undefined || l.sale_price < next[l.product_id]) {
          next[l.product_id] = l.sale_price;
        }
      });
      if (!cancelled) setMap(next);
    };
    load();
    const id = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return map;
}
