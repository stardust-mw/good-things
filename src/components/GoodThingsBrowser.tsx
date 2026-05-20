"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import GoodThingCard, { getGoodThingThumbnailSrc } from "@/components/GoodThingCard";
import GoodThingDetailModal from "@/components/GoodThingDetailModal";
import ThemeToggle from "@/components/ThemeToggle";
import type { GoodThingItem } from "@/components/goodThingTypes";

type CategoryItem = {
  code: string;
  label: string;
};

const CATEGORY_PARAM = "category";

function getGoodThingKey(item: GoodThingItem) {
  return item.notionPageId ?? item.title;
}

function formatCategoryLabel(label: string) {
  return label
    .toLowerCase()
    .replace(/(^|[\s/-])([a-z])/g, (_, prefix: string, letter: string) => prefix + letter.toUpperCase());
}

function getCategoryFromParam(categories: CategoryItem[], value: string | null) {
  if (!value) return "ALL";

  return categories.find((category) => category.label.toLowerCase() === value.toLowerCase())?.label ?? "ALL";
}

function getCategoryHref(label: string) {
  if (label === "ALL") return "/";

  return "/?" + new URLSearchParams({ [CATEGORY_PARAM]: label }).toString();
}

type GoodThingsBrowserProps = {
  bodyClassName?: string;
  categories: CategoryItem[];
  categoriesClassName?: string;
  categoryListClassName?: string;
  categoryLinkClassName?: string;
  categoryNameClassName?: string;
  categoryCodeClassName?: string;
  gridClassName?: string;
  headerClassName?: string;
  items: GoodThingItem[];
  logo: React.ReactNode;
};

function GoodThingsBrowser({
  bodyClassName,
  categoriesClassName,
  categoryCodeClassName,
  categoryLinkClassName,
  categoryListClassName,
  categoryNameClassName,
  gridClassName,
  headerClassName,
  items,
  logo,
}: GoodThingsBrowserProps) {
  const searchParams = useSearchParams();
  const [browserItems, setBrowserItems] = React.useState(items);
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [selectedItemKey, setSelectedItemKey] = React.useState<string | null>(null);
  const gridRef = React.useRef<HTMLElement | null>(null);
  const imageErrorRefreshRef = React.useRef(0);
  const imagePreloadRef = React.useRef(new Map<string, HTMLImageElement>());
  const lastRefreshRef = React.useRef(0);

  const preloadThumbnails = React.useCallback((targetItems: GoodThingItem[]) => {
    const sources = Array.from(
      new Set(
        targetItems
          .filter((item) => Boolean(item.image.src))
          .map((item) => getGoodThingThumbnailSrc(item.image.src, item.notionPageId)),
      ),
    );

    sources.forEach((src) => {
      if (imagePreloadRef.current.has(src)) return;

      const image = new window.Image();
      image.decoding = "async";
      image.loading = "eager";
      image.src = src;
      imagePreloadRef.current.set(src, image);
    });
  }, []);

  const refreshItems = React.useCallback(async () => {
    lastRefreshRef.current = Date.now();

    try {
      const response = await fetch("/api/good-things", { cache: "no-store" });
      if (!response.ok) return;

      const nextItems = (await response.json()) as GoodThingItem[];
      setBrowserItems(nextItems);
    } catch {
      // Keep the server-rendered items if a refresh is unavailable.
    }
  }, []);

  const refreshAfterImageError = React.useCallback(() => {
    const now = Date.now();
    if (now - imageErrorRefreshRef.current < 5000) return;

    imageErrorRefreshRef.current = now;
    void refreshItems();
  }, [refreshItems]);

  React.useEffect(() => {
    lastRefreshRef.current = Date.now();
  }, []);

  React.useEffect(() => {
    const refreshIfStale = () => {
      if (Date.now() - lastRefreshRef.current > 30 * 60 * 1000) void refreshItems();
    };

    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);

    return () => {
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, [refreshItems]);

  const browserCategories = React.useMemo(() => {
    const labels = Array.from(new Set(browserItems.map((item) => item.category).filter(Boolean)));

    return [
      { code: "00", label: "ALL" },
      ...labels.map((label, index) => ({
        code: String(index + 1).padStart(2, "0"),
        label,
      })),
    ];
  }, [browserItems]);

  const categoryFromUrl = React.useMemo(() => {
    return getCategoryFromParam(browserCategories, searchParams.get(CATEGORY_PARAM));
  }, [browserCategories, searchParams]);

  const activeCategory = selectedCategory && browserCategories.some((category) => category.label === selectedCategory)
    ? selectedCategory
    : categoryFromUrl;

  const updateSelectedCategory = React.useCallback((label: string) => {
    setSelectedCategory(label);

    const url = new URL(window.location.href);
    if (label === "ALL") {
      url.searchParams.delete(CATEGORY_PARAM);
    } else {
      url.searchParams.set(CATEGORY_PARAM, label);
    }

    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, []);

  React.useEffect(() => {
    const handlePopState = () => setSelectedCategory(null);

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const visibleItems = React.useMemo(() => {
    return activeCategory === "ALL" ? browserItems : browserItems.filter((item) => item.category === activeCategory);
  }, [activeCategory, browserItems]);

  React.useEffect(() => {
    preloadThumbnails(visibleItems);
  }, [preloadThumbnails, visibleItems]);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => preloadThumbnails(browserItems), 800);

    return () => window.clearTimeout(timeoutId);
  }, [browserItems, preloadThumbnails]);

  const selectedItem = React.useMemo(() => {
    if (!selectedItemKey) return null;

    return (
      visibleItems.find((item) => getGoodThingKey(item) === selectedItemKey) ??
      browserItems.find((item) => getGoodThingKey(item) === selectedItemKey) ??
      null
    );
  }, [browserItems, selectedItemKey, visibleItems]);

  const selectedItemIndex = React.useMemo(() => {
    if (!selectedItemKey) return -1;
    return visibleItems.findIndex((item) => getGoodThingKey(item) === selectedItemKey);
  }, [selectedItemKey, visibleItems]);

  const navigateSelectedItem = React.useCallback((direction: -1 | 1) => {
    if (!selectedItemKey || visibleItems.length === 0) return;

    const currentIndex = selectedItemIndex >= 0 ? selectedItemIndex : 0;
    const nextIndex = (currentIndex + direction + visibleItems.length) % visibleItems.length;
    setSelectedItemKey(getGoodThingKey(visibleItems[nextIndex]));
  }, [selectedItemIndex, selectedItemKey, visibleItems]);

  React.useEffect(() => {
    gridRef.current?.scrollTo({ top: 0 });
  }, [activeCategory]);

  React.useEffect(() => {
    if (!selectedItemKey || visibleItems.length < 2) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        navigateSelectedItem(-1);
      }

      if (["ArrowRight", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        navigateSelectedItem(1);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [navigateSelectedItem, selectedItemKey, visibleItems.length]);

  return (
    <>
      <header className={headerClassName}>
        <span aria-hidden="true" />
        {logo}
        <ThemeToggle />
      </header>

      <div className={bodyClassName}>
      <aside className={categoriesClassName} aria-label="Categories">
        <nav className={categoryListClassName}>
          {browserCategories.map((category) => {
            const isActive = category.label === activeCategory;

            return (
              <a
                aria-current={isActive ? "page" : undefined}
                className={categoryLinkClassName}
                href={getCategoryHref(category.label)}
                key={category.label}
                onClick={(event) => {
                  event.preventDefault();
                  updateSelectedCategory(category.label);
                }}
              >
                <span className={categoryNameClassName}>
                  <span className={categoryCodeClassName}>{category.code}</span>
                  <span>{formatCategoryLabel(category.label)}</span>
                </span>
              </a>
            );
          })}
        </nav>
      </aside>

      <section className={gridClassName} aria-label="Good things grid" ref={gridRef}>
        {visibleItems.map((item, index) => (
          <GoodThingCard
            {...item}
            eager={index < 12}
            key={item.notionPageId ?? item.title}
            onImageError={refreshAfterImageError}
            onSelect={() => setSelectedItemKey(getGoodThingKey(item))}
          />
        ))}
      </section>

      {selectedItem ? <GoodThingDetailModal item={selectedItem} onClose={() => setSelectedItemKey(null)} /> : null}
      </div>
    </>
  );
}

export default GoodThingsBrowser;
