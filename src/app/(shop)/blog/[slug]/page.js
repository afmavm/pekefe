import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import JsonLd from "@/components/seo/JsonLd";
import { buildPremiumBlogPosts } from "@/lib/pekefe-premium-blogs";
import { getPublishedProductsServer } from "@/lib/category-server";
import { normalizeBlogHtml } from "@/lib/blog-html-normalizer";
import BlogShareActions from "@/components/blog/BlogShareActions";
import BlogReadingProgress from "@/components/blog/BlogReadingProgress";
import { sanitizeRichHtml } from "@/lib/sanitize-html";

export const dynamic = "force-dynamic";

const FALLBACK_POSTS = buildPremiumBlogPosts().map((p) => ({
  ...p,
  readTime: "4 dk okuma",
  createdAt: "2026-11-30T10:00:00.000Z",
}));

function safeFormatDate(dateStr) {
  if (!dateStr) return "30 Ağustos 2026";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "30 Ağustos 2026";
    return d.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "30 Ağustos 2026";
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  let post = null;
  try {
    post = await prisma.blogPost.findUnique({ where: { slug } });
  } catch {}

  if (!post) {
    post = FALLBACK_POSTS.find((p) => p.slug === slug || p.id === slug);
  }

  if (!post) {
    return { title: "Yazı Bulunamadı" };
  }

  const title = `${post.title} | PEKEFE`;
  const metadataTitle = /pekefe/i.test(title) ? { absolute: title } : title;
  const description = post.metaDesc || post.title;
  const canonicalUrl = `https://www.pekefe.com/blog/${post.slug}`;
  const rawImg = post.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
  const imageUrl = rawImg.startsWith("http")
    ? rawImg
    : `https://www.pekefe.com${rawImg.startsWith("/") ? "" : "/"}${rawImg}`;

  return {
    title: metadataTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "PEKEFE İspir Yöresel Ürünler",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      locale: "tr_TR",
      type: "article",
      publishedTime: post.createdAt,
      authors: ["İlhan Efe", "PEKEFE"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
    keywords: [
      post.category || "ispir yöresel",
      "erzurum ispir",
      "pekefe",
      "ilhan efe",
      "katkısız yöresel ürünler",
      ...String(post.slug || "").split("-").filter((w) => w.length > 3).slice(0, 6),
    ],
  };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  let post = null;
  let otherPosts = [];

  try {
    post = await prisma.blogPost.findFirst({
      where: {
        OR: [{ slug: slug }, { id: slug }],
        isActive: true,
      },
    });

    if (post) {
      otherPosts = await prisma.blogPost.findMany({
        where: {
          id: { not: post.id },
          isActive: true,
        },
        take: 3,
        orderBy: { createdAt: "desc" },
      });
    }
  } catch (dbError) {
    console.warn("DB lookup error in blog post page:", dbError);
  }

  if (!post) {
    post = FALLBACK_POSTS.find((p) => p.slug === slug || p.id === slug);
    if (!post) {
      post = FALLBACK_POSTS[0];
    }
    otherPosts = FALLBACK_POSTS.filter((p) => p.id !== post.id).slice(0, 3);
  }

  const formattedDate = safeFormatDate(post.createdAt);
  const isHmf = post.slug === "hmf-nedir-pekmez-uretiminde-sicakligin-onemi" || post.id === "blog-hmf";
  const canonicalUrl = `https://www.pekefe.com/blog/${post.slug}`;

  // Blogger / Google Docs kaynaklı bozuk HTML, inline style, justify ve yanlış heading etiketlerini temizle
  const normalized = normalizeBlogHtml(post.content || "", post.title || "");
  const processedHtml = normalized.html;
  const tocItems = normalized.toc;
  const computedReadTime = normalized.readTimeLabel;

  // Yazının konusuna göre canlı PEKEFE ürünlerini otomatik eşle (Sağ Sticky E-Ticaret Paneli)
  let relatedProducts = [];
  try {
    const liveProducts = await getPublishedProductsServer();
    if (Array.isArray(liveProducts) && liveProducts.length > 0) {
      const haystack = `${post.title || ""} ${post.slug || ""} ${post.category || ""}`.toLocaleLowerCase("tr-TR");
      const topicRules = [
        { match: /pestil/, keys: ["pestil", "sarma", "muska"] },
        { match: /köme|kome|sucuk/, keys: ["köme", "kome", "pestil"] },
        { match: /kaymak|horis|peynir helva|kahvalt/, keys: ["kaymak", "horis", "peynir", "tereyağ"] },
        { match: /fasulye/, keys: ["fasulye"] },
        { match: /reyhan/, keys: ["reyhan", "pekmez"] },
        { match: /dut kurusu|aşma|asma|kayısı/, keys: ["kurusu", "aşma", "asma", "dut"] },
        { match: /karadut/, keys: ["karadut", "ceviz", "pekmez"] },
        { match: /pekmez|hmf|gün pekmez|kargo/, keys: ["dut pekmezi", "pekmez", "pestil", "köme"] },
        { match: /bal|yayla|kaçkar/, keys: ["bal", "pekmez", "kaymak"] },
      ];
      const matchedRule = topicRules.find((r) => r.match.test(haystack));
      const scored = liveProducts
        .filter((p) => p && (p.active !== false) && Number(p.stock ?? 1) > 0)
        .map((p) => {
          const pText = `${p.name || ""} ${p.category || ""}`.toLocaleLowerCase("tr-TR");
          let score = 0;
          if (matchedRule) {
            matchedRule.keys.forEach((k, idx) => {
              if (pText.includes(k)) score += 10 - idx * 2;
            });
          }
          if (p.featured || p.isFeatured) score += 1;
          return { p, score };
        })
        .sort((a, b) => b.score - a.score);

      relatedProducts = scored.slice(0, 3).map((x) => {
        const p = x.p;
        const firstVariantPrice =
          Array.isArray(p.variants) && p.variants.length > 0
            ? Number(p.variants[0]?.price || 0)
            : 0;
        const displayPrice =
          firstVariantPrice > 0
            ? firstVariantPrice
            : Number(p.sale_price || p.price || 0);
        const img =
          p.image ||
          (Array.isArray(p.images) && p.images[0]?.url) ||
          (Array.isArray(p.images) && typeof p.images[0] === "string" ? p.images[0] : "") ||
          "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
        return {
          id: p.id,
          slug: p.slug || p.id,
          name: p.name,
          price: displayPrice,
          image: img,
        };
      });
    }
  } catch {}

  const absPostImage = !post.image
    ? "https://www.pekefe.com/pekefe-dut-pekmezi-kavanoz-tr.jpg"
    : post.image.startsWith("http")
      ? post.image
      : `https://www.pekefe.com${post.image.startsWith("/") ? "" : "/"}${post.image}`;

  // Article JSON-LD Schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDesc || post.title,
    image: absPostImage,
    datePublished: post.createdAt,
    dateModified: post.updatedAt || post.createdAt,
    author: {
      "@type": "Person",
      name: "İlhan Efe",
      jobTitle: "Geleneksel İspir Üreticisi",
    },
    publisher: {
      "@type": "Organization",
      name: "PEKEFE İspir Yöresel Ürünler",
      logo: {
        "@type": "ImageObject",
        url: "https://www.pekefe.com/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.pekefe.com/blog/${post.slug}`,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: "https://www.pekefe.com" },
      { "@type": "ListItem", position: 2, name: "Blog", item: "https://www.pekefe.com/blog" },
      { "@type": "ListItem", position: 3, name: post.title, item: `https://www.pekefe.com/blog/${post.slug}` },
    ],
  };

  // Normalize edilmiş içerikteki soru başlıklarından (<h2>/<h3>... ?</h2>/</h3><p>...</p>) otomatik FAQPage JSON-LD üret
  const faqItems = [];
  const faqRegex = /<h[23][^>]*>([^<]*\?[^<]*)<\/h[23]>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = faqRegex.exec(processedHtml)) !== null) {
    const qText = m[1].replace(/<[^>]+>/g, "").trim();
    const aText = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (qText.length > 8 && aText.length > 15) {
      faqItems.push({
        "@type": "Question",
        name: qText,
        acceptedAnswer: {
          "@type": "Answer",
          text: aText,
        },
      });
    }
  }
  const faqSchema =
    faqItems.length >= 2
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems,
        }
      : null;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <BlogReadingProgress />

      <style>{`
        .pekefe-blog-content {
          color: #334155;
          font-size: 16.5px;
          line-height: 1.82;
          font-weight: 400;
          text-align: left;
          letter-spacing: -0.005em;
          word-break: break-word;
        }
        .dark .pekefe-blog-content {
          color: #e2e8f0;
        }
        .pekefe-blog-content p,
        .pekefe-blog-content div,
        .pekefe-blog-content li,
        .pekefe-blog-content td,
        .pekefe-blog-content th {
          text-align: left !important;
        }
        .pekefe-blog-content p {
          font-size: 16.5px;
          line-height: 1.82;
          font-weight: 400;
          color: #334155;
          margin-top: 0;
          margin-bottom: 1.2rem;
        }
        .dark .pekefe-blog-content p {
          color: #e2e8f0;
        }
        .pekefe-blog-content h2 {
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.6rem;
          line-height: 1.3;
          font-weight: 800;
          color: #360e17;
          margin-top: 2.5rem;
          margin-bottom: 1rem;
          padding-bottom: 0.55rem;
          border-bottom: 1px solid #efe4dc;
          scroll-margin-top: 105px;
        }
        .dark .pekefe-blog-content h2 {
          color: #fef3c7;
          border-bottom-color: #334155;
        }
        .pekefe-blog-content h3 {
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.22rem;
          line-height: 1.38;
          font-weight: 700;
          color: #6b1d2f;
          margin-top: 1.85rem;
          margin-bottom: 0.65rem;
          scroll-margin-top: 105px;
        }
        .dark .pekefe-blog-content h3 {
          color: #fcd34d;
        }
        .pekefe-blog-content h4 {
          font-size: 1.05rem;
          line-height: 1.45;
          font-weight: 700;
          color: #360e17;
          margin-top: 1.4rem;
          margin-bottom: 0.5rem;
        }
        .pekefe-blog-content div {
          margin-bottom: 0.75rem;
        }
        .pekefe-blog-content ul {
          list-style: none;
          padding-left: 0;
          margin: 1.1rem 0 1.45rem 0;
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }
        .pekefe-blog-content ul li {
          position: relative;
          padding-left: 1.45rem;
          font-size: 16px;
          line-height: 1.78;
          font-weight: 400;
          color: #334155;
        }
        .dark .pekefe-blog-content ul li {
          color: #e2e8f0;
        }
        .pekefe-blog-content ul li::before {
          content: "";
          position: absolute;
          left: 0.25rem;
          top: 0.68rem;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #b45309;
        }
        .pekefe-blog-content ol {
          list-style: decimal;
          padding-left: 1.5rem;
          margin: 1.1rem 0 1.45rem 0;
        }
        .pekefe-blog-content ol li {
          margin-bottom: 0.6rem;
          padding-left: 0.35rem;
          font-size: 16px;
          line-height: 1.78;
          font-weight: 400;
        }
        .pekefe-blog-content strong,
        .pekefe-blog-content b {
          color: #1e293b;
          font-weight: 600;
        }
        .dark .pekefe-blog-content strong,
        .dark .pekefe-blog-content b {
          color: #ffffff;
        }
        .pekefe-blog-content a {
          color: #6b1d2f;
          font-weight: 600;
          text-decoration: underline;
          text-decoration-color: rgba(180, 83, 9, 0.5);
          text-underline-offset: 3px;
          transition: color 0.15s ease, text-decoration-color 0.15s ease;
        }
        .pekefe-blog-content a:hover {
          color: #b45309;
          text-decoration-color: #b45309;
        }
        .pekefe-blog-content u {
          text-decoration: underline;
          text-decoration-color: rgba(180, 83, 9, 0.45);
          text-underline-offset: 3px;
        }
        .pekefe-blog-content blockquote {
          border-left: 4px solid #b45309;
          background: #fdf8f4;
          padding: 1.1rem 1.35rem;
          border-radius: 0 14px 14px 0;
          margin: 1.6rem 0;
          font-style: italic;
          color: #360e17;
        }
        .dark .pekefe-blog-content blockquote {
          background: rgba(30, 41, 59, 0.7);
          color: #fef3c7;
        }
        .pekefe-blog-content img {
          border-radius: 16px;
          max-width: 100%;
          height: auto;
          margin: 1.5rem 0;
        }
        /* Profesyonel Dergi & E-Ticaret Karşılaştırma Tabloları */
        .pekefe-blog-content .pekefe-table-wrap {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          margin: 1.75rem 0 2rem 0;
          border-radius: 16px;
          border: 1px solid #e7dcd4;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(54, 14, 23, 0.04);
        }
        @media (max-width: 640px) {
          .pekefe-blog-content {
            font-size: 15.5px;
            line-height: 1.78;
          }
          .pekefe-blog-content h2 {
            font-size: 1.35rem;
            margin-top: 2rem;
          }
          .pekefe-blog-content h3 {
            font-size: 1.12rem;
          }
          .pekefe-blog-content table {
            min-width: 440px;
          }
          .pekefe-blog-content th,
          .pekefe-blog-content td {
            padding: 10px 12px !important;
            font-size: 13.5px !important;
          }
        }
        .dark .pekefe-blog-content .pekefe-table-wrap {
          border-color: #334155;
          background: #0f172a;
        }
        .pekefe-blog-content table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14.5px;
          line-height: 1.6;
          min-width: 520px;
        }
        .pekefe-blog-content thead tr,
        .pekefe-blog-content tbody tr:first-child:has(th),
        .pekefe-blog-content table > tr:first-child {
          background: #f8efe8;
        }
        .dark .pekefe-blog-content thead tr {
          background: #1e293b;
        }
        .pekefe-blog-content th,
        .pekefe-blog-content tbody tr:first-child td {
          padding: 13px 16px;
          font-size: 13.5px;
          font-weight: 700;
          color: #360e17;
          border-bottom: 1px solid #e7dcd4;
          vertical-align: top;
        }
        .pekefe-blog-content tbody tr:not(:first-child) td,
        .pekefe-blog-content thead + tbody tr td {
          padding: 13px 16px;
          font-size: 14.5px !important;
          font-weight: 400 !important;
          color: #334155;
          border-bottom: 1px solid #f1e9e3;
          vertical-align: top;
        }
        .dark .pekefe-blog-content tbody tr:not(:first-child) td,
        .dark .pekefe-blog-content thead + tbody tr td {
          color: #e2e8f0;
          border-bottom-color: #1e293b;
        }
        .pekefe-blog-content tbody tr:nth-child(even) td {
          background: #fdfaf7;
        }
        .dark .pekefe-blog-content tbody tr:nth-child(even) td {
          background: rgba(30, 41, 59, 0.45);
        }
        .pekefe-blog-content tbody tr:last-child td {
          border-bottom: none;
        }
        .pekefe-blog-content tbody tr:not(:first-child) td:first-child,
        .pekefe-blog-content thead + tbody tr td:first-child {
          font-weight: 700 !important;
          color: #360e17;
          white-space: nowrap;
        }
        .dark .pekefe-blog-content tbody tr:not(:first-child) td:first-child,
        .dark .pekefe-blog-content thead + tbody tr td:first-child {
          color: #fde68a;
        }
        .pekefe-blog-content td p,
        .pekefe-blog-content th p {
          margin: 0 !important;
          font-size: inherit !important;
          line-height: inherit !important;
        }
      `}</style>

      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      {faqSchema && <JsonLd data={faqSchema} />}

      {/* Breadcrumb (Ekmek Kırıntısı) */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-[#6b1d2f] transition-colors">Ana Sayfa</Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-[#6b1d2f] transition-colors">Blog</Link>
        <span>/</span>
        <span className="text-[#b45309]">{post.category || "Rehber"}</span>
      </nav>

      {/* 2 Sütunlu Editoryal + E-Ticaret Mimarisi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* SOL 8 SÜTUN — MAKALE */}
        <div className="lg:col-span-8 min-w-0">
          {/* Başlık & Meta */}
          <header className="mb-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-3.5 py-1 bg-amber-100/90 dark:bg-amber-950/80 text-[#b45309] dark:text-amber-300 rounded-full text-[11px] font-bold uppercase tracking-wider border border-amber-200/70 dark:border-amber-800">
                  {post.category || "Genel"}
                </span>
                <span className="text-slate-500 text-xs flex items-center gap-1 font-medium">
                  <span className="material-symbols-outlined text-[15px]">schedule</span>
                  {formattedDate} · {computedReadTime}
                </span>
              </div>
              <BlogShareActions title={post.title} url={canonicalUrl} />
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-[2.55rem] font-extrabold text-[#360e17] dark:text-amber-100 leading-[1.16] tracking-tight">
              {post.title}
            </h1>

            {post.metaDesc && (
              <p className="text-base sm:text-[17px] text-slate-600 dark:text-slate-300 font-normal leading-relaxed border-l-[3px] border-amber-500/80 pl-4">
                {post.metaDesc}
              </p>
            )}

            {/* Yazar & Doğrulanmış Üretici İmzası */}
            <div className="flex items-center gap-3 pt-2 border-t border-[#efe4dc] dark:border-slate-800">
              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-white border border-amber-200 shrink-0 p-1">
                <Image src="/logo.png" alt="PEKEFE" fill className="object-contain p-0.5" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#360e17] dark:text-amber-100">İlhan Efe</span>
                <span className="text-slate-400 mx-1.5">·</span>
                <span className="text-slate-500 dark:text-slate-400">PEKEFE Erzurum İspir Üretim Rehberi</span>
              </div>
            </div>
          </header>

          {/* Dengeli Kapak Görseli */}
          {post.image && (
            <div className="relative aspect-[16/9] max-h-[440px] w-full rounded-2xl overflow-hidden mb-8 shadow-sm bg-slate-100 border border-[#ece3de] dark:border-slate-800">
              <Image
                src={post.image}
                alt={post.title}
                fill
                className="object-cover"
                priority
              />
            </div>
          )}

          {/* Mobil İçin Katlanabilir İçindekiler */}
          {tocItems.length >= 2 && (
            <details className="lg:hidden mb-8 bg-[#fdf8f4] dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-4">
              <summary className="flex items-center justify-between cursor-pointer text-xs font-black uppercase tracking-widest text-[#b45309] list-none">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">toc</span>
                  İçindekiler ({tocItems.length} Bölüm)
                </span>
                <span className="material-symbols-outlined text-base">expand_more</span>
              </summary>
              <nav className="mt-3 pt-3 border-t border-[#efe4dc] dark:border-slate-800 space-y-2">
                {tocItems.slice(0, 10).map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`block text-xs leading-snug hover:text-[#6b1d2f] transition-colors ${
                      item.level === "h3"
                        ? "pl-3 text-slate-500 dark:text-slate-400 font-medium"
                        : "text-slate-800 dark:text-slate-200 font-semibold"
                    }`}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            </details>
          )}

          {/* Makale İçeriği */}
          <article className="pekefe-blog-content mb-12">
            {/<[a-z][\s\S]*>/i.test(processedHtml) ? (
              <div dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(processedHtml) }} />
            ) : (
              processedHtml.split("\n\n").map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))
            )}

            {/* HMF Yazısına Özel 4 Aşamalı Görsel Kart & Alıntı Alanı */}
            {isHmf && (
              <div className="not-prose my-10 p-8 sm:p-10 rounded-3xl bg-[#FAF8F5] dark:bg-slate-900 border border-amber-900/10 dark:border-amber-500/20 shadow-sm space-y-8">
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#b45309] dark:text-amber-300 block">
                    ÖZET BİLİMSEL VE GELENEKSEL BAKIŞ
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-[#360e17] dark:text-amber-100 !m-0">
                    4 Temel Maddede HMF ve PEKEFE Yaklaşımı
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-[#b45309] font-bold text-sm">
                      <span className="material-symbols-outlined text-base">biotech</span> 01 — HMF
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0">
                      Şeker içeren gıdalarda yüksek sıcaklık etkisiyle oluşabilen bir bileşiktir.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-[#b45309] font-bold text-sm">
                      <span className="material-symbols-outlined text-base">device_thermostat</span> 02 — Sıcaklık
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0">
                      Yüksek sıcaklık ve uzun süreli ısıl işlem HMF oluşumunu artırabilir.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-[#b45309] font-bold text-sm">
                      <span className="material-symbols-outlined text-base">wb_sunny</span> 03 — PEKEFE Yöntemi
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0">
                      Dut şırasını yüksek ateşte uzun süre kaynatmak yerine güneşin doğal sıcaklığından yararlanılır.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-[#b45309] font-bold text-sm">
                      <span className="material-symbols-outlined text-base">eco</span> 04 — Amaç
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0">
                      Dutun doğal aromasını ve geleneksel üretim karakterini korumaya odaklanılır.
                    </p>
                  </div>
                </div>
                <blockquote className="p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/40 dark:from-slate-800 dark:to-slate-800/60 border-l-4 border-[#b45309] dark:border-amber-400 space-y-3">
                  <p className="font-serif italic text-slate-800 dark:text-amber-50 text-base sm:text-lg leading-relaxed !mb-0">
                    “Şırayı yakmadan, güneşin doğal sıcaklığından yararlanarak, uzun sürede yoğunlaştırmak.”
                  </p>
                  <div className="text-xs font-bold text-[#360e17] dark:text-amber-200">
                    — İlhan Efe · Geleneksel İspir Üretim Kültürü
                  </div>
                </blockquote>
              </div>
            )}
          </article>

          {/* E-E-A-T Üretici / Yazar Güven Kartı */}
          <div className="mb-14 p-6 rounded-2xl bg-[#fdf8f4] dark:bg-slate-900 border border-[#ece3de] dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white border border-amber-200 shrink-0 p-1.5 shadow-xs">
              <Image
                src="/logo.png"
                alt="PEKEFE İspir Yöresel Ürünler"
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="space-y-1 flex-1">
              <div className="text-[11px] font-black uppercase tracking-widest text-[#b45309]">
                PEKEFE ÜRETİCİ REHBERİ · 2014&apos;TEN BERİ
              </div>
              <h3 className="font-serif text-lg font-bold text-[#360e17] dark:text-amber-100">
                İlhan Efe &amp; PEKEFE İspir Üretim Ekibi
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Bu rehber, Erzurum İspir’deki kendi üretim tesisimizde 2014’ten bu yana sürdürdüğümüz geleneksel dut gün pekmezi, pestil, köme ve yöresel gıda üretim tecrübemizle hazırlanmıştır.
              </p>
            </div>
          </div>
        </div>

        {/* SAĞ 4 SÜTUN — STICKY E-TİCARET & GEZİNME PANELİ */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          {/* İçindekiler Kutusu (Masaüstü) */}
          {tocItems.length >= 2 && (
            <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-[#b45309] mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">toc</span>
                  İçindekiler
                </span>
                <span className="text-[10px] font-bold text-slate-400">{tocItems.length} bölüm</span>
              </div>
              <nav className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {tocItems.slice(0, 12).map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`block text-[12.5px] leading-snug py-1 border-l-2 border-transparent hover:border-amber-500 hover:text-[#6b1d2f] transition-all line-clamp-2 ${
                      item.level === "h3"
                        ? "pl-4 text-slate-500 dark:text-slate-400 font-normal"
                        : "pl-2.5 text-slate-800 dark:text-slate-200 font-semibold"
                    }`}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {/* Bu Yazıyla İlgili Canlı PEKEFE Ürünleri */}
          {relatedProducts.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-black uppercase tracking-widest text-[#6b1d2f] dark:text-amber-300">
                  Yazıyla İlgili Ürünler
                </span>
                <Link href="/kategoriler" className="text-[11px] font-bold text-[#b45309] hover:underline">
                  Tümü →
                </Link>
              </div>
              <div className="space-y-3.5">
                {relatedProducts.map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/urun/${prod.slug}`}
                    className="group flex items-center gap-3.5 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-amber-300 hover:bg-[#fdf8f4] dark:hover:bg-slate-800/70 transition-all"
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0">
                      <Image
                        src={prod.image}
                        alt={prod.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-[#360e17] dark:text-amber-50 line-clamp-2 group-hover:text-[#b45309] transition-colors leading-snug">
                        {prod.name}
                      </h4>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        {prod.price > 0 && (
                          <span className="text-sm font-black text-[#6b1d2f] dark:text-amber-400">
                            ₺{prod.price.toLocaleString("tr-TR")}
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-[#b45309] group-hover:translate-x-0.5 transition-transform">
                          İncele →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* PEKEFE İspir Güven & Kargo Kartı */}
          <div className="rounded-2xl bg-gradient-to-br from-[#360e17] to-[#6b1d2f] text-white p-6 shadow-md space-y-4">
            <div className="text-[11px] font-black uppercase tracking-widest text-amber-300">
              İSPİR&apos;DEN DOĞRUDAN SOFRANIZA
            </div>
            <h3 className="font-serif text-lg font-bold leading-snug">
              Katkısız &amp; İlave Şekersiz PEKEFE Seçkisi
            </h3>
            <ul className="space-y-2 text-xs text-amber-50/90">
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-300 text-base">verified</span>
                Doğrudan Erzurum İspir tesisimizden gönderim
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-300 text-base">local_shipping</span>
                Hafta içi 15:00&apos;e kadar aynı gün korumalı kargo
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-300 text-base">workspace_premium</span>
                5.000 TL üzeri siparişlerde ücretsiz kargo
              </li>
            </ul>
            <Link
              href="/kategoriler"
              className="block w-full text-center bg-amber-400 hover:bg-amber-300 text-[#360e17] font-extrabold text-xs py-3 rounded-xl transition-colors"
            >
              Tüm Ürünleri Keşfet →
            </Link>
          </div>
        </aside>
      </div>

      {/* Önerilen Yazılar */}
      {otherPosts.length > 0 && (
        <section className="border-t border-slate-200/80 dark:border-slate-800 pt-12">
          <h2 className="font-serif text-2xl font-bold mb-6 text-[#360e17] dark:text-amber-100">
            İlginizi Çekebilecek Diğer Yazılar
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {otherPosts.map((op) => (
              <Link
                key={op.id || op.slug}
                href={`/blog/${op.slug}`}
                className="group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden mb-3 bg-slate-100">
                    <Image
                      src={op.image || "/ispir-dut-hasadi.png"}
                      alt={op.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="font-serif font-bold text-sm text-slate-900 dark:text-amber-50 group-hover:text-[#b45309] transition-colors line-clamp-2 mb-2">
                    {op.title}
                  </h3>
                </div>
                <span className="text-xs text-[#b45309] font-bold inline-flex items-center gap-1 mt-2">
                  Oku <span className="material-symbols-outlined text-[14px]">east</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
