import { projectLine, type Project } from "@/data/projects";
import { experience, site, stack } from "@/data/site";
import { logos } from "@/data/logos";
import { dict, type Lang } from "@/lib/i18n";

// What search engines read to know whose site this is. It only says what the pages say as well.
const me = `${site.url}/#me`;

function JsonLd({ graph }: { graph: object[] }) {
  const text = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: text }} />;
}

export function PersonJsonLd({ lang }: { lang: Lang }) {
  const url = `${site.url}/${lang}`;
  return (
    <JsonLd
      graph={[
        { "@type": "WebSite", "@id": `${site.url}/#site`, url: `${site.url}/`, name: site.knownAs, alternateName: site.fullName },
        {
          "@type": "ProfilePage",
          "@id": `${url}#page`,
          url,
          name: dict[lang].metaTitle,
          inLanguage: lang,
          isPartOf: { "@id": `${site.url}/#site` },
          mainEntity: {
            "@type": "Person",
            "@id": me,
            name: site.fullName,
            alternateName: site.knownAs,
            url: `${site.url}/en`,
            image: site.url + site.photo,
            description: dict[lang].metaDescription,
            jobTitle: experience[0].role[lang],
            worksFor: { "@type": "Organization", name: experience[0].place },
            alumniOf: { "@type": "CollegeOrUniversity", name: "Universitas Gunadarma" },
            address: { "@type": "PostalAddress", addressLocality: site.city, addressCountry: "ID" },
            knowsAbout: stack.map(({ id }) => logos[id].name),
            sameAs: [site.github, site.linkedin],
          },
        },
      ]}
    />
  );
}

export function ProjectJsonLd({ project, lang }: { project: Project; lang: Lang }) {
  const home = `${site.url}/${lang}`;
  const url = `${home}/work/${project.slug}`;
  return (
    <JsonLd
      graph={[
        {
          "@type": "CreativeWork",
          "@id": url,
          url,
          name: project.title,
          description: projectLine(project, lang),
          image: `${site.url}/projects/${project.slug}.webp`,
          keywords: project.tech.join(", "),
          inLanguage: lang,
          creator: { "@type": "Person", "@id": me, name: site.fullName, url: `${site.url}/en` },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: site.knownAs, item: home },
            { "@type": "ListItem", position: 2, name: project.title, item: url },
          ],
        },
      ]}
    />
  );
}
