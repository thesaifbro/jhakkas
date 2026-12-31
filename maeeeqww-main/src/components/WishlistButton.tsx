import { Heart } from "lucide-react";
import { useState } from "react";
import { useWishlist } from "@/hooks/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "@tanstack/react-router";

interface WishlistButtonProps {
  productId: string;
  className?: string;
  size?: number;
  variant?: "icon" | "circle" | "card";
  onUnauth?: () => void;
}

export function WishlistButton({
  productId,
  className = "",
  size = 16,
  variant = "icon",
  onUnauth,
}: WishlistButtonProps) {
  const { user } = useAuth();
  const { isInWishlist, toggle } = useWishlist();
  const navigate = useNavigate();
  const [popping, setPopping] = useState(false);
  const active = isInWishlist(productId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      if (onUnauth) onUnauth();
      else navigate({ to: "/login" });
      return;
    }
    setPopping(true);
    await toggle(productId);
    setTimeout(() => setPopping(false), 400);
  };

  const baseClasses = {
    icon: "text-foreground/60 hover:text-gold transition-colors",
    circle:
      "w-10 h-10 rounded-full flex items-center justify-center bg-background/95 backdrop-blur-sm border border-border/60 hover:border-gold hover:bg-gold/10 transition-all",
    card: "w-12 h-12 flex items-center justify-center border border-border hover:border-gold transition-colors",
  };

  return (
    <button
      onClick={handleClick}
      className={`${baseClasses[variant]} ${className}`}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      title={active ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart
        size={size}
        strokeWidth={1.5}
        className={`transition-all ${active ? "fill-gold text-gold" : ""} ${popping ? "heart-active" : ""}`}
      />
    </button>
  );
}
