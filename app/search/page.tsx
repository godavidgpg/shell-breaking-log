import type { Metadata } from "next";
import { Suspense } from "react";
import { PostList } from "@/components/PostList";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "검색", robots: { index: false, follow: true } };

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const posts = q
    ? getAllPosts().filter((p) => [p.title, p.description, p.content, p.tags.join(" ")].join(" ").toLowerCase().includes(q))
    : [];
  return (
    <>
      <p className="mt-1 text-muted text-sm">{q ? `'${q}' 검색 결과 ${posts.length}개` : "검색어를 입력하세요."}</p>
      <PostList posts={posts} heading="h2" emptyText={q ? "검색 결과가 없어요." : ""} />
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl">검색</h1>
      <form action="/search" role="search" className="mt-4 flex gap-2">
        <label htmlFor="search-q" className="sr-only">검색어</label>
        <input id="search-q" name="q" type="search" placeholder="제목, 내용, 태그로 검색" className="flex-1 rounded-xl border border-border bg-card px-4 py-2 outline-none focus:border-primary" />
        <button type="submit" className="rounded-xl bg-primary px-4 py-2 text-white font-medium">검색</button>
      </form>
      <Suspense fallback={<p className="mt-1 text-muted text-sm">검색 중...</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
