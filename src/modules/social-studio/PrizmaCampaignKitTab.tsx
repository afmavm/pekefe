"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, Megaphone, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { downloadJson, stripHtml } from "./types";

interface PrizmaCampaignKitTabProps {
  products: any[];
  packs: any[];
  onGenerateForProduct: (productId: string) => void;
  generating?: boolean;
}

export default function PrizmaCampaignKitTab({
  products,
  packs,
  onGenerateForProduct,
  generating,
}: PrizmaCampaignKitTabProps) {
  const [selectedId, setSelectedId] = useState<string>(products?.[0]?.id || "");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const featuredProducts = useMemo(() => (products || []).slice(0, 6), [products]);

  const activeProduct = useMemo(() => {
    return (
      (products || []).find((p) => String(p.id) === String(selectedId)) ||
      products?.[0] ||
      null
    );
  }, [products, selectedId]);

  const matchingPack = useMemo(() => {
    if (!activeProduct) return null;
    return (packs || []).find((pk) => String(pk.productId) === String(activeProduct.id)) || null;
  }, [packs, activeProduct]);

  if (!activeProduct) {
    return (
      <div className="prizma-card p-10 text-center text-xs text-[#57423C]">
        Kampanya seti oluşturmak için katalogda yayında ürün bulunamadı.
      </div>
    );
  }

  const productUrl = `https://www.pekefe.com/urun/${activeProduct.slug || activeProduct.id}`;
  const cleanName = String(activeProduct.name || "PEKEFE Ürünü");
  const rawCleanDesc =
    stripHtml(activeProduct.shortDesc || activeProduct.desc || "") ||
    `${cleanName} — Erzurum İspir yaylalarından katkı maddesi ve ilave şeker kullanılmadan sofranıza uzanan geleneksel lezzet.`;
  // Strip any price tokens per Marka Anayasası
  const cleanDesc = rawCleanDesc
    .replace(/₺\s*\d[\d.,]*/g, "")
    .replace(/\b\d[\d.,]*\s*(?:TL|₺)\b/gi, "")
    .trim();

  const isFasulye = /fasulye/i.test(cleanName);
  const isPekmez = /pekmez/i.test(cleanName);
  const isHoris = /horis|peynir\s*helva/i.test(cleanName);
  const isKaymak = /kaymak/i.test(cleanName) && !isHoris;

  const cards = [
    {
      key: "ig",
      channel: "Instagram • Keşfet & Kaydetme Carousel",
      format: "4:5 Dikey",
      toneClass: "text-[#973311]",
      headline:
        matchingPack?.instagram?.post?.hook ||
        (isPekmez
          ? `Açık Kehribar Renginin Sırrı: ${cleanName}`
          : `İspir Yaylalarından Sofranıza: ${cleanName}`),
      body:
        matchingPack?.instagram?.post?.caption ||
        `${cleanDesc.slice(0, 260)}${cleanDesc.length > 260 ? "..." : ""} Doğrudan Erzurum İspir üreticisinden pekefe.com'da.`,
      cta: matchingPack?.instagram?.post?.cta || "Şimdi İncele",
    },
    {
      key: "x",
      channel: "X (Twitter) • Algoritma Dostu Açılış (Linksiz)",
      format: "≤ 280 krk",
      toneClass: "text-[#241916]",
      headline: `Emekli Öğretmen İlhan Efe Mirası ile İspir'den Sofranıza`,
      body:
        matchingPack?.extendedPlatforms?.x?.singlePost ||
        `${cleanName}: İspir doğasından katkısız geleneksel zanaat ve şeffaf üretim süreci. İlk tepkide yerli sofra hikâyesi.`.slice(
          0,
          280
        ),
      cta: "Thread'e Git",
    },
    {
      key: "fb",
      channel: "Facebook • Topluluk & Sofra Kültür Gönderisi",
      format: "1200×630 Yatay",
      toneClass: "text-[#005C7A]",
      headline: `Hafta İçi 15:00'e Kadar Aynı Gün Korumalı Kargo`,
      body:
        matchingPack?.facebook?.postText ||
        `${cleanName} doğrudan Erzurum İspir'den sofranıza ulaşıyor. Doğal üretim ilkeleriyle koruyucusuz hazırlanıp vakumlu veya cam kavanoz ambalajla kapınızda: ${productUrl}`,
      cta: "Ürünü İncele",
    },
    {
      key: "yt",
      channel: "YouTube Shorts • Arama Niyeti & Keşif",
      format: "9:16 Dikey",
      toneClass: "text-[#973311]",
      headline:
        matchingPack?.youtube?.shortsTitle || `Hasattan Sofraya: ${cleanName.slice(0, 58)}`,
      body:
        matchingPack?.youtube?.script0_30s ||
        `${cleanName} üretim hikâyesi ve servis önerileri. Açıklamadaki bağlantıdan hemen inceleyin: ${productUrl}`,
      cta: "Koleksiyonu Gör",
    },
  ];

  const handleCopy = (key: string, text: string, title: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${title} kopyalandı!`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleDownloadKit = () => {
    downloadJson(`pekefe-kampanya-seti-${activeProduct.slug || activeProduct.id}.json`, {
      exportedAt: new Date().toISOString(),
      product: {
        id: activeProduct.id,
        name: cleanName,
        url: productUrl,
        category: activeProduct.category,
      },
      markaAnayasasiCompliant: true,
      campaignCards: cards,
    });
    toast.success("Kampanya seti JSON dosyası indirildi!");
  };

  return (
    <div className="space-y-6">
      {/* Header + Product Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#973311]">
            <Megaphone className="w-4 h-4" />
            PEKEFE Ürün Kampanya Seti
          </div>
          <h1 className="text-3xl sm:text-[36px] font-bold text-[#241916] leading-tight">
            Ürüne özel çok kanallı kampanya paketi
          </h1>
          <p className="text-xs sm:text-sm text-[#57423C]">
            Canlı pekefe.com katalog verilerini Marka Anayasası kurallarına (sıfır fiyat/indirim
            dili, doğrulanmış İspir kökeni) tam uyumlu 4 kanallı kampanya kartlarına dönüştürün.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onGenerateForProduct(activeProduct.id)}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#DEC0B8] text-[#241916] hover:bg-[#FFF1ED] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#973311]" />
            {matchingPack ? "Bu Ürün İçin AI Yenile" : "Bu Ürün İçin AI Paket Üret"}
          </button>
          <button
            type="button"
            onClick={handleDownloadKit}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Kampanya Setini İndir
          </button>
        </div>
      </div>

      {/* Product Selector Pills + Full Catalog Select */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50 max-w-full overflow-x-auto">
          {featuredProducts.map((p) => {
            const active = String(p.id) === String(activeProduct.id);
            const shortLabel = String(p.name || "")
              .replace(/^PEKEFE\s*/i, "")
              .split("–")[0]
              .trim()
              .slice(0, 26);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        <select
          value={activeProduct.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3.5 py-2 rounded-full bg-white border border-[#DEC0B8] text-xs font-semibold text-[#241916] focus:outline-none focus:border-[#973311] max-w-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Featured Product Brief Card (Uncropped Studio Frame, Zero Price) */}
      <article className="prizma-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-4 rounded-xl overflow-hidden bg-[#FFF1ED] border border-[#DEC0B8]/40 flex items-center justify-center p-2">
          <img
            src={activeProduct.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
            alt={cleanName}
            className="max-h-60 w-auto object-contain rounded-lg"
          />
        </div>
        <div className="lg:col-span-8 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <a
                href={productUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[#973311] hover:underline inline-flex items-center gap-1 font-mono break-all"
              >
                {productUrl}
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <h2 className="text-lg sm:text-xl font-bold text-[#241916] mt-0.5">{cleanName}</h2>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-[#FFF1ED] font-semibold text-xs text-[#973311]">
              {activeProduct.category || "İspir Yöresel Ürünler"}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#57423C] leading-relaxed">{cleanDesc}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!isFasulye && (
              <span className="px-3 py-1 rounded-full bg-[#166534]/10 text-[#166534] text-[11px] font-semibold">
                %0 İlave Şeker
              </span>
            )}
            {isPekmez && (
              <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-[#973311] text-[11px] font-semibold">
                Güneşte Yoğunlaştırma (Gün Pekmezi)
              </span>
            )}
            {isFasulye && (
              <span className="px-3 py-1 rounded-full bg-[#973311]/10 text-[#973311] text-[11px] font-semibold">
                Coğrafi İşaretli İspir Şeker Fasulyesi
              </span>
            )}
            {isHoris && (
              <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-[#241916] text-[11px] font-semibold">
                İspir Peynir Helvası (Kuru Kaymak değildir)
              </span>
            )}
            {isKaymak && (
              <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-[#241916] text-[11px] font-semibold">
                Geleneksel İspir Kuru Kaymağı (Horis değildir)
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-[#241916] text-[11px] font-semibold">
              Erzurum İspir Üretimi
            </span>
            <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-[#241916] text-[11px] font-semibold">
              15:00&apos;e Kadar Aynı Gün Kargo
            </span>
          </div>
        </div>
      </article>

      {/* 4-Channel Ready Ad & Campaign Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {cards.map((c) => (
          <article key={c.key} className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <header className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${c.toneClass}`}>{c.channel}</span>
                <span className="font-mono text-[11px] text-[#57423C]">{c.format}</span>
              </header>
              <h3 className="text-base font-bold text-[#241916] leading-snug">{c.headline}</h3>
              <p className="text-xs sm:text-[13px] text-[#57423C] leading-relaxed whitespace-pre-line">
                {c.body}
              </p>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#241916]">CTA: {c.cta}</span>
              <button
                type="button"
                onClick={() => handleCopy(c.key, `${c.headline}\n\n${c.body}`, c.channel)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedKey === c.key ? (
                  <Check className="w-3.5 h-3.5 text-[#166534]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === c.key ? "Kopyalandı" : "Kopyala"}
              </button>
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
