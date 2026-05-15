export type GoodThingResource = {
  alt: string;
  embedUrl?: string;
  src: string;
  type?: "image" | "embed" | "video";
  videoUrl?: string;
};

export type GoodThingItem = {
  category: string;
  image: GoodThingResource;
  license?: string;
  licenseUrl?: string;
  linkUrl?: string;
  notionPageId?: string;
  order?: number;
  source: string;
  sourceUrl?: string;
  title: string;
  year: string;
};
