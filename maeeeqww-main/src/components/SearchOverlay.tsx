import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, X, ArrowRight } from "lucide-react";
import { mongo } from "@/integrations/mongodb/client";
import type { Tables } from "@/integrations/mongodb/types";

type Product = Tables<"products">;

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

function formatPrice(p: number) {
  return `৳${p.toLocaleString()}`;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
      // Featured products shown as suggestions when no query
      mongo
        .from("products")
        .select("*")
        .eq("featured", true)
        .eq("in_stock", true)
        .order("sort_order")
        .order("created_at", { ascending: false })
        .limit(8)
        .then(({ data }) => setFeatured(data || []));
    } else {
      document.body.style.overflow = "";
      setQuery("");
      setResults([]);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      const q = query.trim();
      const { data } = await mongo
        .from("products")
        .select("*")
        .or(`name.ilike.%${q}%,description.ilike.%${q}%,category.ilike.%${q}%`)
        .limit(20);
      setResults(data || []);
      setLoading(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] animate-fade-in" style={{ animationDuration: "0.25s" }}>
      <div className="absolute inset-0 bg-primary/85 backdrop-blur-md" onClick={onClose} />
      <div className="relative h-full flex flex-col">
        {/* Top bar */}
        <div className="bg-background border-b border-border">
          <div className="max-w-[900px] mx-auto px-6 py-6 md:py-8">
            <div className="flex items-center gap-4">
              <Search size={20} className="text-gold flex-shrink-0" strokeWidth={1.5} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for products, categories..."
                className="flex-1 bg-transparent border-0 text-lg md:text-xl font-light focus:outline-none placeholder:text-muted-foreground/40"
              />
              <button onClick={onClose} className="btn-icon-luxury" aria-label="Close search">
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <p className="eyebrow text-muted-foreground/50 mt-3 ml-9">
              {query ? (loading ? "Searching..." : `${results.length} results`) : "Type to search"}
            </p>
          </div>
        </div>

        {/* Results scroll area */}
        <div className="flex-1 overflow-y-auto bg-background/95 scrollbar-thin">
          <div className="max-w-[900px] mx-auto px-6 py-6">
            {!query && (
              <div className="py-4">
                <p className="eyebrow text-gold mb-4 text-center">Featured Suggestions</p>
                {featured.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-10">
                    No featured products yet.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {featured.map((p) => (
                      <Link
                        key={p.id}
                        to="/product/$productId"
                        params={{ productId: p.slug || p.id }}
                        onClick={onClose}
                        className="flex items-center gap-5 p-4 hover:bg-cream/60 transition-colors group"
                      >
                        <div className="w-24 h-32 md:w-28 md:h-36 bg-secondary flex-shrink-0 overflow-hidden">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base md:text-lg font-light text-foreground truncate group-hover:text-gold transition-colors">
                            {p.name}
                          </p>
                          <p className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground mt-1.5">
                            {p.category}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className="text-base md:text-lg font-light">
                            {formatPrice(p.price)}
                          </span>
                          <ArrowRight
                            size={16}
                            className="text-muted-foreground group-hover:text-gold group-hover:translate-x-1 transition-all"
                            strokeWidth={1.5}
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {query && !loading && results.length === 0 && (
              <div className="text-center py-20">
                <p className="font-display text-3xl text-foreground mb-2">Nothing found</p>
                <p className="text-sm text-muted-foreground">Try a different keyword.</p>
              </div>
            )}

            <div className="space-y-1">
              {results.map((p) => (
                <Link
                  key={p.id}
                  to="/product/$productId"
                  params={{ productId: p.slug || p.id }}
                  onClick={onClose}
                  className="flex items-center gap-5 p-4 hover:bg-cream/60 transition-colors group"
                >
                  <div className="w-24 h-32 md:w-28 md:h-36 bg-secondary flex-shrink-0 overflow-hidden">
                    {p.image_url && (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-base md:text-lg font-light text-foreground truncate group-hover:text-gold transition-colors">
                      {p.name}
                    </p>
                    <p className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground mt-1.5">
                      {p.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-base md:text-lg font-light">{formatPrice(p.price)}</span>
                    <ArrowRight
                      size={16}
                      className="text-muted-foreground group-hover:text-gold group-hover:translate-x-1 transition-all"
                      strokeWidth={1.5}
                    />
                  </div>
                </Link>
              ))}
            </div>

            {results.length > 0 && (
              <div className="mt-8 text-center">
                <Link to="/shop" onClick={onClose} className="btn-ghost-luxury">
                  View All in Shop <ArrowRight size={12} strokeWidth={1.5} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
