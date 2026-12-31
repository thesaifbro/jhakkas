import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, Zap, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { WishlistButton } from "@/components/WishlistButton";
import { useCart } from "@/hooks/use-cart";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";

interface ProductCardProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number | null;
  original_price?: number | null;
  image?: string;
  image_url?: string | null;
  images?: string[] | null;
  badge?: string | null;
  slug?: string;
  in_stock?: boolean;
  size_stock?: Record<string, number> | unknown;
  variant_stock?: Record<string, number> | unknown;
}

function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

export function ProductCard({ product }: { product: ProductCardProduct }) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { settings } = useSiteSettings();
  const lowStockThreshold = parseInt(getSetting(settings, "low_stock_threshold", "5"), 10) || 5;
  const productId = product.slug || product.id;

  // Build gallery: prefer images[], fallback to image_url/image
  const gallery = (() => {
    const arr = (product.images || []).filter(Boolean);
    if (arr.length > 0) return arr as string[];
    const single = product.image || product.image_url || "";
    return single ? [single] : [];
  })();
  const [imgIdx, setImgIdx] = useState(0);
  const [userNavigated, setUserNavigated] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const originalPrice = product.originalPrice ?? product.original_price;

  const variantMap =
    product.variant_stock && typeof product.variant_stock === "object"
      ? (product.variant_stock as Record<string, number>)
      : {};
  const sizeMap =
    product.size_stock && typeof product.size_stock === "object"
      ? (product.size_stock as Record<string, number>)
      : {};
  const stockMap = Object.keys(variantMap).length > 0 ? variantMap : sizeMap;
  const totalStock = Object.values(stockMap).reduce((s, n) => s + (Number(n) || 0), 0);
  const isOut =
    product.in_stock === false || (totalStock === 0 && Object.keys(stockMap).length > 0);
  const isLow = !isOut && totalStock > 0 && totalStock <= lowStockThreshold;

  const hasDiscount = originalPrice && originalPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((originalPrice! - product.price) / originalPrice!) * 100)
    : 0;

  const goToProduct = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate({ to: "/product/$productId", params: { productId } });
  };

  const next = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    if (gallery.length < 2) return;
    setUserNavigated(true);
    setImgIdx((i) => (i + 1) % gallery.length);
  };
  const prev = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    if (gallery.length < 2) return;
    setUserNavigated(true);
    setImgIdx((i) => (i - 1 + gallery.length) % gallery.length);
  };

  // Hover swap: when user hovers card on desktop, show 2nd image automatically
  const handleMouseEnter = () => {
    if (userNavigated) return;
    if (gallery.length > 1) setImgIdx(1);
  };
  const handleMouseLeave = () => {
    if (userNavigated) return;
    if (gallery.length > 1) setImgIdx(0);
  };

  return (
    <div className="group relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <div className="absolute top-3 right-3 z-20 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
        <WishlistButton productId={product.id} variant="circle" size={15} />
      </div>

      <Link to="/product/$productId" params={{ productId }} className="block">
        <div
          className="relative aspect-[4/5] bg-secondary mb-4 overflow-hidden border border-border/40 select-none rounded-none"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const sx = touchStartX.current;
            if (sx == null) return;
            const dx = e.changedTouches[0].clientX - sx;
            if (Math.abs(dx) > 40) {
              if (dx < 0) next();
              else prev();
            }
            touchStartX.current = null;
          }}
        >
          {/* Image stack — fade between */}
          {gallery.map((src, i) => (
            <img
              key={`${src}-${i}`}
              src={src}
              alt={product.name}
              loading="lazy"
              draggable={false}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${
                i === imgIdx ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {/* Desktop arrow controls (hover) */}
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous image"
                className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center rounded-full bg-ink/60 backdrop-blur-sm text-bone opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blu hover:text-ink"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center rounded-full bg-ink/60 backdrop-blur-sm text-bone opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blu hover:text-ink"
              >
                <ChevronRight size={16} />
              </button>

              {/* Dot indicators */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
                {gallery.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 rounded-full transition-all ${
                      i === imgIdx ? "w-5 bg-bone" : "w-1.5 bg-bone/50"
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          {/* Badges */}
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
            {hasDiscount && (
              <span className="px-2 py-1 bg-orng text-ink font-mono-street text-[10px] tracking-[0.1em] font-bold">
                -{discountPct}%
              </span>
            )}
            {product.badge && (
              <span className="px-2 py-1 bg-blu text-bone font-mono-street text-[10px] tracking-[0.1em] uppercase font-semibold">
                {product.badge}
              </span>
            )}
            {isOut && (
              <span className="px-2 py-1 bg-ink text-bone font-mono-street text-[10px] tracking-[0.1em] uppercase font-semibold">
                Sold Out
              </span>
            )}
            {!isOut && isLow && (
              <span className="px-2 py-1 bg-destructive text-destructive-foreground font-mono-street text-[10px] tracking-[0.1em] uppercase font-semibold">
                Low Stock
              </span>
            )}
          </div>

          {/* Hover/touch action overlay — pill buttons styled like navbar */}
          {!isOut && (
            <div className="absolute inset-x-3 bottom-3 z-10 flex gap-2 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 group-active:opacity-100 group-active:translate-y-0 transition-all duration-300">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const availableSizes = Object.keys(stockMap).filter(
                    (k) => Number(stockMap[k]) > 0,
                  );
                  if (availableSizes.length > 1 || Object.keys(stockMap).length > 1) {
                    toast.info("Please select size & color");
                    navigate({ to: "/product/$productId", params: { productId } });
                    return;
                  }
                  addItem({
                    productId: product.id,
                    name: product.name,
                    price: product.price,
                    image: gallery[0] || "",
                    size: availableSizes[0] || "One Size",
                    color: "Default",
                    slug: productId,
                  });
                  toast.success(`${product.name} added to cart`);
                }}
                aria-label="Add to cart"
                className="nav-pill nav-pill-item flex-1 h-10 flex items-center justify-center gap-2 text-bone hover:text-blu font-mono-street text-[10px] tracking-[0.18em] uppercase"
              >
                <ShoppingBag size={13} strokeWidth={2.2} />
                <span className="hidden sm:inline">Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={goToProduct}
                aria-label="Buy now"
                className="nav-pill nav-pill-item flex-1 h-10 flex items-center justify-center gap-2 text-blu hover:text-bone font-mono-street text-[10px] tracking-[0.18em] uppercase"
              >
                <Zap size={13} strokeWidth={2.2} />
                <span className="hidden sm:inline">Buy</span>
              </button>
            </div>
          )}
        </div>

        <h3 className="font-display text-lg md:text-xl tracking-wide text-foreground mb-1 group-hover:text-blu transition-colors duration-300 line-clamp-1 uppercase">
          {product.name}
        </h3>
        <div className="flex items-center gap-2.5 font-mono-street">
          <span className="text-[14px] font-semibold text-foreground">
            {formatPrice(product.price)}
          </span>
          {hasDiscount && (
            <span className="text-[12px] font-medium text-muted-foreground line-through">
              {formatPrice(originalPrice!)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
