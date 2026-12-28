import Link from "next/link";
import { formatDate } from "@/components/PostList";
import { getAllPosts } from "@/lib/posts";

export default function AdminPage() {
  const posts = getAllPosts(true);
  const github = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
  return (
    <section>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="font-display text-3xl">글 관리</h1>
        <div className="flex gap-2">
          <Link href="/admin/analytics" className="rounded-xl border border-border px-4 py-2">방문 통계</Link>
          <Link href="/admin/write" className="rounded-xl bg-primary px-4 py-2 text-white font-medium">새 글 쓰기</Link>
          <form method="post" action="/api/admin/logout">
            <button type="submit" className="rounded-xl border border-border px-4 py-2">로그아웃</button>
          </form>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">
        저장 위치: {github ? `GitHub (${process.env.GITHUB_REPO}) → 커밋 후 자동 재배포, 1~2분 뒤 반영` : "로컬 content/posts 폴더"}
      </p>
      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-muted border-b border-border">
          <tr>
            <th className="py-2 pr-3">날짜</th>
            <th className="py-2 pr-3">제목</th>
            <th className="py-2 pr-3">카테고리</th>
            <th className="py-2 pr-3">상태</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {posts.map((p) => (
            <tr key={p.slug}>
              <td className="py-2 pr-3 whitespace-nowrap">{formatDate(p.date)}</td>
              <td className="py-2 pr-3">
                <Link href={`/admin/write?slug=${encodeURIComponent(p.slug)}`} className="font-medium hover:text-primary">{p.title}</Link>
                <span className="ml-2 text-muted text-xs">/{p.slug}</span>
              </td>
              <td className="py-2 pr-3">{p.category}</td>
              <td className="py-2 pr-3">{p.draft ? <span className="text-accent">초안</span> : <Link href={`/posts/${p.slug}`} className="text-primary">공개 ↗</Link>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {posts.length === 0 && <p className="mt-6 text-muted">아직 글이 없어요. 첫 글을 써볼까요?</p>}
    </section>
  );
}
