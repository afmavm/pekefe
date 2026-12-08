import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { getBloggerConfig, getValidAccessToken } from '@/lib/blogger-sync';
import { writeLocalBlogPostsFallback } from '@/app/api/blog/route';

export const dynamic = 'force-dynamic';

const BLOGGER_API_BASE = 'https://www.googleapis.com/blogger/v3';
const SITE_URL = 'https://www.pekefe.com';

function stripBloggerWrapper(rawHtml: string): string {
  let html = String(rawHtml || '').trim();

  // 1. Blogger'a gönderilirken başa eklenen kapak görseli <div> bloğunu temizle
  html = html.replace(
    /^\s*<div[^>]*text-align\s*:\s*center[^>]*>\s*<img[^>]*>\s*<\/div>\s*/i,
    ''
  );

  // 2. Blogger'a gönderilirken sona eklenen PEKEFE kaynak/backlink alt bilgisini temizle
  html = html.replace(
    /\s*<hr[^>]*>\s*<p[^>]*>[\s\S]*?PEKEFE Blog[\s\S]*?<\/p>\s*$/i,
    ''
  );

  // 3. Mutlak pekefe.com linklerini site içi göreli linklere döndür (isteğe bağlı temizlik)
  html = html.replace(new RegExp(`(src|href)=(["'])${SITE_URL.replace(/\./g, '\\.')}/`, 'gi'), '$1=$2/');

  return html.trim();
}

/**
 * POST /api/integrations/blogger/restore
 * Google Blogger'da eşleştirilmiş (postMap) tüm blog yazılarını Blogger'dan okuyarak
 * PEKEFE veritabanındaki (MySQL + fallback JSON) metin ve başlıkları geri yükler.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const config = await getBloggerConfig();
    if (!config.blogId || !config.refreshToken) {
      return NextResponse.json(
        { error: 'Google Blogger bağlantısı aktif değil.' },
        { status: 400 }
      );
    }

    const postMap = config.postMap || {};
    const entries = Object.entries(postMap);
    if (entries.length === 0) {
      return NextResponse.json(
        { error: 'Blogger ile eşleştirilmiş blog yazısı bulunamadı.' },
        { status: 404 }
      );
    }

    const accessToken = await getValidAccessToken(config);

    // MySQL BlogPost sütunlarını LONGTEXT olarak garanti altına al
    await prisma
      .$executeRawUnsafe(
        'ALTER TABLE `BlogPost` MODIFY COLUMN `content` LONGTEXT NOT NULL, MODIFY COLUMN `metaDesc` TEXT NULL, MODIFY COLUMN `title` VARCHAR(500) NOT NULL, MODIFY COLUMN `image` TEXT NULL'
      )
      .catch(() => {});

    let restoredCount = 0;
    let skippedCount = 0;
    const results: Array<{ postId: string; title: string; status: string; error?: string }> = [];

    for (const [localPostId, mapping] of entries) {
      const bloggerPostId = mapping?.bloggerPostId;
      if (!bloggerPostId) {
        skippedCount++;
        continue;
      }

      try {
        const res = await fetch(
          `${BLOGGER_API_BASE}/blogs/${encodeURIComponent(config.blogId)}/posts/${encodeURIComponent(bloggerPostId)}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!res.ok) {
          skippedCount++;
          results.push({ postId: localPostId, title: '', status: 'failed', error: `HTTP ${res.status}` });
          continue;
        }

        const bPost = await res.json();
        const restoredTitle = String(bPost?.title || '').trim();
        const restoredContent = stripBloggerWrapper(String(bPost?.content || ''));

        if (!restoredContent || restoredContent.length < 50) {
          skippedCount++;
          results.push({ postId: localPostId, title: restoredTitle, status: 'skipped_empty' });
          continue;
        }

        const existing = await prisma.blogPost.findFirst({
          where: { OR: [{ id: localPostId }, { slug: localPostId }] },
        });

        if (existing) {
          await prisma.blogPost.update({
            where: { id: existing.id },
            data: {
              ...(restoredTitle ? { title: restoredTitle } : {}),
              content: restoredContent,
            },
          });
          restoredCount++;
          results.push({ postId: existing.id, title: restoredTitle || existing.title, status: 'restored' });
        } else {
          skippedCount++;
          results.push({ postId: localPostId, title: restoredTitle, status: 'not_found_in_db' });
        }
      } catch (err: any) {
        skippedCount++;
        results.push({
          postId: localPostId,
          title: '',
          status: 'error',
          error: err?.message || 'Bilinmeyen hata',
        });
      }
    }

    // Fallback JSON'u canlı DB ile senkronize et
    try {
      const allDbPosts = await prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } });
      if (Array.isArray(allDbPosts) && allDbPosts.length > 0) {
        writeLocalBlogPostsFallback(allDbPosts);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      restoredCount,
      skippedCount,
      total: entries.length,
      results,
    });
  } catch (error: any) {
    console.error('[BLOGGER RESTORE ERROR]:', error);
    return NextResponse.json(
      { error: error?.message || 'Blogger geri yükleme başarısız oldu.' },
      { status: 500 }
    );
  }
}
