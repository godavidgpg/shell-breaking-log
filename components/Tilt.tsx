"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Leans its content toward the pointer. Writes --tx / --ty (-1…1) on the element; the CSS decides what they do.
 * Mouse only: touch screens and "reduce motion" leave the content flat.
 */
export function Tilt({ className = "", children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        el.style.setProperty("--tx", clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)).toFixed(3));
        el.style.setProperty("--ty", clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)).toFixed(3));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
