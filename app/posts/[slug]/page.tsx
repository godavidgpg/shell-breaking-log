import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { Markdown } from "@/components/Markdown";
import { Mascot } from "@/components/Mascot";
import { formatDate, PostList } from "@/components/PostList";
import { getAllPosts, getPost, readingMinutes } from "@/lib/posts";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/posts/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post || post.draft) return { title: "글을 찾을 수 없어요", robots: { index: false } };
  const url = `/posts/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: site.author.name, url: `${site.url}/about` }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [site.author.name],
      tags: post.tags,
      ...(post.cover ? { images: [post.cover] } : {}),
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

// params are runtime data when a route is re-rendered after revalidation, so the body streams inside Suspense.
export default function PostPage({ params }: PageProps<"/posts/[slug]">) {
  return (
    <Suspense fallback={<p className="text-muted">불러오는 중...</p>}>
      <PostArticle params={params} />
    </Suspense>
  );
}

async function PostArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post || post.draft) notFound();

  const all = getAllPosts();
  const idx = all.findIndex((p) => p.slug === post.slug);
  const newer = all[idx - 1];
  const older = all[idx + 1];
  const related = all
    .filter((p) => p.slug !== post.slug && p.tags.some((t) => post.tags.includes(t)))
    .slice(0, 3);
  const url = `${site.url}/posts/${post.slug}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    description: post.description,
    image: post.cover ?? `${url}/opengraph-image`,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    inLanguage: "ko",
    keywords: post.tags.join(", "),
    articleSection: post.category,
    author: { "@type": "Person", name: site.author.name, url: `${site.url}/about` },
    publisher: { "@type": "Person", name: site.author.name, url: site.url },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: site.url },
      { "@type": "ListItem", position: 2, name: post.category, item: `${site.url}/category/${encodeURIComponent(post.category)}` },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <nav aria-label="현재 위치" className="text-sm text-muted">
        <ol className="flex gap-1.5 flex-wrap">
          <li><Link href="/" className="hover:text-primary">홈</Link></li>
          <li aria-hidden="true">›</li>
          <li><Link href={`/category/${encodeURIComponent(post.category)}`} className="hover:text-primary">{post.category}</Link></li>
        </ol>
      </nav>
      <header className="mt-4">
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight">{post.title}</h1>
        <p className="mt-3 text-lg text-muted">{post.description}</p>
        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          <Mascot size={36} title="" />
          <div>
            <Link href="/about" className="font-medium text-fg hover:text-primary" rel="author">{site.author.name}</Link>
            <p>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              {post.updated && post.updated !== post.date && (
                <> · 수정 <time dateTime={post.updated}>{formatDate(post.updated)}</time></>
              )}
              {" · "}약 {readingMinutes(post.content)}분
            </p>
          </div>
        </div>
      </header>
      {post.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- remote cover with unknown dimensions
        <img src={post.cover} alt="" className="mt-6 w-full rounded-2xl border border-border" width={1200} height={630} fetchPriority="high" />
      )}
      <div className="prose mt-8">
        <Markdown content={post.content} />
      </div>
      <footer className="mt-10 space-y-6">
        {post.project && (
          <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm">
            🎮 이 글의 프로젝트: <a href={post.project} target="_blank" rel="noopener noreferrer" className="font-medium underline">{post.project}</a>
          </p>
        )}
        {post.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 text-sm" aria-label="태그">
            {post.tags.map((t) => (
              <li key={t}>
                <Link href={`/tags/${encodeURIComponent(t)}`} className="inline-block rounded-full bg-primary-soft px-3 py-1 text-primary hover:underline">#{t}</Link>
              </li>
            ))}
          </ul>
        )}
        <section className="rounded-2xl border border-border bg-card p-5 flex gap-4 items-start">
          <Mascot size={64} />
          <div>
            <p className="font-display text-lg text-primary">{site.author.name}</p>
            <p className="text-sm text-muted mt-1">{site.author.bio}</p>
            <a href={site.author.github} target="_blank" rel="noopener noreferrer me" className="text-sm text-primary hover:underline mt-2 inline-block">GitHub →</a>
          </div>
        </section>
        <nav aria-label="이전/다음 글" className="grid sm:grid-cols-2 gap-3 text-sm">
          {older ? (
            <Link href={`/posts/${older.slug}`} className="rounded-xl border border-border p-4 hover:border-primary">
              <span className="text-muted">← 이전 글</span>
              <span className="block mt-1 font-medium">{older.title}</span>
            </Link>
          ) : <span />}
          {newer && (
            <Link href={`/posts/${newer.slug}`} className="rounded-xl border border-border p-4 hover:border-primary sm:text-right">
              <span className="text-muted">다음 글 →</span>
              <span className="block mt-1 font-medium">{newer.title}</span>
            </Link>
          )}
        </nav>
        {related.length > 0 && (
          <section>
            <h2 className="font-display text-xl">함께 읽으면 좋은 글</h2>
            <PostList posts={related} />
          </section>
        )}
      </footer>
    </article>
  );
}
