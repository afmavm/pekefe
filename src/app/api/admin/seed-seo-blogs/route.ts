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

  let overwriteExisting = false;
  try {
    const body = await req.json().catch(() => ({}));
    overwriteExisting = Boolean(body?.overwriteExisting === true);
  } catch {}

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

    for (const post of premiumPosts) {
      let savedPost: any = {
        ...post,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      let status = 'created';

      try {
        const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug } });
        // Kullanıcının özel yüklediği veya geçerli kapak görsellerini koru;
        // yalnızca boş, kırık (/images/mega-menu/...), Unsplash veya eski placeholder kapağı güncelle.
        const existingImg = String(existing?.image || '').trim();
        const isBrokenOrOldCover =
          !existingImg ||
          existingImg.includes('unsplash') ||
          existingImg.includes('/images/mega-menu/') ||
          (post.slug === 'pekefe-ile-dogrudan-ureticiden-sofraniza-guvenli-kargo' &&
            existingImg === '/ispir-paketleme-boutique.png');
        const finalImage = isBrokenOrOldCover ? post.image : existingImg;

        if (existing) {
          const hasCustomContent =
            typeof existing.content === 'string' && existing.content.trim().length > 250;

          if (!overwriteExisting && hasCustomContent) {
            // MEVCUT YAZI METNİNİ KORU: Kullanıcının özel yazdığı/düzenlediği başlık ve metni ASLA ezme!
            // Yalnızca kırık kapak veya boş metaDesc varsa güvenli biçimde tamamla.
            const needsPatch = isBrokenOrOldCover || !existing.metaDesc;
            if (needsPatch) {
              savedPost = await prisma.blogPost.update({
                where: { id: existing.id },
                data: {
                  image: finalImage,
                  metaDesc: existing.metaDesc || post.metaDesc,
                  isActive: true,
                },
              });
              status = 'preserved_meta_updated';
            } else {
              savedPost = existing;
              status = 'preserved';
            }
          } else {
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
          }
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

      results.push({
        slug: savedPost.slug,
        title: savedPost.title,
        status,
        image: savedPost.image,
      });
    }

    // Tüm canlı DB bloglarını okuyup fallback dosyasına yaz (özel yazılar dahil hiçbiri kaybolmaz)
    try {
      const allDbPosts = await prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } });
      if (Array.isArray(allDbPosts) && allDbPosts.length > 0) {
        writeLocalBlogPostsFallback(allDbPosts);
      }
    } catch {}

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
