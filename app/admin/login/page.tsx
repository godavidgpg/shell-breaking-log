import { Suspense } from "react";
import { Mascot } from "@/components/Mascot";

async function LoginForm({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "/admin", error } = await searchParams;
  return (
    <form method="post" action="/api/admin/login" className="mt-6 space-y-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="password" className="block text-sm font-medium">비밀번호</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        className="w-full rounded-xl border border-border bg-card px-4 py-2 outline-none focus:border-primary"
      />
      {error && <p className="text-sm text-red-600">비밀번호가 맞지 않아요.</p>}
      <button type="submit" className="w-full rounded-xl bg-primary px-4 py-2 text-white font-medium">들어가기</button>
    </form>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <section className="mx-auto max-w-sm py-10 text-center">
      <div className="flex justify-center"><Mascot size={100} /></div>
      <h1 className="font-display text-2xl mt-4">거북왕만 들어올 수 있어요</h1>
      <Suspense fallback={null}>
        <LoginForm searchParams={searchParams as Promise<{ next?: string; error?: string }>} />
      </Suspense>
    </section>
  );
}
