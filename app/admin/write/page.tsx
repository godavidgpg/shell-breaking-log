import { Suspense } from "react";
import { Editor } from "@/components/Editor";
import { getPost } from "@/lib/posts";

async function Loaded({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  const { slug } = await searchParams;
  const post = slug ? getPost(slug) : null;
  return <Editor initial={post} />;
}

export default function WritePage({ searchParams }: PageProps<"/admin/write">) {
  return (
    <Suspense fallback={<p className="text-muted">에디터 여는 중...</p>}>
      <Loaded searchParams={searchParams as Promise<{ slug?: string }>} />
    </Suspense>
  );
}
