import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { langs } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: "", image: site.photo },
    ...projects.map((p) => ({ path: `/work/${p.slug}`, image: `/projects/${p.slug}.webp` })),
  ];
  return pages.flatMap(({ path, image }) => {
    const url = (lang: string) => `${site.url}/${lang}${path}`;
    const languages = { en: url("en"), id: url("id"), "x-default": url("en") };
    return langs.map((lang) => ({ url: url(lang), alternates: { languages }, images: [site.url + image] }));
  });
}
