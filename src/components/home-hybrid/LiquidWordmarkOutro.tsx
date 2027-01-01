"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { MulberryHarvestSprigIcon } from "@/components/ui/PekefeArtisanIcons";

/**
 * Interactive cursor-reactive warm amber metaball curtain (Abyssal Ink / Banq inspired)
 * strictly respecting IntersectionObserver off-screen pause & prefers-reduced-motion.
 */
function LiquidAmberRevealField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;
    const points: Array<{ x: number; y: number; r: number; born: number }> = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      points.push({ x, y, r: 44, born: performance.now() });
      if (points.length > 26) points.shift();
    };

    window.addEventListener("resize", resize);
    const parentEl = canvas.parentElement;
    parentEl?.addEventListener("pointermove", onMove);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible) return;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Clean expired droplets cleanly (> 1.4s FIFO)
      while (points.length > 0 && now - points[0].born > 1400) {
        points.shift();
      }
      if (points.length === 0) return;

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        const age = (now - pt.born) / 1400;
        const alpha = Math.max(0, (1 - age) * 0.24);
        const radius = pt.r * (0.65 + (1 - age) * 0.55);
        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        g.addColorStop(0, `rgba(245, 218, 157, ${alpha})`);
        g.addColorStop(0.55, `rgba(197, 139, 50, ${alpha * 0.65})`);
        g.addColorStop(1, "rgba(197, 139, 50, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      parentEl?.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-10 mix-blend-screen"
    />
  );
}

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

  // Smooth gilded amber reveal rising inside the monumental editorial PEKEFE serif wordmark
  const liquidClipPath = useTransform(
    scrollYProgress,
    [0.12, 0.78],
    ["inset(72% 0 0 0)", "inset(0% 0 0 0)"]
  );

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
      className="relative bg-gradient-to-b from-[#4B0E1D] via-[#340813] to-[#21040B] text-[#FAF6EE] pt-16 md:pt-24 pb-10 px-5 md:px-12 border-t border-[#E5BA6D]/25 overflow-hidden"
    >
      {/* Subtle ambient gilded sheen at top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(65% 42% at 50% 0%, rgba(229,186,109,0.12), transparent 72%)",
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto">
        {/* Top 3-Column Editorial Atelier Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pb-14 border-b border-[#E5BA6D]/18 items-stretch">
          {/* Col 1: Heritage Origin */}
          <div className="lg:col-span-4 rounded-2xl bg-black/20 border border-white/10 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-bold uppercase tracking-[0.2em] text-[#E5BA6D]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Üretim Yeri · 2014&apos;ten Beri
              </span>
              <h2 className="font-display font-bold text-2xl text-white tracking-[-0.015em]">
                Çamlıca Mah., İspir
              </h2>
              <p className="font-sans text-xs sm:text-[13px] text-[#FAF6EE]/78 leading-relaxed">
                Erzurum · Çoruh Vadisi &middot; 2000m–2200m yayla eteklerinden doğrudan cam kavanoza.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
              <Link
                href="/hikayemiz"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 text-[11.5px] font-sans font-semibold text-[#FAF6EE] transition-colors"
              >
                <span>Hikâyemiz</span>
                <ArrowRight className="w-3 h-3 text-[#E5BA6D]" aria-hidden="true" />
              </Link>
              <Link
                href="/tesisimiz"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 text-[11.5px] font-sans font-semibold text-[#FAF6EE] transition-colors"
              >
                <span>Üretim Tesisimiz</span>
              </Link>
            </div>
          </div>

          {/* Col 2: Official Registry & Jar Verification */}
          <div className="lg:col-span-4 rounded-2xl bg-black/26 border border-[#E5BA6D]/22 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-bold uppercase tracking-[0.2em] text-[#E5BA6D]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Doğrulama &amp; Kayıt
              </span>

              <div className="space-y-2.5 text-xs sm:text-[13px] font-sans">
                <div className="flex items-center justify-between py-2 border-b border-white/10">
                  <span className="text-[#FAF6EE]/72">İşletme Kayıt No</span>
                  <span className="font-mono font-semibold text-[#FFFDF8] tracking-wide">
                    TR-25-K-006126
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/10">
                  <span className="text-[#FAF6EE]/72">Standart &amp; Kodeks</span>
                  <span className="font-medium text-[#FAF6EE]">TKDK &middot; Tarım Bakanlığı</span>
                </div>
              </div>
            </div>

            <Link
              href="/mensei-dogrulama"
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-white text-[#6B1D2F] font-sans text-xs font-bold transition-all shadow-sm group"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Menşei Doğrulama · Kavanoz Sorgula</span>
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Col 3: Harvest Club Newsletter */}
          <div className="lg:col-span-4 rounded-2xl bg-[#FAF6EE]/[0.06] border border-white/14 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-bold uppercase tracking-[0.2em] text-[#E5BA6D]">
                <MulberryHarvestSprigIcon className="w-3.5 h-3.5 shrink-0" />
                Yeni Hasat Listesi
              </span>
              <p className="font-sans text-xs sm:text-[13px] text-[#FAF6EE]/82 leading-relaxed">
                Temmuz–Eylül yayla hasadı ve sınırlı seçkiler şişelendiğinde yalnızca tek e-posta ile ilk siz haberdar olun.
              </p>
            </div>

            {isSubscribed ? (
              <div className="rounded-xl bg-[#E5BA6D]/15 border border-[#E5BA6D]/35 px-4 py-3 inline-flex items-center gap-2 text-xs font-sans font-semibold text-[#F4D99B]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Hasat listesine kaydınız tamamlandı. Teşekkür ederiz.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex items-center gap-2 p-1.5 rounded-xl bg-[#180308]/75 border border-white/16 focus-within:border-[#E5BA6D] transition-colors"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta adresiniz"
                  aria-label="Hasat bülteni için e-posta adresiniz"
                  className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs sm:text-sm font-sans text-white placeholder:text-[#FAF6EE]/45 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Hasat listesine katıl"
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5BA6D] hover:bg-[#F0CF8E] text-[#2B0710] font-sans text-xs font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <span>{submitting ? "..." : "Katıl"}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Monumental Editorial Wordmark Finale (Playfair Serif + Metallic Amber Fill + Interactive Liquid Curtain) */}
        <div className="relative pt-10 md:pt-12 pb-2 flex flex-col items-center select-none overflow-hidden rounded-3xl">
          <LiquidAmberRevealField />

          {/* Banq-inspired Harmonic Harvest Bars */}
          <div aria-hidden="true" className="relative z-20 flex items-end justify-center gap-1.5 h-6 mb-4 opacity-70">
            {[0.45, 0.7, 0.95, 0.6, 0.85, 1, 0.75, 0.55, 0.9, 0.65, 0.8, 0.5, 0.72, 0.92, 0.6, 0.48].map((hRatio, idx) => (
              <motion.span
                key={idx}
                className="w-1 rounded-full bg-gradient-to-t from-[#A67121] to-[#F5DA9D] origin-bottom"
                style={{ height: `${Math.round(hRatio * 20)}px` }}
                animate={{ scaleY: [0.65, 1.15, 0.65] }}
                transition={{
                  duration: 2.8,
                  delay: idx * 0.12,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            ))}
          </div>

          <div className="relative z-20 flex items-center gap-4 w-full max-w-xl mb-5">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#E5BA6D]/35 to-[#E5BA6D]/50" />
            <span className="text-[10px] font-sans font-bold uppercase tracking-[0.28em] text-[#E5BA6D]/85 whitespace-nowrap">
              İLHAN EFE ZANAATI &middot; EST. 2014 &middot; İSPİR
            </span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#E5BA6D]/35 to-[#E5BA6D]/50" />
          </div>

          <div className="relative z-20 w-full text-center py-2 sm:py-3">
            {/* Subtle Engraved Ghost Serif Outline */}
            <div
              aria-hidden="true"
              className="font-display font-bold uppercase tracking-[0.06em] leading-[1.08] py-1 text-[#FAF6EE]/[0.09]"
              style={{ fontSize: "clamp(3.3rem, 15.5vw, 13rem)" }}
            >
              PEKEFE
            </div>

            {/* Brushed Amber Gold Liquid Reveal Layer */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 font-display font-bold uppercase tracking-[0.06em] leading-[1.08] py-1 bg-gradient-to-b from-[#F5DA9D] via-[#DFAC53] to-[#A67121] bg-clip-text text-transparent pointer-events-none"
              style={{
                fontSize: "clamp(3.3rem, 15.5vw, 13rem)",
                clipPath: liquidClipPath,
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
