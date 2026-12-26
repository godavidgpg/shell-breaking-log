import type { MetadataRoute } from "next";
import { games } from "@/lib/games";
import { getAllPosts, getAllTags } from "@/lib/posts";
import { site } from "@/lib/site";

// changeFrequency/priority are omitted: Google ignores them. lastModified is the newest post in each group.
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const newest = (list: typeof posts) => list[0]?.updated ?? list[0]?.date;
  return [
    { url: site.url, lastModified: newest(posts) },
    { url: `${site.url}/about`, lastModified: newest(posts) },
    { url: `${site.url}/play`, lastModified: games[0]?.released },
    ...games.map((g) => ({ url: `${site.url}/play/${g.slug}`, lastModified: g.released })),
    ...posts.map((p) => ({ url: `${site.url}/posts/${p.slug}`, lastModified: p.updated ?? p.date })),
    ...site.categories
      .map((c) => ({ c, list: posts.filter((p) => p.category === c) }))
      .filter(({ list }) => list.length > 0)
      .map(({ c, list }) => ({ url: `${site.url}/category/${encodeURIComponent(c)}`, lastModified: newest(list) })),
    // Tags with a single post are noindex (see app/tags/[tag]/page.tsx), so they are not listed.
    ...getAllTags().filter(({ count }) => count > 1).map(({ tag }) => ({
      url: `${site.url}/tags/${encodeURIComponent(tag)}`,
      lastModified: newest(posts.filter((p) => p.tags.includes(tag))),
    })),
  ];
}
