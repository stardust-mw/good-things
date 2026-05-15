import sharp from "sharp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_IMAGE_HOSTS = [
  "prod-files-secure.s3.us-west-2.amazonaws.com",
  "s3.us-west-2.amazonaws.com",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "images.unsplash.com",
];

const imageCache = new Map<string, { body: ArrayBuffer; contentType: string }>();

function createImageResponse(payload: { body: ArrayBuffer; contentType: string }) {
  return new Response(payload.body, {
    headers: {
      "Cache-Control": "public, max-age=86400",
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
  if (!Number.isFinite(width)) return 640;
  return Math.min(Math.max(Math.round(width), 160), 1200);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const src = url.searchParams.get("src") ?? "";
  const width = getWidth(url.searchParams.get("w"));

  if (!src || !isAllowedImageUrl(src)) {
    return new Response("Invalid image source", { status: 400 });
  }

  const cacheKey = width + ":" + src;
  const cached = imageCache.get(cacheKey);
  if (cached) return createImageResponse(cached);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(src, {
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
        .webp({ quality: 76 })
        .toBuffer();
      const body = output.buffer.slice(output.byteOffset, output.byteOffset + output.byteLength) as ArrayBuffer;
      const payload = { body, contentType: "image/webp" };
      imageCache.set(cacheKey, payload);
      return createImageResponse(payload);
    } catch {
      const body = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer;
      const payload = { body, contentType: originalContentType };
      imageCache.set(cacheKey, payload);
      return createImageResponse(payload);
    }
  } catch {
    return new Response("Image processing failed", { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
