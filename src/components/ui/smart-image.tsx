import { useEffect, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

interface SmartImageProps {
  src: string;
  alt: string;
  wrapperClassName?: string;
  wrapperStyle?: CSSProperties;
  imageClassName?: string;
  imageStyle?: CSSProperties;
  fallbackClassName?: string;
  loading?: "lazy" | "eager";
}

export function SmartImage({
  src,
  alt,
  wrapperClassName,
  wrapperStyle,
  imageClassName,
  imageStyle,
  fallbackClassName,
  loading = "lazy",
}: SmartImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    if (!src) {
      setStatus("error");
      return;
    }

    let cancelled = false;
    const image = new Image();

    image.onload = () => {
      if (!cancelled) {
        setStatus("loaded");
      }
    };

    image.onerror = () => {
      if (!cancelled) {
        setStatus("error");
      }
    };

    image.src = src;

    if (image.complete) {
      setStatus("loaded");
    } else {
      setStatus("loading");
    }

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-muted/40", wrapperClassName)} style={wrapperStyle}>
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-r from-muted/70 via-background to-muted/70 transition-opacity duration-300",
          status === "loading" ? "animate-pulse opacity-100" : "opacity-0",
          fallbackClassName,
        )}
      />

      {src ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          style={imageStyle}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-500",
            status === "loaded" ? "opacity-100" : "opacity-0",
            imageClassName,
          )}
        />
      ) : null}
    </div>
  );
}

export default SmartImage;
