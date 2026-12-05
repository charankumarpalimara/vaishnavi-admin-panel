import path from "node:path";
import fs from "node:fs";
import type { NextConfig } from "next";

// If in monorepo, allow Turbopack to resolve packages hoisted to parent workspace root
const hasParentMonorepo = fs.existsSync(
  path.resolve(__dirname, "..", "package.json"),
);

const nextConfig: NextConfig = {
  output: "export",
  turbopack: {
    root: hasParentMonorepo
      ? path.resolve(__dirname, "..")
      : path.resolve(__dirname),
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;
