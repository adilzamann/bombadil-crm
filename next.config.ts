import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Emit a self-contained server (.next/standalone) for the Docker image.
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd()),
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
