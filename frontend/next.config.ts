import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  async rewrites() {
    return [
      {
        source: "/api/properties/:path*",
        destination: "http://localhost:3001/properties/:path*",
      },
      {
        source: "/api/locations/:path*",
        destination: "http://localhost:3001/locations/:path*",
      },
      {
        source: "/api/geocoding",
        destination: "http://localhost:3001/geocoding",
      },
    ];
  },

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

