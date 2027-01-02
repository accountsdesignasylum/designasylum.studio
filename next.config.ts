import path from "node:path";
import { fileURLToPath } from "node:url";
import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { retiredFaqs } from "./src/data/faqRetired";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const sharpTrace = [
  "./node_modules/sharp/**/*",
  "./node_modules/@img/sharp-linux-x64/**/*",
  "./node_modules/@img/sharp-libvips-linux-x64/**/*",
];

const nextConfig: NextConfig = {
  // Neon can be slow to wake during prerender. The default 60s aborts the
  // page in progress and fails the whole build.
  staticPageGenerationTimeout: 180,
  // Payload's admin SSR imports sharp. Keep the native binary out of the
  // Turbopack graph and inside the Vercel serverless trace.
  serverExternalPackages: ["sharp"],
  outputFileTracingIncludes: {
    "/admin/**": sharpTrace,
    "/api/**": sharpTrace,
  },
  turbopack: {
    root: projectRoot,
  },
  images: {
    qualities: [75, 90],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        pathname: "/api/media/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/api/media/**",
      },
      {
        protocol: "https",
        hostname: "*.vercel.app",
      },
      {
        protocol: "https",
        hostname: "designasylum.studio",
      },
      {
        protocol: "https",
        hostname: "*.designasylum.studio",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "*.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "blob.vercel-storage.com",
      },
    ],
  },
  async redirects() {
    return [
      // Placeholder article removed when the real blogs moved over.
      {
        source: "/blogs/sevenloop-brand-website-redesign",
        destination: "/blogs",
        permanent: true,
      },
      // The trends article was rewritten for 2027 and its address changed.
      {
        source: "/blogs/ux-design-trends-2025-what-truly-matters-today",
        destination: "/blogs/ux-design-trends-2027",
        permanent: true,
      },
      // The first FAQ questions were replaced. Old addresses go to the closest page.
      ...Object.entries(retiredFaqs).map(([slug, destination]) => ({
        source: `/faq/${slug}`,
        destination,
        permanent: true,
      })),
      // Solutions became Capabilities. Old addresses go to the closest page.
      ...Object.entries({
        "branding-and-identity": "/services/branding",
        "web-and-mobile-apps": "/services/development",
        "ai-integration-and-adoption": "/services/development",
        "cloud-enterprise-software": "/services/development",
        "performance-marketing": "/services/performance-marketing",
        "social-media-strategy": "/services/social-media-strategy",
      }).map(([slug, destination]) => ({
        source: `/solutions/${slug}`,
        destination,
        permanent: true,
      })),
      {
        source: "/solutions/:path*",
        destination: "/capabilities",
        permanent: true,
      },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default withPayload(nextConfig);
