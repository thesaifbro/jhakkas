import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";

export interface Category {
  id: string;
  name: string;
  slug: string;
  featured: boolean;
  sort_order: number;
}

let cache: Category[] | null = null;
let inflight: Promise<Category[]> | null = null;

async function load(): Promise<Category[]> {
  if (cache) return cache;
  if (inflight) return inflight;
  inflight = (async () => {
    const { data } = await mongo
      .from("categories" as never)
      .select("id, name, slug, featured, sort_order")
      .order("sort_order")
      .order("name");
    cache = (data as Category[]) || [];
    inflight = null;
    return cache;
  })();
  return inflight;
}

export function invalidateCategories() {
  cache = null;
  inflight = null;
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>(cache || []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let mounted = true;
    load().then((c) => {
      if (mounted) {
        setCategories(c);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return { categories, loading, featured: categories.filter((c) => c.featured) };
}
