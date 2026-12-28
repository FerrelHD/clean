import type { Metadata } from "next";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    alternates: { canonical: `/${lang}`, languages: { en: "/en", id: "/id", "x-default": "/en" } },
  };
}

// The desktop lives in the layout, so it stays put while projects open on top of it.
export default function Page() {
  return null;
}
