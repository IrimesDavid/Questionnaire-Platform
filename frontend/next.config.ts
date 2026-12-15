import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
      const gatewayUrl = process.env.GATEWAY_URL ?? "http://localhost:80";

      return [
            {
                source: "/api/:path*",
                destination: `${gatewayUrl}/api/:path*`,
            },
        ];
  },
};

export default nextConfig;
