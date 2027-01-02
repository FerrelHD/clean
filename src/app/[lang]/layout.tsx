import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { Home } from "@/components/home";
import { OSProvider } from "@/components/os-provider";
import { site } from "@/data/site";
import { dict, isLang, langs } from "@/lib/i18n";
import { fitDeskEarly } from "@/lib/timeline";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Every page is known at build time, so any other URL is a real 404.
export const dynamicParams = false;
export const generateStaticParams = () => langs.map((lang) => ({ lang }));

export const viewport: Viewport = {
  themeColor: [{ color: "#f5f5f7" }],
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = dict[lang];
  return {
    metadataBase: new URL(site.url),
    title: { default: t.metaTitle, template: `%s | ${site.knownAs}` },
    description: t.metaDescription,
    openGraph: { siteName: site.fullName, type: "website", images: "/og.jpg" },
    twitter: { card: "summary_large_image" },
  };
}

// Runs before the first paint, so a saved dark theme never flashes white and the lock screen
// stays away when a reload goes back to a place further down. "hold" keeps the loading screen up
// until the page works, see boot.tsx, but never for longer than six seconds.
const setup = `var c=document.documentElement.classList;c.add("hold");setTimeout(function(){c.remove("hold")},6000);try{var s=localStorage;if(s.getItem("theme")==="dark")c.add("dark");if(sessionStorage.getItem("deep")&&performance.getEntriesByType("navigation")[0].type!=="navigate")c.add("unlocked")}catch{}`;

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html
      lang={lang}
      className={inter.variable}
      style={{ "--fit": dict[lang].hero.fit } as React.CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: setup }} />
      </head>
      <body className="font-sans">
        <OSProvider lang={lang}>
          <Home />
          {children}
        </OSProvider>
        <script dangerouslySetInnerHTML={{ __html: fitDeskEarly }} />
      </body>
    </html>
  );
}
