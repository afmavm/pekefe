import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { getBloggerConfig, syncPostToBlogger } from '@/lib/blogger-sync';
import { buildPremiumBlogPosts } from '@/lib/pekefe-premium-blogs';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const LOCAL_STORAGE_PATH = path.join(process.cwd(), 'public', 'data', 'blog_posts_fallback.json');

function getDefaultBlogPosts() {
  const nowIso = '2026-11-30T10:00:00.000Z';
  return buildPremiumBlogPosts().map((p) => ({
    ...p,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function readLocalBlogPostsFallback(): any[] {
  try {
    if (fs.existsSync(LOCAL_STORAGE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORAGE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.error('Error reading local blog fallback file:', err);
  }
  return getDefaultBlogPosts();
}

export function writeLocalBlogPostsFallback(data: any[]) {
  try {
    const dir = path.dirname(LOCAL_STORAGE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORAGE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing local blog fallback file:', err);
  }
}

// GET /api/blog — Aktif blog yazılarını listele
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminMode = searchParams.get('admin') === 'true';

    let dbPosts: any[] = [];
    try {
      // Her zaman tüm DB kayıtlarını çekip slug bazında birleştir, ardından !adminMode ise isActive filtrele
      // (Böylece DB'de pasif yapılan yazılar disk fallback'ten sızmaz)
      dbPosts = await prisma.blogPost.findMany({
        orderBy: { createdAt: 'desc' },
      });
    } catch (dbError) {
      console.warn('Database connection issue for blog GET, returning disk fallback:', dbError);
    }

    const fallbackPosts = readLocalBlogPostsFallback();

    if (!dbPosts || dbPosts.length === 0) {
      const list = adminMode ? fallbackPosts : fallbackPosts.filter((p: any) => p.isActive);
      return NextResponse.json(list, {
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
      });
    }

    // Merge DB and disk fallback by slug (DB always wins so updated covers/content appear immediately!)
    const mergedMap = new Map<string, any>();
    fallbackPosts.forEach((p: any) => {
      const key = p.slug || p.id;
      if (key) mergedMap.set(key, p);
    });
    dbPosts.forEach((p: any) => {
      const key = p.slug || p.id;
      if (key) mergedMap.set(key, { ...mergedMap.get(key), ...p });
    });

    let result = Array.from(mergedMap.values());
    if (!adminMode) {
      result = result.filter((p) => p.isActive);
    } else {
      try {
        const bloggerCfg = await getBloggerConfig();
        const postMap = bloggerCfg.postMap || {};
        result = result.map((p: any) => ({
          ...p,
          bloggerSync: postMap[p.id] || null,
        }));
      } catch {}
    }

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
    });
  } catch (error) {
    console.error('Blog GET error:', error);
    const fallback = readLocalBlogPostsFallback();
    return NextResponse.json(fallback, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
    });
  }
}

// POST /api/blog — Yeni blog yazısı oluştur (admin only)
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();

    if (!body.title || !body.content) {
      return NextResponse.json({ error: 'Başlık ve içerik zorunludur.' }, { status: 400 });
    }

    const slug =
      body.slug ||
      body.title
        .toLowerCase()
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

    const newPost = {
      id: `blog-${Date.now()}`,
      title: body.title,
      slug,
      content: body.content,
      category: body.category || 'Genel',
      image: body.image || '/pekefe-dut-pekmezi-kavanoz-tr.jpg',
      metaDesc: body.metaDesc || null,
      isFeatured: body.isFeatured ?? false,
      isActive: body.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save to disk first
    const diskPosts = readLocalBlogPostsFallback();
    const updatedDisk = [newPost, ...diskPosts.filter((p: any) => p.slug !== slug)];
    writeLocalBlogPostsFallback(updatedDisk);

    // Bing / IndexNow arka plan bildirimi (non-blocking)
    if (newPost.isActive) {
      import("@/lib/indexnow")
        .then(({ submitIndexNowUrls }) =>
          submitIndexNowUrls([`/blog/${newPost.slug}`, "/blog"], "blog_create")
        )
        .catch(() => {});
    }

    // Try DB insert safely (ensure LONGTEXT column first so MySQL never truncates at 191 chars)
    try {
      await prisma.$executeRawUnsafe(
        'ALTER TABLE `BlogPost` MODIFY COLUMN `content` LONGTEXT NOT NULL, MODIFY COLUMN `metaDesc` TEXT NULL, MODIFY COLUMN `title` VARCHAR(500) NOT NULL, MODIFY COLUMN `image` TEXT NULL'
      ).catch(() => {});
      await prisma.blogPost.create({
        data: {
          id: newPost.id,
          title: newPost.title,
          slug: newPost.slug,
          content: newPost.content,
          category: newPost.category,
          image: newPost.image,
          metaDesc: newPost.metaDesc,
          isActive: newPost.isActive,
        },
      });
    } catch (dbErr) {
      console.warn('DB create blog failed, but disk fallback succeeded:', dbErr);
    }

    // Auto-sync to Google Blogger if connected & enabled
    let bloggerSync: any = null;
    try {
      bloggerSync = await syncPostToBlogger(newPost);
    } catch (syncErr) {
      console.warn('[BLOG POST] Blogger auto-sync warning:', syncErr);
    }

    return NextResponse.json({ ...newPost, bloggerSync });
  } catch (error: any) {
    console.error('Blog POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
