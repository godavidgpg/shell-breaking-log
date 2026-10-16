import fs from "node:fs";
import path from "node:path";
import { POSTS_DIR } from "./posts";

/**
 * Where a saved post goes:
 *  - GITHUB_TOKEN + GITHUB_REPO set (production on Vercel, read-only fs): commit to the repo,
 *    which triggers a redeploy. The post appears after the build (~1-2 min).
 *  - otherwise (local dev / self-host): write to content/posts directly.
 */
export type SaveResult = { mode: "github"; commitUrl: string } | { mode: "local"; file: string };

const gh = () => {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO; // "owner/name"
  const branch = process.env.GITHUB_BRANCH ?? "main";
  return token && repo ? { token, repo, branch } : null;
};

async function ghRequest(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok && res.status !== 404) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return res;
}

async function ghSha(cfg: NonNullable<ReturnType<typeof gh>>, filePath: string) {
  const res = await ghRequest(
    `https://api.github.com/repos/${cfg.repo}/contents/${filePath}?ref=${cfg.branch}`,
    cfg.token,
  );
  return res.status === 404 ? undefined : ((await res.json()) as { sha: string }).sha;
}

export async function savePost(slug: string, markdown: string): Promise<SaveResult> {
  const cfg = gh();
  const rel = `content/posts/${slug}.md`;
  if (!cfg) {
    fs.mkdirSync(POSTS_DIR, { recursive: true });
    const file = path.join(POSTS_DIR, `${slug}.md`);
    fs.writeFileSync(file, markdown, "utf8");
    return { mode: "local", file };
  }
  const sha = await ghSha(cfg, rel);
  const res = await ghRequest(`https://api.github.com/repos/${cfg.repo}/contents/${rel}`, cfg.token, {
    method: "PUT",
    body: JSON.stringify({
      message: `${sha ? "update" : "post"}: ${slug}`,
      content: Buffer.from(markdown, "utf8").toString("base64"),
      branch: cfg.branch,
      sha,
    }),
  });
  const json = (await res.json()) as { commit: { html_url: string } };
  return { mode: "github", commitUrl: json.commit.html_url };
}

export async function deletePost(slug: string): Promise<void> {
  const cfg = gh();
  const rel = `content/posts/${slug}.md`;
  if (!cfg) {
    fs.rmSync(path.join(POSTS_DIR, `${slug}.md`), { force: true });
    return;
  }
  const sha = await ghSha(cfg, rel);
  if (!sha) return;
  await ghRequest(`https://api.github.com/repos/${cfg.repo}/contents/${rel}`, cfg.token, {
    method: "DELETE",
    body: JSON.stringify({ message: `delete: ${slug}`, sha, branch: cfg.branch }),
  });
}
