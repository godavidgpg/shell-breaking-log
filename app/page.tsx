import { Mascot } from "@/components/Mascot";
import { PostList } from "@/components/PostList";
import { Sidebar } from "@/components/Sidebar";
import { getAllPosts } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({ title: site.name, description: site.description, path: "/", absoluteTitle: true });

export default function Home() {
  // shortcut: no pagination, all posts render on one page; add it past ~60 posts
  const posts = getAllPosts();
  return (
    <>
      <section className="rounded-3xl bg-primary-soft px-6 py-8 sm:px-10 sm:py-10 flex flex-col sm:flex-row items-center gap-6">
        <Mascot size={140} />
        <div className="text-center sm:text-left">
          <h1 className="font-display text-3xl sm:text-4xl text-primary leading-tight">{site.name}</h1>
          <p className="mt-3 text-fg/80 max-w-xl">{site.description}</p>
          <p className="mt-2 text-sm text-muted">아직 초보라서 틀릴 수도 있어요. 대신 삽질 과정까지 전부 기록합니다.</p>
        </div>
      </section>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-labelledby="latest">
          <h2 id="latest" className="font-display text-2xl">최근 기록</h2>
          <PostList posts={posts} />
        </section>
        <Sidebar />
      </div>
    </>
  );
}
