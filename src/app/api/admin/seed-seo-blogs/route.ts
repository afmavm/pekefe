import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { writeLocalBlogPostsFallback } from '@/app/api/blog/route';
import { getPublishedProductsServer } from '@/lib/category-server';
import { buildPremiumBlogPosts } from '@/lib/pekefe-premium-blogs';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/seed-seo-blogs
 * Tum 15 PEKEFE blog yazisini Marka Anayasasi'na, %100 SEO standartlarina,
 * dogrulanmis yerel PEKEFE kapak gorsellerine ve canli calisan satin alma linklerine yukseltir.
 * Not: Blogger senkronizasyonu cPanel timeout onlemek icin burada calistirilmaz;
 * kullanici isterse Blogger panelindeki "Tumunu Senkronize Et" butonuyla senkronize edebilir.
 */
export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    // KRİTİK: MySQL'de BlogPost.content sütunu Prisma varsayılanı olarak VARCHAR(191) oluşmuş olabilir.
    // Yazıların 191 karakterde kesilmesini kalıcı olarak önlemek için sütunları otomatik LONGTEXT/TEXT'e yükselt.
    try {
      await prisma.$executeRawUnsafe(
        'ALTER TABLE `BlogPost` MODIFY COLUMN `content` LONGTEXT NOT NULL, MODIFY COLUMN `metaDesc` TEXT NULL, MODIFY COLUMN `title` VARCHAR(500) NOT NULL, MODIFY COLUMN `image` TEXT NULL'
      );
    } catch (alterErr) {
      console.warn('[SEED SEO BLOGS] ALTER TABLE uyarısı (sütunlar zaten genişletilmiş olabilir):', alterErr);
    }

    const liveProductsRaw = await getPublishedProductsServer().catch(() => []);
    const liveProducts = (liveProductsRaw || []).map((p: any) => ({
      id: String(p.id || ''),
      name: String(p.name || ''),
      slug: String(p.slug || ''),
      category: String(p.category || ''),
    }));

    const premiumPosts = buildPremiumBlogPosts(liveProducts);
    const results: Array<{ slug: string; title: string; status: string; image: string }> = [];
    const updatedDisk: any[] = [];

    for (const post of premiumPosts) {
      let savedPost: any = {
        ...post,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      let status = 'created';

      try {
        const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug } });
        // Kullanıcının özel yüklediği geçerli /uploads/ kapak görsellerini koru,
        // kırık (/images/mega-menu/...), Unsplash veya boş görselleri doğrulanmış PEKEFE kapaklarıyla değiştir.
        const keepCustomUpload =
          existing?.image &&
          existing.image.startsWith('/uploads/') &&
          !existing.image.includes('unsplash');
        const finalImage = keepCustomUpload ? existing!.image : post.image;

        if (existing) {
          savedPost = await prisma.blogPost.update({
            where: { id: existing.id },
            data: {
              title: post.title,
              content: post.content,
              category: post.category,
              image: finalImage,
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
              image: finalImage,
              metaDesc: post.metaDesc,
              isActive: true,
            },
          });
        }
      } catch (dbErr) {
        console.warn('[SEED SEO BLOGS] DB fallback:', dbErr);
      }

      updatedDisk.push({ ...savedPost, isFeatured: post.isFeatured, isActive: true });
      results.push({
        slug: savedPost.slug,
        title: savedPost.title,
        status,
        image: savedPost.image,
      });
    }

    writeLocalBlogPostsFallback(updatedDisk);

    // Yeni/güncellenen tüm blog URL'lerini Bing & Copilot (IndexNow) servisine arka planda bildir
    import('@/lib/indexnow')
      .then(({ submitIndexNowUrls }) =>
        submitIndexNowUrls(
          ['/blog', ...results.map((r) => `/blog/${r.slug}`)],
          'seed_seo_blogs'
        )
      )
      .catch(() => {});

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
