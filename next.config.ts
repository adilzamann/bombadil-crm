import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(process.cwd()),
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
