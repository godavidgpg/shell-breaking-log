import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getPost, serializePost } from "@/lib/posts";
import { site } from "@/lib/site";
import { deletePost, savePost } from "@/lib/storage";

const SLUG = /^[a-z0-9가-힣][a-z0-9가-힣-]{0,79}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(request: NextRequest) {
  const b = (await request.json()) as Record<string, unknown>;
  const slug = String(b.slug ?? "");
  const title = String(b.title ?? "").trim();
  const date = String(b.date ?? "");
  const category = String(b.category ?? "");
  if (!SLUG.test(slug)) return NextResponse.json({ error: "슬러그는 소문자/숫자/한글/하이픈만 가능해요." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "제목이 비어 있어요." }, { status: 400 });
  if (!DATE.test(date)) return NextResponse.json({ error: "날짜 형식은 YYYY-MM-DD 입니다." }, { status: 400 });
  if (!(site.categories as readonly string[]).includes(category)) return NextResponse.json({ error: "알 수 없는 카테고리" }, { status: 400 });

  const markdown = serializePost({
    title,
    description: String(b.description ?? "").trim(),
    date,
    updated: b.updated && DATE.test(String(b.updated)) ? String(b.updated) : undefined,
    tags: Array.isArray(b.tags) ? b.tags.map(String).filter(Boolean) : [],
    category,
    cover: b.cover ? String(b.cover) : undefined,
    project: b.project ? String(b.project) : undefined,
    draft: Boolean(b.draft),
    // The editor does not know about card slides; keep the ones already in the file.
    cards: getPost(slug)?.cards,
    content: String(b.content ?? ""),
  });
  try {
    const result = await savePost(slug, markdown);
    revalidatePath("/", "layout");
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "저장 실패" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  if (!SLUG.test(slug)) return NextResponse.json({ error: "bad slug" }, { status: 400 });
  try {
    await deletePost(slug);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "삭제 실패" }, { status: 500 });
  }
}
