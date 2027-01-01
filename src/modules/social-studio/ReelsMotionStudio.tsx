"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Film, Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface ReelsMotionStudioProps {
  pack: any;
  slideUrls: string[];
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      cur = candidate;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= 3) break;
    }
  }
  if (cur && lines.length < 3) lines.push(cur);
  return lines;
}

export default function ReelsMotionStudio({ pack, slideUrls }: ReelsMotionStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [durationSec, setDurationSec] = useState<8 | 12>(12);
  const [showcaseMode, setShowcaseMode] = useState<"fullscreen" | "desktop-mobile">("fullscreen");
  const [progress, setProgress] = useState(0);
  const loadedImgsRef = useRef<HTMLImageElement[]>([]);

  const scriptBeats = useMemo(() => {
    const hook =
      pack?.instagram?.reels?.hook0_3s ||
      pack?.instagram?.post?.hook ||
      `${pack?.productName || "PEKEFE İspir"} — Gerçek Geleneksel Üretim`;
    const body =
      pack?.instagram?.reels?.body3_15s ||
      pack?.contentIntelligence?.story ||
      "Erzurum İspir yüksek rakımında ilave şeker ve katkı olmadan hazırlanır.";
    const value =
      pack?.contentIntelligence?.proof ||
      "2014'ten beri İspir Çoruh Vadisi ustalığıyla özenle paketlenir.";
    const cta =
      pack?.instagram?.reels?.cta15_25s ||
      pack?.instagram?.post?.cta ||
      "Detaylar pekefe.com'da · Kaydetmeyi unutmayın";
    return [
      { tag: "01 · KANCA", text: hook },
      { tag: "02 · ÜRETİM", text: body },
      { tag: "03 · KANIT", text: value },
      { tag: "04 · DAVET", text: cta },
    ];
  }, [pack]);

  const effectiveUrls = useMemo(() => {
    // Çift yazı çakışmasını önlemek için saf AI sahne görselleri + gerçek ürün fotoğrafını kullan
    const aiCleanUrls = Array.isArray(pack?.aiGeneratedVisuals)
      ? pack.aiGeneratedVisuals.map((v: any) => v?.url).filter(Boolean)
      : [];
    const productImg = pack?.productImage || "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
    const combined = Array.from(new Set([...aiCleanUrls, productImg].filter(Boolean)));
    if (combined.length >= 2) return combined.slice(0, 4);
    if (combined.length === 1) return [combined[0], combined[0]];
    return [productImg];
  }, [pack?.aiGeneratedVisuals, pack?.productImage]);

  useEffect(() => {
    let active = true;
    loadedImgsRef.current = [];
    Promise.all(
      effectiveUrls.map(
        (src) =>
          new Promise<HTMLImageElement | null>((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
          })
      )
    ).then((imgs) => {
      if (!active) return;
      loadedImgsRef.current = imgs.filter((x): x is HTMLImageElement => Boolean(x));
      drawFrame(progress);
    });
    return () => {
      active = false;
    };
  }, [effectiveUrls]);

  const drawFrame = (tNorm: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgs = loadedImgsRef.current;
    const count = Math.max(1, imgs.length);
    const totalSlides = Math.max(count, scriptBeats.length);
    const exactSlide = tNorm * totalSlides;
    const idx = Math.min(totalSlides - 1, Math.floor(exactSlide));
    const localT = exactSlide - idx;
    const img = imgs[idx % imgs.length];
    const beat = scriptBeats[idx % scriptBeats.length];

    if (showcaseMode === "desktop-mobile") {
      ctx.fillStyle = "#F2EBDD";
      ctx.fillRect(0, 0, w, h);

      // Top pills
      ctx.fillStyle = "#493326";
      ctx.beginPath();
      ctx.roundRect(145, 34, 250, 32, 16);
      ctx.fill();
      ctx.fillStyle = "#F2EBDD";
      ctx.font = "800 12px Inter, sans-serif";
      ctx.fillText("● MASAÜSTÜ + MOBİL VİTRİN", 162, 55);

      // Desktop browser frame (top)
      const dxBox = 36;
      const dyBox = 94;
      const dwBox = w - 72;
      const dhBox = 276;
      ctx.fillStyle = "#FDFAF5";
      ctx.strokeStyle = "rgba(182,154,118,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(dxBox, dyBox, dwBox, dhBox, 18);
      ctx.fill();
      ctx.stroke();

      // Browser top dots + URL bar
      ctx.fillStyle = "#C58B32";
      ctx.beginPath();
      ctx.arc(dxBox + 20, dyBox + 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(73,51,38,0.22)";
      ctx.beginPath();
      ctx.arc(dxBox + 34, dyBox + 18, 4.5, 0, Math.PI * 2);
      ctx.arc(dxBox + 48, dyBox + 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F2EBDD";
      ctx.beginPath();
      ctx.roundRect(dxBox + 94, dyBox + 8, 280, 20, 10);
      ctx.fill();
      ctx.fillStyle = "#493326";
      ctx.font = "600 10px JetBrains Mono, monospace";
      ctx.fillText(`pekefe.com/urun/${pack?.productSlug || "ispir"}`, dxBox + 114, dyBox + 21);

      // Desktop live zoomed image
      if (img && img.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(dxBox + 10, dyBox + 36, dwBox - 20, dhBox - 46, 12);
        ctx.clip();
        const zoom = 1.03 + localT * 0.08;
        const ratio = Math.max((dwBox - 20) / img.width, (dhBox - 46) / img.height);
        const iw = img.width * ratio * zoom;
        const ih = img.height * ratio * zoom;
        ctx.drawImage(img, dxBox + 10 + (dwBox - 20 - iw) / 2, dyBox + 36 + (dhBox - 46 - ih) / 2, iw, ih);
        ctx.restore();
      }

      // Flanking micro labels
      ctx.fillStyle = "#C58B32";
      ctx.font = "800 11px Inter, sans-serif";
      ctx.fillText("İSPİR YAYLASI", 32, 548);
      ctx.fillStyle = "#493326";
      ctx.font = "800 20px Georgia, serif";
      ctx.fillText("2200M", 32, 574);
      ctx.fillStyle = "#5B4A3F";
      ctx.font = "600 11px Inter, sans-serif";
      ctx.fillText("%0 İlave Şeker", 32, 594);

      // Center Phone Mockup
      const px = 148;
      const py = 408;
      const pw = 244;
      const ph = 472;
      ctx.fillStyle = "#1F1611";
      ctx.strokeStyle = "#C58B32";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 32);
      ctx.fill();
      ctx.stroke();

      // Dynamic Island
      ctx.fillStyle = "#0C0806";
      ctx.beginPath();
      ctx.roundRect(px + 84, py + 12, 76, 12, 6);
      ctx.fill();

      // Mobile live zoomed image
      if (img && img.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px + 12, py + 34, pw - 24, 240, 16);
        ctx.clip();
        const mZoom = 1.05 + Math.sin(localT * Math.PI) * 0.06;
        const mRatio = Math.max((pw - 24) / img.width, 240 / img.height);
        const miw = img.width * mRatio * mZoom;
        const mih = img.height * mRatio * mZoom;
        ctx.drawImage(img, px + 12 + (pw - 24 - miw) / 2, py + 34 + (240 - mih) / 2, miw, mih);
        ctx.restore();
      }

      // Live Morphing Pass Card inside Phone
      ctx.fillStyle = "#FDFAF5";
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 290, pw - 28, 164, 18);
      ctx.fill();
      ctx.fillStyle = "#C58B32";
      ctx.font = "800 11px JetBrains Mono, monospace";
      ctx.fillText(beat.tag, px + 26, py + 318);
      ctx.fillStyle = "#493326";
      ctx.font = "700 14px 'Plus Jakarta Sans', Inter, sans-serif";
      const passLines = wrapCanvasLines(ctx, beat.text, pw - 52);
      passLines.slice(0, 3).forEach((ln, li) => {
        ctx.fillText(ln, px + 26, py + 344 + li * 20);
      });
      ctx.fillStyle = "#493326";
      ctx.beginPath();
      ctx.roundRect(px + 26, py + 414, pw - 52, 28, 14);
      ctx.fill();
      ctx.fillStyle = "#F2EBDD";
      ctx.font = "700 11px Inter, sans-serif";
      ctx.fillText("İSPİR → SOFRA · pekefe.com", px + 44, py + 432);

      // Right sticker
      ctx.fillStyle = "#493326";
      ctx.font = "800 11px Inter, sans-serif";
      ctx.fillText("DOĞRULANMIŞ", 412, 548);
      ctx.fillStyle = "#C58B32";
      ctx.font = "800 14px JetBrains Mono, monospace";
      ctx.fillText("TR-25-K-006126", 412, 570);

      // Bottom footer progress
      ctx.fillStyle = "rgba(73,51,38,0.18)";
      ctx.beginPath();
      ctx.roundRect(40, h - 34, w - 80, 6, 3);
      ctx.fill();
      ctx.fillStyle = "#C58B32";
      ctx.beginPath();
      ctx.roundRect(40, h - 34, (w - 80) * tNorm, 6, 3);
      ctx.fill();
      return;
    }

    ctx.fillStyle = "#261912";
    ctx.fillRect(0, 0, w, h);

    if (img && img.width > 0) {
      // Smooth Ken Burns zoom + vertical drift
      const scale = 1.02 + localT * 0.08;
      const baseRatio = Math.max(w / img.width, h / img.height);
      const dw = img.width * baseRatio * scale;
      const dh = img.height * baseRatio * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2 - localT * 12;
      ctx.save();
      ctx.globalAlpha = localT < 0.12 ? localT / 0.12 : 1;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    }

    // Top gradient + brand signature
    const topGrad = ctx.createLinearGradient(0, 0, 0, 170);
    topGrad.addColorStop(0, "rgba(26,17,12,0.78)");
    topGrad.addColorStop(1, "rgba(26,17,12,0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, 170);

    // Story / Reels progress bars at top
    const barGap = 8;
    const padX = 28;
    const barW = (w - padX * 2 - barGap * (totalSlides - 1)) / totalSlides;
    for (let i = 0; i < totalSlides; i++) {
      const bx = padX + i * (barW + barGap);
      ctx.fillStyle = "rgba(242,235,221,0.3)";
      ctx.beginPath();
      ctx.roundRect(bx, 22, barW, 5, 3);
      ctx.fill();

      const fillPct = i < idx ? 1 : i === idx ? localT : 0;
      if (fillPct > 0) {
        ctx.fillStyle = "#C58B32";
        ctx.beginPath();
        ctx.roundRect(bx, 22, barW * fillPct, 5, 3);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#F2EBDD";
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText("PEKEFE · İSPİR 2014", padX, 64);

    // Bottom editorial caption card
    const botGrad = ctx.createLinearGradient(0, h - 380, 0, h);
    botGrad.addColorStop(0, "rgba(26,17,12,0)");
    botGrad.addColorStop(0.45, "rgba(26,17,12,0.82)");
    botGrad.addColorStop(1, "rgba(26,17,12,0.94)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h - 380, w, 380);

    ctx.fillStyle = "#C58B32";
    ctx.font = "700 15px JetBrains Mono, monospace";
    ctx.fillText(beat.tag, padX, h - 190);

    ctx.fillStyle = "#FFF8F6";
    ctx.font = "700 25px 'Plus Jakarta Sans', Inter, sans-serif";
    const lines = wrapCanvasLines(ctx, beat.text, w - padX * 2);
    lines.forEach((line, li) => {
      ctx.fillText(line, padX, h - 148 + li * 34);
    });

    ctx.fillStyle = "#B69A76";
    ctx.font = "600 14px Inter, sans-serif";
    ctx.fillText(`${pack?.productName || "PEKEFE"} · pekefe.com`, padX, h - 30);
  };

  useEffect(() => {
    if (!playing) {
      drawFrame(progress);
      return;
    }
    let rafId = 0;
    const totalMs = durationSec * 1000;
    let startTs = performance.now() - progress * totalMs;

    const tick = (now: number) => {
      const elapsed = (now - startTs) % totalMs;
      const p = elapsed / totalMs;
      setProgress(p);
      drawFrame(p);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, durationSec, scriptBeats, showcaseMode]);

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      toast.error("Tarayıcınız canlı video dışa aktarımını desteklemiyor.");
      return;
    }

    setExporting(true);
    setPlaying(false);
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      recorder.start(250);
      const start = performance.now();
      const totalMs = durationSec * 1000;
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / totalMs);
          drawFrame(p);
          setProgress(p);
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pekefe-${pack?.productSlug || "reels"}-${showcaseMode === "desktop-mobile" ? "desktop-mobile-" : ""}9x16.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("9:16 Reels / Shorts hareketli videosu indirildi!");
    } catch {
      toast.error("Video oluşturulurken hata oluştu.");
    } finally {
      setExporting(false);
      setPlaying(true);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFF8F6] border border-[#DEC0B8]/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-[#973311]" />
          <span className="text-xs font-bold text-[#241916]">
            9:16 Reels &amp; Shorts Hareketli Video Üretici
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowcaseMode("fullscreen")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
              showcaseMode === "fullscreen"
                ? "bg-[#493326] text-[#F2EBDD]"
                : "bg-white text-[#57423C] border border-[#DEC0B8]/60"
            }`}
          >
            Tam Sahne
          </button>
          <button
            type="button"
            onClick={() => setShowcaseMode("desktop-mobile")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
              showcaseMode === "desktop-mobile"
                ? "bg-[#493326] text-[#F2EBDD]"
                : "bg-white text-[#57423C] border border-[#DEC0B8]/60"
            }`}
          >
            Masaüstü + Mobil
          </button>
          {([8, 12] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setDurationSec(sec)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold cursor-pointer ${
                durationSec === sec ? "bg-[#973311] text-white" : "bg-white text-[#57423C] border border-[#DEC0B8]/60"
              }`}
            >
              {sec}sn
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="w-[180px] aspect-9/16 rounded-2xl overflow-hidden shadow-md border-2 border-[#493326]/20 bg-[#261912] shrink-0">
          <canvas
            ref={canvasRef}
            width={540}
            height={960}
            className="w-full h-full block"
          />
        </div>

        <div className="flex-1 space-y-3 w-full">
          <p className="text-xs text-[#57423C] leading-relaxed">
            Seçtiğiniz 4 Carousel / AI slaytını Reels senaryonuzla birleştirip yumuşak Ken Burns
            hareketiyle dikey <strong>9:16</strong> videoya dönüştürür (cPanel sunucusunu yormaz).
          </p>

          <div className="space-y-1.5">
            {scriptBeats.map((b, i) => (
              <div key={b.tag} className="rounded-xl bg-white border border-[#DEC0B8]/50 px-3 py-2 text-[11px]">
                <span className="font-mono font-bold text-[#973311] mr-2">{b.tag}</span>
                <span className="text-[#241916] line-clamp-1">{b.text}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#DEC0B8] text-xs font-semibold text-[#241916] hover:bg-[#FFF1ED] cursor-pointer disabled:opacity-50"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? "Duraklat" : "Oynat"}
            </button>

            <button
              type="button"
              onClick={() => setProgress(0)}
              disabled={exporting}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-[#DEC0B8] text-xs font-semibold text-[#57423C] hover:bg-[#FFF1ED] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleExportVideo}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{exporting ? "Video Hazırlanıyor..." : "Reels Videosunu İndir (.webm)"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
