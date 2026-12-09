/**
 * PEKEFE GSC (Google Search Console) Odakli Toplu SEO Guncelleme Betigi (2026)
 * - Yalnizca PEKEFE dizininde ve PEKEFE veritabaninda calisir (diger projelere asla dokunmaz).
 * - Tek veritabani baglantisi (connection_limit=1) kullanir, PM2 veya dosyalara dokunmaz.
 * - Idempotent'tir: Birden fazla kez calistirilsa bile blog icerigini ciftlemez.
 * - PEKEFE Marka Anayasasi'na %100 uyumludur (Horis != İspir Kuru Kaymak, saglik/tedavi beyani yok,
 *   Cografi Isaret yalnizca İspir Seker Fasulyesi icin kullanilir).
 *
 * Kullanim (sunucuda):
 *   cd ~/pekefe.com && node scripts/update-seo-gsc-2026.js
 */
const fs = require('fs');
const path = require('path');

const cwd = process.cwd();
if (!/pekefe/i.test(cwd)) {
  console.error('[GUVENLIK KILIDI] Calisma dizini PEKEFE degil:', cwd);
  process.exit(1);
}

const envPath = path.join(cwd, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

let dbUrl = process.env.DATABASE_URL || '';
if (!/pekefe/i.test(dbUrl)) {
  console.error('[GUVENLIK KILIDI] DATABASE_URL PEKEFE veritabanina ait gorunmuyor, islem durduruldu!');
  process.exit(1);
}
if (!dbUrl.includes('connection_limit=')) {
  dbUrl += (dbUrl.includes('?') ? '&' : '?') + 'connection_limit=1&connect_timeout=10';
}

const { PrismaClient } = require(path.join(cwd, 'src', 'generated-client'));
const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } }, log: [] });

const PRODUCT_SEO_UPDATES = [
  {
    id: 'cmx2icgya0000q141rjc8rddn',
    label: 'Horis (İspir Peynir Helvası)',
    data: {
      seoTitle: 'İspir Peynir Helvası (Horis / Hores) | Geleneksel PEKEFE',
      seoDesc:
        'Erzurum İspir’in tatlı olmayan, hafif tuzlu geleneksel peynir helvası Horis (Hores). Civil peyniri ve süt kaymağıyla taze üretim, aynı gün korumalı kargo.',
      seoKeywords:
        'horis, hores, horis nedir, ispir peynir helvası, erzurum peynir helvası, tuzlu peynir helvası, geleneksel horis, ispir yöresel lezzetler, pekefe horis',
    },
  },
  {
    id: 'cmx2enmdf0000q1gz836grdoz',
    label: 'İspir Kuru Kaymak',
    data: {
      seoTitle: 'İspir Kuru Kaymak | Erzurum Yayla Sütü Kaymağı | PEKEFE',
      seoDesc:
        'Erzurum İspir yayla sütünden ağır ateşte pişirilip temiz yayla havasında kurutulan katkısız İspir Kuru Kaymak. Kahvaltılarınız için aynı gün korumalı kargo.',
      seoKeywords:
        'ispir kuru kaymak, erzurum kuru kaymak, kuru kaymak nedir, doğal yayla kaymağı, katkısız kuru kaymak, geleneksel kahvaltılık, pekefe kuru kaymak',
    },
  },
  {
    id: 'cmx2aipte000fq1z908isu6gj',
    label: 'Coğrafi İşaretli Hakiki İspir Şeker Fasulyesi',
    data: {
      seoTitle: 'Coğrafi İşaretli Hakiki İspir Şeker Fasulyesi 1 Kg | PEKEFE',
      seoDesc:
        'Erzurum İspir Çoruh Vadisi’nden yeni mahsul, kabuk atmayan coğrafi işaretli hakiki İspir şeker fasulyesi. Doğrudan İspir üreticisinden aynı gün kargo.',
      seoKeywords:
        'ispir fasulye, ispir fasulyesi, coğrafi işaretli ispir şeker fasulyesi, hakiki ispir fasulyesi, erzurum ispir kuru fasulye, yeni mahsul ispir fasulyesi, pekefe',
    },
  },
  {
    id: 'cmsls1t7c000eq1l0x5o1n66b',
    label: 'İspir Dut Pekmezi (Gün Pekmezi)',
    data: {
      seoTitle: 'İspir Dut Gün Pekmezi 1 Kg | Güneşte Yoğunlaşan | PEKEFE',
      seoDesc:
        'Erzurum İspir güneşinde doğal yoğunlaştırılan, katkısız ve ilave şekersiz hakiki Dut Gün Pekmezi. Cam kavanozda kırılma korumalı aynı gün kargo.',
      seoKeywords:
        'ispir dut pekmezi, dut gün pekmezi, güneş pekmezi, katkısız dut pekmezi, ilave şekersiz dut pekmezi, erzurum ispir pekmezi, pekefe dut pekmezi',
    },
  },
  {
    id: 'cmx11m2960000q11ss0k47ezh',
    label: 'İspir Dağ Reyhanı (Kuru Mor Reyhan)',
    data: {
      seoTitle: 'İspir Dağ Reyhanı (Kuru Mor Reyhan) | Gölge Kurusu | PEKEFE',
      seoDesc:
        'Erzurum İspir yaylalarından gölgede kurutularak doğal rengi ve aroması korunan yeni mahsul Kuru Mor Dağ Reyhanı. Şerbet ve yemekler için aynı gün kargo.',
      seoKeywords:
        'dağ reyhanı, ispir dağ reyhanı, kuru mor reyhan, gölge kurusu reyhan, reyhan şerbeti, erzurum reyhanı, pekefe',
    },
  },
  {
    id: 'cmx0z5c7a0000q11qu840m9xf',
    label: 'İspir Karışık Dut Pestil Tatlısı',
    data: {
      seoTitle: 'İspir Karışık Dut Pestil Tatlısı (Sarma-Muska) | PEKEFE',
      seoDesc:
        'İspir güneş kurusu dut pestili, Giresun fındığı ve doğal balla hazırlanan sarma, muska ve Hindistan cevizli karışık pestil tatlısı. Aynı gün korumalı kargo.',
      seoKeywords:
        'karışık dut pestil tatlısı, muska pestil, dut pestil sarma, fındıklı ballı pestil, ispir dut pestili, rafine şekersiz pestil, pekefe pestil',
    },
  },
  {
    id: 'cmsls1ta3000mq1l02gyeuorh',
    label: 'İspir Dut Pestil Muska Tatlısı',
    data: {
      seoTitle: 'İspir Dut Pestil Muska Tatlısı (Fındıklı & Ballı) | PEKEFE',
      seoDesc:
        'İspir’in güneşte kurutulan incecik dut pestili, Giresun fındığı ve doğal bal ile hazırlanan rafine şekersiz Muska Pestil Tatlısı. Aynı gün korumalı kargo.',
      seoKeywords:
        'muska pestil, dut pestil muska tatlısı, fındıklı ballı pestil, ispir dut pestili, doğal dut pestili, rafine şekersiz tatlı, pekefe pestil',
    },
  },
];

const KEYWORD_TYPO_FIXES = [
  { id: 'cmxc3m8q8000xq1tznow2qigr', label: 'Mıhlamalık Yağlı Çeçil Peynir', from: 'pekafe', to: 'pekefe' },
  { id: 'cmxbt204g000oq1svl36uu14v', label: 'İspir Erik Kurusu Çekirdekli', from: 'pekmefe', to: 'pekefe' },
  { id: 'cmsls1t9a000kq1l0gj4ighi8', label: 'İspir Çift Çekim Dut Kömesi', from: 'pekece', to: 'pekefe' },
  { id: 'cmx2bjvoi0000q1cqxshryghq', label: 'İspir Ekşi Aşma', from: 'komotoluk', to: 'kompostoluk' },
];

const BLOG_4_EXTRA_SECTION = `
<section data-seo-section="mide-hassasiyeti">
<h2>Dut Pekmezi ve Mide Hassasiyeti: Aç Karnına Tüketirken Nelere Dikkat Edilmeli?</h2>
<p>Geleneksel beslenme kültüründe dut pekmezi sıklıkla sabah kahvaltılarında veya aç karnına 1 tatlı kaşığı ölçüsüyle tercih edilir. Ancak pekmez, dut meyvesinin kendi doğal şekerleri bakımından oldukça yoğun bir gıdadır ve bir ilaç ya da tedavi ürünü değildir.</p>
<ul>
<li><strong>Mide hassasiyeti ve reflü:</strong> Gastrit, reflü, mide yanması veya ülser hassasiyeti olan kişilerin aç karnına yoğun şekerli gıdalar tüketmesi rahatsızlık hissi oluşturabilir. Bu durumda pekmezi doğrudan aç karnına almak yerine tahin, yoğurt veya kahvaltı öğünü eşliğinde, küçük porsiyonlarda tüketmek daha dengeli bir tercihtir.</li>
<li><strong>Hekim görüşü:</strong> Kronik mide rahatsızlığı veya kan şekeri hassasiyeti bulunan kişilerin günlük tüketim miktarı için mutlaka hekimlerine danışmaları önerilir.</li>
<li><strong>Üretim yönteminin içim profiline etkisi:</strong> Yüksek ateşte uzun süre kaynatılarak karamelize olan pekmezlere kıyasla, Erzurum İspir güneşinde doğal olarak yoğunlaştırılan <strong>Dut Gün Pekmezi</strong> yanık tat oluşturmadan daha yumuşak ve dengeli bir aroma sunar.</li>
</ul>
</section>
`.trim();

const BLOG_6_FAQ_SECTION = `
<section data-seo-section="ispir-fasulyesi-sss">
<h2>İspir Fasulyesi Hakkında Sıkça Sorulan Sorular</h2>
<h3>İspir fasulyesi şeker fasulye mi? Arasındaki fark nedir?</h3>
<p>Evet, hakiki İspir fasulyesi şeker fasulyesi grubundandır. Ancak her şeker fasulyesi İspir fasulyesi değildir; Erzurum İspir’in Çoruh Vadisi toprağı, gece-gündüz sıcaklık farkı ve yayla kar sularıyla yetişen <strong>Coğrafi İşaretli İspir Şeker Fasulyesi</strong> çok daha ince kabuklu, kabuk atmayan ve kremamsı su bağlayan yapısıyla sıradan şeker fasulyelerinden ayrılır.</p>
<h3>İspir fasulyesi hangi yöreye aittir ve yeni mahsul ne zaman çıkar?</h3>
<p>İspir fasulyesi, <strong>Erzurum’un İspir ilçesine</strong> özgü tescilli (Coğrafi İşaretli) bir yöresel bakliyattır. İspir yayla ikliminde yaz boyunca yetişen fasulyelerin hasadı genellikle <strong>Eylül–Ekim</strong> aylarında yapılır ve yeni mahsul kuru fasulye sonbahar itibarıyla sofralara ulaşır.</p>
<h3>Gerçek İspir fasulyesi nasıl anlaşılır?</h3>
<p>Hakiki İspir şeker fasulyesi taneleri yuvarlak-oval ve dolgun formdadır; parlak değil doğal mat beyaz tona sahiptir. Islatıldığında şişer ama dağılmaz, pişerken kabuğunu atmaz ve kısa sürede lokum kıvamına gelir.</p>
</section>
`.trim();

async function main() {
  let updatedProducts = 0;
  let fixedTypos = 0;
  let updatedBlogs = 0;

  console.log('--- 1) Urun SEO Guncellemeleri ---');
  for (const item of PRODUCT_SEO_UPDATES) {
    const existing = await prisma.product.findUnique({ where: { id: item.id }, select: { id: true, name: true } });
    if (!existing) {
      console.log('[ATLANDI] Urun bulunamadi:', item.id, item.label);
      continue;
    }
    await prisma.product.update({ where: { id: item.id }, data: item.data });
    updatedProducts++;
    console.log('[OK] Urun guncellendi:', item.label);
  }

  console.log('\n--- 2) seoKeywords Yazim Hatasi Duzeltmeleri ---');
  for (const fix of KEYWORD_TYPO_FIXES) {
    const existing = await prisma.product.findUnique({ where: { id: fix.id }, select: { id: true, seoKeywords: true } });
    if (!existing || !existing.seoKeywords) {
      console.log('[ATLANDI] Urun/keyword yok:', fix.label);
      continue;
    }
    if (!existing.seoKeywords.includes(fix.from)) {
      console.log('[ZATEN TEMIZ]', fix.label);
      continue;
    }
    const nextKeywords = existing.seoKeywords.split(fix.from).join(fix.to);
    await prisma.product.update({ where: { id: fix.id }, data: { seoKeywords: nextKeywords } });
    fixedTypos++;
    console.log(`[OK] Typo duzeltildi (${fix.from} -> ${fix.to}):`, fix.label);
  }

  console.log('\n--- 3) Blog SEO Guncellemeleri ---');

  // blog-horis
  const blogHoris = await prisma.blogPost.findUnique({ where: { id: 'blog-horis' }, select: { id: true } });
  if (blogHoris) {
    await prisma.blogPost.update({
      where: { id: 'blog-horis' },
      data: {
        title: 'Horis (Hores) Nedir? İspir Peynir Helvası Nasıl Yenir?',
        metaDesc:
          'Horis (Hores) nedir? Erzurum İspir’in tatlı olmayan, hafif tuzlu ve ısıtıldığında lif lif uzayan civil peynirli geleneksel peynir helvası rehberi.',
      },
    });
    updatedBlogs++;
    console.log('[OK] Blog guncellendi: blog-horis');
  } else {
    console.log('[ATLANDI] Blog bulunamadi: blog-horis');
  }

  // blog-4
  const blog4 = await prisma.blogPost.findUnique({ where: { id: 'blog-4' }, select: { id: true, content: true } });
  if (blog4) {
    const hasSection = (blog4.content || '').includes('data-seo-section="mide-hassasiyeti"');
    const nextContent = hasSection ? blog4.content : `${(blog4.content || '').trim()}\n\n${BLOG_4_EXTRA_SECTION}`;
    await prisma.blogPost.update({
      where: { id: 'blog-4' },
      data: {
        title: 'Dut Pekmezi Besin Değerleri ve Tüketim Rehberi (Aç Karnına & Mide Hassasiyeti)',
        metaDesc:
          'Katkısız İspir dut gün pekmezi besin değerleri, aç karnına tüketim önerileri ve mide hassasiyeti olanların dikkat etmesi gerekenler. Bilinçli tüketim rehberi.',
        content: nextContent,
      },
    });
    updatedBlogs++;
    console.log('[OK] Blog guncellendi: blog-4', hasSection ? '(ek bolum zaten mevcuttu)' : '(mide hassasiyeti bolumu eklendi)');
  } else {
    console.log('[ATLANDI] Blog bulunamadi: blog-4');
  }

  // blog-seo-cevizli-kome-rehberi
  const blogKome = await prisma.blogPost.findUnique({
    where: { id: 'blog-seo-cevizli-kome-rehberi' },
    select: { id: true },
  });
  if (blogKome) {
    await prisma.blogPost.update({
      where: { id: 'blog-seo-cevizli-kome-rehberi' },
      data: {
        title: 'Cevizli Dut Kömesi Nedir? Köme ile Cevizli Sucuk Arasındaki Fark',
        metaDesc:
          'Köme ile cevizli sucuk arasındaki fark nedir? Erzurum İspir cevizli dut kömesi nasıl yapılır, tek çekim ile çift çekim farkı ve saklama rehberi.',
      },
    });
    updatedBlogs++;
    console.log('[OK] Blog guncellendi: blog-seo-cevizli-kome-rehberi');
  } else {
    console.log('[ATLANDI] Blog bulunamadi: blog-seo-cevizli-kome-rehberi');
  }

  // blog-6 (yukselen URL'nin slug/baslik/govdesine dokunmadan CTA oncesine 3 kisa SSS ekler)
  const blog6 = await prisma.blogPost.findUnique({ where: { id: 'blog-6' }, select: { id: true, content: true } });
  if (blog6) {
    const raw = blog6.content || '';
    const hasFaq = raw.includes('data-seo-section="ispir-fasulyesi-sss"');
    if (hasFaq) {
      console.log('[ZATEN GUNCEL] blog-6 SSS bolumu zaten mevcut.');
    } else {
      const ctaMarker = '<div style="background:linear-gradient';
      const idx = raw.lastIndexOf(ctaMarker);
      const nextContent =
        idx !== -1
          ? `${raw.slice(0, idx).trim()}\n\n${BLOG_6_FAQ_SECTION}\n\n${raw.slice(idx)}`
          : `${raw.trim()}\n\n${BLOG_6_FAQ_SECTION}`;
      await prisma.blogPost.update({ where: { id: 'blog-6' }, data: { content: nextContent } });
      updatedBlogs++;
      console.log('[OK] Blog guncellendi: blog-6 (CTA oncesine 3 kisa SSS eklendi, baslik/slug korundu)');
    }
  } else {
    console.log('[ATLANDI] Blog bulunamadi: blog-6');
  }

  console.log('\n=== OZET ===');
  console.log(`Guncellenen urun SEO: ${updatedProducts}/7`);
  console.log(`Duzeltilen keyword typo: ${fixedTypos}/4`);
  console.log(`Guncellenen blog: ${updatedBlogs}/4`);
}

main()
  .catch((e) => {
    console.error('[HATA]', e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
