import { cn } from "@/lib/utils";

interface ProductTagBadgeProps {
  name: string;
  badgeColor: string;
  badgeTextColor?: string;
  discountPercentage?: number | null;
  size?: "sm" | "md";
  className?: string;
}

export function ProductTagBadge({
  name,
  badgeColor,
  badgeTextColor = "#FFFFFF",
  discountPercentage,
  size = "sm",
  className,
}: ProductTagBadgeProps) {
  const displayText = discountPercentage
    ? `${discountPercentage}% OFF`
    : name;

  return (
    <span
      className={cn(
        "inline-flex items-center font-semibold rounded-full",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        className
      )}
      style={{
        backgroundColor: badgeColor,
        color: badgeTextColor,
      }}
    >
      {displayText}
    </span>
  );
}
