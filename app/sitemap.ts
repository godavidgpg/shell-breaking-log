import type { MetadataRoute } from "next";
import { getAllPosts, getAllTags } from "@/lib/posts";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const newest = posts[0]?.updated ?? posts[0]?.date;
  return [
    { url: site.url, lastModified: newest, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/about`, changeFrequency: "monthly", priority: 0.5 },
    ...posts.map((p) => ({
      url: `${site.url}/posts/${p.slug}`,
      lastModified: p.updated ?? p.date,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...site.categories.map((c) => ({ url: `${site.url}/category/${encodeURIComponent(c)}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...getAllTags().map(({ tag }) => ({ url: `${site.url}/tags/${encodeURIComponent(tag)}`, changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
