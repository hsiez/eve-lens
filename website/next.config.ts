import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "even-etmf\\.vercel\\.app" }],
        destination: "https://lens.h5.codes/:path*",
        permanent: true,
      },
    ];
  },
  transpilePackages: ["eve-lens-ui"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(projectDirectory, ".."),
  },
};

export default nextConfig;
