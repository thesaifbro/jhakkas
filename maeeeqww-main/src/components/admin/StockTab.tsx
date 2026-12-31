import { useEffect, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { Save, Search, Share2 } from "lucide-react";
import type { Tables } from "@/integrations/mongodb/types";

type Product = Tables<"products">;

export function StockTab({ onOpenMetaAds }: { onOpenMetaAds: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Record<string, number>>>({});
  const [catalogDrafts, setCatalogDrafts] = useState<
    Record<string, { enabled: boolean; set: string }>
  >({});
  const [saveError, setSaveError] = useState("");

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await mongo.from("products").select("*").order("name");
    setProducts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  const getDraft = (p: Product): Record<string, number> => {
    if (drafts[p.id]) return drafts[p.id];
    const variant = (p.variant_stock as Record<string, number>) || {};
    const size = (p.size_stock as Record<string, number>) || {};
    return Object.keys(variant).length > 0 ? variant : size;
  };

  const updateDraft = (p: Product, key: string, value: number) => {
    const current = getDraft(p);
    setDrafts({ ...drafts, [p.id]: { ...current, [key]: Math.max(0, value) } });
  };

  const save = async (p: Product) => {
    const draft = getDraft(p);
    setSavingId(p.id);
    const variant = (p.variant_stock as Record<string, number>) || {};
    const useVariant = Object.keys(variant).length > 0;
    const totalLeft = Object.values(draft).reduce((s, n) => s + n, 0);
    const catalogDraft = catalogDrafts[p.id];
    setSaveError("");
    const { error } = await mongo
      .from("products")
      .update({
        ...(drafts[p.id]
          ? {
              ...(useVariant ? { variant_stock: draft } : { size_stock: draft }),
              in_stock: totalLeft > 0,
            }
          : {}),
        ...(catalogDraft
          ? {
              meta_catalog_enabled: catalogDraft.enabled,
              meta_catalog_set: catalogDraft.set,
            }
          : {}),
      })
      .eq("id", p.id);
    if (error) {
      console.error("Failed to save inventory and catalog settings", error);
      setSaveError(`Could not save ${p.name}. Please try again.`);
      setSavingId(null);
      return;
    }
    setSavingId(null);
    const next = { ...drafts };
    delete next[p.id];
    setDrafts(next);
    const nextCatalog = { ...catalogDrafts };
    delete nextCatalog[p.id];
    setCatalogDrafts(nextCatalog);
    void fetch();
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-foreground md:text-3xl">Stock Management</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage inventory per color × size and choose which products appear in Meta catalog ads.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenMetaAds}
          className="flex items-center gap-2 border border-border px-4 py-2 text-xs text-foreground hover:border-gold"
        >
          <Share2 size={14} /> Bulk catalog management
        </button>
      </div>

      {saveError && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {saveError}
        </p>
      )}
      <div className="relative mb-6 max-w-md">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full pl-9 pr-3 py-2.5 border border-border text-sm bg-background focus:outline-none focus:border-gold"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-border bg-card">
          No products found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const draft = getDraft(p);
            const dirty = !!drafts[p.id] || !!catalogDrafts[p.id];
            const catalogDraft = catalogDrafts[p.id] || {
              enabled: p.meta_catalog_enabled,
              set: p.meta_catalog_set,
            };
            const total = Object.values(draft).reduce((s, n) => s + (Number(n) || 0), 0);
            const keys = Object.keys(draft);
            return (
              <div key={p.id} className="bg-card border border-border p-5">
                <div className="flex items-center gap-4 mb-4">
                  {p.image_url && (
                    <img src={p.image_url} alt="" className="w-12 h-14 object-cover bg-secondary" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Total stock: <span className="font-medium text-foreground">{total}</span>
                      {total === 0 && <span className="ml-2 text-destructive">· OUT</span>}
                      {total > 0 && total <= 5 && (
                        <span className="ml-2 text-yellow-600">· LOW</span>
                      )}
                    </p>
                  </div>
                  {dirty && (
                    <button
                      onClick={() => save(p)}
                      disabled={savingId === p.id}
                      className="flex items-center gap-2 px-4 py-2 bg-gold text-primary text-xs letter-wide hover:bg-gold-light disabled:opacity-50"
                    >
                      <Save size={12} /> {savingId === p.id ? "Saving..." : "Save"}
                    </button>
                  )}
                </div>
                <div className="mb-4 grid gap-3 border-y border-border py-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={catalogDraft.enabled}
                      onChange={(event) =>
                        setCatalogDrafts((current) => ({
                          ...current,
                          [p.id]: { ...catalogDraft, enabled: event.target.checked },
                        }))
                      }
                    />
                    Include this product in Meta catalog ads
                  </label>
                  <input
                    value={catalogDraft.set}
                    onChange={(event) =>
                      setCatalogDrafts((current) => ({
                        ...current,
                        [p.id]: { ...catalogDraft, set: event.target.value },
                      }))
                    }
                    placeholder={`Product set (default: ${p.category})`}
                    aria-label={`Meta product set for ${p.name}`}
                    className="w-full border border-border bg-background px-3 py-2 text-xs focus:border-gold focus:outline-none"
                  />
                </div>
                {keys.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    No size/color variants configured. Edit the product first.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                    {keys.map((k) => (
                      <div key={k} className="border border-border p-2">
                        <p className="text-[10px] tracking-widest uppercase text-muted-foreground mb-1 truncate">
                          {k}
                        </p>
                        <input
                          type="number"
                          min={0}
                          value={draft[k] ?? 0}
                          onChange={(e) => updateDraft(p, k, parseInt(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 border border-border text-sm focus:outline-none focus:border-gold"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
