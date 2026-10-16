import type { Metadata } from "next";
import { site } from "./site";

/** Stable identifier for the author entity, shared by WebSite, BlogPosting and ProfilePage JSON-LD. */
export const personId = `${site.url}/about#person`;

/** Front matter dates are day-only; Google wants ISO 8601 with a timezone, so pin them to KST morning. */
export const isoDate = (d: string) => `${d}T09:00:00+09:00`;

/**
 * Page metadata with its own canonical, Open Graph and Twitter block.
 * Next.js replaces nested metadata objects instead of merging them, so every page
 * that sets `alternates` or `openGraph` must set the whole thing. This keeps it in one place.
 */
export function pageMeta(o: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  absoluteTitle?: boolean;
  noindex?: boolean;
  article?: { publishedTime: string; modifiedTime: string; tags: string[]; cover?: string };
}): Metadata {
  const ogTitle = o.title;
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: o.path, types: { "application/rss+xml": `${site.url}/feed.xml` } },
    ...(o.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: o.type ?? "website",
      url: o.path,
      title: ogTitle,
      description: o.description,
      siteName: site.name,
      locale: site.locale,
      ...(o.article
        ? {
            publishedTime: isoDate(o.article.publishedTime),
            modifiedTime: isoDate(o.article.modifiedTime),
            authors: [site.author.name],
            tags: o.article.tags,
            ...(o.article.cover ? { images: [o.article.cover] } : {}),
          }
        : {}),
    },
    twitter: { card: "summary_large_image", title: ogTitle, description: o.description },
  };
}
