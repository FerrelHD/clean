import type { Metadata } from "next";
import { dict } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = { title: "404 | Ferrel" };

export default function NotFound() {
  return (
    <html lang="en">
      <body className="grid min-h-svh place-items-center font-sans">
        <main className="p-6 text-center">
          <h1 className="text-7xl font-semibold tracking-tight">404</h1>
          <p className="mt-3 text-lg text-soft">
            {dict.en.notFound}
            <span lang="id" className="block">
              {dict.id.notFound}
            </span>
          </p>
          {/* A full page load on purpose: this page sits outside the app's layout. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-accent px-6 font-medium text-white">
            Home
          </a>
        </main>
      </body>
    </html>
  );
}
