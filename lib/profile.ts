import fs from "node:fs";
import path from "node:path";

const NAMES = ["profile.jpg", "profile.jpeg", "profile.png", "profile.webp"];

/**
 * The author's own photo, if one was dropped into public/photos/ as profile.jpg (or .jpeg/.png/.webp).
 * Returns its public path, or null. Without a file every place that would show it simply leaves it out.
 */
export function profilePhoto(): string | null {
  const dir = path.join(process.cwd(), "public", "photos");
  for (const name of NAMES) {
    if (fs.existsSync(path.join(dir, name))) return `/photos/${name}`;
  }
  return null;
}
