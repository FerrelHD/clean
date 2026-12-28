import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { langs } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...projects.map((p) => `/work/${p.slug}`)];
  return langs.flatMap((lang) => paths.map((path) => ({ url: `${site.url}/${lang}${path}` })));
}
