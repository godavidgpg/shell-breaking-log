import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function NotFound() {
  return (
    <section className="py-16 text-center flex flex-col items-center gap-4">
      <Mascot size={140} />
      <h1 className="font-display text-3xl">여기엔 아직 아무것도 없어요</h1>
      <p className="text-muted">주소가 바뀌었거나 아직 껍질을 못 깬 글일 수 있어요.</p>
      <Link href="/" className="rounded-full bg-primary px-5 py-2 text-white font-medium">홈으로</Link>
    </section>
  );
}
