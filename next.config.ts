import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // the Next.js badge in the corner while developing
  experimental: { globalNotFound: true },
  redirects: async () => [{ source: "/", destination: "/en", permanent: false }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
