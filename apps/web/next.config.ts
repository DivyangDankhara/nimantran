import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages are shipped as TS source; Next compiles them.
  transpilePackages: ["@nimantran/ui", "@nimantran/manifest", "@nimantran/contracts"],
};

export default nextConfig;
