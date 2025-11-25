import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ✅ Nouvelle clé depuis Next.js 15
  serverExternalPackages: ["@react-pdf/renderer"],

  // ✅ Option facultative
  staticPageGenerationTimeout: 300,
};

export default nextConfig;
