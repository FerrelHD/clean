import type { Metadata } from "next";
import { PersonJsonLd } from "@/components/json-ld";
import { isLang } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    alternates: { canonical: `/${lang}`, languages: { en: "/en", id: "/id", "x-default": "/en" } },
  };
}

// The desktop lives in the layout, so it stays put while projects open on top of it.
export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return isLang(lang) ? <PersonJsonLd lang={lang} /> : null;
}
