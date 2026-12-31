import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { mongo } from "@/integrations/mongodb/client";
import { Grid2X2, Search, SlidersHorizontal, X } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import type { Tables } from "@/integrations/mongodb/types";
import { useCategories } from "@/hooks/use-categories";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop — Jhakkas" },
      {
        name: "description",
        content: "Browse the full Jhakkas collection. Menswear, womenswear, and new arrivals.",
      },
      { property: "og:title", content: "Shop — Jhakkas" },
      { property: "og:description", content: "Browse the full Jhakkas collection." },
    ],
  }),
  component: ShopPage,
});

type Product = Tables<"products">;

function getInitialCategory(): string {
  if (typeof window === "undefined") return "all";
  const sp = new URLSearchParams(window.location.search);
  return sp.get("category") || "all";
}

function ShopPage() {
  const { categories: allCategories } = useCategories();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>(getInitialCategory());
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileCols, setMobileCols] = useState<1 | 2 | 4>(2);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("category");
    if (cat) setCategory(cat);
  }, []);

  useEffect(() => {
    mongo
      .from("products")
      .select("*")
      .eq("in_stock", true)
      .order("sort_order")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setProducts(data || []);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    let result = [...products];
    if (category !== "all") result = result.filter((p) => p.category === category);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
      );
    }
    if (sortBy === "price-low") result.sort((a, b) => a.price - b.price);
    if (sortBy === "price-high") result.sort((a, b) => b.price - a.price);
    return result;
  }, [products, category, searchQuery, sortBy]);

  const categories = useMemo(
    () => [
      { value: "all", label: "All" },
      ...allCategories.map((c) => ({ value: c.slug, label: c.name })),
    ],
    [allCategories],
  );

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-cream">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-xs letter-wide text-gold mb-3">Our Collection</p>
          <h1 className="font-serif text-4xl md:text-5xl text-foreground mb-4">The Shop</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Explore our curated selection of fashion pieces.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-6 border-b border-border">
          <div className="relative flex-1 max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
            />
          </div>
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 bg-transparent border border-border text-xs focus:outline-none focus:border-gold"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="md:hidden flex items-center gap-2 px-3 py-2.5 border border-border text-xs"
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
          </div>
        </div>

        {/* Category pills — under search bar */}
        <div className="mb-8 -mx-6 px-6 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 min-w-max">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={`px-5 py-2 text-[11px] tracking-[0.18em] uppercase font-mono-street rounded-full border transition-all duration-300 whitespace-nowrap ${
                  category === cat.value
                    ? "bg-ink text-bone border-ink shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)]"
                    : "bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/40"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {filtersOpen && (
          <div className="md:hidden mb-8 p-4 bg-cream border border-border animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs letter-wide">Category</span>
              <button onClick={() => setFiltersOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => {
                    setCategory(cat.value);
                    setFiltersOpen(false);
                  }}
                  className={`px-3 py-1.5 text-xs transition-colors ${category === cat.value ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 mb-8">
          <p className="text-xs text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
          <button
            type="button"
            onClick={() => setMobileCols((cols) => (cols === 2 ? 4 : cols === 4 ? 1 : 2))}
            className="md:hidden inline-flex items-center gap-2 px-3 py-2 border border-border text-[10px] tracking-[0.18em] uppercase text-foreground"
            aria-label={`Switch product grid (currently ${mobileCols} per row)`}
          >
            <Grid2X2 size={14} />{" "}
            {mobileCols === 2 ? "4 Grid" : mobileCols === 4 ? "1 Grid" : "2 Grid"}
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-blu border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length > 0 ? (
          <div
            className={`grid ${mobileCols === 1 ? "grid-cols-1" : mobileCols === 2 ? "grid-cols-2" : "grid-cols-4"} sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-10`}
          >
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="font-serif text-2xl text-foreground mb-2">No products found</p>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters or search query.
            </p>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
