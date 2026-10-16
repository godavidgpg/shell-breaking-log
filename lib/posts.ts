import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  tags: string[];
  category: string;
  cover?: string;
  project?: string; // URL of the project the post is about
  draft: boolean;
};

export type Post = PostMeta & { content: string };

export function parsePost(slug: string, raw: string): Post {
  const { data, content } = matter(raw);
  const toDate = (v: unknown) =>
    v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "");
  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    date: toDate(data.date) || new Date().toISOString().slice(0, 10),
    updated: data.updated ? toDate(data.updated) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    category: String(data.category ?? "개발"),
    cover: data.cover ? String(data.cover) : undefined,
    project: data.project ? String(data.project) : undefined,
    draft: Boolean(data.draft),
    content,
  };
}

export function getPost(slug: string): Post | null {
  const file = path.join(POSTS_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  return parsePost(slug, fs.readFileSync(file, "utf8"));
}

/** All posts, newest first. Drafts are excluded unless includeDrafts is true. */
export function getAllPosts(includeDrafts = false): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parsePost(f.replace(/\.md$/, ""), fs.readFileSync(path.join(POSTS_DIR, f), "utf8")))
    .filter((p) => includeDrafts || !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getAllTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of getAllPosts()) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
}

/** Korean has no reliable word boundaries, so reading time is based on characters. */
export function readingMinutes(content: string): number {
  return Math.max(1, Math.round(content.replace(/\s+/g, "").length / 500));
}

export function serializePost(p: Omit<Post, "slug">): string {
  const data: Record<string, unknown> = {
    title: p.title,
    description: p.description,
    date: p.date,
    tags: p.tags,
    category: p.category,
  };
  if (p.updated) data.updated = p.updated;
  if (p.cover) data.cover = p.cover;
  if (p.project) data.project = p.project;
  if (p.draft) data.draft = true;
  return matter.stringify(p.content.replace(/^\n+/, ""), data);
}
