"use client";

import React from "react";
import { BookOpen, FileText, Loader2, SlidersHorizontal, Sparkles } from "lucide-react";

interface StoryAndAnalysisTabProps {
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  lastAiModel: string | null;
  generatingField: string | null;
  isGeneratingAi: boolean;
  handleGenerateAiSeo: (targetField?: string) => void;
}

export function StoryAndAnalysisTab({
  form,
  setForm,
  lastAiModel,
  generatingField,
  isGeneratingAi,
  handleGenerateAiSeo,
}: StoryAndAnalysisTabProps) {
  return (
                <div className="space-y-6 animate-in fade-in duration-200">
                  
                  {/* ÜST BİLGİ BANNERI */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center border border-amber-200 text-amber-600 shrink-0">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900">Ürün Detay Kartı İçerik &amp; Analiz Yönetimi</h3>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          Müşteri ürün detay sayfasında yer alan "MAHSUL HİKAYESİ &amp; DETAYLAR" ve "ANALİZ &amp; BESİN DEĞERLERİ" başlıkları altındaki tüm metin ve değerleri buradan güncelleyebilirsiniz.
                        </p>
                        {lastAiModel && (
                          <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${lastAiModel.startsWith("Google") ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                            Son üretim: {lastAiModel}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGenerateAiSeo("story_analysis")}
                        disabled={generatingField === "story_analysis" || isGeneratingAi}
                        className="px-4 py-2 bg-gradient-to-r from-[#6b1d2f] to-[#8c253d] hover:opacity-95 disabled:opacity-50 text-white rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                      >
                        {generatingField === "story_analysis" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        )}
                        {generatingField === "story_analysis" ? "Gemini Analiz Ediyor..." : "Gemini AI ile Tümünü Otomatik Doldur"}
                      </button>
                    </div>
                  </div>

                  {/* 1. MAHSUL HİKAYESİ & DETAYLAR (ASIRLIK ZANAATKARLIK SEKMESİ) */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
                    <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-orange-500" />
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          1. MAHSUL HİKAYESİ &amp; DETAYLAR (ASIRLIK ZANAATKARLIK SEKMESİ)
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGenerateAiSeo("story")}
                        disabled={generatingField === "story" || generatingField === "story_analysis"}
                        className="text-[10px] text-purple-700 hover:text-purple-800 font-extrabold flex items-center gap-1 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200/70 transition cursor-pointer disabled:opacity-50"
                      >
                        {generatingField === "story" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-purple-500" />}
                        AI ile Hikaye Üret
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Asırlık Zanaatkarlık ve Mahsul Hikayesi Metni
                      </label>
                      <textarea
                        rows={4}
                        value={form.harvestStory || ""}
                        onChange={e => setForm({ ...form, harvestStory: e.target.value })}
                        placeholder="İspir'in 2000 rakımlı yaylalarındaki asırlık dut ağaçlarından toplanıp yüksek ateşte kaynatılmadan, güneşin doğal sıcaklığıyla yoğunlaştırılarak hazırlanan, hiçbir katkı maddesi içermeyen %100 saf geleneksel lezzet..."
                        className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-orange-500 outline-none leading-relaxed transition-all resize-none"
                      />
                      <p className="text-[11px] text-slate-400 font-medium">
                        Bu metin ürün detay sayfasındaki "MAHSUL HİKAYESİ &amp; DETAYLAR" sekmesinde ana açıklama paragrafı olarak gösterilir.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Hasat Rakımı / Yüksekliği</label>
                        <input
                          type="text"
                          value={form.altitude || ""}
                          onChange={e => setForm({ ...form, altitude: e.target.value })}
                          placeholder="2200 Metre"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Hasat Sezonu / Dönemi</label>
                        <input
                          type="text"
                          value={form.harvestSeason || ""}
                          onChange={e => setForm({ ...form, harvestSeason: e.target.value })}
                          placeholder="Temmuz - Ağustos"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Doğal İçindekiler & Katkısız Reçete Metni</label>
                        <input
                          type="text"
                          value={form.ingredients || ""}
                          onChange={e => setForm({ ...form, ingredients: e.target.value })}
                          placeholder="Örn: Doğal Dut Şırası, İspir Cevizi, Doğal Nişasta"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. ANALİZ & BESİN DEĞERLERİ SEKMESİ (100G DEĞERLERİ) */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
                    <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-amber-500" />
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          2. ANALİZ &amp; BESİN DEĞERLERİ SEKMESİ (100G DEĞERLERİ)
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGenerateAiSeo("nutrition")}
                        disabled={generatingField === "nutrition" || generatingField === "story_analysis"}
                        className="text-[10px] text-purple-700 hover:text-purple-800 font-extrabold flex items-center gap-1 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200/70 transition cursor-pointer disabled:opacity-50"
                      >
                        {generatingField === "nutrition" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-purple-500" />}
                        AI ile Besin Analizi Üret
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700">Enerji (kcal)</label>
                        <input
                          type="text"
                          value={form.nutrients_energy || ""}
                          onChange={e => setForm({ ...form, nutrients_energy: e.target.value })}
                          placeholder="293 kcal"
                          className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700">Karbonhidrat (g)</label>
                        <input
                          type="text"
                          value={form.nutrients_carb || ""}
                          onChange={e => setForm({ ...form, nutrients_carb: e.target.value })}
                          placeholder="70.2 g"
                          className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700">Protein (g)</label>
                        <input
                          type="text"
                          value={form.nutrients_protein || ""}
                          onChange={e => setForm({ ...form, nutrients_protein: e.target.value })}
                          placeholder="0.8 g"
                          className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700">Kalsiyum (mg)</label>
                        <input
                          type="text"
                          value={form.nutrients_calcium || ""}
                          onChange={e => setForm({ ...form, nutrients_calcium: e.target.value })}
                          placeholder="400 mg"
                          className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-700">Demir (mg)</label>
                        <input
                          type="text"
                          value={form.nutrients_iron || ""}
                          onChange={e => setForm({ ...form, nutrients_iron: e.target.value })}
                          placeholder="10.2 mg"
                          className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">HMF Seviyesi &amp; Laboratuvar Analiz Sonucu</label>
                        <input
                          type="text"
                          value={form.hmfLevel || ""}
                          onChange={e => setForm({ ...form, hmfLevel: e.target.value })}
                          placeholder="< 10 mg/kg (Analiz Raporlu)"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Tüketim &amp; Servis Ritüeli Önerisi</label>
                        <input
                          type="text"
                          value={form.ritual || ""}
                          onChange={e => setForm({ ...form, ritual: e.target.value })}
                          placeholder="Örnek: Oda sıcaklığında (18°C - 22°C), taş değirmen..."
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. TEKNİK SPESİFİKASYON TABLOSU (ÜRÜN DETAYI SAĞ SÜTUN) */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
                    <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <SlidersHorizontal className="w-4 h-4 text-orange-500" />
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                          3. TEKNİK SPESİFİKASYON TABLOSU (ÜRÜN DETAYI SAĞ SÜTUN)
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGenerateAiSeo("specs")}
                        disabled={generatingField === "specs" || generatingField === "story_analysis"}
                        className="text-[10px] text-purple-700 hover:text-purple-800 font-extrabold flex items-center gap-1 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200/70 transition cursor-pointer disabled:opacity-50"
                      >
                        {generatingField === "specs" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-purple-500" />}
                        AI ile Spesifikasyon Üret
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Menşei</label>
                        <input
                          type="text"
                          value={form.specsMaterial || ""}
                          onChange={e => setForm({ ...form, specsMaterial: e.target.value })}
                          placeholder="Örnek: Erzurum / İspir"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Üretim &amp; Yoğunlaştırma Yöntemi</label>
                        <input
                          type="text"
                          value={form.specsBellows || ""}
                          onChange={e => setForm({ ...form, specsBellows: e.target.value })}
                          placeholder="Örnek: Güneşin Doğal Sıcaklığıyla Yoğunlaştırma (Gün Pekmezi / Güneş Kurutması)"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Şeker &amp; Glikoz Oranı</label>
                        <input
                          type="text"
                          value={form.specsWeight || ""}
                          onChange={e => setForm({ ...form, specsWeight: e.target.value })}
                          placeholder="Örnek: 0.0% (Sadece Doğal Meyve Şekeri)"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">Ambalaj &amp; Saklama Özelliği</label>
                        <input
                          type="text"
                          value={form.specsDimensions || ""}
                          onChange={e => setForm({ ...form, specsDimensions: e.target.value })}
                          placeholder="Örnek: Gıdaya Uygun Cam Kavanoz &amp; Vakumlu Kapak"
                          className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                </div>
  );
}
