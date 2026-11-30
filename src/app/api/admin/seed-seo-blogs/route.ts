import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { readLocalBlogPostsFallback, writeLocalBlogPostsFallback } from '@/app/api/blog/route';
import { syncPostToBlogger } from '@/lib/blogger-sync';
import { getPublishedProductsServer } from '@/lib/category-server';
import { buildPremiumBlogPosts } from '@/lib/pekefe-premium-blogs';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/seed-seo-blogs
 * Tum 13 PEKEFE blog yazisini Marka Anayasasi'na, %100 SEO standartlarina,
 * dogrulanmis yerel PEKEFE kapak gorsellerine ve canli calisan satin alma linklerine yukseltir.
 */
export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const liveProductsRaw = await getPublishedProductsServer().catch(() => []);
    const liveProducts = (liveProductsRaw || []).map((p: any) => ({
      id: String(p.id || ''),
      name: String(p.name || ''),
      slug: String(p.slug || ''),
      category: String(p.category || ''),
    }));

    const premiumPosts = buildPremiumBlogPosts(liveProducts);
    const results: Array<{ slug: string; title: string; status: string; bloggerSynced: boolean }> = [];
    const localPosts = readLocalBlogPostsFallback();
    const updatedDisk = [...localPosts];

    for (const post of premiumPosts) {
      let savedPost: any = {
        ...post,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      let status = 'created';

      try {
        const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug } });
        if (existing) {
          savedPost = await prisma.blogPost.update({
            where: { id: existing.id },
            data: {
              title: post.title,
              content: post.content,
              category: post.category,
              image: post.image,
              metaDesc: post.metaDesc,
              isActive: true,
            },
          });
          status = 'updated';
        } else {
          savedPost = await prisma.blogPost.create({
            data: {
              id: post.id,
              title: post.title,
              slug: post.slug,
              content: post.content,
              category: post.category,
              image: post.image,
              metaDesc: post.metaDesc,
              isActive: true,
            },
          });
        }
      } catch (dbErr) {
        console.warn('[SEED SEO BLOGS] DB fallback:', dbErr);
      }

      const idx = updatedDisk.findIndex((p: any) => p.slug === post.slug || p.id === savedPost.id);
      if (idx >= 0) {
        updatedDisk[idx] = { ...updatedDisk[idx], ...savedPost, isFeatured: post.isFeatured };
      } else {
        updatedDisk.unshift({ ...savedPost, isFeatured: post.isFeatured });
      }

      let bloggerSynced = false;
      try {
        const syncRes = await syncPostToBlogger({
          id: savedPost.id,
          title: savedPost.title,
          slug: savedPost.slug,
          content: savedPost.content,
          category: savedPost.category,
          image: savedPost.image,
          metaDesc: savedPost.metaDesc,
          isActive: true,
        });
        bloggerSynced = Boolean(syncRes?.synced);
      } catch {}

      results.push({ slug: savedPost.slug, title: savedPost.title, status, bloggerSynced });
    }

    writeLocalBlogPostsFallback(updatedDisk);

    return NextResponse.json({
      success: true,
      count: results.length,
      results,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Premium SEO blog yazilari guncellenemedi.' },
      { status: 500 }
    );
  }
}
