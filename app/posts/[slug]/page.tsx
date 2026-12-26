import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { Avatar } from "@/components/Avatar";
import { CardDeck } from "@/components/CardDeck";
import { Follow } from "@/components/Follow";
import { ArrowUpRight } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { Markdown } from "@/components/Markdown";
import { formatDate, PostList } from "@/components/PostList";
import { getAllPosts, getPost, readingMinutes } from "@/lib/posts";
import { isoDate, pageMeta, personId } from "@/lib/seo";
import { profileLinks, site } from "@/lib/site";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/posts/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post || post.draft) return { title: "글을 찾을 수 없어요", robots: { index: false } };
  return {
    ...pageMeta({
      title: post.title,
      description: post.description,
      path: `/posts/${post.slug}`,
      type: "article",
      article: { publishedTime: post.date, modifiedTime: post.updated ?? post.date, tags: post.tags, cover: post.cover },
    }),
    keywords: post.tags,
    authors: [{ name: site.author.name, url: `${site.url}/about` }],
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
    image: [post.cover, `${url}/opengraph-image`].filter(Boolean),
    datePublished: isoDate(post.date),
    dateModified: isoDate(post.updated ?? post.date),
    inLanguage: "ko",
    keywords: post.tags.join(", "),
    articleSection: post.category,
    author: { "@type": "Person", "@id": personId, name: site.author.name, url: `${site.url}/about` },
    publisher: { "@type": "Person", "@id": personId, name: site.author.name, url: site.url },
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
    <article className="mx-auto max-w-[44rem]">
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <div className="read-progress" aria-hidden="true" />
      <nav aria-label="현재 위치" className="text-sm text-muted">
        <ol className="flex gap-1.5 flex-wrap">
          <li><Link href="/" className="transition-colors hover:text-fg">글</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={`/category/${encodeURIComponent(post.category)}`} className="transition-colors hover:text-fg">{post.category}</Link></li>
        </ol>
      </nav>
      <header className="mt-4">
        <ViewTransition name={`post-title-${post.slug}`} share="text-morph" default="none">
          <h1 className="w-fit text-[2rem] font-bold leading-[1.22] tracking-[-0.03em] sm:text-[2.6rem]">{post.title}</h1>
        </ViewTransition>
        <p className="mt-4 text-lg leading-relaxed text-muted">{post.description}</p>
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <Link href="/about" className="font-medium text-fg transition-colors hover:text-primary" rel="author">{site.author.fullName}</Link>
          <span aria-hidden="true">·</span>
          <time dateTime={post.date} className="font-mono text-[0.8rem] tabular-nums">{formatDate(post.date)}</time>
          {post.updated && post.updated !== post.date && (
            <>
              <span aria-hidden="true">·</span>
              <span>수정 <time dateTime={post.updated} className="font-mono text-[0.8rem] tabular-nums">{formatDate(post.updated)}</time></span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{post.cards ? `카드 ${post.cards.length}장 + ` : ""}읽는 데 약 {readingMinutes(post.content)}분</span>
        </p>
      </header>
      {post.cards && <CardDeck cards={post.cards} title={post.title} />}
      {post.cover && !post.cards && (
        // eslint-disable-next-line @next/next/no-img-element -- remote cover with unknown dimensions
        <img src={post.cover} alt={post.title} className="mt-8 w-full rounded-xl border border-border" width={1200} height={630} fetchPriority="high" />
      )}
      <div className="prose mt-10">
        <Markdown content={post.content} />
      </div>
      <footer className="mt-14 space-y-8">
        {post.project && (
          <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
            이 글의 프로젝트: <a href={post.project} {...(/^https?:/.test(post.project) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="font-medium underline underline-offset-4">{post.project}</a>
          </p>
        )}
        {post.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 text-sm" aria-label="태그">
            {post.tags.map((t) => (
              <li key={t}>
                <Link href={`/tags/${encodeURIComponent(t)}`} className="inline-block rounded-full border border-border px-3 py-1 text-muted transition-colors hover:border-fg hover:text-fg">#{t}</Link>
              </li>
            ))}
          </ul>
        )}
        <section className="border-t border-border pt-6" aria-label="글쓴이">
          <Avatar size={56} className="mb-4" />
          <p className="font-semibold">{site.author.fullName}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{site.author.bio}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {profileLinks.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer me" className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg">
                  {l.label}
                  <ArrowUpRight />
                </a>
              </li>
            ))}
          </ul>
          <Follow className="mt-5" />
        </section>
        <nav aria-label="이전/다음 글" className="grid sm:grid-cols-2 gap-3 text-sm">
          {older ? (
            <Link href={`/posts/${older.slug}`} className="rounded-xl border border-border p-4 transition-colors hover:border-fg">
              <span className="text-muted">← 이전 글</span>
              <span className="block mt-1 font-medium">{older.title}</span>
            </Link>
          ) : <span />}
          {newer && (
            <Link href={`/posts/${newer.slug}`} className="rounded-xl border border-border p-4 transition-colors hover:border-fg sm:text-right">
              <span className="text-muted">다음 글 →</span>
              <span className="block mt-1 font-medium">{newer.title}</span>
            </Link>
          )}
        </nav>
        {related.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold">함께 읽으면 좋은 글</h2>
            <PostList posts={related} />
          </section>
        )}
      </footer>
    </article>
  );
}
