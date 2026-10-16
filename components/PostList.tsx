import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { site } from "@/lib/site";
import { Mascot } from "./Mascot";

export function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${y}.${m}.${day}`;
}

export function PostList({ posts, emptyText = "아직 글이 없어요. 껍질 깨는 중...", heading: H = "h3" }: { posts: PostMeta[]; emptyText?: string; heading?: "h2" | "h3" }) {
  if (posts.length === 0) return <p className="text-muted py-10 text-center">{emptyText}</p>;
  return (
    <ol className="divide-y divide-border">
      {posts.map((p) => (
        <li key={p.slug} className="py-7">
          <article className="flex gap-4">
            <div className="hidden sm:block shrink-0 pt-1" aria-hidden="true">
              <Mascot size={44} title="" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted flex items-center gap-2 flex-wrap">
                <time dateTime={p.date}>{formatDate(p.date)}</time>
                <span aria-hidden="true">·</span>
                <span>{site.author.name}</span>
                <span aria-hidden="true">·</span>
                <Link href={`/category/${encodeURIComponent(p.category)}`} className="text-primary font-medium">{p.category}</Link>
              </p>
              <H className="mt-1.5 text-xl sm:text-2xl font-bold leading-snug">
                <Link href={`/posts/${p.slug}`} className="hover:text-primary">{p.title}</Link>
              </H>
              <p className="mt-2 text-muted line-clamp-2">{p.description}</p>
              {p.tags.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  {p.tags.map((t) => (
                    <li key={t}>
                      <Link href={`/tags/${encodeURIComponent(t)}`} className="inline-block rounded-full bg-primary-soft px-2.5 py-1 text-primary hover:underline">#{t}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
