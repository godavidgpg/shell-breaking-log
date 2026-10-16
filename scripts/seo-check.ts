/**
 * CLI: node scripts/seo-check.ts [slug] [--fix]
 * Same checks as the editor's SEO panel over one post or all posts.
 * --fix applies the deterministic fixes (headings, image alt/placement, empty description) in place.
 * Exits 1 when any post still has a hard failure, so it can gate a commit.
 */
import fs from "node:fs";
import path from "node:path";
import { getAllPosts, getPost, POSTS_DIR, serializePost } from "../lib/posts.ts";
import { seoAutoFix, seoCheck, seoScore } from "../lib/seo-check.ts";

const args = process.argv.slice(2);
const fix = args.includes("--fix");
const slug = args.find((a) => !a.startsWith("--"));
const posts = slug ? [getPost(slug)].filter((p) => p !== null) : getAllPosts(true);
if (posts.length === 0) {
  console.error(slug ? `no post: ${slug}` : "no posts");
  process.exit(1);
}

let failed = false;
for (let p of posts) {
  if (fix) {
    const { result, changes } = seoAutoFix(p);
    if (changes.length) {
      p = { ...p, ...result, updated: new Date().toISOString().slice(0, 10) };
      fs.writeFileSync(path.join(POSTS_DIR, `${p.slug}.md`), serializePost(p), "utf8");
      console.log(`\n${p.slug}  고침: ${changes.join(", ")}`);
    }
  }
  const results = seoCheck(p);
  console.log(`\n${p.slug}  (${seoScore(results)}점)`);
  for (const r of results) {
    console.log(`  ${r.level === "pass" ? "PASS" : r.level === "warn" ? "WARN" : "FAIL"}  ${r.message}`);
    if (r.level === "fail") failed = true;
  }
}
process.exit(failed ? 1 : 0);
