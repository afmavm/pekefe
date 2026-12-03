"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  Loader2,
  Palette,
  Save,
  ShieldAlert,
  ShieldCheck,
  Type,
} from "lucide-react";
import { toast } from "sonner";

interface SocialBrandBrainTabProps {
  brandBrain: any;
}

export default function SocialBrandBrainTab({ brandBrain }: SocialBrandBrainTabProps) {
  const [truthCards, setTruthCards] = useState<any[]>([]);
  const [truthSummary, setTruthSummary] = useState<any>(null);
  const [loadingTruth, setLoadingTruth] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const loadTruth = async () => {
    setLoadingTruth(true);
    try {
      const res = await fetch("/api/admin/social-media/product-truth", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setTruthCards(json.cards || []);
        setTruthSummary(json.summary || null);
        if (json.cards?.length && !selectedId) {
          setSelectedId(json.cards[0].productId);
          setDraft(json.cards[0]);
        }
      }
    } catch {
      toast.error("Ürün Bilgi Bankası yüklenemedi.");
    } finally {
      setLoadingTruth(false);
    }
  };

  useEffect(() => {
    loadTruth();
  }, []);

  const handleSelectCard = (card: any) => {
    setSelectedId(card.productId);
    setDraft({ ...card });
  };

  const handleSaveCard = async () => {
    if (!draft?.productId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/social-media/product-truth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: draft.productId, patch: draft }),
      });
      const json = await res.json();
      if (res.ok && json.card) {
        toast.success(`${json.card.productName} doğruluk kartı kaydedildi!`);
        setDraft(json.card);
        loadTruth();
      } else {
        toast.error(json.error || "Kaydedilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const paletteSwatches = [
    { name: "Kestane Kahvesi", hex: brandBrain?.palette?.chestnutBrown || "#493326", role: "Ana Başlık / Koyu" },
    { name: "Güneş Kehribarı", hex: brandBrain?.palette?.sunAmber || "#C58B32", role: "Kontrollü Vurgu" },
    { name: "Keten Kremi", hex: brandBrain?.palette?.linenCream || "#F2EBDD", role: "Ana Açık Yüzey" },
    { name: "Koyu Antrasit", hex: brandBrain?.palette?.deepAnthracite || "#292A28", role: "Gövde Metin" },
    { name: "Toprak", hex: brandBrain?.palette?.earthSand || "#B69A76", role: "İkincil Yüzey" },
  ];

  return (
    <div className="space-y-6">
      {/* Marka Kimliği + Renk Paleti + Tipografi */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-[#F2EBDD]/60 border border-[#B69A76]/40 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#493326]">
            <BookOpen className="w-4 h-4 text-[#C58B32]" />
            PEKEFE Brand DNA
          </div>
          <p className="text-base font-black text-[#493326]">
            {brandBrain?.identity?.name || "PEKEFE Geleneksel Ürünler"}
          </p>
          <p className="text-xs text-[#292A28]/80 leading-relaxed">
            {brandBrain?.identity?.origin || "İspir / Erzurum (Çoruh Vadisi)"} · {brandBrain?.identity?.foundedYear || 2014}&apos;ten beri
          </p>
          <div className="pt-2 border-t border-[#B69A76]/30 text-xs space-y-1">
            <p className="font-bold text-[#493326]">&ldquo;{brandBrain?.identity?.primarySlogan}&rdquo;</p>
            <p className="text-[#292A28]/70 italic">{brandBrain?.identity?.alternativeSlogan}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#493326]">
            <Palette className="w-4 h-4 text-[#C58B32]" />
            Visual Brand Book Paleti
          </div>
          <div className="grid grid-cols-5 gap-2">
            {paletteSwatches.map((sw) => (
              <div key={sw.hex} className="text-center space-y-1">
                <div
                  className="h-11 rounded-xl border border-black/10 shadow-inner"
                  style={{ backgroundColor: sw.hex }}
                  title={`${sw.name} (${sw.hex})`}
                />
                <p className="text-[10px] font-bold text-slate-800 truncate">{sw.name.split(" ")[0]}</p>
                <p className="text-[9px] font-mono text-slate-500">{sw.hex}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#493326]">
            <Type className="w-4 h-4 text-[#C58B32]" />
            Tipografi &amp; Guardrails
          </div>
          <div className="text-xs text-slate-700 space-y-1">
            <p><span className="font-bold">Başlık:</span> Playfair Display / Cormorant Garamond</p>
            <p><span className="font-bold">Gövde:</span> Inter / Manrope (TR Karakter Zorunlu)</p>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(brandBrain?.forbiddenRules || []).map((r: any) => (
              <span
                key={r.id}
                className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full"
              >
                <ShieldAlert className="w-3 h-3" />
                {r.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Marka Anayasası Dokümanları (8 Dosya) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black text-[#493326] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C58B32]" />
            Kalıcı Marka Hafızası Dokümanları (docs/brand/)
          </h3>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Canlı Seçici Bilgi Erişimi Aktif
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(brandBrain?.documents || []).map((doc: any) => (
            <div
              key={doc.key}
              className="border border-slate-200 rounded-xl p-3 bg-[#F2EBDD]/25 hover:border-[#C58B32] transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#493326] truncate">{doc.title}</span>
                {doc.exists ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
              </div>
              <p className="text-[10px] font-mono text-slate-500 mt-1 truncate">{doc.relativePath}</p>
              <p className="text-[10px] text-slate-500 mt-1">{doc.charCount?.toLocaleString("tr-TR")} karakter</p>
            </div>
          ))}
        </div>
      </div>

      {/* Product Truth Database (20 Alanlı Ürün Doğruluk Editörü) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-[#493326] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#C58B32]" />
              Product Truth Database — 20 Alanlı Ürün Bilgi Bankası
            </h3>
            <p className="text-xs text-slate-500">
              AI motoru yalnızca burada doğrulanmış bilgileri kullanır; NEEDS_VERIFICATION alanlarını asla uydurmaz.
            </p>
          </div>
          {truthSummary && (
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">Toplam: {truthSummary.total}</span>
              <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg">Doğrulanmış: {truthSummary.verified}</span>
              <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg">Kısmi: {truthSummary.partial}</span>
              <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg">Doğrulama Gerekli: {truthSummary.needsVerification}</span>
            </div>
          )}
        </div>

        {loadingTruth ? (
          <div className="py-10 flex items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Ürün Bilgi Bankası yükleniyor...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Sol Ürün Listesi */}
            <div className="lg:col-span-4 space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {truthCards.map((c) => {
                const active = c.productId === selectedId;
                return (
                  <button
                    key={c.productId}
                    onClick={() => handleSelectCard(c)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      active
                        ? "border-[#493326] bg-[#F2EBDD]/60 shadow-sm"
                        : "border-slate-200 hover:border-[#B69A76]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#292A28] line-clamp-1">{c.productName}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          c.verificationStatus === "VERIFIED"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.verificationStatus === "PARTIAL"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {c.verificationStatus}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Grup: <span className="font-mono">{c.productGroup}</span> · Eksik: {c.needsVerificationFields?.length || 0}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Sağ 20 Alanlı Editör */}
            {draft && (
              <div className="lg:col-span-8 border border-slate-200 rounded-2xl p-4 space-y-3 bg-slate-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-sm font-black text-[#493326]">{draft.productName}</h4>
                    <p className="text-[11px] font-mono text-slate-500">Product ID: {draft.productId}</p>
                  </div>
                  <button
                    onClick={handleSaveCard}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#493326] text-[#F2EBDD] text-xs font-bold hover:bg-[#36241a] transition cursor-pointer disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Doğruluk Kartını Kaydet
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Coğrafi Köken</label>
                    <input
                      value={draft.geographicalOrigin || ""}
                      onChange={(e) => setDraft({ ...draft, geographicalOrigin: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hammadde</label>
                    <input
                      value={draft.rawMaterial || ""}
                      onChange={(e) => setDraft({ ...draft, rawMaterial: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">İçindekiler</label>
                    <textarea
                      rows={2}
                      value={draft.ingredients || ""}
                      onChange={(e) => setDraft({ ...draft, ingredients: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Doğrulanmış Üretim Yöntemi</label>
                    <textarea
                      rows={2}
                      value={draft.productionMethod || ""}
                      onChange={(e) => setDraft({ ...draft, productionMethod: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brix Değeri (Yoksa NEEDS_VERIFICATION)</label>
                    <input
                      value={draft.brixValue || ""}
                      onChange={(e) => setDraft({ ...draft, brixValue: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brix Ölçüm Kaynağı</label>
                    <input
                      value={draft.brixSource || ""}
                      onChange={(e) => setDraft({ ...draft, brixSource: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">HMF Değeri (Yoksa NEEDS_VERIFICATION)</label>
                    <input
                      value={draft.hmfValue || ""}
                      onChange={(e) => setDraft({ ...draft, hmfValue: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">HMF Analiz Kaynağı</label>
                    <input
                      value={draft.hmfSource || ""}
                      onChange={(e) => setDraft({ ...draft, hmfSource: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Besin Değerleri (Etiket Kaynaklı)</label>
                    <input
                      value={draft.nutritionFacts || ""}
                      onChange={(e) => setDraft({ ...draft, nutritionFacts: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Saklama Koşulları</label>
                    <input
                      value={draft.storageConditions || ""}
                      onChange={(e) => setDraft({ ...draft, storageConditions: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Doğrulanmış Marka Hikâyesi</label>
                    <textarea
                      rows={2}
                      value={draft.verifiedBrandStory || ""}
                      onChange={(e) => setDraft({ ...draft, verifiedBrandStory: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
