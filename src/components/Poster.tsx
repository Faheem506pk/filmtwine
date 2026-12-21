import Image from "next/image";
import { cn } from "@/lib/utils";

interface PosterProps {
  path: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}

// Wrapper for TMDB images. The parent must be position:relative with a size; falls back to a placeholder.
export default function Poster({ path, alt, sizes, className, priority }: PosterProps) {
  return (
    <Image
      src={path || "/placeholder.svg"}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
    />
  );
}
