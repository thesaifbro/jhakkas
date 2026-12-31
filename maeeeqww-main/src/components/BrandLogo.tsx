type BrandLogoProps = {
  className?: string;
  compact?: boolean;
  variant?: "dark" | "light";
};

export function BrandLogo({
  className = "",
  compact = false,
  variant = "dark",
}: BrandLogoProps) {
  const source = compact
    ? "/jhakkas-logo-dark-navbar.png"
    : variant === "light"
      ? "/jhakkas-logo-light.png"
      : "/jhakkas-logo-dark.png";

  return (
    <img
      src={source}
      alt="Jhakkas"
      className={`${compact ? "object-contain" : "object-contain"} ${className}`}
      draggable={false}
    />
  );
}
