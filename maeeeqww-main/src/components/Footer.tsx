import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Youtube } from "lucide-react";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { useCategories } from "@/hooks/use-categories";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/hooks/use-theme";

export function Footer() {
  const { settings } = useSiteSettings();
  const { featured: featuredCategories } = useCategories();
  const { theme } = useTheme();

  const brandName = getSetting(settings, "brand_name", "JHAKKAS");
  const tagline = getSetting(settings, "footer_tagline", "Streetwear made for the bold.");
  const copyright = getSetting(
    settings,
    "footer_copyright",
    "© 2026 Jhakkas. All rights reserved.",
  );
  const instagram = getSetting(settings, "social_instagram", "https://instagram.com");
  const facebook = getSetting(settings, "social_facebook", "https://facebook.com");
  const youtube = getSetting(settings, "social_youtube", "https://youtube.com");
  const tiktok = getSetting(settings, "social_tiktok", "https://tiktok.com");

  const TikTokIcon = () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V3" />
      <path d="M13 3c.7 3.1 2.6 5 6 5" />
    </svg>
  );

  return (
    <>
      <footer className="bg-ink text-bone">
        {/* Links */}
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
            <div>
              <h4 className="font-mono-street text-[11px] tracking-[0.18em] uppercase text-orng mb-5">
                Shop
              </h4>
              <ul className="space-y-3">
                <li>
                  <Link
                    to="/shop"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    All Products
                  </Link>
                </li>
                {featuredCategories.length > 0 ? (
                  featuredCategories.map((c) => (
                    <li key={c.id}>
                      <a
                        href={`/shop?category=${encodeURIComponent(c.slug)}`}
                        className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                      >
                        {c.name}
                      </a>
                    </li>
                  ))
                ) : (
                  <>
                    <li>
                      <Link
                        to="/shop"
                        className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                      >
                        Men
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/shop"
                        className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                      >
                        Women
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/shop"
                        className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                      >
                        New Drop
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
            <div>
              <h4 className="font-mono-street text-[11px] tracking-[0.18em] uppercase text-orng mb-5">
                Company
              </h4>
              <ul className="space-y-3">
                <li>
                  <Link
                    to="/about"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono-street text-[11px] tracking-[0.18em] uppercase text-orng mb-5">
                Help
              </h4>
              <ul className="space-y-3">
                <li>
                  <Link
                    to="/track"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link
                    to="/shipping"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    Shipping Info
                  </Link>
                </li>
                <li>
                  <Link
                    to="/returns"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    Returns & Exchange
                  </Link>
                </li>
                <li>
                  <Link
                    to="/size-guide"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200"
                  >
                    Size Guide
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono-street text-[11px] tracking-[0.18em] uppercase text-orng mb-5">
                Social Media
              </h4>
              <ul className="space-y-3">
                <li>
                  <a
                    href={facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200 flex items-center gap-2"
                  >
                    <Facebook size={14} strokeWidth={2} /> Facebook
                  </a>
                </li>
                <li>
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200 flex items-center gap-2"
                  >
                    <Instagram size={14} strokeWidth={2} /> Instagram
                  </a>
                </li>
                <li>
                  <a
                    href={youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200 flex items-center gap-2"
                  >
                    <Youtube size={14} strokeWidth={2} /> YouTube
                  </a>
                </li>
                <li>
                  <a
                    href={tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-bone/60 hover:text-orng transition-colors duration-200 flex items-center gap-2"
                  >
                    <TikTokIcon /> TikTok
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Massive brand wordmark */}
          <div className="border-t border-white/10 pt-10">
            <div className="flex items-center justify-center mb-10">
              <BrandLogo
                variant={theme}
                className="w-[92%] md:w-[78%] h-auto select-none"
              />
            </div>

            <div className="flex flex-col md:flex-row justify-between items-center gap-4 pt-6 border-t border-white/10">
              <p className="font-mono-street text-[11px] uppercase tracking-[0.15em] text-bone/40">
                {tagline}
              </p>
              <p className="font-mono-street text-[11px] uppercase tracking-[0.15em] text-bone/40">
                {copyright}
              </p>
              <div className="flex gap-6">
                <Link
                  to="/privacy"
                  className="font-mono-street text-[11px] uppercase tracking-[0.15em] text-bone/40 hover:text-orng transition-colors"
                >
                  Privacy
                </Link>
                <Link
                  to="/terms"
                  className="font-mono-street text-[11px] uppercase tracking-[0.15em] text-bone/40 hover:text-orng transition-colors"
                >
                  Terms
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <MobileBottomNav />
    </>
  );
}
