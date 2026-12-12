import { allFeedKeys, loadFeed } from "@/lib/feeds";
import { getHistory } from "@/lib/history";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...allFeedKeys().map((k) => ({ file: `${k}.json` })), { file: "history.json" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  // The merged trend history; the next build downloads this file and extends it.
  if (file === "history.json") return new Response(JSON.stringify(await getHistory()), { headers: { "content-type": "application/json" } });
  const feed = await loadFeed(file.replace(/\.json$/, ""));
  return Response.json(feed ?? { repos: [], fetchedAt: new Date().toISOString(), error: "unknown feed" });
}
