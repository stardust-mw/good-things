import type { GoodThingItem } from "@/components/goodThingTypes";
const NOTION_API_BASE = "https://api.notion.com/v1";
const NOTION_VERSION = "2025-09-03";
const DEFAULT_DATABASE_ID = "351d6741784580bda948dd157ad2c83c";
const PROPERTY_ALIASES = {
  category: ["category", "categories", "分类", "type", "类型"],
  embedUrl: ["embed url", "embed", "iframe", "引用", "嵌入"],
  image: ["image", "图片", "cover", "封面", "media", "资源"],
  imageUrl: ["image url", "图片链接", "image link", "media url"],
  license: ["license", "版权", "协议"],
  licenseUrl: ["license url", "license link", "协议链接"],
  linkUrl: ["link", "url", "链接"],
  order: ["order", "排序", "sort", "rank"],
  published: ["published", "发布", "visible", "show", "展示"],
  resourceType: ["resource type", "resource", "资源类型", "type", "类型"],
  source: ["source", "来源", "出处"],
  sourceUrl: ["source url", "source link", "来源链接"],
  title: ["title", "name", "名称", "标题"],
  video: ["video", "video url", "video link", "视频", "视频链接", "影片"],
  year: ["year", "年份", "date", "日期"],
} as const;

type NotionRichText = {
  plain_text?: string;
  href?: string | null;
  text?: {
    content?: string;
    link?: { url?: string | null } | null;
  };
};

type NotionPropertyValue = {
  type?: string;
  title?: NotionRichText[];
  rich_text?: NotionRichText[];
  url?: string | null;
  files?: Array<{
    external?: { url?: string | null } | null;
    file?: { url?: string | null } | null;
    name?: string;
    type?: string;
  }>;
  number?: number | null;
  select?: { name?: string | null } | null;
  multi_select?: Array<{ name?: string | null }>;
  checkbox?: boolean;
  status?: { name?: string | null } | null;
  date?: { start?: string | null } | null;
  formula?: {
    type?: string;
    string?: string | null;
    number?: number | null;
    boolean?: boolean | null;
    date?: { start?: string | null } | null;
  } | null;
};

type NotionPage = {
  id: string;
  archived?: boolean;
  cover?: {
    external?: { url?: string | null } | null;
    file?: { url?: string | null } | null;
    type?: string;
  } | null;
  in_trash?: boolean;
  properties?: Record<string, NotionPropertyValue>;
};

type NotionQueryResponse = {
  has_more?: boolean;
  next_cursor?: string | null;
  results?: NotionPage[];
};

type NotionDatabaseResponse = {
  data_sources?: Array<{ id?: string }>;
};

function getToken() {
  return process.env.NOTION_TOKEN ?? process.env.NOTION_API_KEY ?? "";
}

function getDatabaseId() {
  return (process.env.NOTION_DATABASE_ID ?? DEFAULT_DATABASE_ID).replace(/-/g, "").trim();
}

function getConfiguredDataSourceId() {
  return (process.env.NOTION_DATA_SOURCE_ID ?? "").replace(/-/g, "").trim();
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[\s_:-]+/g, "").trim();
}

function richTextToString(richText?: NotionRichText[]) {
  if (!Array.isArray(richText)) return "";
  return richText.map((item) => item.plain_text ?? item.text?.content ?? "").join("").trim();
}

function normalizeUrl(value?: string | null) {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  try {
    return new URL(candidate).toString();
  } catch {
    return "";
  }
}

function extractUrlFromText(value?: string) {
  if (!value) return "";
  return normalizeUrl(value.match(/https?:\/\/\S+|www\.\S+/i)?.[0] ?? "");
}

function extractUrlFromRichText(richText?: NotionRichText[]) {
  if (!Array.isArray(richText)) return "";

  for (const item of richText) {
    const href = normalizeUrl(item.href ?? "");
    if (href) return href;

    const link = normalizeUrl(item.text?.link?.url ?? "");
    if (link) return link;

    const textUrl = extractUrlFromText(item.plain_text ?? item.text?.content ?? "");
    if (textUrl) return textUrl;
  }

  return "";
}

function extractTextFromProperty(value?: NotionPropertyValue) {
  if (!value) return "";
  if (value.type === "title") return richTextToString(value.title);
  if (value.type === "rich_text") return richTextToString(value.rich_text);
  if (value.type === "select") return value.select?.name?.trim() ?? "";
  if (value.type === "status") return value.status?.name?.trim() ?? "";
  if (value.type === "multi_select") {
    return (value.multi_select ?? [])
      .map((item) => item.name?.trim())
      .filter((item): item is string => Boolean(item))
      .join(", ");
  }
  if (value.type === "number") return typeof value.number === "number" ? String(value.number) : "";
  if (value.type === "url") return value.url?.trim() ?? "";
  if (value.type === "date") return value.date?.start?.slice(0, 4) ?? "";
  if (value.type === "checkbox") return value.checkbox ? "true" : "false";
  if (value.type === "formula") {
    if (typeof value.formula?.string === "string") return value.formula.string.trim();
    if (typeof value.formula?.number === "number") return String(value.formula.number);
    if (typeof value.formula?.boolean === "boolean") return value.formula.boolean ? "true" : "false";
    return value.formula?.date?.start?.slice(0, 4) ?? "";
  }

  return "";
}

function extractUrlFromProperty(value?: NotionPropertyValue) {
  if (!value) return "";
  if (value.type === "url") return normalizeUrl(value.url ?? "");
  if (value.type === "files") {
    for (const file of value.files ?? []) {
      const external = normalizeUrl(file.external?.url ?? "");
      if (external) return external;

      const hosted = normalizeUrl(file.file?.url ?? "");
      if (hosted) return hosted;
    }
  }
  if (value.type === "title") return extractUrlFromRichText(value.title);
  if (value.type === "rich_text") return extractUrlFromRichText(value.rich_text);
  if (value.type === "formula") return extractUrlFromText(value.formula?.string ?? "");

  return "";
}

function getProperty(properties: Record<string, NotionPropertyValue>, aliases: readonly string[]) {
  const normalizedAliases = aliases.map(normalizeKey);
  return Object.entries(properties).find(([name]) => normalizedAliases.includes(normalizeKey(name)))?.[1];
}

function getText(properties: Record<string, NotionPropertyValue>, aliases: readonly string[]) {
  return extractTextFromProperty(getProperty(properties, aliases));
}

function getUrl(properties: Record<string, NotionPropertyValue>, aliases: readonly string[]) {
  const property = getProperty(properties, aliases);
  const direct = extractUrlFromProperty(property);
  if (direct) return direct;

  const text = extractTextFromProperty(property);
  return extractUrlFromText(text) || normalizeUrl(text);
}

function getTitle(properties: Record<string, NotionPropertyValue>) {
  const namedTitle = getText(properties, PROPERTY_ALIASES.title);
  if (namedTitle) return namedTitle;

  const firstTitle = Object.values(properties).find((property) => property.type === "title");
  return extractTextFromProperty(firstTitle);
}

function getCoverUrl(page: NotionPage) {
  return normalizeUrl(page.cover?.external?.url ?? page.cover?.file?.url ?? "");
}

function isPublished(properties: Record<string, NotionPropertyValue>) {
  const value = getProperty(properties, PROPERTY_ALIASES.published);
  if (!value) return true;
  if (value.type === "checkbox") return Boolean(value.checkbox);

  const text = extractTextFromProperty(value).toLowerCase();
  if (!text) return true;
  return !["false", "no", "draft", "hidden", "0", "未发布", "隐藏"].includes(text);
}

function isVideoUrl(value: string) {
  if (!value) return false;

  try {
    return /\.(mp4|webm|mov|m4v|ogg)$/i.test(new URL(value).pathname);
  } catch {
    return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(value);
  }
}

function normalizeResourceType(value: string, videoUrl?: string): "image" | "embed" | "video" {
  const normalized = value.trim().toLowerCase();
  if (["embed", "iframe"].includes(normalized)) return "embed";
  if (["video", "movie", "mp4", "影片", "视频"].includes(normalized) || videoUrl) return "video";
  return "image";
}

function mapNotionPageToGoodThing(page: NotionPage): GoodThingItem | null {
  if (page.archived || page.in_trash) return null;

  const properties = page.properties ?? {};
  if (!isPublished(properties)) return null;

  const title = getTitle(properties);
  const embedUrl = getUrl(properties, PROPERTY_ALIASES.embedUrl);
  const resourceFromFile = getUrl(properties, PROPERTY_ALIASES.image);
  const imageFromFile = isVideoUrl(resourceFromFile) ? "" : resourceFromFile;
  const imageFromUrl = getUrl(properties, PROPERTY_ALIASES.imageUrl);
  const imageSrc = imageFromFile || imageFromUrl || getCoverUrl(page);
  const videoUrl = getUrl(properties, PROPERTY_ALIASES.video) || (isVideoUrl(resourceFromFile) ? resourceFromFile : "");
  const resourceType = normalizeResourceType(getText(properties, PROPERTY_ALIASES.resourceType), videoUrl);
  const linkUrl = getUrl(properties, PROPERTY_ALIASES.linkUrl);
  const sourceUrl = getUrl(properties, PROPERTY_ALIASES.sourceUrl);

  if (!imageSrc && !videoUrl) return null;

  return {
    category: getText(properties, PROPERTY_ALIASES.category) || "OBJECTS",
    image: {
      alt: (title || "Untitled") + " artwork",
      embedUrl: embedUrl || undefined,
      src: imageSrc,
      type: resourceType,
      videoUrl: videoUrl || undefined,
    },
    license: getText(properties, PROPERTY_ALIASES.license) || undefined,
    licenseUrl: getUrl(properties, PROPERTY_ALIASES.licenseUrl) || undefined,
    linkUrl: linkUrl || undefined,
    notionPageId: page.id,
    order: Number(getText(properties, PROPERTY_ALIASES.order)) || undefined,
    source: getText(properties, PROPERTY_ALIASES.source) || "NOTION",
    sourceUrl: sourceUrl || linkUrl || undefined,
    title: title || "Untitled",
    year: getText(properties, PROPERTY_ALIASES.year) || "----",
  };
}

async function notionRequest(pathname: string, init?: RequestInit) {
  const token = getToken();
  if (!token) throw new Error("Missing NOTION_TOKEN");

  const response = await fetch(NOTION_API_BASE + pathname, {
    ...init,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "Notion-Version": NOTION_VERSION,
      ...init?.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error("Notion request failed (" + response.status + "): " + errorText);
  }

  return response.json();
}

async function resolveDataSourceId() {
  const configured = getConfiguredDataSourceId();
  if (configured) return configured;

  const databaseId = getDatabaseId();
  const database = (await notionRequest("/databases/" + databaseId)) as NotionDatabaseResponse;
  const dataSourceId = database.data_sources?.[0]?.id?.replace(/-/g, "").trim();
  if (!dataSourceId) throw new Error("No Notion data source found for database " + databaseId);
  return dataSourceId;
}

async function queryNotionDataSourceAll() {
  const dataSourceId = await resolveDataSourceId();
  const pages: NotionPage[] = [];
  let cursor: string | undefined;

  while (true) {
    const data = (await notionRequest("/data_sources/" + dataSourceId + "/query", {
      body: JSON.stringify({ page_size: 100, start_cursor: cursor }),
      method: "POST",
    })) as NotionQueryResponse;

    if (Array.isArray(data.results)) pages.push(...data.results);
    if (!data.has_more || !data.next_cursor) break;
    cursor = data.next_cursor;
  }

  return pages;
}

export function isNotionConfigured() {
  return Boolean(getToken() && getDatabaseId());
}

export async function getGoodThings() {
  if (!isNotionConfigured()) return [];

  try {
    const pages = await queryNotionDataSourceAll();
    const items = pages
      .map(mapNotionPageToGoodThing)
      .filter((item): item is GoodThingItem => Boolean(item))
      .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));

    return items;
  } catch (error) {
    console.error(error);
    return [];
  }
}
