"use client";

import Image from "next/image";
import * as React from "react";

import type { GoodThingItem } from "@/components/goodThingTypes";
import styles from "./GoodThingCard.module.css";

type GoodThingCardProps = Pick<GoodThingItem, "image" | "notionPageId" | "title"> & {
  eager?: boolean;
  onImageError?: () => void;
  onSelect?: () => void;
};

type CardStyle = React.CSSProperties & {
  "--media-x"?: string;
  "--media-y"?: string;
  "--tilt-x"?: string;
  "--tilt-y"?: string;
};

function shouldUseThumbnailProxy(src: string) {
  try {
    const url = new URL(src);
    const hostname = url.hostname.toLowerCase();
    return hostname.includes("notion") || hostname.includes("amazonaws.com") || hostname === "upload.wikimedia.org";
  } catch {
    return false;
  }
}

export function getGoodThingThumbnailSrc(src: string, id?: string) {
  if (!shouldUseThumbnailProxy(src)) return src;

  const params = new URLSearchParams({ w: "420" });
  if (id) {
    params.set("id", id);
  } else {
    params.set("src", src);
  }

  return "/api/good-things/image?" + params.toString();
}

function GoodThingCard({ eager = false, image, notionPageId, onImageError, onSelect, title }: GoodThingCardProps) {
  const rootRef = React.useRef<HTMLElement | null>(null);
  const imageErrorSrcRef = React.useRef("");
  const cardImageSrc = image.src ? getGoodThingThumbnailSrc(image.src, notionPageId) : "";
  const usesThumbnailProxy = cardImageSrc.startsWith("/api/good-things/image?");

  React.useEffect(() => {
    imageErrorSrcRef.current = "";
  }, [image.src]);

  const updateTilt = (event: React.PointerEvent<HTMLElement>) => {
    const root = rootRef.current;
    if (!root) return;

    const rect = root.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    root.style.setProperty("--tilt-x", (-y * 5).toFixed(2) + "deg");
    root.style.setProperty("--tilt-y", (x * 6).toFixed(2) + "deg");
    root.style.setProperty("--media-x", (x * 10).toFixed(2) + "px");
    root.style.setProperty("--media-y", (y * 10).toFixed(2) + "px");
  };

  const resetTilt = () => {
    const root = rootRef.current;
    if (!root) return;

    root.style.setProperty("--tilt-x", "0deg");
    root.style.setProperty("--tilt-y", "0deg");
    root.style.setProperty("--media-x", "0px");
    root.style.setProperty("--media-y", "0px");
  };

  const preloadModalImage = () => {
    if (!image.src || image.type === "embed" || !image.src.startsWith("http")) return;

    const preload = new window.Image();
    preload.decoding = "async";
    preload.src = image.src;
  };

  const handleImageError = () => {
    if (!image.src || imageErrorSrcRef.current === image.src) return;

    imageErrorSrcRef.current = image.src;
    onImageError?.();
  };

  return (
    <article
      className={styles.root}
      onPointerEnter={preloadModalImage}
      onPointerLeave={resetTilt}
      onPointerMove={updateTilt}
      ref={rootRef}
      style={{ "--tilt-x": "0deg", "--tilt-y": "0deg", "--media-x": "0px", "--media-y": "0px" } as CardStyle}
    >
      <button
        aria-label={`Open ${title} details`}
        className={styles.clickTarget}
        onClick={onSelect}
        onFocus={preloadModalImage}
        type="button"
      />
      <div className={styles.imageStage}>
        <div className={styles.imagePlane}>
          {image.src ? (
            <Image
              alt={image.alt}
              className={styles.image}
              decoding="async"
              fetchPriority={eager ? "high" : undefined}
              fill
              loading={eager ? "eager" : "lazy"}
              onError={handleImageError}
              sizes="(max-width: 460px) 100vw, (max-width: 760px) 50vw, (max-width: 1100px) 33vw, 25vw"
              src={cardImageSrc}
              unoptimized={usesThumbnailProxy}
            />
          ) : image.videoUrl ? (
            <video
              aria-label={image.alt}
              className={styles.videoCover}
              muted
              playsInline
              preload={eager ? "auto" : "metadata"}
              src={image.videoUrl}
            />
          ) : null}
        </div>
      </div>
      <footer className={styles.meta}>
        <h2 className={styles.title}>{title}</h2>
      </footer>
    </article>
  );
}

export default GoodThingCard;
