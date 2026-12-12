import fs from "fs";
import path from "path";
import { buildPremiumBlogPosts } from "@/lib/pekefe-premium-blogs";

const LOCAL_STORAGE_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "blog_posts_fallback.json"
);

export function getDefaultBlogPosts() {
  const nowIso = "2026-11-30T10:00:00.000Z";
  return buildPremiumBlogPosts().map((p) => ({
    ...p,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function readLocalBlogPostsFallback(): any[] {
  try {
    if (fs.existsSync(LOCAL_STORAGE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORAGE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.error("Error reading local blog fallback file:", err);
  }
  return getDefaultBlogPosts();
}

export function writeLocalBlogPostsFallback(data: any[]) {
  try {
    const dir = path.dirname(LOCAL_STORAGE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORAGE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local blog fallback file:", err);
  }
}
