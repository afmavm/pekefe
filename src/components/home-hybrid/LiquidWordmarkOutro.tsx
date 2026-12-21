"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";

interface LiquidWordmarkOutroProps {
  onNotify?: (msg: string) => void;
}

export function LiquidWordmarkOutro({ onNotify }: LiquidWordmarkOutroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"],
  });

  // Shizuku-style smooth liquid fill rising inside the massive PEKEFE wordmark
  const clipInsetTop = useTransform(scrollYProgress, [0.15, 0.85], ["88%", "8%"]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || "Abonelik kaydedilirken bir hata oluştu.");
        return;
      }
      setIsSubscribed(true);
      onNotify?.("Yeni hasat bültenine kaydınız tamamlandı.");
    } catch {
      onNotify?.("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={containerRef}
      aria-label="PEKEFE Hasat Kaydı ve Kapanış"
      className="bg-[#1C1B19] text-[#F4EFE2] pt-20 pb-10 px-6 md:px-12 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        {/* Top 3-Column Architectural Info Row (SHIZUKU Footer Anatomy) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-[#F4EFE2]/12">
          <div className="md:col-span-4 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#C58B32] flex items-center gap-1.5">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              Üretim Yeri · 2014&apos;ten Beri
            </span>
            <p className="font-display text-xl text-white">Çamlıca Mah., İspir</p>
            <p className="text-sm text-[#F4EFE2]/75">Erzurum · 2000m – 2200m Yayla Hasadı</p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#F4EFE2]/65 block">
              Doğrulama &amp; Kayıt
            </span>
            <div className="flex items-center justify-between py-1.5 border-b border-[#F4EFE2]/10">
              <span className="text-[#F4EFE2]/75">İşletme Kayıt No</span>
              <span className="font-mono text-[#F4EFE2]">TR-25-K-006126</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#F4EFE2]/10">
              <span className="text-[#F4EFE2]/75">Menşei Doğrulama</span>
              <Link href="/mensei-dogrulama" className="text-[#C58B32] hover:underline font-medium inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Kavanoz Sorgula
              </Link>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#F4EFE2]/65 block">
              Yeni Hasat Listesi
            </span>
            <p className="text-sm text-[#F4EFE2]/80">
              Yeni sezon hasat ve özel seçkiler hazır olduğunda tek e-posta ile haberdar olun.
            </p>
            {isSubscribed ? (
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#C58B32] py-2">
                <CheckCircle2 className="w-4 h-4" />
                Kaydınız alındı. Teşekkür ederiz.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex items-center border-b border-[#F4EFE2]/30 pb-1.5 focus-within:border-[#C58B32] transition-colors">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  aria-label="Hasat bülteni için e-posta adresiniz"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-[#F4EFE2]/45 focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Bültene katıl"
                  className="w-8 h-8 rounded-full bg-[#C58B32] hover:bg-[#d89c3f] text-[#1C1B19] flex items-center justify-center transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Giant SHIZUKU-Style Amber Liquid Fill PEKEFE Wordmark */}
        <div className="relative pt-10 pb-4 flex flex-col items-center select-none">
          <div className="relative w-full text-center">
            {/* Base Outline / Unfilled Dim Wordmark */}
            <div
              aria-hidden="true"
              className="font-sans font-black uppercase tracking-[-0.05em] leading-[0.84] text-[#F4EFE2]/15"
              style={{ fontSize: "clamp(4.4rem, 19vw, 17rem)" }}
            >
              PEKEFE
            </div>

            {/* Amber Liquid Fill Masked Layer Rising on Scroll */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 font-sans font-black uppercase tracking-[-0.05em] leading-[0.84] pointer-events-none"
              style={{
                fontSize: "clamp(4.4rem, 19vw, 17rem)",
                color: "#C58B32",
                clipPath: useTransform(clipInsetTop, (topVal) => `inset(${topVal} 0 0 0)`),
              }}
            >
              PEKEFE
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
