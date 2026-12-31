import { useRouter, useLocation } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/**
 * Universal back button. Uses browser history when available,
 * falls back to home. Hidden automatically on the home page.
 */
export function BackButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const location = useLocation();

  if (location.pathname === "/") return null;

  const handleClick = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    } else {
      router.navigate({ to: "/" });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Go back"
      className={`nav-pill nav-pill-item w-11 h-11 md:w-12 md:h-12 flex items-center justify-center text-bone hover:text-blu shrink-0 ${className}`}
    >
      <ArrowLeft size={17} strokeWidth={2} />
    </button>
  );
}
