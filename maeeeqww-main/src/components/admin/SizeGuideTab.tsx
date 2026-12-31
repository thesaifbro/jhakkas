import { useEffect, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { Plus, Pencil, Trash2, Save, X } from "lucide-react";

interface SizeChart {
  id: string;
  name: string;
  description: string;
  unit: string;
  headers: string[];
  rows: string[][];
  sort_order: number;
  active: boolean;
}

const empty = (): Partial<SizeChart> => ({
  name: "",
  description: "",
  unit: "inches",
  headers: ["Size", "Chest", "Length"],
  rows: [["S", "", ""]],
  sort_order: 0,
  active: true,
});

export function SizeGuideTab() {
  const [items, setItems] = useState<SizeChart[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<SizeChart> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data } = await mongo
      .from("size_charts" as never)
      .select("*")
      .order("sort_order")
      .order("name");
    setItems((data as SizeChart[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const save = async () => {
    if (!editing?.name) return;
    const payload = {
      name: editing.name.trim(),
      description: editing.description || "",
      unit: editing.unit || "inches",
      headers: editing.headers || [],
      rows: editing.rows || [],
      sort_order: editing.sort_order ?? 0,
      active: editing.active ?? true,
    };
    if (isNew) {
      await mongo.from("size_charts" as never).insert(payload as never);
    } else if (editing.id) {
      await mongo
        .from("size_charts" as never)
        .update(payload as never)
        .eq("id", editing.id);
    }
    setEditing(null);
    setIsNew(false);
    fetchAll();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this size chart?")) return;
    await mongo
      .from("size_charts" as never)
      .delete()
      .eq("id", id);
    fetchAll();
  };

  if (editing) {
    const headers = editing.headers || [];
    const rows = editing.rows || [];

    const updateHeader = (i: number, v: string) => {
      const next = [...headers];
      next[i] = v;
      setEditing({ ...editing, headers: next });
    };
    const addColumn = () => {
      setEditing({
        ...editing,
        headers: [...headers, "Column"],
        rows: rows.map((r) => [...r, ""]),
      });
    };
    const removeColumn = (i: number) => {
      setEditing({
        ...editing,
        headers: headers.filter((_, idx) => idx !== i),
        rows: rows.map((r) => r.filter((_, idx) => idx !== i)),
      });
    };
    const updateCell = (rIdx: number, cIdx: number, v: string) => {
      const next = rows.map((r) => [...r]);
      next[rIdx][cIdx] = v;
      setEditing({ ...editing, rows: next });
    };
    const addRow = () => {
      setEditing({ ...editing, rows: [...rows, headers.map(() => "")] });
    };
    const removeRow = (i: number) => {
      setEditing({ ...editing, rows: rows.filter((_, idx) => idx !== i) });
    };

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">
            {isNew ? "Add Size Chart" : "Edit Size Chart"}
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
        <div className="bg-card border border-border p-6 space-y-5 max-w-4xl">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Chart Name *</label>
              <input
                type="text"
                value={editing.name || ""}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="T-Shirt"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Unit</label>
              <input
                type="text"
                value={editing.unit || ""}
                onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="inches"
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
              placeholder="All measurements in inches..."
            />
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
                checked={editing.active ?? true}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-gold"
              />
              Active (show on public page)
            </label>
          </div>

          <div className="border-t border-border pt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs letter-wide">Table</p>
              <div className="flex gap-2">
                <button
                  onClick={addColumn}
                  className="text-xs px-3 py-1.5 border border-border hover:bg-secondary"
                >
                  + Column
                </button>
                <button
                  onClick={addRow}
                  className="text-xs px-3 py-1.5 border border-border hover:bg-secondary"
                >
                  + Row
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr className="bg-secondary/30">
                    {headers.map((h, i) => (
                      <th key={i} className="p-1 border border-border">
                        <div className="flex items-center gap-1">
                          <input
                            value={h}
                            onChange={(e) => updateHeader(i, e.target.value)}
                            className="w-full px-2 py-1 bg-transparent text-xs font-semibold focus:outline-none"
                          />
                          {headers.length > 1 && (
                            <button
                              onClick={() => removeColumn(i)}
                              className="text-destructive p-1"
                              title="Remove column"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="border border-border p-0">
                          <input
                            value={cell}
                            onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                            className="w-full px-2 py-2 bg-transparent text-xs focus:outline-none focus:bg-gold/5"
                          />
                        </td>
                      ))}
                      <td className="border border-border text-center">
                        <button
                          onClick={() => removeRow(rIdx)}
                          className="text-destructive p-2"
                          title="Remove row"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={save}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
            >
              <Save size={14} /> Save Chart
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
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">Size Guide</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add as many charts as you need (T-Shirt, Pant, Shirt, etc.).
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(empty());
            setIsNew(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gold text-primary text-xs letter-wide hover:bg-gold-light transition-colors"
        >
          <Plus size={14} /> Add Chart
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card border border-border text-center py-16 text-muted-foreground">
          No size charts yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((c) => (
            <div key={c.id} className="bg-card border border-border p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-serif text-xl">{c.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {c.rows.length} rows × {c.headers.length} cols · {c.unit} ·{" "}
                    {c.active ? "Active" : "Hidden"}
                  </p>
                </div>
                <div className="flex gap-1">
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
              </div>
              {c.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
