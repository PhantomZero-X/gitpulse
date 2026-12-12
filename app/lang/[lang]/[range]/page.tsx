import type { Metadata } from "next";
import { LangView, langMetadata } from "@/components/LangView";
import { LANG_RANGES } from "@/lib/feeds";
import { LANGUAGES } from "@/lib/taxonomy";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUAGES.flatMap((l) => LANG_RANGES.filter((r) => r !== "daily").map((range) => ({ lang: l.slug, range })));
}

type Props = { params: Promise<{ lang: string; range: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  return langMetadata(p.lang, p.range);
}

export default async function LangRangePage({ params }: Props) {
  const p = await params;
  return <LangView slug={p.lang} rangeSeg={p.range} />;
}
