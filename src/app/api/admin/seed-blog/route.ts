import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import { getPublishedProductsServer } from "@/lib/category-server";
import { buildPremiumBlogPosts } from "@/lib/pekefe-premium-blogs";

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  try {
    const liveProductsRaw = await getPublishedProductsServer().catch(() => []);
    const liveProducts = (liveProductsRaw || []).map((p: any) => ({
      id: String(p.id || ""),
      name: String(p.name || ""),
      slug: String(p.slug || ""),
      category: String(p.category || ""),
    }));

    const posts = buildPremiumBlogPosts(liveProducts);
    const results = [];
    for (const post of posts) {
      const created = await prisma.blogPost.upsert({
        where: { slug: post.slug },
        update: {
          title: post.title,
          category: post.category,
          image: post.image,
          metaDesc: post.metaDesc,
          content: post.content,
          isActive: true,
        },
        create: {
          id: post.id,
          title: post.title,
          slug: post.slug,
          category: post.category,
          image: post.image,
          metaDesc: post.metaDesc,
          content: post.content,
          isActive: true,
        },
      });
      results.push(created);
    }
    return NextResponse.json({
      success: true,
      message: `${results.length} adet premium PEKEFE blog yazısı başarıyla güncellendi.`,
      posts: results,
    });
  } catch (error) {
    console.error("Blog seed error:", error);
    return NextResponse.json({ error: "Veritabanına yazılırken hata oluştu." }, { status: 500 });
  }
}
