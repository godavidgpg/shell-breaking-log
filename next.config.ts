import type { NextConfig } from "next";

// Security headers recommended by the claude-seo technical audit (HSTS, nosniff, framing, referrer).
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // The local test database (PGlite) ships its own WASM; it is loaded from node_modules, not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The blog used to live at shell-breaking-log.vercel.app. Old links and search results land on the same page at the new address.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "shell-breaking-log.vercel.app" }],
        destination: "https://davids-tech-blog.vercel.app/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // The raw game files are framed by /play/<game>. Search engines should list that page, not the bare file.
      { source: "/games/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
