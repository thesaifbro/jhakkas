import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { ProductReviews } from "@/components/ProductReviews";
import { WishlistButton } from "@/components/WishlistButton";
import { mongo } from "@/integrations/mongodb/client";
import { useCart } from "@/hooks/use-cart";
import {
  ShoppingBag,
  Minus,
  Plus,
  Star,
  Check,
  Truck,
  RotateCcw,
  Shield,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { toast } from "sonner";
import type { Tables } from "@/integrations/mongodb/types";
import { trackMetaEvent } from "@/lib/meta-pixel";

export const Route = createFileRoute("/product/$productId")({
  component: ProductDetailPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="display-lg mb-4">Product Not Found</h1>
        <Link to="/shop" className="btn-outline-luxury">
          Back to Shop
        </Link>
      </div>
    </div>
  ),
});

type Product = Tables<"products">;

function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [reviewStats, setReviewStats] = useState({ avg: 0, count: 0 });
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setLoading(true);
    mongo
      .from("products")
      .select("*")
      .eq("slug", productId)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          mongo
            .from("products")
            .select("*")
            .eq("id", productId)
            .single()
            .then(({ data: d2 }) => {
              setProduct(d2 || null);
              if (d2) {
                loadRelated(d2);
                loadReviewStats(d2.id);
              }
              setLoading(false);
            });
        } else {
          setProduct(data);
          loadRelated(data);
          loadReviewStats(data.id);
          setLoading(false);
        }
      });
  }, [productId]);

  // Reset selections when product changes
  useEffect(() => {
    setSelectedSize("");
    setSelectedColor("");
    setActiveImageIdx(0);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    trackMetaEvent("ViewContent", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.name,
      content_category: product.category,
      value: product.price,
      currency: "BDT",
    });
  }, [product]);

  function loadRelated(p: Product) {
    mongo
      .from("products")
      .select("*")
      .eq("category", p.category)
      .eq("in_stock", true)
      .neq("id", p.id)
      .order("sort_order")
      .limit(4)
      .then(({ data }) => {
        setRelated(data || []);
      });
  }

  function loadReviewStats(pid: string) {
    mongo
      .from("product_reviews")
      .select("rating")
      .eq("product_id", pid)
      .eq("approved", true)
      .then(({ data }) => {
        if (!data || data.length === 0) return setReviewStats({ avg: 0, count: 0 });
        const avg = data.reduce((s, r) => s + r.rating, 0) / data.length;
        setReviewStats({ avg, count: data.length });
      });
  }

  // Build image gallery: prefer images[], fallback to image_url
  const gallery = useMemo<string[]>(() => {
    if (!product) return [];
    const arr = (product.images || []).filter(Boolean);
    if (arr.length > 0) return arr;
    return product.image_url ? [product.image_url] : [];
  }, [product]);

  // Stock helpers
  const variantStock = (product?.variant_stock as Record<string, number>) || {};
  const sizeStock = (product?.size_stock as Record<string, number>) || {};
  const hasVariantStock = Object.keys(variantStock).length > 0;

  const hasColors = (product?.colors?.length ?? 0) > 0;

  function getStockFor(color: string, size: string): number {
    if (hasVariantStock && hasColors && color && size) {
      return variantStock[`${color}|${size}`] ?? 0;
    }
    return sizeStock[size] ?? 0;
  }

  function getColorStock(color: string): number {
    if (!hasVariantStock || !product) return 0;
    return product.sizes.reduce((sum, s) => sum + (variantStock[`${color}|${s}`] ?? 0), 0);
  }

  // When color changes, clear size if it's no longer in stock for that color
  useEffect(() => {
    if (selectedColor && selectedSize && hasVariantStock && hasColors) {
      if (getStockFor(selectedColor, selectedSize) <= 0) {
        setSelectedSize("");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedColor]);

  // If product has no colors set, customers can order by size only
  const currentStock = hasColors
    ? selectedColor && selectedSize
      ? getStockFor(selectedColor, selectedSize)
      : 0
    : selectedSize
      ? (sizeStock[selectedSize] ?? 0)
      : 0;
  const canAdd = !!selectedSize && (!hasColors || !!selectedColor) && currentStock >= quantity;

  function validateSelection(): boolean {
    if (!product) return false;
    if (hasColors && !selectedColor) {
      toast.error("Please select a color first");
      return false;
    }
    if (!selectedSize) {
      toast.error("Please select a size");
      return false;
    }
    if (currentStock < quantity) {
      toast.error("Selected option is out of stock");
      return false;
    }
    return true;
  }

  const handleAddToCart = () => {
    if (!product) return;
    if (!validateSelection()) return;
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: gallery[0] || product.image_url || "",
      size: selectedSize,
      color: selectedColor,
      slug: product.slug,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (!product) return;
    if (!validateSelection()) return;
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: gallery[0] || product.image_url || "",
      size: selectedSize,
      color: selectedColor,
      slug: product.slug,
      quantity,
    });
    navigate({ to: "/checkout" });
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center pt-40">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center pt-40">
          <div className="text-center">
            <h1 className="display-lg mb-4">Product Not Found</h1>
            <Link to="/shop" className="btn-outline-luxury">
              Back to Shop
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const totalStock = hasVariantStock
    ? Object.values(variantStock).reduce((s, n) => s + (Number(n) || 0), 0)
    : Object.values(sizeStock).reduce((s, n) => s + (Number(n) || 0), 0);
  const anyStock = product.in_stock && totalStock > 0;

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-2 mb-8 text-xs text-muted-foreground font-light">
          <Link to="/" className="hover:text-gold transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-gold transition-colors">
            Shop
          </Link>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          <div className="lg:sticky lg:top-24 max-w-3xl mx-auto w-full">
            {/* ===== Big Image ===== */}
            <div
              className="relative aspect-[3/4] bg-secondary overflow-hidden rounded-3xl border border-border/40 touch-pan-y select-none"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                const sx = touchStartX.current;
                if (sx === null) return;
                const dx = e.changedTouches[0].clientX - sx;
                if (Math.abs(dx) > 40 && gallery.length > 1) {
                  setActiveImageIdx((i) =>
                    dx < 0 ? (i + 1) % gallery.length : (i - 1 + gallery.length) % gallery.length,
                  );
                }
                touchStartX.current = null;
              }}
            >
              {gallery[activeImageIdx] && (
                <img
                  src={gallery[activeImageIdx]}
                  alt={product.name}
                  draggable={false}
                  className="w-full h-full object-cover pointer-events-none"
                />
              )}
              {gallery.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-md hover:bg-background"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-md hover:bg-background"
                  >
                    <ChevronRight size={18} />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-background/40 backdrop-blur-sm">
                    {gallery.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImageIdx(i)}
                        aria-label={`Go to image ${i + 1}`}
                        className={`transition-all rounded-full ${
                          i === activeImageIdx
                            ? "w-5 h-1.5 bg-foreground"
                            : "w-1.5 h-1.5 bg-foreground/40 hover:bg-foreground/70"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* ===== Small thumbnails right below big image ===== */}
            {gallery.length > 1 && (
              <div className="mt-4 flex gap-2 md:gap-3 overflow-x-auto pb-2">
                {gallery.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIdx(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`flex-shrink-0 w-16 h-20 md:w-20 md:h-24 bg-secondary overflow-hidden rounded-xl border-2 transition-all ${
                      i === activeImageIdx ? "border-blu" : "border-transparent hover:border-border"
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ===== Product info — below image ===== */}
          <div className="max-w-3xl mx-auto w-full mt-10 lg:mt-0">
            <div className="py-4">
              {product.badge && (
                <span className="inline-block px-3 py-1 bg-gold text-primary eyebrow mb-4">
                  {product.badge}
                </span>
              )}
              <h1 className="display-lg text-foreground mb-4">{product.name}</h1>
              <div className="flex items-center gap-3 mb-6">
                <span className="font-display text-2xl text-foreground">
                  {formatPrice(product.price)}
                </span>
                {product.original_price && (
                  <span className="text-sm text-muted-foreground line-through font-light">
                    {formatPrice(product.original_price)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mb-6">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={14}
                      className={
                        reviewStats.count > 0 && i <= Math.round(reviewStats.avg)
                          ? "fill-gold text-gold"
                          : "text-border"
                      }
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground font-light">
                  {reviewStats.count > 0
                    ? `${reviewStats.avg.toFixed(1)} (${reviewStats.count} reviews)`
                    : "No reviews yet"}
                </span>
              </div>

              {product.description && (
                <p className="text-sm text-muted-foreground leading-[1.9] mb-6 font-light">
                  {product.description}
                </p>
              )}

              {product.details && product.details.trim() && (
                <div className="mb-8 pb-6 border-b border-border/60">
                  <p className="eyebrow text-blu mb-3">Details</p>
                  <ul className="space-y-1.5 text-sm text-foreground/80 font-light leading-relaxed">
                    {product.details.split(/\r?\n/).map((line, i) => {
                      const t = line.replace(/^[-•*]\s*/, "").trim();
                      if (!t) return null;
                      return (
                        <li key={i} className="flex gap-2">
                          <span className="text-blu mt-0.5">•</span>
                          <span>{t}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Color (must be selected first when variant_stock is in use) */}
              {product.colors.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className="eyebrow">
                      Color{" "}
                      {selectedColor && (
                        <span className="text-foreground font-medium normal-case tracking-normal ml-2">
                          — {selectedColor}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((color) => {
                      const colorStock = hasVariantStock ? getColorStock(color) : 1;
                      const isOut = hasVariantStock && colorStock <= 0;
                      const isSelected = selectedColor === color;
                      return (
                        <button
                          key={color}
                          onClick={() => !isOut && setSelectedColor(color)}
                          disabled={isOut}
                          title={isOut ? "Out of stock" : `${colorStock} units in this color`}
                          className={`px-4 py-2 text-xs border transition-colors ${
                            isOut
                              ? "border-border/50 text-muted-foreground/50 line-through cursor-not-allowed bg-secondary/30"
                              : isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-foreground hover:border-gold"
                          }`}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size with per-(color,size) stock awareness */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="eyebrow">Size</span>
                  <Link to="/size-guide" className="text-xs text-gold underline">
                    Size Guide
                  </Link>
                </div>
                {hasColors && hasVariantStock && !selectedColor && (
                  <p className="text-[11px] text-muted-foreground font-light mb-3 italic">
                    Select a color first to see available sizes.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    // No colors set → use size_stock directly so customers can still order by size.
                    const stock = hasColors
                      ? hasVariantStock
                        ? selectedColor
                          ? getStockFor(selectedColor, size)
                          : 0
                        : (sizeStock[size] ?? 0)
                      : (sizeStock[size] ?? 0);
                    const blocked = hasColors && hasVariantStock && !selectedColor;
                    const isOut = !blocked && stock <= 0;
                    const isSelected = selectedSize === size;
                    const disabled = blocked || isOut;
                    return (
                      <button
                        key={size}
                        onClick={() => !disabled && setSelectedSize(size)}
                        disabled={disabled}
                        title={
                          blocked
                            ? "Select a color first"
                            : isOut
                              ? "Out of stock"
                              : `${stock} in stock`
                        }
                        className={`relative w-14 h-12 flex items-center justify-center text-xs border transition-all ${
                          blocked
                            ? "border-border/40 text-muted-foreground/40 cursor-not-allowed bg-secondary/20"
                            : isOut
                              ? "border-border/50 text-muted-foreground/50 line-through cursor-not-allowed bg-secondary/30"
                              : isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-foreground hover:border-gold"
                        }`}
                      >
                        {size}
                        {!blocked && isOut && (
                          <span className="absolute -top-2 -right-1 px-1 bg-destructive text-destructive-foreground text-[8px] tracking-wider uppercase">
                            Out
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {selectedColor && selectedSize && currentStock <= 0 && (
                  <p className="text-xs text-destructive mt-3 font-light">
                    This combination is currently out of stock.
                  </p>
                )}
              </div>

              {/* Quantity */}
              <div className="mb-8">
                <span className="eyebrow mb-3 block">Quantity</span>
                <div className="inline-flex items-center border border-border">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-secondary transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-12 h-10 flex items-center justify-center text-sm border-x border-border font-light">
                    {quantity}
                  </span>
                  <button
                    onClick={() => {
                      const max = currentStock > 0 ? currentStock : quantity + 1;
                      setQuantity(Math.min(max, quantity + 1));
                    }}
                    className="w-10 h-10 flex items-center justify-center hover:bg-secondary transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Selection disclaimer */}
              {(!selectedSize || (hasColors && !selectedColor)) && anyStock && (
                <div className="mb-4 px-4 py-3 border border-gold/40 bg-gold/5 text-xs text-foreground/80 font-light leading-relaxed">
                  <span className="font-medium text-gold">⚠ Please note:</span> You must select{" "}
                  {hasColors && !selectedColor ? "a color" : ""}
                  {hasColors && !selectedColor && !selectedSize ? " and " : ""}
                  {!selectedSize ? "a size" : ""} before adding to cart or buying.
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 mb-4">
                <button
                  onClick={handleAddToCart}
                  disabled={!anyStock}
                  className="btn-dark-luxury flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {added ? (
                    <>
                      <Check size={14} strokeWidth={2} /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={14} strokeWidth={1.5} /> Add to Cart
                    </>
                  )}
                </button>
                <WishlistButton productId={product.id} variant="card" size={18} />
              </div>

              <button
                onClick={handleBuyNow}
                disabled={!anyStock}
                className="btn-luxury w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>

              <p className="text-xs text-muted-foreground mt-4 flex items-center gap-2 font-light">
                <span
                  className={`w-2 h-2 rounded-full ${anyStock ? "bg-green-500" : "bg-red-500"}`}
                />
                {anyStock ? "In Stock" : "Out of Stock"}
              </p>

              {/* Trust micro-bar */}
              <div className="grid grid-cols-3 gap-3 mt-8 pt-8 border-t border-border">
                {[
                  { icon: Truck, label: getSetting(settings, "trust_badge_1", "Free Delivery") },
                  {
                    icon: RotateCcw,
                    label: getSetting(settings, "trust_badge_2", "30-Day Returns"),
                  },
                  { icon: Shield, label: getSetting(settings, "trust_badge_3", "Secure Payment") },
                ].map((it) => (
                  <div key={it.label} className="text-center">
                    <it.icon size={16} className="mx-auto mb-2 text-gold" strokeWidth={1.5} />
                    <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground font-light">
                      {it.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <ProductReviews productId={product.id} />

        {related.length > 0 && (
          <div className="py-20 md:py-28 border-t border-border">
            <div className="text-center mb-14">
              <p className="eyebrow text-gold mb-3">Same Category</p>
              <h2 className="display-lg text-foreground">Related Products</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
