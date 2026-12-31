import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, ExternalLink, Megaphone, Search } from "lucide-react";
import { mongo } from "@/integrations/mongodb/client";
import type { Tables } from "@/integrations/mongodb/types";
import { getDatabaseAccessToken } from "@/integrations/firebase/client";

type Product = Tables<"products">;

const backendUrl = (
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV ? "http://localhost:8081" : "https://jhakkasbd.fly.dev")
).replace(/\/+$/, "");

function getStockCount(product: Product) {
  const variantStock = (product.variant_stock as Record<string, number>) || {};
  const sizeStock = (product.size_stock as Record<string, number>) || {};
  const stock = Object.keys(variantStock).length > 0 ? variantStock : sizeStock;
  const count = Object.values(stock).reduce<number>(
    (total, value) => total + Math.max(0, Number(value) || 0),
    0,
  );
  return Object.keys(stock).length > 0 ? count : product.in_stock ? 1 : 0;
}

export function MetaAdsTab({ onOpenInventory }: { onOpenInventory: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [campaignSet, setCampaignSet] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [capiPixelId, setCapiPixelId] = useState("");
  const [capiAccessToken, setCapiAccessToken] = useState("");
  const [capiConfigured, setCapiConfigured] = useState(false);
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage("");
    const [
      { data: productsData, error: productsError },
      { data: settingsData, error: settingError },
    ] =
      await Promise.all([
        mongo.from("products").select("*").order("name"),
        mongo
          .from("site_settings")
          .select("key, value")
          .in("key", ["meta_catalog_store_url", "meta_pixel_id"]),
      ]);

    if (productsError || settingError) {
      console.error("Failed to load Meta catalog settings", productsError ?? settingError);
      setMessage("Could not load catalog data. Check your connection and try again.");
    } else {
      setProducts(productsData || []);
      const storeSetting = settingsData?.find((row) => row.key === "meta_catalog_store_url");
      const pixelSetting = settingsData?.find((row) => row.key === "meta_pixel_id");
      setStoreUrl(
        typeof storeSetting?.value === "string"
          ? storeSetting.value
          : typeof window !== "undefined"
            ? window.location.origin
            : "",
      );
      setCapiPixelId(typeof pixelSetting?.value === "string" ? pixelSetting.value : "");
      try {
        const accessToken = await getDatabaseAccessToken();
        const metaResponse = await fetch(`${backendUrl}/meta/settings`, {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        });
        const metaPayload: unknown = await metaResponse.json().catch(() => null);
        if (metaResponse.ok && metaPayload && typeof metaPayload === "object") {
          if ("pixel_id" in metaPayload && typeof metaPayload.pixel_id === "string") {
            setCapiPixelId(metaPayload.pixel_id);
          }
          if (
            "access_token_configured" in metaPayload &&
            typeof metaPayload.access_token_configured === "boolean"
          ) {
            setCapiConfigured(metaPayload.access_token_configured);
          }
        }
      } catch (error) {
        console.error("Could not load Meta integration settings", error);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter(
      (product) =>
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.meta_catalog_set.toLowerCase().includes(query),
    );
  }, [products, search]);
  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [products],
  );

  const feedUrl = backendUrl ? `${backendUrl}/meta/catalog.csv` : "";
  const selectedVisible = filteredProducts.every((product) => selectedIds.includes(product.id));

  const updateProducts = async (updates: Partial<Product>) => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    setMessage("");
    const { error } = await mongo.from("products").update(updates).in("id", selectedIds);
    if (error) {
      console.error("Failed to update Meta catalog products", error);
      setMessage("Could not update the selected products. Please try again.");
    } else {
      setProducts((current) =>
        current.map((product) =>
          selectedIds.includes(product.id) ? { ...product, ...updates } : product,
        ),
      );
      setSelectedIds([]);
      setMessage("Selected products updated.");
    }
    setSaving(false);
  };

  const updateProduct = async (product: Product, updates: Partial<Product>) => {
    setSaving(true);
    setMessage("");
    const { error } = await mongo.from("products").update(updates).eq("id", product.id);
    if (error) {
      console.error("Failed to update Meta catalog product", error);
      setMessage(`Could not update ${product.name}. Please try again.`);
    } else {
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? { ...item, ...updates } : item)),
      );
    }
    setSaving(false);
  };

  const updateCategory = async (enabled: boolean) => {
    if (!selectedCategory) return;
    const ids = products
      .filter((product) => product.category === selectedCategory)
      .map((product) => product.id);
    if (ids.length === 0) return;
    setSaving(true);
    setMessage("");
    const updates: Partial<Product> = {
      meta_catalog_enabled: enabled,
      meta_catalog_set: selectedCategory,
    };
    const { error } = await mongo.from("products").update(updates).in("id", ids);
    if (error) {
      console.error("Failed to update Meta catalog category", error);
      setMessage(`Could not update ${selectedCategory}. Please try again.`);
    } else {
      setProducts((current) =>
        current.map((product) =>
          ids.includes(product.id) ? { ...product, ...updates } : product,
        ),
      );
      setMessage(`${selectedCategory}: ${enabled ? "included" : "excluded"} for Meta catalog.`);
    }
    setSaving(false);
  };

  const saveMetaIntegration = async () => {
    if (!/^\d+$/.test(capiPixelId)) {
      setMessage("Enter a valid Meta Pixel ID.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const accessToken = await getDatabaseAccessToken();
      const response = await fetch(`${backendUrl}/meta/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          pixel_id: capiPixelId,
          access_token: capiAccessToken,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const errorMessage =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not save Meta integration.";
        throw new Error(errorMessage);
      }
      setCapiAccessToken("");
      setCapiConfigured(true);
      await mongo
        .from("site_settings")
        .upsert(
          [
            { key: "meta_pixel_id", value: capiPixelId },
            { key: "meta_pixel_enabled", value: "true" },
          ],
          { onConflict: "key" },
        );
      setMessage("Meta integration settings saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save Meta integration.",
      );
    } finally {
      setSaving(false);
    }
  };

  const saveStoreUrl = async () => {
    let normalizedUrl: string;
    try {
      const parsed = new URL(storeUrl.trim());
      if (
        parsed.protocol !== "https:" &&
        !(import.meta.env.DEV && parsed.hostname === "localhost")
      ) {
        throw new Error("The storefront URL must use HTTPS.");
      }
      normalizedUrl = parsed.origin;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Enter a valid storefront URL.");
      return;
    }

    setSaving(true);
    setMessage("");
    const { error } = await mongo
      .from("site_settings")
      .upsert({ key: "meta_catalog_store_url", value: normalizedUrl }, { onConflict: "key" });
    if (error) {
      console.error("Failed to save Meta catalog storefront URL", error);
      setMessage("Could not save the storefront URL. Please try again.");
    } else {
      setStoreUrl(normalizedUrl);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      setMessage("Storefront URL saved.");
    }
    setSaving(false);
  };

  const copyFeedUrl = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setMessage("Catalog feed URL copied.");
    } catch (error) {
      console.error("Could not copy Meta catalog feed URL", error);
      setMessage("Could not copy the feed URL. Copy it from the link below.");
    }
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.3em] text-gold">Ads & Catalog</p>
          <h1 className="font-serif text-2xl text-foreground md:text-3xl">Meta Ads & Catalog</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Choose individual products or manage many together. Catalog availability follows the
            inventory counts below.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenInventory}
          className="border border-border px-4 py-2 text-xs text-foreground hover:border-gold"
        >
          Manage inventory
        </button>
      </div>

      <section className="mb-6 border border-border bg-card p-5">
        <h2 className="mb-5 text-lg font-medium">Meta Integration Settings</h2>
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <label className="mb-2 flex items-center justify-between text-sm font-medium">
              <span>Meta Pixel</span>
              <span className="text-[10px] uppercase tracking-widest text-green-500">
                {capiPixelId ? "Required" : "Required"}
              </span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={capiPixelId}
              onChange={(event) =>
                setCapiPixelId(event.target.value.replace(/\D/g, "").slice(0, 20))
              }
              placeholder="Enter Meta Pixel ID"
              className="w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-gold"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Pixel ID for website tracking and catalog matching.
            </p>
          </div>
          <div>
            <label className="mb-2 text-sm font-medium">
              Conversions API Access Token
            </label>
            <input
              type="password"
              value={capiAccessToken}
              onChange={(event) => setCapiAccessToken(event.target.value)}
              placeholder={
                capiConfigured
                  ? "Token already configured"
                  : "Enter Conversions API access token"
              }
              className="w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-gold"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Server-side event tracking. Leave blank to keep the existing token.
            </p>
          </div>
        </div>
        <div className="mt-5 border-t border-border pt-5">
          <h3 className="mb-3 text-sm font-medium">Tracking Events</h3>
          <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
            {["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase"].map(
              (event) => (
                <label key={event} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/20 text-green-500">
                    ✓
                  </span>
                  {event}
                </label>
              ),
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveMetaIntegration()}
              className="bg-gold px-4 py-2.5 text-xs text-primary disabled:opacity-50"
            >
              Save integration
            </button>
          </div>
        </div>
      </section>

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <section className="border border-border bg-card p-5">
          <h2 className="mb-2 flex items-center gap-2 font-medium">
            <Megaphone size={16} className="text-gold" /> Catalog feed
          </h2>
          <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
            Save your public storefront URL, then add the feed URL to Meta Commerce Manager as a
            scheduled data source. Meta Ads Manager can use the synced catalog for product and
            multi-product ads.
          </p>
          <label className="mb-2 block text-[10px] uppercase tracking-widest text-muted-foreground">
            Public storefront URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={storeUrl}
              onChange={(event) => setStoreUrl(event.target.value)}
              placeholder="https://your-store.com"
              className="min-w-0 flex-1 border border-border bg-background px-3 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={saveStoreUrl}
              disabled={saving}
              className="bg-gold px-4 py-2.5 text-xs text-primary disabled:opacity-50"
            >
              {saved ? "Saved" : "Save URL"}
            </button>
          </div>
          {feedUrl ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <a
                href={feedUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all text-gold underline underline-offset-2"
              >
                {feedUrl}
              </a>
              <button
                type="button"
                onClick={copyFeedUrl}
                aria-label="Copy catalog feed URL"
                className="p-1 text-muted-foreground hover:text-foreground"
              >
                <Copy size={14} />
              </button>
              <a
                href={feedUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Open catalog feed"
                className="p-1 text-muted-foreground hover:text-foreground"
              >
                <ExternalLink size={14} />
              </a>
            </div>
          ) : (
            <p className="mt-4 text-xs text-destructive">
              Set VITE_BACKEND_URL to your Fly.io backend URL to expose the live catalog feed.
            </p>
          )}
        </section>

        <section className="border border-border bg-card p-5">
          <h2 className="mb-2 font-medium">Run product ads in Meta</h2>
          <ol className="list-inside list-decimal space-y-2 text-xs leading-relaxed text-muted-foreground">
            <li>
              Enable Meta Pixel in Store Settings and use the same product IDs in the catalog.
            </li>
            <li>Add the feed above in Commerce Manager and schedule regular updates.</li>
            <li>
              Create a Sales campaign in Meta Ads Manager and choose products from the catalog.
            </li>
          </ol>
          <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
            This controls catalog eligibility and feed data; campaign budget, audience, and launch
            are configured in Meta Ads Manager. Pixel tracking still requires visitor ad-cookie
            consent.
          </p>
        </section>
      </div>

      <section className="mb-6 border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[220px] flex-1">
            <h2 className="mb-2 font-medium">Category catalog controls</h2>
            <p className="mb-3 text-xs text-muted-foreground">
              Include or exclude every product in a category and assign it to a Meta product set.
            </p>
            <label className="mb-2 block text-[10px] uppercase tracking-widest text-muted-foreground">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className="w-full border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-gold"
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving || !selectedCategory}
              onClick={() => void updateCategory(true)}
              className="border border-border px-3 py-2.5 text-xs disabled:opacity-50"
            >
              Include category
            </button>
            <button
              type="button"
              disabled={saving || !selectedCategory}
              onClick={() => void updateCategory(false)}
              className="border border-border px-3 py-2.5 text-xs disabled:opacity-50"
            >
              Exclude category
            </button>
          </div>
        </div>
      </section>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-serif text-xl">Products in catalog</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {
              products.filter(
                (product) =>
                  product.meta_catalog_enabled && Boolean(product.image_url || product.images[0]),
              ).length
            }{" "}
            feed-ready · {products.filter((product) => product.meta_catalog_enabled).length} enabled
            · {products.length} total
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving || selectedIds.length === 0}
            onClick={() => void updateProducts({ meta_catalog_enabled: true })}
            className="border border-border px-3 py-2 text-xs disabled:opacity-50"
          >
            Include selected
          </button>
          <button
            type="button"
            disabled={saving || selectedIds.length === 0}
            onClick={() => void updateProducts({ meta_catalog_enabled: false })}
            className="border border-border px-3 py-2 text-xs disabled:opacity-50"
          >
            Exclude selected
          </button>
          <button
            type="button"
            disabled={saving || selectedIds.length === 0 || !campaignSet.trim()}
            onClick={() => void updateProducts({ meta_catalog_set: campaignSet.trim() })}
            className="border border-border px-3 py-2 text-xs disabled:opacity-50"
          >
            Assign set
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 border border-border bg-card px-3">
          <Search size={14} className="text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products, categories or sets..."
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </label>
        <input
          value={campaignSet}
          onChange={(event) => setCampaignSet(event.target.value)}
          placeholder="Campaign / product set name"
          className="border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-gold sm:w-72"
        />
      </div>

      {message && (
        <p role="status" className="mb-4 text-sm text-muted-foreground">
          {message}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gold border-t-transparent" />
        </div>
      ) : products.length === 0 ? (
        <div className="border border-border bg-card py-12 text-center text-sm text-muted-foreground">
          No products found.
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="border border-border bg-card py-12 text-center text-sm text-muted-foreground">
          No matching products.
        </div>
      ) : (
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-secondary/40 text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="p-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible products"
                    checked={selectedVisible}
                    onChange={(event) =>
                      setSelectedIds((current) =>
                        event.target.checked
                          ? Array.from(new Set([...current, ...filteredProducts.map((p) => p.id)]))
                          : current.filter((id) => !filteredProducts.some((p) => p.id === id)),
                      )
                    }
                  />
                </th>
                <th className="p-3">Product</th>
                <th className="p-3">Inventory</th>
                <th className="p-3">Catalog</th>
                <th className="p-3">Product set</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const stock = getStockCount(product);
                const image = product.image_url || product.images[0];
                return (
                  <tr key={product.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${product.name}`}
                        checked={selectedIds.includes(product.id)}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, product.id]
                              : current.filter((id) => id !== product.id),
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {image && (
                          <img src={image} alt="" className="h-12 w-10 bg-secondary object-cover" />
                        )}
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs capitalize text-muted-foreground">
                            {product.category} · ৳{product.price.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={stock > 0 && product.in_stock ? "" : "text-destructive"}>
                        {stock > 0 && product.in_stock ? `${stock} available` : "Out of stock"}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={product.meta_catalog_enabled}
                        aria-label={`${product.meta_catalog_enabled ? "Exclude" : "Include"} ${product.name} from Meta catalog`}
                        disabled={saving}
                        onClick={() =>
                          void updateProduct(product, {
                            meta_catalog_enabled: !product.meta_catalog_enabled,
                          })
                        }
                        className={`rounded-full px-3 py-1 text-xs disabled:opacity-50 ${
                          product.meta_catalog_enabled
                            ? "bg-gold/20 text-foreground"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {product.meta_catalog_enabled ? "Included" : "Excluded"}
                      </button>
                    </td>
                    <td className="p-3">
                      <span className="text-xs text-muted-foreground">
                        {product.meta_catalog_set || product.category}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
