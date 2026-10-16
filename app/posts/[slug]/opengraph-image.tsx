import { getAllPosts, getPost } from "@/lib/posts";
import { ogImage, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `${site.name} 글 제목과 마스코트가 담긴 미리보기 이미지`;
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  return ogImage({
    title: post?.title ?? site.name,
    subtitle: post ? `${post.date} · ${site.author.name}` : undefined,
    kicker: post ? `${site.name} · ${post.category}` : undefined,
  });
}
