"use client";

import { useState } from "react";

export default function BlogShareActions({
  title,
  url,
}: {
  title: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-xs font-bold transition-colors"
        title="WhatsApp ile Paylaş"
      >
        <span className="material-symbols-outlined text-[15px]">share</span>
        WhatsApp&apos;ta Paylaş
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
        title="Bağlantıyı Kopyala"
      >
        <span className="material-symbols-outlined text-[15px]">
          {copied ? "check" : "link"}
        </span>
        {copied ? "Kopyalandı" : "Linki Kopyala"}
      </button>
    </div>
  );
}
