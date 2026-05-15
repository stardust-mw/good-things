"use client";

import Image from "next/image";
import * as React from "react";

import type { GoodThingItem } from "@/components/goodThingTypes";
import styles from "./GoodThingDetailModal.module.css";

type GoodThingDetailModalProps = {
  item: GoodThingItem;
  onClose: () => void;
};

function GoodThingDetailModal({ item, onClose }: GoodThingDetailModalProps) {
  const panelRef = React.useRef<HTMLElement | null>(null);
  const titleId = React.useId();
  const sourceId = React.useId();
  const resourceType = item.image.type ?? "image";
  const linkUrl = item.linkUrl ?? item.sourceUrl;

  React.useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className={styles.overlay} onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <section aria-labelledby={titleId} aria-describedby={sourceId} aria-modal="true" className={styles.panel} ref={panelRef} role="dialog" tabIndex={-1}>
        <header className={styles.header}>
          <h2 className={styles.heading} id={titleId}>
            {item.title}
          </h2>
          <button aria-label="Close detail" className={styles.close} onClick={onClose} type="button">
            X
          </button>
        </header>

        <div className={styles.content}>
          <div className={styles.media}>
            {resourceType === "video" && item.image.videoUrl ? (
              <video
                autoPlay
                className={styles.video}
                controls
                loop
                muted
                playsInline
                poster={item.image.src}
                preload="auto"
                src={item.image.videoUrl}
              />
            ) : resourceType === "embed" && item.image.embedUrl ? (
              <iframe className={styles.embed} src={item.image.embedUrl} title={item.image.alt} />
            ) : item.image.src ? (
              <Image
                alt={item.image.alt}
                className={styles.image}
                fill
                fetchPriority="high"
                loading="eager"
                sizes="(max-width: 760px) 100vw, 56vw"
                src={item.image.src}
                unoptimized
              />
            ) : null}
          </div>

          <dl className={styles.details} id={sourceId}>
            <div className={styles.row}>
              <dt>NAME</dt>
              <dd>{item.title}</dd>
            </div>
            <div className={styles.row}>
              <dt>SOURCE</dt>
              <dd>{item.source}</dd>
            </div>
            <div className={styles.row}>
              <dt>CATEGORY</dt>
              <dd>{item.category}</dd>
            </div>
            <div className={styles.row}>
              <dt>LINK</dt>
              <dd>
                {linkUrl ? (
                  <a aria-label={item.title + " link"} href={linkUrl} rel="noreferrer" target="_blank">
                    →
                  </a>
                ) : (
                  <span>----</span>
                )}
              </dd>
            </div>
            <div className={styles.row}>
              <dt>LICENSE</dt>
              <dd>
                {item.licenseUrl ? (
                  <a href={item.licenseUrl} rel="noreferrer" target="_blank">
                    {item.license ?? "LICENSE"}
                  </a>
                ) : (
                  <span>{item.license ?? "----"}</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}

export default GoodThingDetailModal;
