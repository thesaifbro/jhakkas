import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { useAuth } from "@/hooks/use-auth";
import { useWishlist } from "@/hooks/use-wishlist";
import { mongo } from "@/integrations/mongodb/client";
import type { Tables } from "@/integrations/mongodb/types";
import { Heart, ArrowLeft, LogIn } from "lucide-react";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: "Wishlist — Jhakkas" },
      {
        name: "description",
        content: "Your saved Jhakkas pieces — all your wishlist items in one place.",
      },
    ],
  }),
  component: WishlistPage,
});

type Product = Tables<"products">;

function WishlistPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading: wishLoading } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => {
    if (!user) {
      setProducts([]);
      return;
    }
    if (items.length === 0) {
      setProducts([]);
      return;
    }
    setLoadingProducts(true);
    const ids = items.map((i) => i.product_id);
    mongo
      .from("products")
      .select("*")
      .in("id", ids)
      .then(({ data }) => {
        const map = new Map((data || []).map((p) => [p.id, p]));
        const ordered = ids.map((id) => map.get(id)).filter(Boolean) as Product[];
        setProducts(ordered);
        setLoadingProducts(false);
      });
  }, [items, user]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-6 h-6 border-2 border-blu border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Logged out — show a friendly sign-in prompt instead of redirecting away
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 pt-32 md:pt-40 pb-20">
          <div className="max-w-2xl mx-auto px-6 lg:px-10 text-center">
            <p className="eyebrow text-blu mb-3">Saved for later</p>
            <h1 className="display-lg text-foreground mb-6">Your Wishlist</h1>
            <div className="bg-card border border-border rounded-2xl p-10 md:p-16">
              <Heart
                size={48}
                className="mx-auto text-muted-foreground/30 mb-5"
                strokeWidth={1.4}
              />
              <h2 className="display-md text-foreground mb-3">Sign in to view your wishlist</h2>
              <p className="text-sm text-muted-foreground mb-8 max-w-md mx-auto">
                Log in to save your favourite Jhakkas pieces and find them all in one place.
              </p>
              <Link to="/login" className="btn-street inline-flex items-center gap-2">
                <LogIn size={16} strokeWidth={2.4} /> Sign in
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-32 md:pt-40 pb-20">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-foreground/60 hover:text-blu transition-colors font-mono-street text-[11px] tracking-[0.18em] uppercase mb-8"
          >
            <ArrowLeft size={14} /> Continue shopping
          </Link>

          <div className="flex items-end justify-between mb-10 gap-4 flex-wrap">
            <div>
              <p className="eyebrow text-blu mb-3">Saved for later</p>
              <h1 className="display-lg text-foreground">Your Wishlist</h1>
              <p className="text-sm text-muted-foreground mt-3">
                {items.length} {items.length === 1 ? "item" : "items"} saved
              </p>
            </div>
          </div>

          {wishLoading || loadingProducts ? (
            <div className="flex justify-center py-20">
              <div className="w-6 h-6 border-2 border-blu border-t-transparent rounded-full animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-10 md:p-16 text-center">
              <Heart
                size={48}
                className="mx-auto text-muted-foreground/30 mb-5"
                strokeWidth={1.4}
              />
              <h2 className="display-md text-foreground mb-3">Your wishlist is empty</h2>
              <p className="text-sm text-muted-foreground mb-8 max-w-md mx-auto">
                Tap the heart on any product to save it here for later.
              </p>
              <Link to="/shop" className="btn-street">
                Browse the drop
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-8">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
