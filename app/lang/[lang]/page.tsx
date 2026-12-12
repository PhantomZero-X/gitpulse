import type { Metadata } from "next";
import { LangView, langMetadata } from "@/components/LangView";
import { LANGUAGES } from "@/lib/taxonomy";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUAGES.map((l) => ({ lang: l.slug }));
}

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return langMetadata((await params).lang);
}

export default async function LangPage({ params }: Props) {
  return <LangView slug={(await params).lang} />;
}
