import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The shared workspace package ships TypeScript source, so Next compiles it.
  transpilePackages: ["@property-saas/shared"],
};

export default nextConfig;
