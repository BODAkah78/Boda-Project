import { cn } from "@/lib/utils";
import Image from "next/image";

interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  ring?: boolean;
  className?: string;
}

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-28 w-28 text-3xl",
};

export function Avatar({
  src,
  alt,
  name,
  size = "md",
  ring = false,
  className,
}: AvatarProps) {
  const initials =
    name
      ?.split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-card-bg",
        sizes[size],
        ring && "ring-2 ring-neon shadow-neon-sm",
        className
      )}
    >
      {src ? (
        src.startsWith("data:") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt || name || "Avatar"}
            className="h-full w-full object-cover"
          />
        ) : (
          <Image
            src={src}
            alt={alt || name || "Avatar"}
            fill
            className="object-cover"
            sizes="112px"
            unoptimized
          />
        )
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-neon/20 font-display font-bold text-neon">
          {initials}
        </div>
      )}
    </div>
  );
}
