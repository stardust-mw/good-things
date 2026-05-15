import { getGoodThings } from "@/lib/notionGoodThings";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await getGoodThings();

  return Response.json(items, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
