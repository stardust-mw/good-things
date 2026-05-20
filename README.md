# Good Things

A personal collection site for objects, references, covers, hardware, and other visual notes. The app uses Notion as the database and presents the collection in a compact SRCL-inspired terminal grid.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- CSS Modules
- SRCL component styles copied into `src/components/sacred`
- Notion API as the data source
- Sharp-powered thumbnail proxy for faster card images

## Features

- Notion-backed collection grid with no local fallback data
- Category filtering with the selected category persisted in the URL
- Detail modal with image/video/embed support
- Arrow-key navigation inside the detail modal
- Light/dark theme toggle in the header, persisted in `localStorage`
- Server-side thumbnail route for remote Notion/S3 images
- Card images filtered out when both `Image` and `Image URL` are empty

## Getting Started

Install dependencies:

```bash
npm install
```

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Required environment variables:

```bash
NOTION_TOKEN=ntn_xxx
NOTION_DATABASE_ID=351d6741784580bda948dd157ad2c83c
# Optional. If omitted, the app reads the first data source from NOTION_DATABASE_ID.
NOTION_DATA_SOURCE_ID=
```

Run the development server:

```bash
npm run dev
```

Or specify a port:

```bash
npm run dev -- --port 3001
```

Open `http://localhost:3000` or the port printed by Next.js.

## Notion Fields

The integration accepts English and Chinese aliases for most fields. Recommended fields:

| Field | Purpose |
| --- | --- |
| `Title` | Item name. `Name`, Chinese aliases, and the first Notion title property are also supported. |
| `Image` | Preferred image/file field. Notion file uploads and external files are supported. |
| `Image URL` | Fallback image URL when `Image` is empty. |
| `Video` | Video URL for video resources. |
| `Embed URL` | Embed/iframe URL for embedded resources. |
| `Category` | Category shown in the left navigation. Defaults to `OBJECTS`. |
| `Source` | Human-readable source name. |
| `Link` | Primary outbound link shown in the modal. |
| `Source URL` | Fallback outbound source link. |
| `License` | License label. |
| `License URL` | License link. |
| `Published` | Optional visibility flag. False/draft/hidden values are not shown. |
| `Order` | Optional numeric sort order. |

Rows without both `Image` and `Image URL`, and without a video URL, are not displayed.

## Image Loading

Notion-hosted files are temporary signed S3 URLs. Direct card rendering is reliable but can be slow for large source files, so cards use:

```text
/api/good-things/image?id=notion-page-id&w=420
```

That route resolves the current Notion image URL from the stable page id, fetches the remote image, resizes it with Sharp, converts it to WebP, and returns CDN-friendly cache headers. The detail modal still uses the original image URL for full-size viewing.

## Project Structure

```text
src/app/                     App Router entrypoints and routes
src/app/api/good-things/     Notion JSON API and image thumbnail proxy
src/components/              App-specific UI components
src/components/sacred/       Copied SRCL components
src/components/ui/index.ts   Local component export surface
src/lib/notionGoodThings.ts  Notion API integration and field mapping
src/styles/sacred.css        SRCL theme tokens and light/dark themes
public/                      Static assets
```

## Scripts

```bash
npm run dev      # Start Next.js dev server
npm run build    # Production build
npm run start    # Start production server after build
npm run lint     # ESLint
```

## Notes

- The app targets Next.js 16. Read `node_modules/next/dist/docs/` before changing Next-specific APIs.
- `.env.local` contains private Notion credentials and must not be committed.
- The light/dark mode is controlled by `body.theme-light` and `body.theme-dark`.
