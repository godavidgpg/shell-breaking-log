"use client";

import { useEffect } from "react";

/**
 * The visit tracker: first-party, no cookie, no third-party script. It reports to /api/pulse
 *   pageview   a page was opened (also on client-side navigation)
 *   leave      how long the page was actually on screen, how far it was scrolled, how many cards were seen.
 *              Sent more than once per page (tab hidden, page left); the dashboard keeps the largest values.
 *   click_out  a link to another site was pressed
 *   tap        an element marked data-pulse="name" was pressed, or a form marked data-pulse-submit was sent
 * The visitor id is a random string kept in localStorage. With "Do Not Track" or Global Privacy Control
 * nothing is stored and each page load is a new anonymous visitor. Admin pages switch tracking off for
 * this browser (localStorage "pulse.off"), so the owner's own reading is not counted.
 */
const ENDPOINT = "/api/pulse";
const SESSION_GAP = 30 * 60 * 1000;
const MAX_SECONDS = 30 * 60;

type Item = { n: string; pv?: string; p: string; t?: string; d?: Record<string, string | number | boolean>; at: number };
type Page = { pv: string; path: string; title: string; visibleMs: number; since: number | null; depth: number; cards: number; cardsTotal: number; sent: string };

const rid = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");

function start() {
  const privacy = navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  const store = <T,>(fn: () => T, fallback: T): T => {
    try {
      return fn();
    } catch {
      return fallback;
    }
  };
  const off = () => store(() => localStorage.getItem("pulse.off") === "1", false);

  let visitor = privacy ? rid(16) : store(() => localStorage.getItem("pulse.v"), null);
  if (!visitor || !/^[a-z0-9]{8,32}$/.test(visitor)) {
    visitor = rid(16);
    if (!privacy) store(() => localStorage.setItem("pulse.v", visitor!), undefined);
  }

  // A session ends after 30 minutes without activity. Its source (referrer, utm) is fixed when it starts.
  type Session = { id: string; last: number; ref: string; utm: Record<string, string> };
  // Kept in localStorage, so a second tab continues the same visit.
  const saved = () => store(() => JSON.parse(localStorage.getItem("pulse.s") ?? "null") as Session | null, null);
  let session: Session | null = null;
  const touchSession = () => {
    const now = Date.now();
    if (!privacy) {
      const other = saved();
      if (other && typeof other.id === "string" && (!session || other.last > session.last)) session = other;
    }
    if (!session || now - session.last > SESSION_GAP) {
      const q = new URLSearchParams(location.search);
      const utm: Record<string, string> = {};
      for (const k of ["source", "medium", "campaign"]) {
        const v = q.get(`utm_${k}`);
        if (v) utm[k] = v.slice(0, 80);
      }
      session = { id: rid(16), last: now, ref: document.referrer, utm };
    }
    session.last = now;
    if (!privacy) store(() => localStorage.setItem("pulse.s", JSON.stringify(session)), undefined);
    return session;
  };

  let queue: Item[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!queue.length || off()) return void (queue = []);
    const s = touchSession();
    const now = Date.now();
    const body = JSON.stringify({
      v: visitor,
      s: s.id,
      ref: s.ref,
      utm: s.utm,
      lang: navigator.language,
      tz: store(() => Intl.DateTimeFormat().resolvedOptions().timeZone, ""),
      sw: screen.width,
      sh: screen.height,
      e: queue.map(({ at, ...e }) => ({ ...e, o: now - at })),
    });
    queue = [];
    // text/plain keeps the request "simple", so it survives the page being closed.
    if (!navigator.sendBeacon?.(ENDPOINT, body)) fetch(ENDPOINT, { method: "POST", body, keepalive: true }).catch(() => {});
  };
  const emit = (e: Omit<Item, "at">) => {
    queue.push({ ...e, at: Date.now() });
    timer ??= setTimeout(flush, 1500);
  };

  let page: Page | null = null;
  const seconds = (p: Page) => Math.min(MAX_SECONDS, Math.round((p.visibleMs + (p.since === null ? 0 : Date.now() - p.since)) / 1000));
  const measure = () => {
    if (!page) return;
    const doc = document.documentElement;
    const seen = Math.round(((window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1)) * 100);
    page.depth = Math.max(page.depth, Math.min(100, seen));
    // Pages visited earlier stay in the document, hidden, so only a deck that is laid out counts.
    const deck = page.cardsTotal ? null : [...document.querySelectorAll<HTMLElement>(".deck__track")].find((el) => el.getClientRects().length > 0);
    if (deck) {
      page.cardsTotal = deck.children.length;
      page.cards = Math.max(page.cards, 1);
    }
  };
  /** Reports the page's reading so far. Skipped when nothing changed since the last report. */
  const report = (measureNow = true) => {
    if (!page) return;
    // After a navigation the document already belongs to the next page, so the last measurement stands.
    if (measureNow) measure();
    const d: Record<string, number> = { sec: seconds(page), depth: page.depth };
    if (page.cardsTotal) Object.assign(d, { cards: page.cards, cards_total: page.cardsTotal });
    const key = JSON.stringify(d);
    if (key === page.sent) return;
    page.sent = key;
    emit({ n: "leave", pv: page.pv, p: page.path, d });
  };

  const open = () => {
    report(false);
    page = null;
    const path = location.pathname;
    if (path.startsWith("/admin")) {
      store(() => localStorage.setItem("pulse.off", "1"), undefined);
      // "storage" only fires in other tabs; this lets the footer's owner link (OwnerLink) appear in this one too.
      dispatchEvent(new Event("storage"));
      return;
    }
    if (off()) return;
    const p: Page = { pv: rid(10), path, title: "", visibleMs: 0, since: document.visibilityState === "visible" ? Date.now() : null, depth: 0, cards: 0, cardsTotal: 0, sent: "" };
    page = p;
    // The new page's <title> and layout arrive a moment after the URL changes.
    setTimeout(() => {
      if (page !== p) return;
      p.title = document.title;
      measure();
      const q = path === "/search" ? new URLSearchParams(location.search).get("q") : null;
      emit({ n: "pageview", pv: p.pv, p: path, t: p.title, ...(q ? { d: { q: q.slice(0, 80) } } : {}) });
    }, 350);
  };

  // Client-side navigation does not reload the page, so the History API is what announces a new page.
  let lastPath = "";
  const navigated = () => {
    if (location.pathname === lastPath) return;
    lastPath = location.pathname;
    open();
  };
  for (const fn of ["pushState", "replaceState"] as const) {
    const original = history[fn];
    history[fn] = function (this: History, ...args: Parameters<History["pushState"]>) {
      const result = original.apply(this, args);
      queueMicrotask(navigated);
      return result;
    };
  }
  addEventListener("popstate", navigated);

  document.addEventListener("visibilitychange", () => {
    if (!page) return;
    if (document.visibilityState === "visible") page.since = Date.now();
    else {
      report();
      if (page.since !== null) page.visibleMs += Date.now() - page.since;
      page.since = null;
      flush();
    }
  });
  addEventListener("pagehide", () => {
    report();
    flush();
  });
  addEventListener("scroll", measure, { passive: true });
  // Card decks scroll sideways inside their own element; scroll events do not bubble, so this listens in the capture phase.
  document.addEventListener(
    "scroll",
    (e) => {
      const el = e.target;
      if (!page || !(el instanceof HTMLElement) || !el.classList.contains("deck__track")) return;
      page.cardsTotal = el.children.length;
      page.cards = Math.max(page.cards, Math.min(page.cardsTotal, Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)) + 1));
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!page || !(e.target instanceof Element)) return;
      const marked = e.target.closest<HTMLElement>("[data-pulse]");
      if (marked?.dataset.pulse) emit({ n: "tap", pv: page.pv, p: page.path, d: { id: marked.dataset.pulse.slice(0, 40) } });
      const a = e.target.closest<HTMLAnchorElement>("a[href]");
      if (!a || !/^https?:$/.test(a.protocol) || a.host === location.host) return;
      emit({ n: "click_out", pv: page.pv, p: page.path, d: { href: (a.host + a.pathname).slice(0, 200), label: (a.textContent ?? "").trim().slice(0, 60) } });
    },
    { capture: true },
  );
  document.addEventListener(
    "submit",
    (e) => {
      const id = e.target instanceof HTMLElement ? e.target.dataset.pulseSubmit : undefined;
      if (page && id) emit({ n: "tap", pv: page.pv, p: page.path, d: { id: id.slice(0, 40) } });
    },
    { capture: true },
  );

  navigated();
}

let started = false;

export function Pulse() {
  useEffect(() => {
    if (started) return;
    started = true;
    start();
  }, []);
  return null;
}
