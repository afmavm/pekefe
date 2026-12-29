"use client";

import { useState, useEffect } from "react";
import { X, Download, Copy, Printer, FileCode, Eye, Send, ShieldAlert, Check } from "lucide-react";
import { toast } from "sonner";

interface ErpGibPreviewModalProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  source: "izibiz" | "local" | "ubl" | null;
  documentKind?: "EFATURA" | "EARSIV";
  docNo?: string;
  uuid?: string;
  html?: string;
  xml?: string;
  initialTab?: "preview" | "xml";
  onDownloadPdf?: () => void;
  pdfLoading?: boolean;
  onConfirmSaveAndSend?: () => void;
  canSendToIzibiz?: boolean;
}

export function ErpGibPreviewModal({
  open,
  onClose,
  loading,
  source,
  documentKind,
  docNo,
  uuid,
  html,
  xml,
  initialTab = "preview",
  onDownloadPdf,
  pdfLoading,
  onConfirmSaveAndSend,
  canSendToIzibiz = true,
}: ErpGibPreviewModalProps) {
  const [tab, setTab] = useState<"preview" | "xml">(initialTab);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const activeTab = !html && xml ? "xml" : tab;

  const handleCopyXml = () => {
    if (!xml) return;
    navigator.clipboard.writeText(xml);
    setCopied(true);
    toast.success("UBL-TR XML panoya kopyalandı.");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadXml = () => {
    if (!xml) return;
    const blob = new Blob([xml], { type: "application/xml;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docNo || "efatura-taslak"}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintIframe = () => {
    if (!html) return;
    const win = window.open("", "_blank", "width=900,height=780");
    if (!win) {
      toast.error("Tarayıcı açılır pencereyi engelledi.");
      return;
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        {/* Üst Çubuk */}
        <div className="px-4 sm:px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-extrabold flex items-center gap-2">
                <span>GİB Ön İzleme ({documentKind === "EFATURA" ? "e-Fatura" : "e-Arşiv Fatura"})</span>
                {docNo && (
                  <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] text-amber-300">
                    {docNo}
                  </span>
                )}
              </div>
              <div className="text-[10.5px] text-slate-400">
                {source === "izibiz"
                  ? "İzibiz XSLT dönüşümü ile canlı üretilen önizleme (henüz GİB'e gönderilmedi)"
                  : source === "local"
                  ? "Yerel GİB taslak görünümü (İzibiz önizleme erişilemezse gösterilir)"
                  : "UBL-TR v2.1 / TR1.2 XML Çıktısı"}
                {uuid ? ` · ETTN: ${uuid}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-800 p-0.5 rounded-lg flex text-xs font-bold">
              {html && (
                <button
                  type="button"
                  onClick={() => setTab("preview")}
                  className={`px-3 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    activeTab === "preview" ? "bg-amber-500 text-slate-950" : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> Fatura Görünümü
                </button>
              )}
              {xml && (
                <button
                  type="button"
                  onClick={() => setTab("xml")}
                  className={`px-3 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    activeTab === "xml" ? "bg-amber-500 text-slate-950" : "text-slate-300 hover:text-white"
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" /> XML
                </button>
              )}
            </div>

            {onDownloadPdf && (
              <button
                type="button"
                disabled={pdfLoading}
                onClick={onDownloadPdf}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {pdfLoading ? "PDF Hazırlanıyor..." : "PDF İndir"}
              </button>
            )}

            {html && (
              <button
                type="button"
                onClick={handlePrintIframe}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Yazdır
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* İçerik Alanı */}
        <div className="flex-1 min-h-0 bg-slate-100 overflow-hidden">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-500">
              <div className="w-8 h-8 border-2 border-slate-300 border-t-amber-600 rounded-full animate-spin" />
              <p className="text-xs font-bold">GİB UBL-TR önizlemesi İzibiz / XSLT üzerinden hazırlanıyor...</p>
            </div>
          ) : activeTab === "preview" && html ? (
            <iframe
              title="GİB Fatura Ön İzleme"
              srcDoc={html}
              className="w-full h-full bg-white border-0"
              sandbox="allow-scripts allow-same-origin"
            />
          ) : xml ? (
            <div className="h-full flex flex-col">
              <div className="px-4 py-2 bg-slate-800 text-slate-200 flex items-center justify-between text-xs border-b border-slate-700">
                <span className="font-mono font-bold">GİB UBL-TR 2.1 · TR1.2 XML</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyXml}
                    className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 rounded-md font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Kopyalandı" : "Kopyala"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadXml}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-md font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> XML İndir
                  </button>
                </div>
              </div>
              <pre className="flex-1 overflow-auto p-4 text-[11px] font-mono text-emerald-200 bg-slate-950 leading-relaxed whitespace-pre-wrap">
                {xml}
              </pre>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Ön izleme verisi bulunamadı.
            </div>
          )}
        </div>

        {/* Alt Uyarı & Doğrudan Gönderim Çubuğu */}
        <div className="px-4 sm:px-5 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Bu belge şu an yalnızca ön izlemedir; <b>henüz GİB&apos;e veya İzibiz&apos;e resmi gönderim yapılmadı.</b>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer"
            >
              Düzenlemeye Dön
            </button>
            {canSendToIzibiz && onConfirmSaveAndSend && (
              <button
                type="button"
                onClick={onConfirmSaveAndSend}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Onayla, Kaydet &amp; İzibiz&apos;e Gönder
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
