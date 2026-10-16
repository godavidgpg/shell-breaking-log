import Link from "next/link";
import { getAllTags } from "@/lib/posts";
import { site } from "@/lib/site";
import { Mascot } from "./Mascot";

export function Sidebar() {
  const tags = getAllTags();
  return (
    <aside className="space-y-8">
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <Mascot size={64} />
          <div>
            <p className="font-display text-lg text-primary">{site.author.name}</p>
            <p className="text-xs text-muted">게임 · 기획 · AI 입문</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">{site.author.bio}</p>
        <Link href="/about" className="mt-3 inline-block text-sm text-primary font-medium hover:underline">더 알아보기 →</Link>
      </section>
      {tags.length > 0 && (
        <section>
          <h2 className="font-display text-lg mb-3">태그</h2>
          <ul className="flex flex-wrap gap-1.5 text-sm">
            {tags.map(({ tag, count }) => (
              <li key={tag}>
                <Link href={`/tags/${encodeURIComponent(tag)}`} className="inline-block rounded-full border border-border px-2.5 py-1 hover:border-primary hover:text-primary">
                  #{tag} <span className="text-muted">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
