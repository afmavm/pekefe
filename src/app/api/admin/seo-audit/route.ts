import { NextRequest, NextResponse } from "next/server";
import { readLocalProducts, saveLocalProduct } from "@/lib/jsonProductDb";
import { prisma, withTimeout } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseAttrs(raw: any): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? raw : {};
}

function stripHtmlWords(text: string): number {
  const plain = String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const dbProducts = await withTimeout(
      prisma.product.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          name: true,
          sku: true,
          desc: true,
          seoTitle: true,
          seoDesc: true,
          seoKeywords: true,
          attributes: true,
          isRawMaterial: true,
        },
        orderBy: { name: "asc" },
      }),
      4000,
      [] as any[]
    ).catch(() => []);

    const productMap = new Map<string, any>();

    for (const p of dbProducts || []) {
      const attrs = parseAttrs(p.attributes);
      const isActive =
        attrs.isActive !== undefined
          ? Boolean(attrs.isActive)
          : attrs.active !== undefined
            ? Boolean(attrs.active)
            : true;
      if (p.isRawMaterial || !isActive) continue;

      productMap.set(String(p.id), {
        id: String(p.id),
        name: p.name,
        sku: p.sku,
        slug: attrs.slug || p.id,
        desc: p.desc || "",
        seoTitle: p.seoTitle || "",
        seoDesc: p.seoDesc || "",
        seoKeywords: p.seoKeywords || "",
      });
    }

    if (productMap.size === 0) {
      const localProducts = readLocalProducts().filter(
        (p: any) => p && !p.isDeleted && p.active !== false && !p.isRawMaterial
      );
      for (const lp of localProducts) {
        const attrs = parseAttrs(lp.attributes);
        productMap.set(String(lp.id), {
          id: String(lp.id),
          name: lp.name,
          sku: lp.sku,
          slug: (lp as any).slug || attrs.slug || lp.id,
          desc: lp.desc || (lp as any).description || "",
          seoTitle: lp.seoTitle || "",
          seoDesc: lp.seoDesc || "",
          seoKeywords: lp.seoKeywords || "",
        });
      }
    }

    const products = Array.from(productMap.values());

    // 1. Eksik meta açıklaması olan ürünler
    const missingMeta = products
      .filter((p: any) => !p.seoDesc || String(p.seoDesc).trim().length < 20)
      .map((p: any) => ({
        id: String(p.id),
        name: p.name,
        path: `/urun/${p.slug || p.id}`,
        desc: p.seoDesc || "",
        fixed: false,
      }));

    // 2. Görsel alt/anahtar kelimesi optimize edilmemiş ürünler
    const missingAlt = products
      .filter((p: any) => !p.seoKeywords || String(p.seoKeywords).trim().length < 5)
      .map((p: any) => ({
        id: String(p.id),
        name: p.name,
        location: `Ürün Görseli (${p.sku || p.id})`,
        alt: p.seoKeywords || "",
        fixed: false,
      }));

    // 3. Yinelenen veya eksik SEO başlığı (Title) olan ürünler
    const titleCounts = new Map<string, number>();
    products.forEach((p: any) => {
      const t = String(p.seoTitle || p.name || "").trim().toLowerCase();
      if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
    });

    const duplicateOrMissingTitle = products
      .filter((p: any) => {
        const t = String(p.seoTitle || "").trim();
        if (!t) return true;
        return (titleCounts.get(t.toLowerCase()) || 0) > 1;
      })
      .map((p: any) => ({
        id: String(p.id),
        name: p.name,
        path: `/urun/${p.slug || p.id}`,
        currentTitle: p.seoTitle || p.name,
        newTitle: p.seoTitle || "",
        fixed: false,
      }));

    // 4. Kısa ürün açıklamalarına sahip ürünler (< 25 kelime)
    const lowWordCount = products
      .filter((p: any) => stripHtmlWords(p.desc || "") < 25)
      .map((p: any) => ({
        id: String(p.id),
        name: p.name,
        path: `/urun/${p.slug || p.id}`,
        currentWords: stripHtmlWords(p.desc || ""),
        targetWords: 30,
        textToAdd: "",
        fixed: false,
      }));

    return NextResponse.json({
      totalScanned: products.length,
      counts: {
        meta: missingMeta.length,
        alt: missingAlt.length,
        duplicate: duplicateOrMissingTitle.length,
        wordcount: lowWordCount.length,
      },
      metaPages: missingMeta,
      altImages: missingAlt,
      duplicatePages: duplicateOrMissingTitle,
      lowWords: lowWordCount,
    });
  } catch (err: any) {
    console.error("[SEO AUDIT GET ERROR]:", err);
    return NextResponse.json({ error: err?.message || "SEO taraması yapılamadı." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();
    const { type, id, value } = body || {};

    if (!type || !id || !String(value || "").trim()) {
      return NextResponse.json({ error: "Geçersiz parametreler." }, { status: 400 });
    }

    const cleanVal = String(value).trim();
    const productId = String(id);

    const dbTarget = await withTimeout(
      prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, desc: true },
      }),
      2500,
      null as any
    ).catch(() => null);

    const localProducts = readLocalProducts();
    const localTarget = localProducts.find((p: any) => String(p.id) === productId);

    if (!dbTarget && !localTarget) {
      return NextResponse.json({ error: "Ürün bulunamadı." }, { status: 404 });
    }

    const existingDesc = dbTarget?.desc || localTarget?.desc || "";
    const prismaPatch: any = {};

    if (type === "meta") {
      prismaPatch.seoDesc = cleanVal;
    } else if (type === "alt") {
      prismaPatch.seoKeywords = cleanVal;
    } else if (type === "duplicate") {
      prismaPatch.seoTitle = cleanVal;
    } else if (type === "wordcount") {
      prismaPatch.desc = `${existingDesc} ${cleanVal}`.trim();
    } else {
      return NextResponse.json({ error: "Geçersiz SEO güncelleme türü." }, { status: 400 });
    }

    if (dbTarget) {
      await withTimeout(
        prisma.product.update({
          where: { id: productId },
          data: prismaPatch,
        }),
        3000,
        null as any
      );
    }

    if (localTarget) {
      saveLocalProduct({ ...localTarget, ...prismaPatch }, true);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[SEO AUDIT POST ERROR]:", err);
    return NextResponse.json({ error: err?.message || "Güncelleme başarısız." }, { status: 500 });
  }
}
