import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostList } from "@/components/PostList";
import { Sidebar } from "@/components/Sidebar";
import { getAllPosts } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return site.categories.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/category/[category]">): Promise<Metadata> {
  const category = decodeURIComponent((await params).category);
  if (!(site.categories as readonly string[]).includes(category)) return { title: "카테고리를 찾을 수 없어요", robots: { index: false } };
  const posts = getAllPosts().filter((p) => p.category === category);
  const latest = posts.slice(0, 3).map((p) => p.title).join(", ");
  return pageMeta({
    title: `${category} 카테고리`,
    description: latest ? `${site.name}의 ${category} 글 ${posts.length}편: ${latest}` : `${site.name}의 ${category} 카테고리. 아직 글이 없습니다.`,
    path: `/category/${encodeURIComponent(category)}`,
    noindex: posts.length === 0, // empty archives are thin content
  });
}

export default function CategoryPage({ params }: PageProps<"/category/[category]">) {
  return (
    <Suspense fallback={<p className="text-muted">불러오는 중...</p>}>
      <CategoryPosts params={params} />
    </Suspense>
  );
}

async function CategoryPosts({ params }: { params: Promise<{ category: string }> }) {
  const category = decodeURIComponent((await params).category);
  if (!(site.categories as readonly string[]).includes(category)) notFound();
  const posts = getAllPosts().filter((p) => p.category === category);
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
      <section>
        <h1 className="text-4xl font-bold tracking-[-0.035em]">{category}</h1>
        <p className="mt-1 text-muted text-sm">{posts.length}개의 기록</p>
        <PostList posts={posts} heading="h2" />
      </section>
      <Sidebar />
    </div>
  );
}
