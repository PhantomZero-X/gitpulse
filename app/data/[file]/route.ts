import { allFeedKeys, loadFeed } from "@/lib/feeds";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allFeedKeys().map((k) => ({ file: `${k}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const feed = await loadFeed(file.replace(/\.json$/, ""));
  return Response.json(feed ?? { repos: [], fetchedAt: new Date().toISOString(), error: "unknown feed" });
}
