import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface SmartImageProps {
  src: string;
  alt: string;
  wrapperClassName?: string;
  imageClassName?: string;
  fallbackClassName?: string;
}

export function SmartImage({
  src,
  alt,
  wrapperClassName,
  imageClassName,
  fallbackClassName,
}: SmartImageProps) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-muted/40", wrapperClassName)}>
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-r from-muted/70 via-background to-muted/70 transition-opacity duration-300",
          loaded ? "opacity-0" : "animate-pulse opacity-100",
          fallbackClassName,
        )}
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-500",
          loaded ? "opacity-100" : "opacity-0",
          imageClassName,
        )}
      />
    </div>
  );
}

export default SmartImage;
