"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { InViewVideo } from "@/components/ui/InViewVideo";
import { isGifSrc, isVideoSrc } from "@/cms/media";

type CmsMediaFillProps = {
  image?: string | null;
  video?: string | null;
  alt: string;
  width?: number;
  height?: number;
  sizes: string;
  priority?: boolean;
  autoFit?: boolean;
  /** Skip the image resizer and use the uploaded file. */
  unoptimized?: boolean;
  /** `cover` crops to the cell. `contain` keeps the whole file. */
  fit?: "cover" | "contain";
};

function fittedPixels(width?: number, height?: number): { width: number; height: number } {
  if (typeof width === "number" && width > 0 && typeof height === "number" && height > 0) {
    return { width, height };
  }
  return { width: 0, height: 0 };
}

const DEFAULT_FALLBACK = "/assets/images/client-hub/case-study-hero.jpg";

/**
 * Renders a video with a still poster, or a still image. Never passes an
 * MP4 into next/image (that 400s with "isn't a valid image").
 */
export function CmsMediaFill({
  image,
  video,
  alt,
  width,
  height,
  sizes,
  priority = false,
  autoFit = false,
  unoptimized = false,
  fit = "cover",
}: CmsMediaFillProps) {
  const videoSrc =
    (video && typeof video === "string" && isVideoSrc(video) && video.trim() ? video.trim() : null) ||
    (image && typeof image === "string" && isVideoSrc(image) && image.trim() ? image.trim() : null);
  const poster =
    image && typeof image === "string" && !isVideoSrc(image) && image.trim()
      ? image.trim()
      : undefined;
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [poster, videoSrc]);

  if (videoSrc) {
    return (
      <InViewVideo
        src={videoSrc}
        poster={poster}
        label={alt}
        autoFit={autoFit}
        className={autoFit ? "w-full" : "absolute inset-0 h-full w-full"}
      />
    );
  }

  const effectiveSrc = hasError ? DEFAULT_FALLBACK : (poster || null);
  if (!effectiveSrc || typeof effectiveSrc !== "string" || !effectiveSrc.trim()) return null;
  const cleanPoster = effectiveSrc.trim();
  if (!cleanPoster.startsWith("/")) {
    try {
      const parsed = new URL(cleanPoster);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    } catch {
      try {
        const parsed = new URL(encodeURI(cleanPoster));
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      } catch {
        return null;
      }
    }
  }

  if (isGifSrc(cleanPoster)) {
    return (
      // next/image freezes an animated GIF on the first frame.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanPoster}
        alt={alt}
        className={
          autoFit
            ? "block h-auto w-full object-contain"
            : `absolute inset-0 h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`
        }
        style={autoFit ? { width: "100%", height: "auto" } : undefined}
        onError={() => {
          if (!hasError) {
            setHasError(true);
          }
        }}
      />
    );
  }

  if (autoFit) {
    const fitted = fittedPixels(width, height);
    if (fitted.width > 0 && fitted.height > 0) {
      return (
        <Image quality={90}
          src={cleanPoster}
          alt={alt}
          width={fitted.width}
          height={fitted.height}
          priority={priority}
          unoptimized={unoptimized}
          className="block h-auto w-full object-contain"
          style={{ width: "100%", height: "auto" }}
          sizes={sizes}
          onError={() => {
            if (!hasError) {
              setHasError(true);
            }
          }}
        />
      );
    }
    return (
      // The file's own ratio sets the height. A 0×0 Image is clipped by the cell.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanPoster}
        alt={alt}
        className="block h-auto w-full object-contain"
        style={{ width: "100%", height: "auto" }}
        onError={() => {
          if (!hasError) {
            setHasError(true);
          }
        }}
      />
    );
  }

  return (
    <Image quality={90}
      src={cleanPoster}
      alt={alt}
      fill
      priority={priority}
      unoptimized={unoptimized}
      className={fit === "contain" ? "object-contain" : "object-cover"}
      sizes={sizes}
      onError={() => {
        if (!hasError) {
          setHasError(true);
        }
      }}
    />
  );
}
