"use client";

import { useEffect, useRef } from "react";

/** Counts up to a whole number the first time it scrolls into view. The real value is in the HTML from the start. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const target = Number(value);
    if (!el || !Number.isInteger(target) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let played = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        // scripts/export-cards.mjs photographs the slides; a number caught mid-count would be wrong.
        if (!entry.isIntersecting || played || document.documentElement.classList.contains("export-cards")) return;
        played = true;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1100);
          el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 4))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}
