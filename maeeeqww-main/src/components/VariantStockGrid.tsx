interface VariantStockGridProps {
  colors: string[];
  sizes: string[];
  value: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
}

export function VariantStockGrid({ colors, sizes, value, onChange }: VariantStockGridProps) {
  if (colors.length === 0 || sizes.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground italic">
        Add at least one color and one size first to set per-variant stock.
      </p>
    );
  }

  const setCell = (color: string, size: string, qty: number) => {
    const key = `${color}|${size}`;
    const next = { ...value, [key]: Math.max(0, qty) };
    onChange(next);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className="border border-border p-2 text-left bg-secondary text-[10px] tracking-[0.15em] uppercase font-light">
              Color \ Size
            </th>
            {sizes.map((s) => (
              <th
                key={s}
                className="border border-border p-2 bg-secondary text-[10px] tracking-[0.15em] uppercase font-light min-w-[70px]"
              >
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {colors.map((color) => (
            <tr key={color}>
              <td className="border border-border p-2 font-medium text-[11px] bg-secondary/40">
                {color}
              </td>
              {sizes.map((size) => {
                const key = `${color}|${size}`;
                const qty = value[key] ?? 0;
                return (
                  <td key={size} className="border border-border p-1">
                    <input
                      type="number"
                      min={0}
                      value={qty}
                      onChange={(e) => setCell(color, size, parseInt(e.target.value) || 0)}
                      className={`w-full px-2 py-1.5 text-center text-sm focus:outline-none focus:ring-1 focus:ring-gold bg-transparent ${
                        qty === 0 ? "text-muted-foreground/50" : "text-foreground"
                      }`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px] text-muted-foreground mt-2 font-light">
        Set how many units are available for each color + size combination. 0 = out of stock.
      </p>
    </div>
  );
}
