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
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant/15 pb-6">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
          <span className="material-symbols-outlined text-2xl">{icon}</span>
        </div>
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-secondary block">{label}</span>
          <h3 className="font-display-lg text-primary text-2xl md:text-3xl font-bold tracking-tight">{subtitle}</h3>
        </div>
      </div>
      <div className="flex items-center gap-2 bg-secondary/5 text-secondary px-3.5 py-1.5 rounded-full border border-secondary-container text-xs font-bold font-mono">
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
          <div className="bg-surface dark:bg-on-surface border-2 border-primary/20 rounded-3xl p-6 md:p-10 shadow-2xl space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="description"
              label="PEKEFE ÖZEL REÇETE VE AÇIKLAMA"
              subtitle={`${product?.name} Hakkında Detaylı Açıklama`}
              badge={<><span className="material-symbols-outlined text-base text-secondary">{detailProfile.descBadge.icon}</span><span>{detailProfile.descBadge.label}</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Rich Description */}
              <div className="lg:col-span-8 space-y-8">
                {fullDescriptionText && /\<[a-z][\s\S]*>/i.test(fullDescriptionText) ? (
                  <div
                    className="pekefe-rich-content w-full text-slate-800 dark:text-slate-100 font-sans leading-relaxed text-base md:text-[16.5px]"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(fullDescriptionText) }}
                  />
                ) : (
                  <div className="text-slate-700 dark:text-slate-200 font-sans leading-relaxed text-base md:text-[16.5px] whitespace-pre-line space-y-4">
                    {fullDescriptionText}
                  </div>
                )}

                {/* Pillar Badges (Ürüne ve kategoriye göre dinamik) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-outline-variant/15">
                  {detailProfile.pillars.map(({ icon, title, desc, color }) => (
                    <div key={title} className="p-5 bg-surface-container-low border border-outline-variant/15 rounded-2xl flex items-start gap-3 shadow-xs hover:border-primary/30 transition-colors">
                      <span className={`material-symbols-outlined ${color || "text-primary"} text-2xl shrink-0`}>{icon}</span>
                      <div>
                        <h4 className="text-xs font-extrabold text-primary uppercase tracking-wider">{title}</h4>
                        <p className="text-xs text-on-surface-variant font-medium mt-0.5 leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Attribute Summary */}
              <div className="lg:col-span-4 space-y-6 bg-surface-container-low/80 p-7 rounded-3xl border border-outline-variant/25 shadow-sm">
                <div className="flex items-center gap-3 border-b border-outline-variant/15 pb-4">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">info</span>
                  </div>
                  <div>
                    <h4 className="font-display-lg text-primary text-base font-bold">Ürün Özet Nitelikleri</h4>
                    <p className="text-xs text-on-surface-variant font-medium">Öne çıkan temel teknik bilgiler</p>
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
                    <div key={key} className="flex justify-between items-start gap-3 border-b border-outline-variant/10 pb-2.5">
                      <span className="text-xs text-on-surface-variant font-bold shrink-0">{key}</span>
                      <span className="text-xs text-primary font-black font-mono text-right break-words">{val}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2.5">
                    <span className="text-xs text-on-surface-variant font-bold">Stok Durumu</span>
                    <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-mono">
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
          <div className="bg-surface dark:bg-on-surface border-2 border-primary/20 rounded-3xl p-6 md:p-10 shadow-2xl space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="auto_stories"
              label="PEKEFE ZANAATKARLIK VE YAVAŞ ÜRETİM"
              subtitle="Asırlık Zanaatkarlık ve Yavaş Üretim"
              badge={<><span className={`material-symbols-outlined text-base ${detailProfile.storyBadge.colorClass}`}>{detailProfile.storyBadge.icon}</span><span>{detailProfile.storyBadge.label}</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-6">
                {typeof harvestStoryText === "string" && /\<[a-z][\s\S]*>/i.test(harvestStoryText) ? (
                  <div
                    className="w-full text-slate-800 dark:text-slate-100 font-sans leading-relaxed text-base md:text-[16.5px] prose max-w-none dark:prose-invert prose-p:text-slate-700 dark:prose-p:text-slate-200 prose-p:leading-relaxed prose-p:mb-4 prose-strong:text-slate-900 dark:prose-strong:text-white prose-strong:font-bold prose-headings:text-primary dark:prose-headings:text-amber-400"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(harvestStoryText) }}
                  />
                ) : (
                  <div className="text-slate-700 dark:text-slate-200 font-sans leading-relaxed text-base md:text-[16.5px] whitespace-pre-line space-y-4">
                    {harvestStoryText}
                  </div>
                )}
                <div className="p-6 bg-surface-container-low/80 border border-outline-variant/20 rounded-3xl space-y-2.5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-lg">eco</span>
                    <span className="text-[11px] text-secondary font-black uppercase tracking-widest block">Doğal İçindekiler &amp; Katkısız Reçete</span>
                  </div>
                  <p className="text-base font-bold text-primary">{ingredientsText}</p>
                  <p className="text-xs text-on-surface-variant font-medium leading-relaxed">Renklendirici, koruyucu, nişasta bazlı glikoz şurubu veya yapay aroma verici içermez.</p>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6 bg-surface-container-low/80 p-7 rounded-3xl border border-outline-variant/25 shadow-sm">
                <div className="flex items-center gap-3 border-b border-outline-variant/15 pb-4">
                  <div className="w-9 h-9 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">tune</span>
                  </div>
                  <div>
                    <h4 className="font-display-lg text-primary text-base font-bold">Teknik Spesifikasyonlar</h4>
                    <p className="text-xs text-on-surface-variant font-medium">Laboratuvar &amp; ambalaj detayları</p>
                  </div>
                </div>
                <div className="space-y-3.5">
                  {specificationsList.map((spec, i) => (
                    <div key={i} className="flex justify-between items-start gap-3 border-b border-outline-variant/10 pb-2.5">
                      <span className="text-xs text-on-surface-variant font-bold shrink-0">{spec.key}</span>
                      <span className="text-xs text-primary font-black font-mono text-right break-words">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: ANALİZ & BESİN DEĞERLERİ ── */}
        {activeTab === "besin" && (
          <div className="bg-surface dark:bg-on-surface border-2 border-primary/20 rounded-3xl p-6 md:p-10 shadow-2xl space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="science"
              label="PEKEFE LABORATUVAR VE BESİN ANALİZİ"
              subtitle="100g Besin Değerleri ve Analiz Raporu"
              badge={<><span className="material-symbols-outlined text-base text-secondary">verified</span><span>Akredite Laboratuvar Raporlu</span></>}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Nutrients Table */}
              <div className="lg:col-span-6 bg-surface-container-low/80 p-4 sm:p-7 rounded-3xl border border-outline-variant/25 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-primary/20">
                      <th className="py-3.5 font-display-lg text-xs uppercase tracking-wider font-black text-primary">Besin Ögesi</th>
                      <th className="py-3.5 font-display-lg text-xs uppercase tracking-wider font-black text-primary text-right">100g Değeri</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-mono text-on-surface-variant divide-y divide-outline-variant/10">
                    {[
                      ["Enerji (Energy)", nutrientsData.energy, "text-primary"],
                      ["Karbonhidrat (Carbohydrate)", nutrientsData.carb, "text-primary"],
                      ["Protein (Protein)", nutrientsData.protein, "text-primary"],
                      ["Kalsiyum (Calcium)", nutrientsData.calcium, "text-primary"],
                      ["Demir (Iron)", nutrientsData.iron, "text-primary"],
                      [detailProfile.analysisRowLabel, hmfLevelText, "text-secondary font-black"],
                    ].map(([label, value, cls]) => (
                      <tr key={label} className="hover:bg-primary/5 transition-colors">
                        <td className="py-3.5 font-bold text-slate-700 dark:text-slate-200">{label}</td>
                        <td className={`py-3.5 text-right font-black ${cls}`}>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Usage Guide / Ritual + Disclaimer */}
              <div className="lg:col-span-6 space-y-6">
                <div className="p-7 bg-surface-container-low/80 border border-outline-variant/25 rounded-3xl shadow-sm space-y-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl">menu_book</span>
                    </div>
                    <h4 className="font-display-lg text-primary text-base font-bold">Kullanım, Tüketim &amp; Saklama Rehberi</h4>
                  </div>
                  {guideContent && /\<[a-z][\s\S]*>/i.test(guideContent) ? (
                    <div
                      className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed space-y-2.5 prose dark:prose-invert max-w-none prose-strong:text-primary dark:prose-strong:text-amber-300 prose-strong:font-bold prose-p:my-1.5 font-medium"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(guideContent) }}
                    />
                  ) : (
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium whitespace-pre-line">{guideContent}</p>
                  )}
                </div>

                <div className="flex items-center gap-3.5 bg-amber-500/10 border-2 border-amber-500/30 p-5 rounded-3xl shadow-xs">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-2xl">verified_user</span>
                  </div>
                  <span className="text-xs md:text-sm font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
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
          <div className="bg-surface dark:bg-on-surface border-2 border-primary/20 rounded-3xl p-8 md:p-10 shadow-2xl space-y-8 animate-in fade-in duration-300">
            <TabHeader
              icon="rate_review"
              label="PEKEFE MÜŞTERİ DENEYİMİ VE DEĞERLENDİRMELERİ"
              subtitle={`Doğrulanmış Müşteri Yorumları (${reviewsList.length})`}
              badge={
                hasReviews ? (
                  <><span className="material-symbols-outlined text-base text-secondary">star</span><span>{avgRating} / 5 Ortalama Puan</span></>
                ) : (
                  <><span className="material-symbols-outlined text-base text-secondary">rate_review</span><span>İlk Değerlendirmeyi Yapın</span></>
                )
              }
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Rating Summary */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-surface-container-low/70 p-7 rounded-2xl border border-outline-variant/20 text-center shadow-inner space-y-4">
                  <div className="text-5xl font-display-lg text-primary font-bold">{avgRating}</div>
                  <div className="flex justify-center text-secondary gap-1">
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
                  <div className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                    {hasReviews ? `${reviewsList.length} Doğrulanmış Müşteri` : "Henüz Değerlendirme Yok"}
                  </div>
                  <Button className="w-full py-3.5 cursor-pointer shadow-md" onClick={() => setIsReviewModalOpen(true)}>
                    Yorum Gönder
                  </Button>
                </div>
              </div>

              {/* Review Cards */}
              <div className="lg:col-span-8 space-y-4">
                {!hasReviews ? (
                  <div className="p-8 bg-surface-container-low/50 border border-dashed border-outline-variant/30 rounded-2xl text-center space-y-3">
                    <span className="material-symbols-outlined text-4xl text-secondary/70">chat_bubble_outline</span>
                    <h4 className="font-display-lg text-primary text-base font-bold">
                      Bu ürün için henüz müşteri yorumu eklenmedi
                    </h4>
                    <p className="text-xs sm:text-sm text-on-surface-variant max-w-md mx-auto leading-relaxed">
                      <strong>{product?.name}</strong> deneyiminizi paylaşarak diğer misafirlerimize yol gösterebilirsiniz. Tüm yorumlar gerçek müşteri bildirimlerinden oluşur.
                    </p>
                  </div>
                ) : (
                  reviewsList.map((rev) => (
                    <div key={rev.id} className="p-6 bg-surface-container-low/50 border border-outline-variant/15 rounded-2xl space-y-3 shadow-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex text-secondary gap-0.5 mb-1">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: i < rev.rating ? "'FILL' 1" : "'FILL' 0" }}>star</span>
                            ))}
                          </div>
                          <div className="font-bold text-xs text-primary uppercase tracking-wide flex items-center gap-1.5">
                            <span>{rev.author}</span>
                            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 font-mono font-bold">Doğrulanmış Alıcı</span>
                          </div>
                        </div>
                        <span className="text-on-surface-variant/80 text-[10px] font-mono">{rev.date}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed font-light">{rev.comment}</p>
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
