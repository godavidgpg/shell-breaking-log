import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostList } from "@/components/PostList";
import { Sidebar } from "@/components/Sidebar";
import { getAllPosts, getAllTags } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag }));
}

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">): Promise<Metadata> {
  const tag = decodeURIComponent((await params).tag);
  if (!getAllTags().some((t) => t.tag === tag)) return { title: "태그를 찾을 수 없어요", robots: { index: false } };
  const posts = getAllPosts().filter((p) => p.tags.includes(tag));
  return pageMeta({
    title: `#${tag} 태그 글`,
    description: `${site.name}의 #${tag} 글 ${posts.length}편: ${posts.slice(0, 3).map((p) => p.title).join(", ")}`,
    path: `/tags/${encodeURIComponent(tag)}`,
    // A tag with one post is a copy of that post's summary. It stays reachable, but is kept out of search until a second post joins it.
    noindex: posts.length < 2,
  });
}

export default function TagPage({ params }: PageProps<"/tags/[tag]">) {
  return (
    <Suspense fallback={<p className="text-muted">불러오는 중...</p>}>
      <TagPosts params={params} />
    </Suspense>
  );
}

async function TagPosts({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const posts = getAllPosts().filter((p) => p.tags.includes(tag));
  if (posts.length === 0) notFound();
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
      <section>
        <h1 className="text-4xl font-bold tracking-[-0.035em]">#{tag}</h1>
        <p className="mt-1 text-muted text-sm">{posts.length}개의 기록</p>
        <PostList posts={posts} heading="h2" />
      </section>
      <Sidebar />
    </div>
  );
}
