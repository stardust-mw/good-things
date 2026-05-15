"use client";

import * as React from "react";

import GoodThingCard from "@/components/GoodThingCard";
import GoodThingDetailModal from "@/components/GoodThingDetailModal";
import type { GoodThingItem } from "@/components/goodThingTypes";

function getGoodThingKey(item: GoodThingItem) {
  return item.notionPageId ?? item.title;
}

type GoodThingsGridProps = {
  className?: string;
  items: GoodThingItem[];
};

function GoodThingsGrid({ className, items }: GoodThingsGridProps) {
  const [selectedItemKey, setSelectedItemKey] = React.useState<string | null>(null);
  const selectedItemIndex = selectedItemKey
    ? items.findIndex((item) => getGoodThingKey(item) === selectedItemKey)
    : -1;
  const selectedItem = selectedItemIndex >= 0 ? items[selectedItemIndex] : null;

  const navigateSelectedItem = React.useCallback((direction: -1 | 1) => {
    if (!selectedItemKey || items.length === 0) return;

    const currentIndex = selectedItemIndex >= 0 ? selectedItemIndex : 0;
    const nextIndex = (currentIndex + direction + items.length) % items.length;
    setSelectedItemKey(getGoodThingKey(items[nextIndex]));
  }, [items, selectedItemIndex, selectedItemKey]);

  React.useEffect(() => {
    if (!selectedItemKey || items.length < 2) return;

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
  }, [items.length, navigateSelectedItem, selectedItemKey]);

  return (
    <>
      <section className={className} aria-label="Good things grid">
        {items.map((item, index) => (
          <GoodThingCard
            {...item}
            eager={index < 4}
            key={item.notionPageId ?? item.title}
            onSelect={() => setSelectedItemKey(getGoodThingKey(item))}
          />
        ))}
      </section>

      {selectedItem ? <GoodThingDetailModal item={selectedItem} onClose={() => setSelectedItemKey(null)} /> : null}
    </>
  );
}

export default GoodThingsGrid;
