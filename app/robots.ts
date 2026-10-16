import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

// AI search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot) stay allowed on purpose:
// blocking them removes the blog from those engines' answers. Private areas are excluded.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/search"] }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
