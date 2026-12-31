import { useEffect, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { Plus, Pencil, Trash2, Save, X, Star, StarOff } from "lucide-react";
import { invalidateCategories } from "@/hooks/use-categories";

interface Category {
  id: string;
  name: string;
  slug: string;
  featured: boolean;
  sort_order: number;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-");
}

export function CategoriesTab() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data } = await mongo
      .from("categories" as never)
      .select("*")
      .order("sort_order")
      .order("name");
    setItems((data as Category[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const save = async () => {
    if (!editing?.name) return;
    const slug = editing.slug?.trim() || slugify(editing.name);
    if (isNew) {
      await mongo.from("categories" as never).insert({
        name: editing.name.trim(),
        slug,
        featured: editing.featured ?? false,
        sort_order: editing.sort_order ?? 0,
      } as never);
    } else if (editing.id) {
      await mongo
        .from("categories" as never)
        .update({
          name: editing.name.trim(),
          slug,
          featured: editing.featured ?? false,
          sort_order: editing.sort_order ?? 0,
        } as never)
        .eq("id", editing.id);
    }
    invalidateCategories();
    setEditing(null);
    setIsNew(false);
    fetchAll();
  };

  const toggleFeatured = async (c: Category) => {
    await mongo
      .from("categories" as never)
      .update({ featured: !c.featured } as never)
      .eq("id", c.id);
    invalidateCategories();
    fetchAll();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    await mongo
      .from("categories" as never)
      .delete()
      .eq("id", id);
    invalidateCategories();
    fetchAll();
  };

  if (editing) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">
            {isNew ? "Add Category" : "Edit Category"}
          </h1>
          <button
            onClick={() => {
              setEditing(null);
              setIsNew(false);
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>
        <div className="bg-card border border-border p-6 space-y-4 max-w-xl">
          <div>
            <label className="text-xs letter-wide mb-2 block">Name *</label>
            <input
              type="text"
              value={editing.name || ""}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  name: e.target.value,
                  slug: editing.slug || slugify(e.target.value),
                })
              }
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              placeholder="Hoodies"
            />
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">Slug (URL)</label>
            <input
              type="text"
              value={editing.slug || ""}
              onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              placeholder="hoodies"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Must match the product&apos;s &quot;Category&quot; field (e.g. men, women, hoodies).
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Sort Order</label>
              <input
                type="number"
                value={editing.sort_order ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, sort_order: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <label className="flex items-end gap-2 text-sm pb-2">
              <input
                type="checkbox"
                checked={editing.featured ?? false}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                className="accent-gold"
              />
              Featured (show in shop & footer)
            </label>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              onClick={save}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
            >
              <Save size={14} /> Save
            </button>
            <button
              onClick={() => {
                setEditing(null);
                setIsNew(false);
              }}
              className="px-8 py-3 border border-border text-xs letter-wide hover:bg-secondary transition-colors"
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
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">Categories</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Featured categories show in shop search bar and footer.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing({ featured: false, sort_order: 0 });
            setIsNew(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gold text-primary text-xs letter-wide hover:bg-gold-light transition-colors"
        >
          <Plus size={14} /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card border border-border text-center py-16 text-muted-foreground">
          No categories yet. Add one to get started.
        </div>
      ) : (
        <div className="bg-card border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs letter-wide text-muted-foreground">
                <th className="text-left p-4">Name</th>
                <th className="text-left p-4">Slug</th>
                <th className="text-center p-4">Sort</th>
                <th className="text-center p-4">Featured</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id} className="border-b border-border/50 hover:bg-secondary/30">
                  <td className="p-4 font-medium">{c.name}</td>
                  <td className="p-4 text-muted-foreground font-mono">{c.slug}</td>
                  <td className="p-4 text-center">{c.sort_order}</td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => toggleFeatured(c)}
                      className="hover:scale-110 transition-transform"
                    >
                      {c.featured ? (
                        <Star size={16} className="text-gold fill-gold" />
                      ) : (
                        <StarOff size={16} className="text-muted-foreground" />
                      )}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditing(c);
                          setIsNew(false);
                        }}
                        className="p-2 hover:bg-secondary rounded"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => remove(c.id)}
                        className="p-2 hover:bg-destructive/10 text-destructive rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
