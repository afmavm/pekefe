"use client";

import { Button } from "@/components/ui/Button";
import { getProductDetailProfile } from "@/lib/product-detail-pillars";
import { sanitizeRichHtml } from "@/lib/sanitize-html";

/**
 * ProductTabs
 * Four-tab info panel: Description · Harvest Story · Nutrition Analysis · Customer Reviews.
 *
 * Extracted from urun/[slug]/page.js (lines 792-1205).
 *
 * All state (activeTab, reviewsList, etc.) is lifted to the parent page for minimal coupling.
 */
export function ProductTabs({
  product,
  activeTab,
  setActiveTab,
  // Tab 1
  fullDescriptionText,
  specificationsList,
  // Tab 2
  harvestStoryText,
  ingredientsText,
  // Tab 3
  nutrientsData,
  hmfLevelText,
  ritualText,
  usageGuideText,
  // Tab 4
  reviewsList,
  setIsReviewModalOpen,
}) {
  /** Shared header banner layout used by each tab */
  const TabHeader = ({ icon, label, subtitle, badge }) => (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#B69A76]/25 pb-6">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-[#493326] text-[#F2EBDD] border border-[#C58B32]/35 flex items-center justify-center shadow-md shrink-0">
          <span className="material-symbols-outlined text-2xl text-[#C58B32]">{icon}</span>
        </div>
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C58B32] block">{label}</span>
          <h3 className="font-display text-[#493326] dark:text-[#F2EBDD] text-2xl md:text-3xl font-bold tracking-tight">{subtitle}</h3>
        </div>
      </div>
      <div className="flex items-center gap-2 bg-[#F2EBDD] dark:bg-[#2C1D15] text-[#493326] dark:text-[#E9DECA] px-3.5 py-1.5 rounded-full border border-[#B69A76]/45 text-xs font-bold">
        {badge}
      </div>
    </div>
  );

  const tabClass = (key) =>
    `min-h-[44px] flex items-center justify-center gap-2 px-3 sm:px-4 py-3 sm:py-3.5 rounded-xl text-xs sm:text-[13px] font-bold tracking-normal transition-all cursor-pointer text-center select-none ${
      activeTab === key
        ? "bg-[#493326] text-[#F2EBDD] shadow-md ring-2 ring-[#C58B32]/35"
        : "text-[#493326]/75 dark:text-[#E9DECA]/80 hover:text-[#493326] hover:bg-[#F2EBDD]/70 dark:hover:bg-[#2C1D15]"
    }`;

  const guideContent = usageGuideText || ritualText;
  const detailProfile = getProductDetailProfile(product);

  return (
    <div id="product-tabs" className="border-t border-[#B69A76]/30 pt-10 scroll-mt-24">
      {/* Segmented Tab Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-2 rounded-2xl border border-[#B69A76]/35 bg-[#FDFAF5] dark:bg-[#241B15] shadow-xs mb-8">
        <button onClick={() => setActiveTab("urun_aciklamasi")} className={tabClass("urun_aciklamasi")}>
          <span className="material-symbols-outlined text-lg shrink-0">description</span>
          <span className="whitespace-nowrap">Ürün Açıklaması</span>
        </button>
        <button onClick={() => setActiveTab("aciklama")} className={tabClass("aciklama")}>
          <span className="material-symbols-outlined text-lg shrink-0">auto_stories</span>
          <span className="whitespace-nowrap">Mahsul Hikayesi</span>
        </button>
        <button onClick={() => setActiveTab("besin")} className={tabClass("besin")}>
          <span className="material-symbols-outlined text-lg shrink-0">science</span>
          <span className="whitespace-nowrap">Besin Değerleri &amp; Rehber</span>
        </button>
        <button onClick={() => setActiveTab("yorumlar")} className={tabClass("yorumlar")}>
          <span className="material-symbols-outlined text-lg shrink-0">rate_review</span>
          <span className="whitespace-nowrap">Müşteri Yorumları ({reviewsList.length})</span>
        </button>
      </div>

      <div className="py-4 min-h-[350px]">
        {/* ── TAB 1: ÜRÜN AÇIKLAMASI ── */}
        {activeTab === "urun_aciklamasi" && (
          <div className="bg-[#FDFAF5] dark:bg-[#1E1611] border border-[#B69A76]/35 rounded-3xl p-6 md:p-10 shadow-xs space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="description"
              label="PEKEFE ÖZEL REÇETE VE AÇIKLAMA"
              subtitle={`${product?.name} Hakkında Detaylı Açıklama`}
              badge={<><span className="material-symbols-outlined text-base text-[#C58B32]">{detailProfile.descBadge.icon}</span><span>{detailProfile.descBadge.label}</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Rich Description */}
              <div className="lg:col-span-8 space-y-8">
                {fullDescriptionText && /\<[a-z][\s\S]*>/i.test(fullDescriptionText) ? (
                  <div
                    className="pekefe-rich-content w-full text-[#292A28] dark:text-[#E9DECA] font-sans leading-relaxed text-base md:text-[16.5px] [&_h1]:text-[#493326] [&_h2]:text-[#493326] [&_h3]:text-[#493326] [&_strong]:text-[#493326] dark:[&_h1]:text-[#F2EBDD] dark:[&_h2]:text-[#F2EBDD] dark:[&_h3]:text-[#F2EBDD] dark:[&_strong]:text-[#F2EBDD]"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(fullDescriptionText) }}
                  />
                ) : (
                  <div className="text-[#292A28] dark:text-[#E9DECA] font-sans leading-relaxed text-base md:text-[16.5px] whitespace-pre-line space-y-4">
                    {fullDescriptionText}
                  </div>
                )}

                {/* Pillar Badges (Ürüne ve kategoriye göre dinamik) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#B69A76]/25">
                  {detailProfile.pillars.map(({ icon, title, desc }) => (
                    <div key={title} className="p-5 bg-[#F7F1E5]/85 dark:bg-[#241B15] border border-[#B69A76]/30 rounded-2xl flex items-start gap-3 shadow-xs hover:border-[#C58B32]/50 transition-colors">
                      <span className="material-symbols-outlined text-[#C58B32] text-2xl shrink-0">{icon}</span>
                      <div>
                        <h4 className="text-xs font-extrabold text-[#493326] dark:text-[#F2EBDD] uppercase tracking-wider">{title}</h4>
                        <p className="text-xs text-[#292A28]/75 dark:text-[#E9DECA]/80 font-medium mt-1 leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Attribute Summary */}
              <div className="lg:col-span-4 space-y-6 bg-[#F7F1E5]/85 dark:bg-[#241B15] p-7 rounded-3xl border border-[#B69A76]/35 shadow-xs">
                <div className="flex items-center gap-3 border-b border-[#B69A76]/25 pb-4">
                  <div className="w-9 h-9 rounded-xl bg-[#493326]/10 dark:bg-[#C58B32]/15 text-[#493326] dark:text-[#C58B32] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">info</span>
                  </div>
                  <div>
                    <h4 className="font-display text-[#493326] dark:text-[#F2EBDD] text-base font-bold">Ürün Özet Nitelikleri</h4>
                    <p className="text-xs text-[#493326]/65 dark:text-[#E9DECA]/70 font-medium">Öne çıkan temel teknik bilgiler</p>
                  </div>
                </div>
                <div className="space-y-3.5">
                  {[
                    ["Kategori", product?.categoryDisplay || product?.category || "Geleneksel"],
                    ["Stok Kodu (SKU)", product?.sku || "PRD-PKF-001"],
                    ...(product?.barcode ? [["Barkod", product.barcode]] : []),
                    ["Hasat Yeri / Menşei", product?.attributes?.specsMaterial || product?.specsMaterial || "Erzurum / İspir"],
                    ["Yayla Yüksekliği / Rakım", product?.attributes?.altitude || product?.altitude || "2200 Metre"],
                    ["Hasat Sezonu", product?.attributes?.harvestSeason || product?.harvestSeason || "Temmuz - Ağustos"],
                  ].map(([key, val]) => (
                    <div key={key} className="flex justify-between items-start gap-3 border-b border-[#B69A76]/20 pb-2.5">
                      <span className="text-xs text-[#493326]/70 dark:text-[#E9DECA]/75 font-bold shrink-0">{key}</span>
                      <span className="text-xs text-[#493326] dark:text-[#F2EBDD] font-bold font-mono text-right break-words">{val}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center border-b border-[#B69A76]/20 pb-2.5">
                    <span className="text-xs text-[#493326]/70 dark:text-[#E9DECA]/75 font-bold">Stok Durumu</span>
                    <span className="text-xs text-[#234232] dark:text-emerald-300 font-extrabold bg-[#234232]/10 dark:bg-[#234232]/35 px-3 py-1 rounded-full border border-[#234232]/25 font-mono">
                      {product?.status || "Stokta Var"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: MAHSUL HİKAYESİ ── */}
        {activeTab === "aciklama" && (
          <div className="bg-[#FDFAF5] dark:bg-[#1E1611] border border-[#B69A76]/35 rounded-3xl p-6 md:p-10 shadow-xs space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="auto_stories"
              label="PEKEFE ZANAATKARLIK VE YAVAŞ ÜRETİM"
              subtitle="Asırlık Zanaatkarlık ve Yavaş Üretim"
              badge={<><span className="material-symbols-outlined text-base text-[#C58B32]">{detailProfile.storyBadge.icon}</span><span>{detailProfile.storyBadge.label}</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-6">
                {typeof harvestStoryText === "string" && /\<[a-z][\s\S]*>/i.test(harvestStoryText) ? (
                  <div
                    className="w-full text-[#292A28] dark:text-[#E9DECA] font-sans leading-relaxed text-base md:text-[16.5px] prose max-w-none dark:prose-invert prose-p:text-[#292A28] dark:prose-p:text-[#E9DECA] prose-p:leading-relaxed prose-p:mb-4 prose-strong:text-[#493326] dark:prose-strong:text-[#F2EBDD] prose-strong:font-bold prose-headings:text-[#493326] dark:prose-headings:text-[#C58B32]"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(harvestStoryText) }}
                  />
                ) : (
                  <div className="text-[#292A28] dark:text-[#E9DECA] font-sans leading-relaxed text-base md:text-[16.5px] whitespace-pre-line space-y-4">
                    {harvestStoryText}
                  </div>
                )}
                <div className="p-6 bg-[#F7F1E5]/85 dark:bg-[#241B15] border border-[#B69A76]/30 rounded-3xl space-y-2.5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#C58B32] text-lg">eco</span>
                    <span className="text-[11px] text-[#C58B32] font-black uppercase tracking-widest block">Doğal İçindekiler &amp; Katkısız Reçete</span>
                  </div>
                  <p className="text-base font-bold text-[#493326] dark:text-[#F2EBDD]">{ingredientsText}</p>
                  <p className="text-xs text-[#292A28]/75 dark:text-[#E9DECA]/80 font-medium leading-relaxed">Renklendirici, koruyucu, nişasta bazlı glikoz şurubu veya yapay aroma verici içermez.</p>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6 bg-[#F7F1E5]/85 dark:bg-[#241B15] p-7 rounded-3xl border border-[#B69A76]/35 shadow-xs">
                <div className="flex items-center gap-3 border-b border-[#B69A76]/25 pb-4">
                  <div className="w-9 h-9 rounded-xl bg-[#C58B32]/15 text-[#C58B32] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">tune</span>
                  </div>
                  <div>
                    <h4 className="font-display text-[#493326] dark:text-[#F2EBDD] text-base font-bold">Teknik Spesifikasyonlar</h4>
                    <p className="text-xs text-[#493326]/65 dark:text-[#E9DECA]/70 font-medium">Laboratuvar &amp; ambalaj detayları</p>
                  </div>
                </div>
                <div className="space-y-3.5">
                  {specificationsList.map((spec, i) => (
                    <div key={i} className="flex justify-between items-start gap-3 border-b border-[#B69A76]/20 pb-2.5">
                      <span className="text-xs text-[#493326]/70 dark:text-[#E9DECA]/75 font-bold shrink-0">{spec.key}</span>
                      <span className="text-xs text-[#493326] dark:text-[#F2EBDD] font-bold font-mono text-right break-words">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: ANALİZ & BESİN DEĞERLERİ ── */}
        {activeTab === "besin" && (
          <div className="bg-[#FDFAF5] dark:bg-[#1E1611] border border-[#B69A76]/35 rounded-3xl p-6 md:p-10 shadow-xs space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="science"
              label="PEKEFE LABORATUVAR VE BESİN ANALİZİ"
              subtitle="100g Besin Değerleri ve Analiz Raporu"
              badge={<><span className="material-symbols-outlined text-base text-[#C58B32]">verified</span><span>Akredite Laboratuvar Raporlu</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Nutrients Table */}
              <div className="lg:col-span-6 bg-[#F7F1E5]/85 dark:bg-[#241B15] p-4 sm:p-7 rounded-3xl border border-[#B69A76]/35 shadow-xs overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-[#B69A76]/35">
                      <th className="py-3.5 font-display text-xs uppercase tracking-wider font-black text-[#493326] dark:text-[#F2EBDD]">Besin Ögesi</th>
                      <th className="py-3.5 font-display text-xs uppercase tracking-wider font-black text-[#493326] dark:text-[#F2EBDD] text-right">100g Değeri</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-mono text-[#292A28]/80 dark:text-[#E9DECA]/80 divide-y divide-[#B69A76]/20">
                    {[
                      ["Enerji (Energy)", nutrientsData.energy, "text-[#493326] dark:text-[#F2EBDD]"],
                      ["Karbonhidrat (Carbohydrate)", nutrientsData.carb, "text-[#493326] dark:text-[#F2EBDD]"],
                      ["Protein (Protein)", nutrientsData.protein, "text-[#493326] dark:text-[#F2EBDD]"],
                      ["Kalsiyum (Calcium)", nutrientsData.calcium, "text-[#493326] dark:text-[#F2EBDD]"],
                      ["Demir (Iron)", nutrientsData.iron, "text-[#493326] dark:text-[#F2EBDD]"],
                      [detailProfile.analysisRowLabel, hmfLevelText, "text-[#C58B32] font-black"],
                    ].map(([label, value, cls]) => (
                      <tr key={label} className="hover:bg-[#493326]/5 dark:hover:bg-[#F2EBDD]/5 transition-colors">
                        <td className="py-3.5 font-bold text-[#292A28] dark:text-[#E9DECA]">{label}</td>
                        <td className={`py-3.5 text-right font-black ${cls}`}>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Usage Guide / Ritual + Disclaimer */}
              <div className="lg:col-span-6 space-y-6">
                <div className="p-7 bg-[#F7F1E5]/85 dark:bg-[#241B15] border border-[#B69A76]/35 rounded-3xl shadow-xs space-y-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#C58B32]/15 text-[#C58B32] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl">menu_book</span>
                    </div>
                    <h4 className="font-display text-[#493326] dark:text-[#F2EBDD] text-base font-bold">Kullanım, Tüketim &amp; Saklama Rehberi</h4>
                  </div>
                  {guideContent && /\<[a-z][\s\S]*>/i.test(guideContent) ? (
                    <div
                      className="text-[#292A28] dark:text-[#E9DECA] text-sm leading-relaxed space-y-2.5 prose dark:prose-invert max-w-none prose-strong:text-[#493326] dark:prose-strong:text-[#C58B32] prose-strong:font-bold prose-p:my-1.5 font-medium"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(guideContent) }}
                    />
                  ) : (
                    <p className="text-sm text-[#292A28] dark:text-[#E9DECA] leading-relaxed font-medium whitespace-pre-line">{guideContent}</p>
                  )}
                </div>

                <div className="flex items-center gap-3.5 bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#C58B32]/40 p-5 rounded-3xl shadow-xs">
                  <div className="w-10 h-10 rounded-2xl bg-[#C58B32] text-[#2C1D15] flex items-center justify-center shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-2xl">verified_user</span>
                  </div>
                  <span className="text-xs md:text-sm font-bold text-[#493326] dark:text-[#F2EBDD] leading-relaxed">
                    Yukarıdaki değerler akredite gıda laboratuvarı mevsimsel analiz raporlarına dayanmaktadır.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 4: MÜŞTERİ YORUMLARI ── */}
        {activeTab === "yorumlar" && (() => {
          const hasReviews = reviewsList.length > 0;
          const avgRating = hasReviews
            ? (reviewsList.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviewsList.length).toFixed(1)
            : "—";
          return (
          <div className="bg-[#FDFAF5] dark:bg-[#1E1611] border border-[#B69A76]/35 rounded-3xl p-8 md:p-10 shadow-xs space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="rate_review"
              label="PEKEFE MÜŞTERİ DENEYİMİ VE DEĞERLENDİRMELERİ"
              subtitle={`Doğrulanmış Müşteri Yorumları (${reviewsList.length})`}
              badge={
                hasReviews ? (
                  <><span className="material-symbols-outlined text-base text-[#C58B32]">star</span><span>{avgRating} / 5 Ortalama Puan</span></>
                ) : (
                  <><span className="material-symbols-outlined text-base text-[#C58B32]">rate_review</span><span>İlk Değerlendirmeyi Yapın</span></>
                )
              }
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Rating Summary */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-[#F7F1E5]/85 dark:bg-[#241B15] p-7 rounded-2xl border border-[#B69A76]/30 text-center shadow-xs space-y-4">
                  <div className="text-5xl font-display text-[#493326] dark:text-[#F2EBDD] font-bold">{avgRating}</div>
                  <div className="flex justify-center text-[#C58B32] gap-1">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className="material-symbols-outlined text-lg"
                        style={{ fontVariationSettings: hasReviews ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        star
                      </span>
                    ))}
                  </div>
                  <div className="text-[#493326]/70 dark:text-[#E9DECA]/75 text-xs font-bold uppercase tracking-wider">
                    {hasReviews ? `${reviewsList.length} Doğrulanmış Müşteri` : "Henüz Değerlendirme Yok"}
                  </div>
                  <Button
                    className="w-full py-3.5 cursor-pointer shadow-sm bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] border border-[#C58B32]/40 rounded-xl"
                    onClick={() => setIsReviewModalOpen(true)}
                  >
                    Yorum Gönder
                  </Button>
                </div>
              </div>

              {/* Review Cards */}
              <div className="lg:col-span-8 space-y-4">
                {!hasReviews ? (
                  <div className="p-8 bg-[#F7F1E5]/70 dark:bg-[#241B15] border border-dashed border-[#B69A76]/45 rounded-2xl text-center space-y-3">
                    <span className="material-symbols-outlined text-4xl text-[#C58B32]">chat_bubble_outline</span>
                    <h4 className="font-display text-[#493326] dark:text-[#F2EBDD] text-base font-bold">
                      Bu ürün için henüz müşteri yorumu eklenmedi
                    </h4>
                    <p className="text-xs sm:text-sm text-[#292A28]/75 dark:text-[#E9DECA]/80 max-w-md mx-auto leading-relaxed">
                      <strong>{product?.name}</strong> deneyiminizi paylaşarak diğer misafirlerimize yol gösterebilirsiniz. Tüm yorumlar gerçek müşteri bildirimlerinden oluşur.
                    </p>
                  </div>
                ) : (
                  reviewsList.map((rev) => (
                    <div key={rev.id} className="p-6 bg-[#F7F1E5]/75 dark:bg-[#241B15] border border-[#B69A76]/25 rounded-2xl space-y-3 shadow-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex text-[#C58B32] gap-0.5 mb-1">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: i < rev.rating ? "'FILL' 1" : "'FILL' 0" }}>star</span>
                            ))}
                          </div>
                          <div className="font-bold text-xs text-[#493326] dark:text-[#F2EBDD] uppercase tracking-wide flex items-center gap-1.5">
                            <span>{rev.author}</span>
                            <span className="text-[10px] bg-[#234232]/10 dark:bg-[#234232]/35 text-[#234232] dark:text-emerald-300 px-2 py-0.5 rounded-full border border-[#234232]/25 font-mono font-bold">Doğrulanmış Alıcı</span>
                          </div>
                        </div>
                        <span className="text-[#493326]/60 dark:text-[#E9DECA]/65 text-[10px] font-mono">{rev.date}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#292A28]/85 dark:text-[#E9DECA]/85 leading-relaxed font-normal">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
}
