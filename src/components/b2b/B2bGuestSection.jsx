"use client";

import Link from "next/link";
import { Store, Package, Truck, Wallet, ArrowRight } from "lucide-react";

/**
 * Public / SSR Guest Banner, B2B Benefits, and Dealer Application Form.
 */
export function B2bGuestSection({
  status,
  applyName,
  setApplyName,
  applyEmail,
  setApplyEmail,
  applyPassword,
  setApplyPassword,
  applyCompany,
  setApplyCompany,
  applyTaxId,
  setApplyTaxId,
  applyPhone,
  setApplyPhone,
  applyError,
  applyLoading,
  onSubmit,
}) {
  return (
    <main className="min-h-screen w-full bg-[#fbf9f6] dark:bg-[#0e0f11] py-12 px-4 md:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#6b1d2f] via-[#4a1220] to-[#1a0a10] rounded-3xl p-8 md:p-12 text-white shadow-2xl relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-full px-3.5 py-1 text-amber-300 text-xs font-bold uppercase tracking-widest">
                Pekefe Kurumsal Ailesi
              </span>
              {status === "loading" && (
                <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full px-3 py-1 text-white/80 text-[11px] font-medium">
                  <Store className="w-3.5 h-3.5 animate-pulse motion-reduce:animate-none" />
                  Oturum kontrol ediliyor…
                </span>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-black leading-tight mb-4">
              B2B Kurumsal Bayilik Sistemine Katılın
            </h1>
            <p className="text-white/80 text-sm md:text-base leading-relaxed">
              Şarküteri, restoran, otel ve yöresel market işletmelerinize özel toptan fiyatlar, koli bazlı iskonto oranları ve vadeli cari hesap avantajları ile Pekefe lezzetlerini sunun.
            </p>
          </div>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#6b1d2f]/10 text-[#6b1d2f] flex items-center justify-center shrink-0">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">Toptan Koli Fiyatları</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Restoran ve marketinize özel toptan koli iskontoları</p>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#6b1d2f]/10 text-[#6b1d2f] flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">Öncelikli Kargo</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Soğuk zincir ve korumalı kargo ile hızlı sevkiyat</p>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#6b1d2f]/10 text-[#6b1d2f] flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">Vadeli Cari Ödeme</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Onaylı bayilerimize özel vadeli ödeme ve limit avantajı</p>
            </div>
          </div>
        </div>

        {/* Application Form */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 md:p-10 border border-slate-200/80 dark:border-slate-800 shadow-xl max-w-2xl mx-auto">
          <div className="mb-6 border-b border-slate-100 dark:border-slate-800 pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#6b1d2f] dark:text-rose-400">B2B Bayilik Başvuru Formu</h2>
              <p className="text-xs text-slate-500 mt-1">Formu doldurduktan sonra temsilcilerimiz başvurunuzu değerlendirerek sizinle iletişime geçecektir.</p>
            </div>
            <Link href="/giris?callbackUrl=%2Fb2b" className="text-xs text-[#6b1d2f] font-bold hover:underline flex items-center gap-1 shrink-0">
              <span>Zaten Hesabım Var</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Yetkili Ad Soyad *</label>
              <input
                type="text"
                name="name"
                autoComplete="name"
                required
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                placeholder="Ahmet Yılmaz"
                value={applyName}
                onChange={(e) => setApplyName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">E-posta Adresi *</label>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  required
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                  placeholder="kurumsal@firma.com"
                  value={applyEmail}
                  onChange={(e) => setApplyEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Giriş Şifresi *</label>
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                  placeholder="••••••••"
                  value={applyPassword}
                  onChange={(e) => setApplyPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Firma Adı / Ticari Ünvan *</label>
              <input
                type="text"
                name="organization"
                autoComplete="organization"
                required
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                placeholder="Örn: Güneş Gıda Dağıtım Ltd. Şti."
                value={applyCompany}
                onChange={(e) => setApplyCompany(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Vergi No / T.C. No</label>
                <input
                  type="text"
                  name="taxId"
                  inputMode="numeric"
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                  placeholder="1234567890"
                  value={applyTaxId}
                  onChange={(e) => setApplyTaxId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Kurumsal Telefon *</label>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-[#6b1d2f]"
                  placeholder="05XX XXX XX XX"
                  value={applyPhone}
                  onChange={(e) => setApplyPhone(e.target.value)}
                />
              </div>
            </div>

            {applyError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {applyError}
              </div>
            )}

            <button
              type="submit"
              disabled={applyLoading}
              className="w-full py-4 bg-[#6b1d2f] hover:bg-[#831843] text-white font-bold rounded-2xl shadow-lg shadow-[#6b1d2f]/20 transition-all flex items-center justify-center gap-2 text-base cursor-pointer"
            >
              {applyLoading ? "Başvuru Gönderiliyor…" : "Bayilik Başvurusu Yap"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
