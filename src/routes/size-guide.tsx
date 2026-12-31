import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { Ruler } from "lucide-react";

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

export const Route = createFileRoute("/size-guide")({
  head: () => ({
    meta: [
      { title: "Size Guide — Jhakkas" },
      { name: "description", content: "Find your perfect fit with our complete size guide." },
    ],
  }),
  component: SizeGuidePage,
});

function SizeGuidePage() {
  const { settings } = useSiteSettings();
  const [charts, setCharts] = useState<SizeChart[]>([]);
  const [loading, setLoading] = useState(true);

  const eyebrow = getSetting(settings, "page_size_eyebrow", "Find Your Fit");
  const title = getSetting(settings, "page_size_title", "Size Guide");
  const intro = getSetting(
    settings,
    "page_size_body",
    "All measurements are in inches. Pick the size closest to your measurements. Between sizes? Size up for a relaxed streetwear fit.",
  );

  useEffect(() => {
    mongo
      .from("size_charts" as never)
      .select("*")
      .eq("active", true)
      .order("sort_order")
      .order("name")
      .then(({ data }) => {
        setCharts((data as SizeChart[]) || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-cream">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="eyebrow text-gold mb-3">{eyebrow}</p>
          <h1 className="display-xl text-foreground mb-4">{title}</h1>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto font-light leading-relaxed whitespace-pre-line">
            {intro}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : charts.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            No size charts available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {charts.map((chart) => (
              <div
                key={chart.id}
                className="bg-card border border-border rounded-none p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-none bg-gold/10 flex items-center justify-center">
                    <Ruler size={16} className="text-gold" strokeWidth={1.6} />
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl text-foreground">{chart.name}</h2>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mt-0.5">
                      Measurements in {chart.unit}
                    </p>
                  </div>
                </div>

                {chart.description && (
                  <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                    {chart.description}
                  </p>
                )}

                <div className="overflow-x-auto -mx-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        {chart.headers.map((h, i) => (
                          <th
                            key={i}
                            className="px-3 py-3 text-left text-[11px] tracking-[0.15em] uppercase text-muted-foreground font-medium"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {chart.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={`border-b border-border/40 ${rIdx % 2 === 0 ? "" : "bg-secondary/20"}`}
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3 py-3 ${cIdx === 0 ? "font-mono font-semibold text-foreground" : "text-foreground/80"}`}
                            >
                              {cell || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <p className="text-xs text-muted-foreground font-light">
            Still unsure? WhatsApp us your measurements and we&apos;ll recommend a size.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}
