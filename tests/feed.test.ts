/**
 * The RSS feed is what follow.it mails from and what search engines read for new posts,
 * so its shape matters: every post with an absolute link, and the hub that is told about updates.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { GET } = await import("../app/feed.xml/route.ts");
const { getAllPosts } = await import("../lib/posts.ts");
const { site } = await import("../lib/site.ts");

test("the feed lists the posts with absolute links and names its hub", async () => {
  const res = GET();
  assert.match(res.headers.get("content-type") ?? "", /application\/rss\+xml/);
  const xml = await res.text();

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes(`<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml" />`));
  // scripts/indexnow.mjs pings this hub after a deploy; the feed has to name the same one.
  assert.ok(xml.includes('<atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />'));

  const posts = getAllPosts().slice(0, 30);
  assert.ok(posts.length > 0);
  const links = [...xml.matchAll(/<item>\s*<title>[^<]*<\/title>\s*<link>([^<]+)<\/link>/g)].map((m) => m[1]);
  assert.deepEqual(links, posts.map((p) => `${site.url}/posts/${p.slug}`));
  for (const link of links) assert.match(link, /^https?:\/\//);
  // Titles and descriptions are escaped, so the document stays well-formed.
  assert.ok(!/<(title|description)>[^<]*&(?!amp;|lt;|gt;|apos;|quot;)/.test(xml));
});
