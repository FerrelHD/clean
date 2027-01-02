import { ArrowUpRight, ChevronDown, Code, Download } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectJsonLd } from "@/components/json-ld";
import { ProjectChat } from "@/components/project-chat";
import { ProjectWindow } from "@/components/project-window";
import { caseStudies } from "@/data/case-studies";
import { getProject, projectLine, projects } from "@/data/projects";
import { site } from "@/data/site";
import { dict, isLang } from "@/lib/i18n";

type Props = PageProps<"/[lang]/work/[slug]">;

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

async function load(params: Props["params"]) {
  const { lang, slug } = await params;
  const project = getProject(slug);
  if (!isLang(lang) || !project) notFound();
  return { lang, project, t: dict[lang] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, project } = await load(params);
  const path = `/work/${project.slug}`;
  return {
    title: project.title,
    description: projectLine(project, lang),
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { en: `/en${path}`, id: `/id${path}`, "x-default": `/en${path}` },
    },
    // This replaces all of what the layout says here, not only the picture.
    openGraph: { siteName: site.fullName, type: "article", images: `/projects/${project.slug}.webp` },
  };
}

export default async function Page({ params }: Props) {
  const { lang, project, t } = await load(params);
  const p = { ...project, ...caseStudies[project.slug] };
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  const links = [
    { href: p.live, label: t.project.live, Icon: ArrowUpRight },
    { href: p.download, label: t.project.download, Icon: Download },
    { href: p.github, label: t.project.code, Icon: Code },
  ].filter((l) => l.href);
  const facts = [
    [t.project.role, p.role],
    [t.project.context, p.context],
    [t.project.year, p.year],
    ...(p.credit ? [[t.project.credit, p.credit]] : []),
  ];
  const h2 = "text-sm font-medium text-soft";
  const study = (
    <>
      {t.project.note && <p className="mt-8 rounded-2xl bg-side px-4 py-3 text-sm text-soft">{t.project.note}</p>}

      <div lang="en">
        <dl
          className={`mt-8 grid gap-4 border-y border-line py-5 sm:gap-8 ${
            facts.length > 3 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-[1fr_1fr_auto]"
          }`}
        >
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm text-soft">{k}</dt>
              <dd className="mt-0.5 font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-12">
          <h2 className={h2}>{t.project.problem}</h2>
          <p className="mt-2 text-2xl leading-snug font-semibold tracking-tight">{p.problem.headline}</p>
          <p className="mt-3 text-lg leading-relaxed text-soft">{p.problem.description}</p>
        </section>

        <section className="mt-12">
          <h2 className={h2}>{t.project.solution}</h2>
          <p className="mt-2 text-2xl leading-snug font-semibold tracking-tight">{p.architecture.headline}</p>
          <p className="mt-3 text-lg leading-relaxed text-soft">{p.architecture.description}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {p.architecture.highlights.map((h) => (
              <li key={h.title} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <h3 className="font-semibold">{h.title}</h3>
                <p className="leading-relaxed text-soft">{h.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className={h2}>{t.project.features}</h2>
          <ul className="mt-3 space-y-5">
            {p.features.map((f) => (
              <li key={f.title}>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-0.5 leading-relaxed text-soft">{f.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className={h2}>{t.project.takeaways}</h2>
          <ul className="mt-3 space-y-3 text-lg leading-relaxed">
            {p.takeaways.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );

  return (
    <ProjectWindow slug={p.slug} title={p.title}>
      <ProjectJsonLd project={project} lang={lang} />
      <div className="mx-auto max-w-5xl px-4 py-4 sm:px-8 sm:py-8">
        <div data-picture className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-side shadow-[0_0_0_1px_var(--line)] sm:aspect-[2/1] sm:rounded-3xl">
          <Image
            src={`/projects/${p.slug}.webp`}
            alt={p.title}
            fill
            sizes="(min-width: 1024px) 960px, 95vw"
            loading="eager"
            className="object-cover"
          />
        </div>

        <div className="project-words mx-auto max-w-3xl">
          <h1 className="mt-8 text-4xl font-semibold tracking-tight text-balance sm:mt-10 sm:text-5xl">{p.title}</h1>
          <p className="mt-3 text-xl text-soft">{projectLine(p, lang)}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {links.map(({ href, label, Icon }, i) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener"
                className={`flex h-11 items-center gap-2 rounded-full px-5 font-medium transition-opacity hover:opacity-85 ${i ? "bg-chip" : "bg-accent text-white"}`}
              >
                <Icon className="size-4" /> {label}
              </a>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm">
            {p.tech.map((name) => (
              <li key={name} className="rounded-full bg-chip px-3 py-1">
                {name}
              </li>
            ))}
          </ul>

          <ProjectChat turns={p.chat} lang={lang} />
          <details className="group/details mt-16 rounded-3xl bg-side px-5 sm:px-7">
            <summary className="flex h-15 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
              {t.project.details}
              <ChevronDown aria-hidden className="size-5 text-soft transition-transform group-open/details:rotate-180" />
            </summary>
            <div className="pb-7">{study}</div>
          </details>

          <Link
            href={`/${lang}/work/${next.slug}`}
            data-cursor={t.cursor.view}
            data-next={next.slug}
            scroll={false}
            className="group mt-14 mb-4 flex items-center gap-4 rounded-3xl bg-side p-3 pr-6"
          >
            <Image
              src={`/projects/${next.slug}.webp`}
              alt=""
              width={256}
              height={160}
              sizes="128px"
              className="aspect-[16/10] w-32 rounded-2xl object-cover"
            />
            <span className="min-w-0">
              <span className="block text-sm text-soft">{t.project.next}</span>
              <span className="block truncate text-lg font-semibold group-hover:text-accent-ink">{next.title}</span>
            </span>
          </Link>
        </div>
      </div>
    </ProjectWindow>
  );
}
