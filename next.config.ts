import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  redirects: async () => [
    {
      source: "/",
      has: [{ type: "header", key: "accept-language", value: "id.*" }],
      destination: "/id",
      permanent: false,
    },
    { source: "/", destination: "/en", permanent: false },
  ],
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
