import Link from "next/link";
import { ViewTransition } from "react";
import type { PostMeta } from "@/lib/posts";

export function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${y}.${m}.${day}`;
}

/** Date on the left, text on the right; stacks on narrow screens. */
export function PostList({ posts, emptyText = "아직 글이 없어요.", heading: H = "h3" }: { posts: PostMeta[]; emptyText?: string; heading?: "h2" | "h3" }) {
  if (posts.length === 0) return <p className="text-muted py-10">{emptyText}</p>;
  return (
    <ol className="mt-5 border-t border-border">
      {posts.map((p) => (
        <li key={p.slug} className="reveal border-b border-border py-7 sm:py-8">
          <article className="grid gap-x-8 gap-y-2 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <p className="flex items-center gap-2 text-sm text-muted sm:flex-col sm:items-start sm:gap-1 sm:pt-1">
              <time dateTime={p.date} className="font-mono text-[0.8rem] tabular-nums">{formatDate(p.date)}</time>
              <span aria-hidden="true" className="sm:hidden">·</span>
              <Link href={`/category/${encodeURIComponent(p.category)}`} className="transition-colors hover:text-fg">{p.category}</Link>
            </p>
            <div className="min-w-0">
              <ViewTransition name={`post-title-${p.slug}`} share="text-morph" default="none">
                <H className="w-fit text-xl font-semibold leading-snug sm:text-[1.375rem]">
                  <Link href={`/posts/${p.slug}`} className="transition-colors hover:text-primary">{p.title}</Link>
                </H>
              </ViewTransition>
              <p className="mt-2 text-muted leading-relaxed line-clamp-2">{p.description}</p>
              <ul className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                {p.cards && (
                  <li className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-fg">카드 {p.cards.length}장</li>
                )}
                {p.tags.map((t) => (
                  <li key={t}>
                    <Link href={`/tags/${encodeURIComponent(t)}`} className="transition-colors hover:text-fg">#{t}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
