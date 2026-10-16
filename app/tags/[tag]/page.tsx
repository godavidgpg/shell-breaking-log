import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostList } from "@/components/PostList";
import { Sidebar } from "@/components/Sidebar";
import { getAllPosts, getAllTags } from "@/lib/posts";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag }));
}

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">): Promise<Metadata> {
  const tag = decodeURIComponent((await params).tag);
  return {
    title: `#${tag} 태그 글`,
    description: `${site.name}에서 '${tag}' 태그가 붙은 글 모음입니다.`,
    alternates: { canonical: `/tags/${encodeURIComponent(tag)}` },
  };
}

export default async function TagPage({ params }: PageProps<"/tags/[tag]">) {
  const tag = decodeURIComponent((await params).tag);
  const posts = getAllPosts().filter((p) => p.tags.includes(tag));
  if (posts.length === 0) notFound();
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section>
        <h1 className="font-display text-3xl">#{tag}</h1>
        <p className="mt-1 text-muted text-sm">{posts.length}개의 기록</p>
        <PostList posts={posts} />
      </section>
      <Sidebar />
    </div>
  );
}
