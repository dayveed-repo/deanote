import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // jsdom and puppeteer must run from node_modules, not be bundled
  serverExternalPackages: ["jsdom", "puppeteer"],
  typescript: {
    // ✅ Ignore TS errors in production builds
    ignoreBuildErrors: true,
  },
  eslint: {
    // ✅ Ignores ESLint errors during builds
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
