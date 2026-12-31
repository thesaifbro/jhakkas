import { useEffect, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { Plus, Pencil, Trash2, X, Save, Zap } from "lucide-react";
import type { Tables } from "@/integrations/mongodb/types";

type FlashSale = Tables<"flash_sales">;
type Product = Tables<"products">;

interface SaleProductRow {
  id: string;
  flash_sale_id: string;
  product_id: string;
  sale_price: number;
}

export function FlashSalesTab() {
  const [sales, setSales] = useState<FlashSale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [saleProducts, setSaleProducts] = useState<Record<string, SaleProductRow[]>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<FlashSale> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [editingItems, setEditingItems] = useState<Record<string, number | "">>({});

  const fetch = useCallback(async () => {
    setLoading(true);
    const [{ data: s }, { data: p }, { data: sp }] = await Promise.all([
      mongo.from("flash_sales").select("*").order("starts_at", { ascending: false }),
      mongo.from("products").select("id, name, slug, price, image_url").order("name"),
      mongo.from("flash_sale_products").select("*"),
    ]);
    setSales((s as FlashSale[]) || []);
    setProducts((p as Product[]) || []);
    const map: Record<string, SaleProductRow[]> = {};
    ((sp as SaleProductRow[]) || []).forEach((row) => {
      if (!map[row.flash_sale_id]) map[row.flash_sale_id] = [];
      map[row.flash_sale_id].push(row);
    });
    setSaleProducts(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const startEdit = (sale: FlashSale | null) => {
    if (sale) {
      setEditing(sale);
      setIsNew(false);
      const items: Record<string, number | ""> = {};
      (saleProducts[sale.id] || []).forEach((sp) => {
        items[sp.product_id] = sp.sale_price;
      });
      setEditingItems(items);
    } else {
      const now = new Date();
      const ends = new Date(now.getTime() + 24 * 3600 * 1000);
      setEditing({
        name: "",
        description: "",
        banner_text: "",
        active: true,
        show_global_banner: true,
        starts_at: now.toISOString(),
        ends_at: ends.toISOString(),
      });
      setIsNew(true);
      setEditingItems({});
    }
  };

  const save = async () => {
    if (!editing?.name || !editing.starts_at || !editing.ends_at) return;
    let saleId = editing.id;
    if (isNew) {
      const { data, error } = await mongo
        .from("flash_sales")
        .insert({
          name: editing.name,
          description: editing.description || null,
          banner_text: editing.banner_text || null,
          active: editing.active ?? true,
          show_global_banner: editing.show_global_banner ?? true,
          starts_at: editing.starts_at,
          ends_at: editing.ends_at,
        })
        .select()
        .single();
      if (error) {
        console.error("Failed to create flash sale", error);
        return;
      }
      saleId = data?.id;
    } else {
      const { error } = await mongo
        .from("flash_sales")
        .update({
          name: editing.name,
          description: editing.description || null,
          banner_text: editing.banner_text || null,
          active: editing.active,
          show_global_banner: editing.show_global_banner,
          starts_at: editing.starts_at,
          ends_at: editing.ends_at,
        })
        .eq("id", editing.id!);
      if (error) {
        console.error("Failed to update flash sale", error);
        return;
      }
    }
    if (saleId) {
      const { error: deleteError } = await mongo
        .from("flash_sale_products")
        .delete()
        .eq("flash_sale_id", saleId);
      if (deleteError) {
        console.error("Failed to replace flash sale products", deleteError);
        return;
      }
      const rows = Object.entries(editingItems)
        .filter(([, price]) => price !== "" && Number(price) > 0)
        .map(([product_id, price]) => ({
          flash_sale_id: saleId!,
          product_id,
          sale_price: Number(price),
        }));
      if (rows.length > 0) {
        const { error: insertError } = await mongo.from("flash_sale_products").insert(rows);
        if (insertError) {
          console.error("Failed to save flash sale products", insertError);
          return;
        }
      }
    }
    setEditing(null);
    setIsNew(false);
    fetch();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this flash sale?")) return;
    const { error } = await mongo.from("flash_sales").delete().eq("id", id);
    if (error) {
      console.error("Failed to delete flash sale", error);
      return;
    }
    fetch();
  };

  if (editing) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">
            {isNew ? "Create Flash Sale" : "Edit Flash Sale"}
          </h1>
          <button
            onClick={() => setEditing(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>

        <div className="bg-card border border-border p-6 space-y-4 max-w-3xl">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Name *</label>
              <input
                type="text"
                value={editing.name || ""}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="Eid Mega Sale"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Banner Text</label>
              <input
                type="text"
                value={editing.banner_text || ""}
                onChange={(e) => setEditing({ ...editing, banner_text: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="⚡ FLASH SALE — UP TO 50% OFF"
              />
            </div>
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">Description</label>
            <textarea
              value={editing.description || ""}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Starts At *</label>
              <input
                type="datetime-local"
                value={
                  editing.starts_at ? new Date(editing.starts_at).toISOString().slice(0, 16) : ""
                }
                onChange={(e) =>
                  setEditing({ ...editing, starts_at: new Date(e.target.value).toISOString() })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Ends At *</label>
              <input
                type="datetime-local"
                value={editing.ends_at ? new Date(editing.ends_at).toISOString().slice(0, 16) : ""}
                onChange={(e) =>
                  setEditing({ ...editing, ends_at: new Date(e.target.value).toISOString() })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.active ?? true}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-gold"
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.show_global_banner ?? true}
                onChange={(e) => setEditing({ ...editing, show_global_banner: e.target.checked })}
                className="accent-gold"
              />
              Show global countdown banner
            </label>
          </div>

          <div>
            <label className="text-xs letter-wide mb-2 block">
              Products on Sale (set sale price; leave blank to skip)
            </label>
            <div className="border border-border max-h-96 overflow-y-auto">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 border-b border-border/50 last:border-0"
                >
                  {p.image_url && (
                    <img src={p.image_url} alt="" className="w-10 h-12 object-cover bg-secondary" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Regular: ৳{p.price.toLocaleString()}
                    </p>
                  </div>
                  <input
                    type="number"
                    placeholder="Sale price"
                    value={editingItems[p.id] ?? ""}
                    onChange={(e) =>
                      setEditingItems({
                        ...editingItems,
                        [p.id]: e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    className="w-32 px-2 py-1.5 border border-border text-sm focus:outline-none focus:border-gold"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={save}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
            >
              <Save size={14} /> Save Flash Sale
            </button>
            <button
              onClick={() => setEditing(null)}
              className="px-8 py-3 border border-border text-xs letter-wide hover:bg-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">Flash Sales</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Time-limited sales with countdown banner and per-product discounts.
          </p>
        </div>
        <button
          onClick={() => startEdit(null)}
          className="flex items-center gap-2 px-6 py-3 bg-gold text-primary text-xs letter-wide hover:bg-gold-light transition-colors"
        >
          <Plus size={14} /> New Flash Sale
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : sales.length === 0 ? (
        <div className="bg-card border border-border text-center py-16 text-muted-foreground">
          No flash sales yet. Create one to launch a countdown campaign.
        </div>
      ) : (
        <div className="space-y-3">
          {sales.map((s) => {
            const now = new Date();
            const start = new Date(s.starts_at);
            const end = new Date(s.ends_at);
            const live = s.active && start <= now && end > now;
            const status = !s.active
              ? "Disabled"
              : end <= now
                ? "Ended"
                : start > now
                  ? "Scheduled"
                  : "Live";
            const items = saleProducts[s.id] || [];
            return (
              <div key={s.id} className="bg-card border border-border p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <Zap size={16} className={live ? "text-gold" : "text-muted-foreground"} />
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {start.toLocaleString()} → {end.toLocaleString()} · {items.length} products
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-xs rounded ${
                      live
                        ? "bg-green-100 text-green-800"
                        : status === "Scheduled"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {status}
                  </span>
                  <div className="flex gap-1">
                    <button onClick={() => startEdit(s)} className="p-2 hover:bg-secondary rounded">
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => remove(s.id)}
                      className="p-2 hover:bg-destructive/10 text-destructive rounded"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
