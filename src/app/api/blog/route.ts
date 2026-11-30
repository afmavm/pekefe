import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { getBloggerConfig, syncPostToBlogger } from '@/lib/blogger-sync';
import { buildPremiumBlogPosts } from '@/lib/pekefe-premium-blogs';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const LOCAL_STORAGE_PATH = path.join(process.cwd(), 'public', 'data', 'blog_posts_fallback.json');

const HMF_ARTICLE = {
  id: 'blog-hmf',
  title: 'HMF Nedir? Pekmez Üretiminde Sıcaklık, Süre ve Güneşin Önemi',
  slug: 'hmf-nedir-pekmez-uretiminde-sicakligin-onemi',
  category: 'Üretim',
  image: '/uploads/hmf-bilimsel-laboratuvar-analizi.jpg',
  metaDesc:
    'Dut pekmezi üretiminde HMF (5-Hidroksimetilfurfural) nedir? Yüksek ateşte yakmadan, yayla güneşinde doğal ve kontrollü yoğunlaştırmanın bilimsel incelikleri.',
  content: `<h2>HMF (5-Hidroksimetilfurfural) Nedir?</h2>
<p>HMF (5-Hidroksimetilfurfural), şeker içeren gıdaların yüksek sıcaklığa maruz kalması sırasında oluşabilen doğal bir bileşiktir. Özellikle dut pekmezi, bal, reçel ve benzeri meyve şekeri bakımından zengin ürünlerde sıcaklık ve ısıl işlem süresi, HMF oluşumunu etkileyen önemli faktörler arasında yer alır.</p>

<h3>Pekmez Üretiminde Sıcaklık ve Süre Neden Önemlidir?</h3>
<p>Pekmez üretiminde dut şırasının çok yüksek sıcaklıklarda ve uzun süre kaynatılması, HMF oluşumunun artmasına neden olabilir. Bu nedenle geleneksel pekmez üretiminde sıcaklığın kontrol edilmesi ve şıranın gereğinden fazla ısıya maruz bırakılmaması büyük önem taşır.</p>

<h3>PEKEFE'de HMF'ye Neden Dikkat Ediyoruz?</h3>
<p>PEKEFE'nin geleneksel üretim anlayışında dut şırasını yüksek ateşte uzun süre kaynatmak yerine, güneş ışığının ve doğal sıcaklığın etkisinden yararlanarak kontrollü biçimde yoğunlaştırmak esastır. Bu yaklaşım, İlhan Efe'nin İspir vadisinde yıllardır sürdürdüğü geleneksel üretim anlayışının ve zanaatkarlığının önemli bir parçasıdır.</p>

<blockquote>“Şırayı yakmadan, güneşin doğal sıcaklığından yararlanarak, uzun sürede yoğunlaştırmak.” — İlhan Efe</blockquote>

<h3>Doğal Üretim, Kontrollü Süreç</h3>
<p>HMF oluşumu yalnızca sıcaklığa bağlı değildir. Süre, pH dengesi, meyve şekeri konsantrasyonu ve ortam koşulları da HMF miktarını etkileyebilir. Bu nedenle PEKEFE'nin yaklaşımı: <strong>“HMF yoktur” demek değil; yüksek sıcaklıkta gereksiz ve uzun süreli kaynatmadan kaçınan geleneksel üretim yöntemini benimsemektir.</strong></p>`,
  isFeatured: true,
  isActive: true,
  createdAt: '2026-08-30T10:00:00.000Z',
  updatedAt: '2026-08-30T10:00:00.000Z',
};

function getDefaultBlogPosts() {
  const nowIso = '2026-11-30T10:00:00.000Z';
  return [
    HMF_ARTICLE,
    ...buildPremiumBlogPosts().map((p) => ({
      ...p,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
  ];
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
      dbPosts = await prisma.blogPost.findMany({
        where: adminMode ? {} : { isActive: true },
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

    // Try DB insert safely
    try {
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
