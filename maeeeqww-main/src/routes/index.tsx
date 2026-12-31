import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { Marquee } from "@/components/Marquee";

import { mongo } from "@/integrations/mongodb/client";
import { ArrowRight, Grid2X2, Phone, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import type { Tables } from "@/integrations/mongodb/types";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { useIsMobile } from "@/hooks/use-mobile";
import heroBanner from "@/assets/hero-banner.jpg";
import lookbook1 from "@/assets/lookbook-1.jpg";
import lookbook2 from "@/assets/lookbook-2.jpg";

export const Route = createFileRoute("/")({
  component: HomePage,
});

type Product = Tables<"products">;
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => void;
};
type FullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
};

// Default fallback video (royalty free) — only used if admin hasn't set one and they want to keep the section visible
const DEFAULT_VIDEO_URL =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

function HomePage() {
  const { settings } = useSiteSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [lookbookProductPool, setLookbookProductPool] = useState<Product[]>([]);
  const [lookbookIndex, setLookbookIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const heroTouchStartX = useRef<number | null>(null);
  const [videoMuted, setVideoMuted] = useState(true);
  const [mobileProductCols, setMobileProductCols] = useState<1 | 2 | 4>(2);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const hashParams = new URLSearchParams(hash.slice(1));
    const isResetPasswordHash =
      hashParams.get("type") === "recovery" ||
      hashParams.get("error_code") === "otp_expired" ||
      hashParams.get("error_description")?.toLowerCase().includes("email link");

    if (isResetPasswordHash) {
      window.location.replace(`/reset-password${hash}`);
    }
  }, []);

  const heroEyebrow = getSetting(settings, "hero_eyebrow", "New Collection 2026");
  const heroTitle = getSetting(settings, "hero_title", "Elevate Your Style");
  const heroSubtitle = getSetting(
    settings,
    "hero_subtitle",
    "Curated luxury fashion for those who dare to stand apart.",
  );

  // Hero supports up to 4 images — auto cross-fade slider. Mobile + desktop sets are independent.
  const isMobile = useIsMobile();
  const heroImg1 = getSetting(settings, "hero_image_url", "");
  const heroImg2 = getSetting(settings, "hero_image_url_2", "");
  const heroImg3 = getSetting(settings, "hero_image_url_3", "");
  const heroImg4 = getSetting(settings, "hero_image_url_4", "");
  const desktopImages = [heroImg1, heroImg2, heroImg3, heroImg4].filter(Boolean);

  const heroMobile1 = getSetting(settings, "hero_image_mobile_url", "");
  const heroMobile2 = getSetting(settings, "hero_image_mobile_url_2", "");
  const heroMobile3 = getSetting(settings, "hero_image_mobile_url_3", "");
  const heroMobile4 = getSetting(settings, "hero_image_mobile_url_4", "");
  const mobileImages = [heroMobile1, heroMobile2, heroMobile3, heroMobile4].filter(Boolean);

  // On mobile prefer mobile images; if none set, fall back to desktop set; if still empty use bundled banner.
  const heroImages = isMobile
    ? mobileImages.length > 0
      ? mobileImages
      : desktopImages
    : desktopImages;
  if (heroImages.length === 0) heroImages.push(heroBanner);
  const [heroIndex, setHeroIndex] = useState(0);
  useEffect(() => {
    setHeroIndex(0);
  }, [isMobile, mobileImages.length, desktopImages.length]);
  useEffect(() => {
    if (heroImages.length < 2) return;
    const id = setInterval(() => setHeroIndex((i) => (i + 1) % heroImages.length), 4500);
    return () => clearInterval(id);
  }, [heroImages.length]);
  const goHero = (direction: 1 | -1) => {
    if (heroImages.length < 2) return;
    setHeroIndex((i) => (i + direction + heroImages.length) % heroImages.length);
  };

  const editorialTitle = getSetting(settings, "editorial_title", "The Jhakkas Drop");
  const editorialDesc = getSetting(
    settings,
    "editorial_description",
    "Limited capsule. Numbered pieces. Once they're gone, they're gone.",
  );
  const editorialImage = getSetting(settings, "editorial_image_url", "");
  // Lookbook — title/eyebrow + 6 customizable image URLs
  const lookbookEyebrow = getSetting(settings, "lookbook_eyebrow", "Lookbook");
  const lookbookTitle = getSetting(settings, "lookbook_title", "In the wild");
  const lookbookImg1 = getSetting(settings, "lookbook_image_1", "");
  const lookbookImg2 = getSetting(settings, "lookbook_image_2", "");
  const lookbookImg3 = getSetting(settings, "lookbook_image_3", "");
  const lookbookImg4 = getSetting(settings, "lookbook_image_4", "");
  const lookbookImg5 = getSetting(settings, "lookbook_image_5", "");
  const lookbookImg6 = getSetting(settings, "lookbook_image_6", "");
  // Legacy single-image fallback
  const lookbookImage = getSetting(settings, "lookbook_image_url", "");
  const homeVideoUrl = getSetting(settings, "home_video_url", "");
  const homeVideoPoster = getSetting(settings, "home_video_poster", "");
  const homeVideoTitle = getSetting(settings, "home_video_title", "Watch the drop");
  const homeVideoDesc = getSetting(
    settings,
    "home_video_description",
    "",
  );
  const lookbookProducts = Array.from({ length: 6 }, (_, i) =>
    lookbookProductPool.length > 0
      ? lookbookProductPool[(lookbookIndex + i) % lookbookProductPool.length]
      : undefined,
  );

  useEffect(() => {
    const featuredQuery = mongo
      .from("products")
      .select("*")
      .eq("featured", true)
      .order("sort_order")
      .order("created_at", { ascending: false });

    const lookbookQuery = mongo
      .from("products")
      .select("*")
      .eq("in_stock", true)
      .order("sort_order")
      .order("created_at", { ascending: false });

    Promise.all([featuredQuery, lookbookQuery]).then(([featured, lookbook]) => {
      setProducts(featured.data || []);
      setLookbookProductPool(lookbook.data || []);
    });
  }, []);

  useEffect(() => {
    if (lookbookProductPool.length < 6) return;
    const id = setInterval(() => {
      setLookbookIndex((index) => (index + 1) % lookbookProductPool.length);
    }, 3500);
    return () => clearInterval(id);
  }, [lookbookProductPool.length]);

  // Muted autoplay when in view; user clicks the video to toggle sound on/off.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.play().catch(() => {});

    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              v.play().catch(() => {});
            } else {
              v.pause();
            }
          });
        },
        { threshold: 0.25 },
      );
      observer.observe(v);
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, [homeVideoUrl]);

  const toggleVideoSound = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !videoMuted;
    v.muted = next;
    if (!next) {
      v.volume = 1;
      v.play().catch(() => {});
    }
    setVideoMuted(next);
  };

  const enterFullscreen = () => {
    const wrap = videoWrapRef.current as FullscreenElement | null;
    const v = videoRef.current as FullscreenVideo | null;
    if (!wrap || !v) return;
    try {
      if (wrap.requestFullscreen) wrap.requestFullscreen();
      else if (wrap.webkitRequestFullscreen) wrap.webkitRequestFullscreen();
      else if (wrap.msRequestFullscreen) wrap.msRequestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    } catch (error) {
      console.error("Could not enter fullscreen video mode", error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ——— HERO BANNER — auto-rotating image slider, no text overlay ——— */}
      {/* Desktop: landscape (16/9). Mobile: portrait (3/4). Pure image, no overlay text. */}
      <section className="relative w-full overflow-hidden pt-[88px] md:pt-[100px] bg-background">
        <div
          className="relative w-full aspect-[3/4] md:aspect-[16/9] md:max-h-[calc(100svh-100px)] touch-pan-y"
          onTouchStart={(e) => {
            heroTouchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const startX = heroTouchStartX.current;
            if (startX == null) return;
            const deltaX = e.changedTouches[0].clientX - startX;
            if (Math.abs(deltaX) > 45) goHero(deltaX < 0 ? 1 : -1);
            heroTouchStartX.current = null;
          }}
        >
          {heroImages.map((src, i) => (
            <img
              key={`${src}-${i}`}
              src={src}
              alt={`${heroTitle} slide ${i + 1}`}
              className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-[1200ms] ease-out ${
                i === heroIndex ? "opacity-100" : "opacity-0"
              }`}
              loading={i === 0 ? "eager" : "lazy"}
            />
          ))}

          {/* Slider arrows */}
          {heroImages.length > 1 && (
            <>
              <button
                onClick={() => goHero(-1)}
                aria-label="Previous slide"
                className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-bone/10 backdrop-blur-sm text-bone hover:bg-bone/25 transition-all"
              >
                <ChevronLeft size={22} strokeWidth={2.5} />
              </button>
              <button
                onClick={() => goHero(1)}
                aria-label="Next slide"
                className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-bone/10 backdrop-blur-sm text-bone hover:bg-bone/25 transition-all"
              >
                <ChevronRight size={22} strokeWidth={2.5} />
              </button>
            </>
          )}

          {/* Slider dots */}
          {heroImages.length > 1 && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex gap-2">
              {heroImages.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setHeroIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === heroIndex ? "w-8 bg-blu" : "w-4 bg-bone/40 hover:bg-bone/70"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ——— MINIMAL TICKER — luxury thin marquee under hero ——— */}
      <Marquee variant="luxury" speedKey="marquee_hero_speed" />

      {/* ——— UNISEX HERO STRIP ——— */}
      <section className="bg-ink text-bone py-10 md:py-14 border-b-2 border-blu">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 text-center">
          <p className="font-mono-street text-[11px] tracking-[0.25em] uppercase text-blu mb-3">
            {getSetting(settings, "unisex_eyebrow", "One Family · One Fit")}
          </p>
          <h2 className="display-md">{getSetting(settings, "unisex_title", "Unisex by design")}</h2>
          <p className="text-bone/70 max-w-xl mx-auto mt-4 text-[15px] tracking-wider">
            {getSetting(
              settings,
              "unisex_subtitle",
              "Every piece in the drop is cut for everyone. No men's. No women's. Just yours.",
            )}
          </p>
        </div>
      </section>

      {/* ——— FEATURED DROP — large product grid ——— */}
      <section className="bg-background border-b border-border">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-20 md:py-28">
          <div className="flex items-end justify-between gap-4 mb-12">
            <div>
              <p className="eyebrow text-blu mb-3">Latest Drop</p>
              <h2 className="display-lg text-foreground">Top Choice</h2>
            </div>
            <button
              type="button"
              onClick={() => setMobileProductCols((cols) => (cols === 2 ? 4 : cols === 4 ? 1 : 2))}
              className="md:hidden inline-flex items-center gap-2 px-3 py-2 border border-border text-[10px] tracking-[0.18em] uppercase text-foreground"
              aria-label={`Switch product grid (currently ${mobileProductCols} per row)`}
            >
              <Grid2X2 size={14} />{" "}
              {mobileProductCols === 2 ? "4 Grid" : mobileProductCols === 4 ? "1 Grid" : "2 Grid"}
            </button>
          </div>
          {/* Larger cards: 1 col mobile, 2 tablet, 3 desktop */}
          <div
            className={`grid ${mobileProductCols === 1 ? "grid-cols-1" : mobileProductCols === 2 ? "grid-cols-2" : "grid-cols-4"} sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-10`}
          >
            {products.slice(0, 9).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link to="/shop" className="btn-street">
              More Collections <ArrowRight size={16} strokeWidth={2.5} />
            </Link>
          </div>
        </div>
      </section>

      {/* ——— DROP REEL VIDEO BLOCK — autoplay, sound toggle, fullscreen ——— */}
      {(homeVideoUrl || DEFAULT_VIDEO_URL) && (
        <section className="bg-ink text-bone">
          <div
            ref={videoWrapRef}
            className="relative w-screen overflow-hidden bg-black cursor-pointer md:h-screen"
            onClick={toggleVideoSound}
          >
            <video
              ref={videoRef}
              key={homeVideoUrl || DEFAULT_VIDEO_URL}
              src={homeVideoUrl || DEFAULT_VIDEO_URL}
              poster={homeVideoPoster || editorialImage || lookbook2}
              className="w-full h-auto md:h-full object-contain md:object-cover pointer-events-none bg-black block"
              playsInline
              loop
              autoPlay
              muted
              preload="auto"
            />
          </div>
        </section>
      )}

      {/* ——— EDITORIAL SPLIT — sticker style ——— */}
      <section className="bg-blu text-ink overflow-hidden">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-20 md:py-28">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
            <div className="relative">
              <div className="aspect-[4/5] overflow-hidden border-4 border-ink">
                <img
                  src={editorialImage || lookbook2}
                  alt="Jhakkas Drop"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="sticker absolute -top-4 -right-4 md:-right-6 z-10 text-[12px] md:text-[14px] bg-ink text-blu">
                Information
              </span>
            </div>
            <div>
              <p className="font-mono-street text-[11px] tracking-[0.2em] uppercase text-ink/70 mb-4">
                Capsule 03
              </p>
              <h2 className="display-lg mb-6">{editorialTitle}</h2>
              <p className="text-[15px] md:text-[17px] text-ink/80 leading-relaxed mb-10 max-w-md tracking-wider">
                {editorialDesc}
              </p>
              <Link
                to="/about"
                className="btn-street bg-ink border-ink text-blu hover:bg-bone hover:border-bone hover:text-ink"
              >
                About Us <ArrowRight size={16} strokeWidth={2.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ——— LOOKBOOK GRID — 6 admin-customizable images + Made In Bangladesh tile ——— */}
      <section className="bg-background">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-20 md:py-28">
          <div className="text-center mb-12">
            <p className="eyebrow text-blu mb-3">{lookbookEyebrow}</p>
            <h2 className="display-lg text-foreground">{lookbookTitle}</h2>
          </div>
          {/* All tiles equal aspect; smooth slide-fade when product rotates */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 md:gap-4">
            {[
              {
                product: lookbookProducts[0],
                fallback: lookbookImg1 || lookbookImage || lookbook1,
              },
              { product: lookbookProducts[1], fallback: lookbookImg2 || lookbook2 },
              { product: lookbookProducts[2], fallback: lookbookImg3 || lookbook1 },
              { product: lookbookProducts[3], fallback: lookbookImg4 || lookbook2 },
              { product: lookbookProducts[4], fallback: lookbookImg5 || lookbook1 },
              { product: lookbookProducts[5], fallback: lookbookImg6 || lookbook2 },
            ].map((item, i) => {
              const image = item.product?.image_url || item.product?.images?.[0] || item.fallback;
              const productId = item.product?.slug || item.product?.id || "";
              const content = (
                <div className="relative overflow-hidden aspect-[4/5] bg-muted group">
                  <img
                    key={image}
                    src={image}
                    alt={item.product?.name || `Look ${i + 1}`}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover animate-slide-in-right transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
              );
              return item.product ? (
                <Link
                  key={`${item.product.id}-${i}`}
                  to="/product/$productId"
                  params={{ productId }}
                  className="block"
                >
                  {content}
                </Link>
              ) : (
                <div key={i}>{content}</div>
              );
            })}
          </div>
          <div className="mt-4 md:mt-6 aspect-[5/2] md:aspect-[6/1] border-2 border-ink bg-ink flex items-center justify-center">
            <span className="font-display text-4xl md:text-6xl text-blu uppercase text-center leading-[0.9] px-4">
              Made In
              <br />
              Bangladesh
            </span>
          </div>
        </div>
      </section>

      {/* ——— STORE LOCATOR STRIP ——— */}
      <section className="bg-ink text-bone py-16 md:py-20 border-y-2 border-blu">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 text-center">
          <Phone size={28} strokeWidth={2} className="text-blu mx-auto mb-4" />
          <p className="eyebrow text-blu mb-4">
            {getSetting(settings, "home_locator_eyebrow", "Contact")}
          </p>
          <h2 className="display-md mb-6">
            {getSetting(settings, "home_locator_title", "Get in touch with us")}
          </h2>
          <p className="text-[15px] text-bone/70 max-w-xl mx-auto mb-8 tracking-wider">
            {getSetting(
              settings,
              "home_locator_subtitle",
              "Have a question? Reach out and our team will get back to you.",
            )}
          </p>
          <Link
            to="/contact"
            className="btn-street-outline text-bone border-bone hover:bg-blu hover:border-blu hover:text-ink"
          >
            {getSetting(settings, "home_locator_cta", "Contact us")}{" "}
            <ArrowRight size={14} strokeWidth={2.5} />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
