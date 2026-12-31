import { Link, useLocation } from "@tanstack/react-router";
import {
  Menu,
  X,
  ShoppingBag,
  Heart,
  User,
  Search,
  Shield,
  Sun,
  Moon,
  MoreVertical,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { useAdmin } from "@/hooks/use-admin";
import { useWishlist } from "@/hooks/use-wishlist";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { useTheme } from "@/hooks/use-theme";
import { Marquee } from "@/components/Marquee";
import { SearchOverlay } from "@/components/SearchOverlay";
import { NotificationPill } from "@/components/NotificationPill";
import { FlashSaleBanner } from "@/components/FlashSaleBanner";
import { BackButton } from "@/components/BackButton";
import { BrandLogo } from "@/components/BrandLogo";

export function Navbar({ showMarquee = false }: { showMarquee?: boolean } = {}) {
  const { user } = useAuth();
  const { totalItems } = useCart();
  const { isAdmin } = useAdmin();
  const { count: wishlistCount } = useWishlist();
  const { settings } = useSiteSettings();
  const { theme, toggleTheme, allowToggle } = useTheme();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hideMarquee, setHideMarquee] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const brandName = getSetting(settings, "brand_name", "JHAKKAS");
  const marqueeEnabled = showMarquee && getSetting(settings, "marquee_enabled", "true") !== "false";
  const menuBgUrl = mounted ? getSetting(settings, "menu_background_url", "") : "";
  const menuBgOpacity = mounted
    ? parseFloat(getSetting(settings, "menu_background_opacity", "0.35")) || 0.35
    : 0.35;
  const menuTitle = getSetting(settings, "menu_title", "Streetwear, redefined");
  const menuSubtitle = getSetting(
    settings,
    "menu_subtitle",
    "Bangladeshi fashion crafted for the bold. Free shipping over ৳5,000.",
  );

  useEffect(() => {
    setMounted(true);
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 20);
        // Marquee: visible only at the very top, hide as soon as user scrolls down.
        setHideMarquee(y > 30);
        ticking = false;
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const navLinks = [
    { to: "/" as const, label: "Home" },
    { to: "/shop" as const, label: "Shop" },
    { to: "/about" as const, label: "About" },
    { to: "/contact" as const, label: "Contact" },
  ];

  return (
    <>
      <FlashSaleBanner />

      {/* Floating glass pill navbar */}
      <header
        className={`fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-300 px-3 md:px-6 w-[calc(100%-1.5rem)] md:w-[calc(100%-3rem)] md:max-w-[1400px] top-3 md:top-4 ${scrolled ? "scale-[0.99]" : "scale-100"}`}
      >
        <div className="flex items-center justify-between gap-2 md:gap-4 w-full">
          {/* MOBILE: 3-dot pill far LEFT */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="nav-pill nav-pill-item md:hidden w-11 h-11 flex items-center justify-center text-bone hover:text-blu shrink-0"
          >
            <MoreVertical size={18} strokeWidth={2.2} />
          </button>

          {/* Universal back button — hidden on home */}
          <BackButton />

          {/* MAIN PILL */}
          <div className="nav-pill relative flex items-center gap-1 md:gap-2 px-2 md:px-4 py-2 mx-auto md:mx-0 md:flex-1">
            {/* LEFT: Menu */}
            <div className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setMenuOpen(true)}
                className="nav-pill-item inline-flex items-center gap-2 text-bone hover:text-blu px-3 py-2"
                aria-label="Open menu"
              >
                <Menu size={18} strokeWidth={2.2} />
                <span className="font-mono-street text-[11px] tracking-[0.18em] uppercase">
                  Menu
                </span>
              </button>
            </div>

            {/* CENTER: Brand wordmark */}
            <Link
              to="/"
              aria-label={brandName}
              className="px-2 md:px-3 flex items-center md:absolute md:left-1/2 md:-translate-x-1/2"
            >
              <BrandLogo
                compact
                variant={theme}
                className="h-9 md:h-12 w-auto"
              />
            </Link>

            {/* RIGHT: Search + Theme + Wishlist */}
            <div className="hidden md:flex items-center gap-0.5 md:gap-1 ml-auto">
              <button
                onClick={() => setSearchOpen(true)}
                className="nav-pill-item inline-flex items-center gap-2 text-bone/80 hover:text-blu px-3 py-2"
                aria-label="Search"
              >
                <Search size={16} strokeWidth={2} />
                <span className="font-mono-street text-[11px] tracking-[0.18em] uppercase">
                  Search
                </span>
              </button>

              {allowToggle && (
                <button
                  onClick={toggleTheme}
                  className="nav-pill-item p-2.5 text-bone/80 hover:text-blu"
                  aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                  suppressHydrationWarning
                >
                  {mounted && theme === "dark" ? (
                    <Sun size={16} strokeWidth={2} />
                  ) : (
                    <Moon size={16} strokeWidth={2} />
                  )}
                </button>
              )}

              <Link
                to="/wishlist"
                className="nav-pill-item inline-flex p-2.5 text-bone/80 hover:text-blu relative"
                aria-label="Wishlist"
              >
                <Heart size={16} strokeWidth={2} />
                {wishlistCount > 0 && (
                  <span className="absolute top-0 right-0 min-w-[15px] h-[15px] px-1 bg-blu text-ink text-[9px] flex items-center justify-center rounded-full font-bold font-mono-street">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* MOBILE right cluster */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            {user && <NotificationPill />}
            {allowToggle && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                suppressHydrationWarning
                className="nav-pill nav-pill-item w-11 h-11 flex items-center justify-center text-bone hover:text-blu shrink-0"
              >
                {mounted && theme === "dark" ? (
                  <Sun size={17} strokeWidth={2} />
                ) : (
                  <Moon size={17} strokeWidth={2} />
                )}
              </button>
            )}
          </div>

          {user && (
            <div className="hidden md:block">
              <NotificationPill />
            </div>
          )}

          <Link
            to="/cart"
            aria-label="Cart"
            className="nav-pill nav-pill-item relative hidden md:flex w-12 h-12 items-center justify-center text-bone hover:text-blu shrink-0"
          >
            <ShoppingBag size={17} strokeWidth={2} />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blu text-ink text-[10px] flex items-center justify-center rounded-full font-bold font-mono-street">
                {totalItems}
              </span>
            )}
          </Link>

          <Link
            to={user ? "/account" : "/login"}
            aria-label="Account"
            className="nav-pill nav-pill-item hidden md:flex w-12 h-12 items-center justify-center text-bone hover:text-blu shrink-0"
          >
            <User size={17} strokeWidth={2} />
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="nav-pill nav-pill-item hidden lg:flex items-center gap-1.5 px-3 h-12 font-mono-street text-[10px] tracking-[0.15em] uppercase text-blu shrink-0"
            >
              <Shield size={11} strokeWidth={2} />
              Admin
            </Link>
          )}
        </div>
      </header>

      {/* Top-navbar marquee removed per design — marquee now lives only under hero */}

      {/* TOP DROPDOWN MENU OVERLAY — slides down from the top, click-outside auto-closes */}
      <div
        className={`fixed inset-0 z-[60] transition-all duration-500 ease-out ${
          menuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!menuOpen}
      >
        {/* Backdrop — clicking anywhere outside the panel closes the menu */}
        <div
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-ink/70 backdrop-blur-sm transition-opacity duration-500 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Top panel — premium dropdown, ~50vh, brand centered, nav left, help right, cart/wishlist side-by-side */}
        <div
          className={`absolute left-0 right-0 top-0 bg-ink text-bone overflow-y-auto md:overflow-visible shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] max-h-[85vh] md:max-h-none ${
            menuOpen ? "translate-y-0" : "-translate-y-full"
          }`}
          style={{ backgroundImage: "var(--bg-splash)" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Optional admin-controlled background image overlay */}
          {menuBgUrl && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none bg-center bg-cover"
              style={{ backgroundImage: `url(${menuBgUrl})`, opacity: menuBgOpacity }}
            />
          )}
          <div className="relative px-5 md:px-10 py-6 md:py-8 flex flex-col h-full">
            {/* Close button — absolute top right */}
            <button
              onClick={() => setMenuOpen(false)}
              className="absolute top-3 right-4 md:top-4 md:right-6 text-bone/80 hover:text-blu transition-colors"
              aria-label="Close menu"
            >
              <X size={22} strokeWidth={2.2} />
            </button>

            {/* Centered brand */}
            <div className="flex items-center justify-center mb-3 md:mb-4">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                aria-label={brandName}
                className="flex items-center"
              >
                <BrandLogo
                  compact
                  variant={theme}
                  className="h-12 md:h-16 w-auto"
                />
              </Link>
            </div>

            {/* Two-column row: left = main nav, MIDDLE = brand title/subtitle, right = help links */}
            <div className="flex items-start justify-between gap-4 md:gap-6">
              {/* LEFT: main nav stacked vertically */}
              <nav className="flex flex-col items-start gap-1.5 md:gap-2 shrink-0">
                {navLinks.map((link) => {
                  const isActive = location.pathname === link.to;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={(e) => {
                        if (isActive) {
                          e.preventDefault();
                          if (typeof window !== "undefined") {
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }
                        }
                        setMenuOpen(false);
                      }}
                      className={`transition-colors ${isActive ? "text-blu" : "text-bone hover:text-blu"}`}
                    >
                      <span className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black">
                        {link.label}
                      </span>
                    </Link>
                  );
                })}
                <Link
                  to={user ? "/account" : "/login"}
                  onClick={() => setMenuOpen(false)}
                  className="text-bone hover:text-blu transition-colors"
                >
                  <span className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black">
                    {user ? "Account" : "Login"}
                  </span>
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="text-blu hover:opacity-80 transition-opacity"
                  >
                    <span className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black">
                      Admin
                    </span>
                  </Link>
                )}
              </nav>

              {/* MIDDLE: editable title + subtitle (admin-controlled) */}
              <div className="hidden md:flex flex-1 flex-col items-center text-center px-4 max-w-md self-center">
                {menuTitle && (
                  <p className="font-display text-[20px] md:text-[26px] leading-[1.1] uppercase tracking-[0.04em] font-black text-bone">
                    {menuTitle}
                  </p>
                )}
                {menuSubtitle && (
                  <p className="mt-3 text-[12px] md:text-[13px] leading-relaxed text-bone/70 font-light">
                    {menuSubtitle}
                  </p>
                )}
              </div>

              {/* RIGHT: help links — same bold display font as left nav */}
              <nav className="flex flex-col items-end gap-1.5 md:gap-2 shrink-0">
                <Link
                  to="/track"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black text-bone hover:text-blu transition-colors"
                >
                  Track
                </Link>
                <Link
                  to="/shipping"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black text-bone hover:text-blu transition-colors"
                >
                  Shipping
                </Link>
                <Link
                  to="/returns"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black text-bone hover:text-blu transition-colors"
                >
                  Returns
                </Link>
                <Link
                  to="/size-guide"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black text-bone hover:text-blu transition-colors"
                >
                  Sizes
                </Link>
                <Link
                  to="/faq"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-[20px] md:text-[28px] leading-[1.05] uppercase tracking-[0.02em] font-black text-bone hover:text-blu transition-colors"
                >
                  FAQ
                </Link>
              </nav>
            </div>

            {/* Mobile-only middle text — shown below the two columns */}
            <div className="md:hidden mt-5 text-center">
              {menuTitle && (
                <p className="font-display text-[18px] leading-[1.15] uppercase tracking-[0.04em] font-black text-bone">
                  {menuTitle}
                </p>
              )}
              {menuSubtitle && (
                <p className="mt-2 text-[12px] leading-relaxed text-bone/70 font-light px-2">
                  {menuSubtitle}
                </p>
              )}
            </div>

            {/* Cart + Wishlist centered at the bottom */}
            <div className="flex items-center justify-center gap-3 pt-5 mt-5 border-t border-white/10">
              <Link
                to="/cart"
                onClick={() => setMenuOpen(false)}
                className="nav-pill nav-pill-item px-5 py-2.5 font-mono-street text-[12px] md:text-[13px] tracking-[0.2em] uppercase font-bold text-bone hover:text-blu transition-colors"
              >
                Cart
              </Link>
              <Link
                to="/wishlist"
                onClick={() => setMenuOpen(false)}
                className="nav-pill nav-pill-item px-5 py-2.5 font-mono-street text-[12px] md:text-[13px] tracking-[0.2em] uppercase font-bold text-bone hover:text-blu transition-colors"
              >
                Wishlist
              </Link>
            </div>
          </div>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
