import React from "react";
import { permanentRedirect, notFound } from "next/navigation";
import ProductDetailClient from "@/components/product/ProductDetailClient";
import { prisma, withTimeout } from "@/lib/prisma";
import {
  getAllCategoriesServer,
  getPublishedProductsServer,
} from "@/lib/category-server";
import {
  resolveProductCategories,
  slugifyTr,
} from "@/lib/category-utils";
import { getProductFaqList } from "@/lib/product-detail-pillars";

export const dynamic = "force-dynamic";

const BASE_URL = "https://www.pekefe.com";

function stripHtml(str = "") {
  return String(str || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toAbsoluteUrl(url) {
  if (!url || typeof url !== "string") return `${BASE_URL}/pekefe-dut-pekmezi-kavanoz-tr.jpg`;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `${BASE_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

async function findProductBySlugServer(rawSlug) {
  const slug = decodeURIComponent(String(rawSlug || "")).trim();
  if (!slug) return null;
  const products = await getPublishedProductsServer();
  const lower = slug.toLowerCase();

  return (
    products.find((p) => {
      const pSlug = (p.slug || slugifyTr(p.name || "")).toLowerCase();
      return (
        pSlug === lower ||
        String(p.id || "").toLowerCase() === lower ||
        String(p.sku || "").toLowerCase() === lower
      );
    }) || null
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await findProductBySlugServer(slug);

  if (!product) {
    return {
      title: "Ürün Bulunamadı | PEKEFE İspir Yöresel Ürünler",
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = product.slug || slugifyTr(product.name) || product.id;
  const canonicalUrl = `${BASE_URL}/urun/${canonicalSlug}`;
  const title = product.seoTitle || `${product.name} | PEKEFE`;
  const metadataTitle = /pekefe/i.test(title) ? { absolute: title } : title;
  const cleanDesc = stripHtml(product.seoDesc || product.shortDesc || product.desc || "");
  const description =
    cleanDesc.length >= 40
      ? cleanDesc.slice(0, 158)
      : `${product.name} — Erzurum İspir'in doğal ve katkısız geleneksel lezzeti. PEKEFE güvencesiyle taze paketlenerek kapınızda.`;
  const imageUrl = toAbsoluteUrl(product.image);

  return {
    title: metadataTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "PEKEFE İspir Yöresel Ürünler",
      locale: "tr_TR",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 1200,
          alt: product.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function UrunDetayPage({ params }) {
  const resolvedParams = await params;
  const [product, allCategories, approvedFeedbacks, cmsRows] = await Promise.all([
    findProductBySlugServer(resolvedParams?.slug),
    getAllCategoriesServer({ activeOnly: true }),
    withTimeout(
      prisma.feedback.findMany({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      1200,
      []
    ).catch(() => []),
    withTimeout(
      prisma.$queryRawUnsafe(`SELECT shippingThreshold, shippingFee FROM CMSData WHERE id = 'singleton' LIMIT 1`),
      1200,
      null
    ).catch(() => null),
  ]);
  const cmsShipRow = Array.isArray(cmsRows) && cmsRows.length > 0 ? cmsRows[0] : null;
  const shippingThreshold = Number(cmsShipRow?.shippingThreshold ?? 5000);
  const shippingFee = Number(cmsShipRow?.shippingFee ?? 150);

  if (!product) {
    notFound();
  }

  const requestedSlug = decodeURIComponent(String(resolvedParams?.slug || "")).trim();
  const canonicalSlugCheck = product.slug || slugifyTr(product.name) || product.id;
  if (requestedSlug && canonicalSlugCheck && requestedSlug.toLowerCase() !== canonicalSlugCheck.toLowerCase()) {
    permanentRedirect(`/urun/${canonicalSlugCheck}`);
  }

  let productJsonLd = null;
  let breadcrumbJsonLd = null;
  let faqJsonLd = null;
  let videoJsonLd = null;
  let initialReviews = [];

  if (product) {
    const canonicalSlug = product.slug || slugifyTr(product.name) || product.id;
    const canonicalUrl = `${BASE_URL}/urun/${canonicalSlug}`;
    const mainImage = toAbsoluteUrl(product.image);
    const galleryImages = Array.isArray(product.images)
      ? product.images
          .filter((u) => typeof u === "string" && u.trim())
          .map(toAbsoluteUrl)
      : [];
    const allImages = Array.from(new Set([mainImage, ...galleryImages]));
    const cleanDesc = stripHtml(product.shortDesc || product.desc || product.name).slice(0, 500);
    const price = Number(product.price || 0);
    const stock = Number(product.stock ?? product.stock_quantity ?? 0);

    // Match product-specific approved reviews (fallback to general approved store reviews if none)
    const tagRe = /^\[product:([a-z0-9-]+)\]\s*/i;
    const parsedReviews = (Array.isArray(approvedFeedbacks) ? approvedFeedbacks : []).map((f) => {
      const rawMsg = String(f.message || "");
      const m = rawMsg.match(tagRe);
      return {
        author: f.name || "PEKEFE Müşterisi",
        rating: Math.min(5, Math.max(1, Number(f.rating || 5))),
        body: m ? rawMsg.replace(tagRe, "").trim() : rawMsg.trim(),
        productSlug: m ? m[1].toLowerCase() : null,
        datePublished: f.createdAt ? new Date(f.createdAt).toISOString().split("T")[0] : undefined,
      };
    });
    const specificReviews = parsedReviews.filter((r) => r.productSlug === canonicalSlug.toLowerCase());
    const effectiveReviews = specificReviews.length > 0 ? specificReviews : parsedReviews.filter((r) => !r.productSlug);
    initialReviews = specificReviews.map((r, idx) => ({
      id: `ssr-rev-${idx}`,
      author: r.author,
      rating: r.rating,
      date: r.datePublished ? new Date(r.datePublished).toLocaleDateString("tr-TR") : "",
      comment: r.body,
    }));

    const ratingBlock =
      effectiveReviews.length > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: (
                effectiveReviews.reduce((acc, r) => acc + r.rating, 0) / effectiveReviews.length
              ).toFixed(1),
              reviewCount: String(effectiveReviews.length),
              bestRating: "5",
              worstRating: "1",
            },
            review: effectiveReviews.slice(0, 5).map((r) => ({
              "@type": "Review",
              author: { "@type": "Person", name: r.author },
              ...(r.datePublished ? { datePublished: r.datePublished } : {}),
              reviewBody: r.body,
              reviewRating: {
                "@type": "Rating",
                ratingValue: String(r.rating),
                bestRating: "5",
                worstRating: "1",
              },
            })),
          }
        : {};

    const now = new Date();
    const defaultValidFrom = `${now.getFullYear()}-01-01T00:00:00+03:00`;
    const rawStart =
      product.isCampaignActive && product.discount_start_date
        ? new Date(product.discount_start_date)
        : product.createdAt
          ? new Date(product.createdAt)
          : null;
    const offerValidFrom =
      rawStart && !Number.isNaN(rawStart.getTime()) && rawStart <= now
        ? rawStart.toISOString()
        : defaultValidFrom;

    const rawEnd =
      product.isCampaignActive && product.discount_end_date
        ? new Date(product.discount_end_date)
        : null;
    const offerValidUntil =
      rawEnd && !Number.isNaN(rawEnd.getTime()) && rawEnd > now
        ? rawEnd.toISOString()
        : `${now.getFullYear() + 1}-12-31T23:59:59+03:00`;

    productJsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: allImages,
      description: cleanDesc,
      sku: product.sku || product.id,
      mpn: product.sku || product.id,
      brand: {
        "@type": "Brand",
        name: "PEKEFE",
      },
      ...ratingBlock,
      offers: {
        "@type": "Offer",
        url: canonicalUrl,
        priceCurrency: "TRY",
        price: price.toFixed(2),
        validFrom: offerValidFrom,
        priceValidUntil: offerValidUntil,
        availability:
          stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: {
          "@type": "Organization",
          name: "PEKEFE İspir Yöresel Ürünler",
        },
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: {
            "@type": "MonetaryAmount",
            value: price >= shippingThreshold ? "0.00" : shippingFee.toFixed(2),
            currency: "TRY",
          },
          shippingDestination: {
            "@type": "DefinedRegion",
            addressCountry: "TR",
          },
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: {
              "@type": "QuantitativeValue",
              minValue: 0,
              maxValue: 1,
              unitCode: "DAY",
            },
            transitTime: {
              "@type": "QuantitativeValue",
              minValue: 1,
              maxValue: 3,
              unitCode: "DAY",
            },
          },
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "TR",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: 14,
          returnMethod: "https://schema.org/ReturnByMail",
          returnFees: "https://schema.org/FreeReturn",
        },
      },
    };

    const resolvedCats = resolveProductCategories(product, allCategories);
    const crumbItems = [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
    ];
    if (resolvedCats.main) {
      crumbItems.push({
        "@type": "ListItem",
        position: crumbItems.length + 1,
        name: resolvedCats.main.name,
        item: `${BASE_URL}/${resolvedCats.main.slug}`,
      });
    }
    if (resolvedCats.main && resolvedCats.sub) {
      crumbItems.push({
        "@type": "ListItem",
        position: crumbItems.length + 1,
        name: resolvedCats.sub.name,
        item: `${BASE_URL}/${resolvedCats.main.slug}/${resolvedCats.sub.slug}`,
      });
    }
    crumbItems.push({
      "@type": "ListItem",
      position: crumbItems.length + 1,
      name: product.name,
      item: canonicalUrl,
    });

    breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbItems,
    };

    const faqItems = getProductFaqList(product);
    if (faqItems.length > 0) {
      faqJsonLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      };
    }

    const rawVideo = product.videoUrl || product.attributes?.videoUrl;
    if (typeof rawVideo === "string" && rawVideo.trim() && !/youtube\.com|youtu\.be|vimeo/i.test(rawVideo)) {
      videoJsonLd = {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `${product.name} — İspir Üretim & Doku Tanıtımı`,
        description: cleanDesc || product.name,
        thumbnailUrl: [mainImage],
        contentUrl: toAbsoluteUrl(rawVideo),
        uploadDate: offerValidFrom,
      };
    }
  }

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {videoJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(videoJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <ProductDetailClient
        params={params}
        initialProduct={product}
        initialReviews={initialReviews}
        shippingThreshold={shippingThreshold}
        shippingFee={shippingFee}
      />
    </>
  );
}
