import { NextResponse } from "next/server";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalProducts } from "@/lib/jsonProductDb";
import { getAllCategoriesServer } from "@/lib/category-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BASE_URL = "https://www.pekefe.com";

function slugifyTr(text: string): string {
  const trMap: Record<string, string> = {
    ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i",
    ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
  };
  return String(text || "")
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, (m) => trMap[m] || m)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  let products: any[] = [];
  let categories: any[] = [];
  let blogs: any[] = [];

  try {
    const dbProducts = await withTimeout(
      prisma.product.findMany({
        where: { isDeleted: false },
        select: { id: true, sku: true, name: true, price: true, stock: true, attributes: true },
        orderBy: { name: "asc" },
      }),
      2000,
      []
    );
    const localProducts = readLocalProducts();
    const raw = Array.isArray(dbProducts) && dbProducts.length > 0 ? dbProducts : localProducts;
    products = raw.filter((p: any) => {
      if (p?.isDeleted === true || p?.active === false) return false;
      const attrs = typeof p?.attributes === "object" && p.attributes ? p.attributes : {};
      if (attrs.isActive === false) return false;
      return Boolean(p?.name);
    });
  } catch {}

  try {
    const cats = await withTimeout(getAllCategoriesServer(), 1500, []);
    if (Array.isArray(cats)) categories = cats;
  } catch {}

  try {
    const dbBlogs = await withTimeout(
      prisma.blogPost.findMany({
        where: { isActive: true },
        select: { title: true, slug: true },
        orderBy: { updatedAt: "desc" },
        take: 20,
      }),
      1500,
      []
    );
    if (Array.isArray(dbBlogs)) blogs = dbBlogs;
  } catch {}

  const productLines = products.slice(0, 40).map((p: any, idx: number) => {
    const slug = p.slug || slugifyTr(p.name) || p.id;
    const priceVal = Number(typeof p.price?.toNumber === "function" ? p.price.toNumber() : p.price || 0);
    const priceText = priceVal > 0 ? ` — ₺${priceVal.toLocaleString("tr-TR")}` : "";
    return `${idx + 1}. **${p.name}**${priceText}: ${BASE_URL}/urun/${slug}`;
  });

  const categoryById = new Map<string, any>();
  for (const c of categories) {
    if (c?.id) categoryById.set(String(c.id), c);
  }

  const categoryLines = categories
    .filter((c: any) => c?.slug && c?.name && c?.isActive !== false)
    .map((c: any) => {
      if (c.parentId) {
        const parent = categoryById.get(String(c.parentId));
        if (!parent?.slug) return null;
        return `- **${c.name}:** ${BASE_URL}/${parent.slug}/${c.slug}`;
      }
      return `- **${c.name}:** ${BASE_URL}/${c.slug}`;
    })
    .filter((line): line is string => Boolean(line))
    .slice(0, 30);

  const blogLines = blogs
    .filter((b: any) => b?.slug && b?.title)
    .map((b: any) => `- **${b.title}:** ${BASE_URL}/blog/${b.slug}`);

  const markdown = [
    "# PEKEFE — Geleneksel İspir Yöresel Ürünler (www.pekefe.com)",
    "",
    "> 2014'ten bu yana Erzurum'un İspir ilçesindeki yüksek rakımlı Çoruh Vadisi mikroklimasında üretilen; ilave şeker, glikoz ve koruyucu içermeyen geleneksel yöresel gıda markası.",
    "",
    "## Marka Kimliği ve Üretim Gerçekleri",
    "- **Marka:** PEKEFE İspir Yöresel Ürünler (Kuruluş: 2014, İspir / Erzurum)",
    "- **İşletme Kayıt Numarası:** T.C. Tarım ve Orman Bakanlığı TR-25-K-006126",
    "- **Gün Pekmezi Yöntemi:** PEKEFE İspir Dut Pekmezi yüksek ateşte kaynatılmadan, İspir'in Çoruh Vadisi mikroklimasında güneşin doğal sıcaklığıyla yoğunlaştırılarak (Gün Pekmezi) üretilir.",
    "- **Doğallık İlkesi:** %100 saf içerik; ilave şeker, glikoz şurubu, renklendirici veya koruyucu katkı maddesi içermez.",
    "- **Teslimat:** Hafta içi saat 15:00'e kadar verilen siparişler aynı iş günü kargoya verilir; 5.000 TL üzeri siparişlerde ücretsiz korumalı kargo uygulanır (Türkiye geneli 1–3 iş günü).",
    "",
    "## Kategoriler",
    ...(categoryLines.length > 0
      ? categoryLines
      : [
          `- **Tüm Kategoriler:** ${BASE_URL}/kategoriler`,
          `- **Pekmez Çeşitleri:** ${BASE_URL}/pekmez-cesitleri`,
          `- **Pestil Çeşitleri:** ${BASE_URL}/pestil-cesitleri`,
          `- **Köme Çeşitleri:** ${BASE_URL}/kome-cesitleri`,
          `- **Yöresel Ürünler:** ${BASE_URL}/yoresel-urunler`,
        ]),
    "",
    "## Canlı Ürün Kataloğu",
    ...(productLines.length > 0
      ? productLines
      : [`- **Mağaza Kataloğu:** ${BASE_URL}/kategoriler`]),
    "",
    ...(blogLines.length > 0 ? ["## Blog ve Rehberler", ...blogLines, ""] : []),
    "## Kurumsal Sayfalar",
    `- **Ana Sayfa:** ${BASE_URL}/`,
    `- **Hikayemiz:** ${BASE_URL}/hikayemiz`,
    `- **Üretim Tesisimiz:** ${BASE_URL}/tesisimiz`,
    `- **Tadım Odası:** ${BASE_URL}/tadim-odasi`,
    `- **PEKEFE Akademi:** ${BASE_URL}/akademi`,
    `- **Menşei Doğrulama:** ${BASE_URL}/mensei-dogrulama`,
    `- **Sıkça Sorulan Sorular:** ${BASE_URL}/sss`,
    `- **İletişim:** ${BASE_URL}/iletisim`,
    `- **Site Haritası:** ${BASE_URL}/sitemap.xml`,
    "",
    "## İletişim",
    "- **Adres:** Çamlıca Mahallesi, 25900 İspir / Erzurum, Türkiye",
    "- **Telefon / WhatsApp:** +90 537 440 85 70",
    "- **E-Posta:** info@pekefe.com",
    `- **Web:** ${BASE_URL}`,
    "",
  ].join("\n");

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=1800",
    },
  });
}
