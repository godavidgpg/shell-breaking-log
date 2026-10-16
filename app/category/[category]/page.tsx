import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostList } from "@/components/PostList";
import { Sidebar } from "@/components/Sidebar";
import { getAllPosts } from "@/lib/posts";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return site.categories.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/category/[category]">): Promise<Metadata> {
  const category = decodeURIComponent((await params).category);
  return {
    title: `${category} 카테고리`,
    description: `${site.name}의 '${category}' 카테고리 글 모음입니다.`,
    alternates: { canonical: `/category/${encodeURIComponent(category)}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[category]">) {
  const category = decodeURIComponent((await params).category);
  if (!(site.categories as readonly string[]).includes(category)) notFound();
  const posts = getAllPosts().filter((p) => p.category === category);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section>
        <h1 className="font-display text-3xl">{category}</h1>
        <p className="mt-1 text-muted text-sm">{posts.length}개의 기록</p>
        <PostList posts={posts} />
      </section>
      <Sidebar />
    </div>
  );
}
