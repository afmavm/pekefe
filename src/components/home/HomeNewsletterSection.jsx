"use client";

import { useState } from "react";

/**
 * PEKEFE Bülten Kulübü (Newsletter Signup Section).
 */
export function HomeNewsletterSection({ onNotify }) {
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [submittingSub, setSubmittingSub] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || submittingSub) return;

    setSubmittingSub(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) {
        onNotify?.(data.error || "Abonelik oluşturulurken bir hata oluştu.");
        return;
      }

      setIsSubscribed(true);
      onNotify?.("Aboneliğiniz başarıyla alındı! Teşekkür ederiz.");
    } catch (err) {
      console.error("Subscription submit error:", err);
      onNotify?.("Bağlantı hatası oluştu. Lütfen tekrar deneyiniz.");
    } finally {
      setSubmittingSub(false);
    }
  };

  return (
    <section className="bg-gradient-to-br from-[#4a1220] via-[#5c1729] to-[#3b0d19] text-white py-24 relative overflow-hidden reveal-element border-t border-white/10">
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 border border-amber-400/40 rounded-full"></div>
        <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] border border-amber-400/30 rounded-full"></div>
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-amber-500/10 blur-[120px] pointer-events-none rounded-full"></div>

      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto text-center relative z-10">
        {!isSubscribed ? (
          <div className="max-w-2xl mx-auto space-y-8 bg-white/[0.03] border border-white/15 backdrop-blur-md p-8 sm:p-12 rounded-3xl shadow-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-300 font-bold text-xs uppercase tracking-[0.25em]">
              <span className="material-symbols-outlined text-sm text-amber-400" aria-hidden="true">mail</span>
              PEKEFE BÜLTEN KULÜBÜ
            </div>

            <h2 className="font-display-lg text-white text-3xl md:text-4xl font-bold leading-tight">
              Sınırlı Rekolte ve Özel Tadımlardan <br />
              <span className="italic font-normal font-serif text-amber-300">İlk Siz Haberdar Olun.</span>
            </h2>

            <p className="text-sm text-white/80 max-w-md mx-auto font-light leading-relaxed">
              İspir yaylalarının en özel rekolte ürünleri ve özel kampanya fırsatlarından haberdar olmak için bültenimize katılın.
            </p>

            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2">
              <input
                type="email"
                name="newsletterEmail"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                required
                aria-label="E-posta adresiniz"
                placeholder="E-posta adresinizi giriniz…"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-grow bg-white text-slate-900 placeholder:text-slate-400 border border-white/30 rounded-xl px-5 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white shadow-inner transition-all"
              />
              <button
                type="submit"
                disabled={submittingSub}
                className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold uppercase tracking-wider px-8 py-4 rounded-xl shadow-lg hover:shadow-amber-400/25 transition-all duration-300 active:scale-95 text-sm whitespace-nowrap cursor-pointer"
              >
                {submittingSub ? "Kaydediliyor…" : "Abone Ol"}
              </button>
            </form>

            <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 text-xs text-white/70">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber-400 text-base" aria-hidden="true">verified</span>
                %100 Doğal &amp; Şeker İlavesiz
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber-400 text-base" aria-hidden="true">lock</span>
                Spam Gönderilmez
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber-400 text-base" aria-hidden="true">card_giftcard</span>
                Özel Rekolte Ayrıcalıkları
              </span>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in py-8 space-y-4 max-w-md mx-auto bg-white/[0.04] border border-amber-400/30 backdrop-blur-md p-8 rounded-3xl shadow-2xl">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 mb-2">
              <span className="material-symbols-outlined text-amber-300 text-3xl" aria-hidden="true">mark_email_read</span>
            </div>
            <h3 className="font-display-lg text-white text-2xl font-bold">Aboneliğiniz Tamamlandı</h3>
            <p className="font-body-md text-white/85 leading-relaxed text-sm">
              Kaydınız <strong className="text-amber-300 font-bold">{email}</strong> e-posta adresiyle başarıyla gerçekleştirildi. Özel rekolte duyurularımız gelen kutunuza ulaştırılacaktır.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
