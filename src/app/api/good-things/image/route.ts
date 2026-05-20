import sharp from "sharp";

import type { GoodThingItem } from "@/components/goodThingTypes";
import { getGoodThings } from "@/lib/notionGoodThings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_IMAGE_HOSTS = [
  "prod-files-secure.s3.us-west-2.amazonaws.com",
  "s3.us-west-2.amazonaws.com",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "images.unsplash.com",
];
const GOOD_THINGS_TTL = 60 * 1000;

const imageCache = new Map<string, { body: ArrayBuffer; contentType: string }>();
let goodThingsCache: { expiresAt: number; items: GoodThingItem[] } | null = null;
let goodThingsRequest: Promise<GoodThingItem[]> | null = null;

function createImageResponse(payload: { body: ArrayBuffer; contentType: string }) {
  return new Response(payload.body, {
    headers: {
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "Content-Length": String(payload.body.byteLength),
      "Content-Type": payload.contentType,
    },
  });
}

function isAllowedImageUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (url.hostname.includes("notion")) return true;
    return ALLOWED_IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

function getWidth(value: string | null) {
  const width = Number(value);
  if (!Number.isFinite(width)) return 420;
  return Math.min(Math.max(Math.round(width), 160), 1200);
}

function getStableSourceKey(src: string) {
  try {
    const url = new URL(src);
    return url.origin + url.pathname;
  } catch {
    return src;
  }
}

async function getCachedGoodThings() {
  if (goodThingsCache && goodThingsCache.expiresAt > Date.now()) return goodThingsCache.items;

  goodThingsRequest ??= getGoodThings().finally(() => {
    goodThingsRequest = null;
  });

  const items = await goodThingsRequest;
  goodThingsCache = {
    expiresAt: Date.now() + GOOD_THINGS_TTL,
    items,
  };

  return items;
}

async function resolveImageSource(id: string, src: string, width: number) {
  if (id) {
    const items = await getCachedGoodThings();
    const item = items.find((candidate) => candidate.notionPageId === id);
    if (item?.image.src) {
      return {
        cacheKey: "id:" + id + ":w:" + width,
        src: item.image.src,
      };
    }
  }

  if (!src) return null;

  return {
    cacheKey: "src:" + getStableSourceKey(src) + ":w:" + width,
    src,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const src = url.searchParams.get("src") ?? "";
  const width = getWidth(url.searchParams.get("w"));
  const resolved = await resolveImageSource(id, src, width);

  if (!resolved || !isAllowedImageUrl(resolved.src)) {
    return new Response("Invalid image source", { status: 400 });
  }

  const cached = imageCache.get(resolved.cacheKey);
  if (cached) return createImageResponse(cached);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(resolved.src, {
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return new Response("Image fetch failed", { status: response.status });
    }

    const input = Buffer.from(await response.arrayBuffer());
    const originalContentType = response.headers.get("Content-Type") ?? "application/octet-stream";

    try {
      const output = await sharp(input, { animated: false })
        .rotate()
        .resize({
          fit: "inside",
          height: width,
          withoutEnlargement: true,
          width,
        })
        .webp({ quality: 74 })
        .toBuffer();
      const body = output.buffer.slice(output.byteOffset, output.byteOffset + output.byteLength) as ArrayBuffer;
      const payload = { body, contentType: "image/webp" };
      imageCache.set(resolved.cacheKey, payload);
      return createImageResponse(payload);
    } catch {
      const body = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer;
      const payload = { body, contentType: originalContentType };
      imageCache.set(resolved.cacheKey, payload);
      return createImageResponse(payload);
    }
  } catch {
    return new Response("Image processing failed", { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
