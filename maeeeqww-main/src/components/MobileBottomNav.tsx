import { Link, useNavigate } from "@tanstack/react-router";
import { Home, Store, Heart, ShoppingBag, User, Search } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { SearchOverlay } from "@/components/SearchOverlay";

export function MobileBottomNav() {
  const { user } = useAuth();
  const { totalItems } = useCart();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);

  const accountTo = (user ? "/account" : "/login") as "/account" | "/login";

  const items = [
    { to: "/" as const, label: "Home", icon: Home, exact: true },
    { to: "/shop" as const, label: "Shop", icon: Store },
    {
      to: "/wishlist" as const,
      label: "Wish",
      icon: Heart,
      badge: wishlistCount,
    },
    { to: "/cart" as const, label: "Cart", icon: ShoppingBag, badge: totalItems },
    { to: accountTo, label: user ? "Me" : "Login", icon: User },
  ];

  return (
    <>
      {/* spacer so content is not covered */}
      <div className="md:hidden h-24" aria-hidden="true" />

      <div
        className="md:hidden fixed bottom-4 left-0 right-0 z-50 flex items-center justify-center gap-3 px-4 pointer-events-none"
        aria-label="Mobile navigation"
      >
        {/* Main floating pill */}
        <nav className="nav-pill-mobile pointer-events-auto flex-1 max-w-[340px]">
          <ul className="flex items-stretch justify-around h-14 px-2">
            {items.map((item, i) => (
              <li key={i} className="flex-1 flex items-center justify-center">
                <Link
                  to={item.to}
                  className="nav-pill-mobile-item group"
                  activeProps={{ className: "nav-pill-mobile-item-active" }}
                  activeOptions={{ exact: !!item.exact }}
                >
                  {({ isActive }) => (
                    <>
                      <div className="relative flex items-center justify-center">
                        <item.icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 bg-orng text-ink text-[9px] flex items-center justify-center rounded-full font-bold font-mono-street">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono-street text-[9px] tracking-[0.12em] uppercase leading-none mt-1 ${
                          isActive ? "font-bold" : "opacity-70"
                        }`}
                      >
                        {item.label}
                      </span>
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Separate search pill */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="nav-pill-mobile pointer-events-auto h-14 w-14 flex items-center justify-center text-bone hover:text-orng transition-colors"
          aria-label="Search"
        >
          <Search size={20} strokeWidth={2} />
        </button>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
