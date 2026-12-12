"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

/* ─────────────────────────────────────────────────────────────────────────────
   PREMIUM RICH TEXT EDITOR  (Zero-dependency, contentEditable-based)
   ───────────────────────────────────────────────────────────────────────────── */
interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [isSourceMode, setIsSourceMode] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedSelectionRef = useRef<Range | null>(null);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (!savedSelectionRef.current) {
      if (editorRef.current) {
        editorRef.current.focus();
        const range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
      return;
    }
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(savedSelectionRef.current);
    }
  };

  // Sync contentEditable with external value (e.g. on load)
  useEffect(() => {
    if (editorRef.current && !isSourceMode) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || "";
      }
    }
  }, [value, isSourceMode]);

  const handleInput = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const exec = (cmd: string, arg: string = "") => {
    editorRef.current?.focus();
    restoreSelection();
    (document as any).execCommand("styleWithCSS", false, false);
    document.execCommand(cmd, false, arg);
    saveSelection();
    handleInput();
  };

  const applyStyle = (styleName: string, value: string) => {
    editorRef.current?.focus();
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      exec(styleName === "fontSize" ? "fontSize" : "fontName", value);
      return;
    }

    document.execCommand("styleWithCSS", false, "true");
    const range = sel.getRangeAt(0);
    const span = document.createElement("span");
    if (styleName === "fontSize") {
      span.style.fontSize = value;
    } else if (styleName === "fontFamily") {
      span.style.fontFamily = value;
    }
    
    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(newRange);
    } catch (err) {
      document.execCommand(styleName === "fontSize" ? "fontSize" : "fontName", false, value);
    }
    saveSelection();
    handleInput();
  };

  const insertHTML = (html: string) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    saveSelection();
    handleInput();
  };

  const handleLinkClick = () => {
    const url = prompt("Bağlantı URL'sini girin:", "https://");
    if (url) exec("createLink", url);
  };

  const handleImageClick = () => {
    const useUrl = window.confirm("URL ile resim eklemek için Tamam, cihazdan yüklemek için İptal'e basın.");
    if (useUrl) {
      const url = prompt("Resim URL'sini girin:", "https://");
      if (url) insertHTML(`<img src="${url}" alt="Resim" style="max-width:100%;border-radius:8px;margin:8px 0;" />`);
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.url) {
        insertHTML(`<img src="${data.url}" alt="${file.name}" style="max-width:100%;border-radius:8px;margin:8px 0;" />`);
      } else {
        alert(data.error || "Resim yüklenirken hata oluştu.");
      }
    } catch (err) {
      console.error("Editor image upload error:", err);
      alert("Resim yüklenirken bağlantı hatası oluştu.");
    } finally {
      e.target.value = "";
    }
  };

  const insertTable = () => {
    insertHTML(`<table style="width:100%;border-collapse:collapse;margin:12px 0;border:1px solid #cbd5e1"><thead><tr style="background:#f1f5f9"><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px">Sütun 1</th><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px">Sütun 2</th><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px">Sütun 3</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 1</td><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 2</td><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 3</td></tr><tr><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 4</td><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 5</td><td style="border:1px solid #cbd5e1;padding:8px;font-size:13px">Hücre 6</td></tr></tbody></table>`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey) {
      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        exec("bold");
      } else if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        exec("italic");
      } else if (e.key === "u" || e.key === "U") {
        e.preventDefault();
        exec("underline");
      }
    }
  };

  const TB = ({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) => (
    <button type="button" 
      onMouseDown={e => { e.preventDefault(); restoreSelection(); }}
      onClick={onClick} 
      title={title}
      className="p-1.5 hover:bg-slate-200/80 rounded-lg transition text-slate-655 cursor-pointer border-none bg-transparent flex items-center justify-center">
      {children}
    </button>
  );

  const SEP = () => <div className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">

      {/* ── TOOLBAR ── */}
      <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 flex flex-wrap gap-y-1.5 gap-x-1 items-center select-none">

        {/* Alan Ekle dropdown */}
        <div className="relative group shrink-0">
          <button type="button"
            onMouseDown={e => e.preventDefault()}
            className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition text-slate-700">
            Alan Ekle <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <div className="absolute left-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 hidden group-hover:block">
            {[
              { label: "Ürün Adı", tag: "[UrunAdi]" },
              { label: "Stok Kodu", tag: "[SKU]" },
              { label: "Barkod", tag: "[Barkod]" },
              { label: "Kategori", tag: "[Kategori]" },
              { label: "Satış Fiyatı", tag: "[SatisFiyati]" },
              { label: "Birim", tag: "[Birim]" },
            ].map(item => (
              <button key={item.tag} type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => insertHTML(`<strong>${item.tag}</strong>`)}
                className="w-full text-left px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition border-none cursor-pointer">
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <SEP />

        {/* Heading style */}
        <select 
          onFocus={saveSelection}
          onChange={e => {
            exec("formatBlock", e.target.value);
            e.target.value = "p";
          }}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none cursor-pointer text-slate-755 hover:border-slate-350 transition">
          <option value="p">Normal</option>
          <option value="h1">Başlık 1</option>
          <option value="h2">Başlık 2</option>
          <option value="h3">Başlık 3</option>
          <option value="h4">Başlık 4</option>
        </select>

        {/* Font size */}
        <select 
          onFocus={saveSelection}
          onChange={e => {
            applyStyle("fontSize", e.target.value);
            e.target.value = "";
          }}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none cursor-pointer text-slate-755 hover:border-slate-350 transition">
          <option value="">Boyut</option>
          <option value="12px">Küçük (12px)</option>
          <option value="14px">Normal (14px)</option>
          <option value="16px">Orta (16px)</option>
          <option value="18px">Büyük (18px)</option>
          <option value="24px">Çok Büyük (24px)</option>
          <option value="32px">Dev (32px)</option>
        </select>

        {/* Font family */}
        <select 
          onFocus={saveSelection}
          onChange={e => {
            applyStyle("fontFamily", e.target.value);
            e.target.value = "";
          }}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold outline-none cursor-pointer text-slate-755 hover:border-slate-350 transition">
          <option value="">Yazı Tipi</option>
          <option value="Arial, sans-serif">Arial</option>
          <option value="Inter, sans-serif">Inter</option>
          <option value="Roboto, sans-serif">Roboto</option>
          <option value="Times New Roman, serif">Times New Roman</option>
          <option value="Courier New, monospace">Courier New</option>
        </select>

        <SEP />

        {/* Undo / Redo */}
        <TB onClick={() => exec("undo")} title="Geri Al">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
        </TB>
        <TB onClick={() => exec("redo")} title="Yinele">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>
        </TB>

        <SEP />

        {/* Bold / Italic / Underline / Strikethrough */}
        <TB onClick={() => exec("bold")} title="Kalın">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14 12a4 4 0 0 0 0-8H6v8h8z"/><path d="M15 20a4 4 0 0 0 0-8H6v8h9z"/></svg>
        </TB>
        <TB onClick={() => exec("italic")} title="İtalik">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>
        </TB>
        <TB onClick={() => exec("underline")} title="Altı Çizili">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 3v7a6 6 0 0 0 12 0V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>
        </TB>
        <TB onClick={() => exec("strikethrough")} title="Üstü Çizili">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="12" x2="20" y2="12"/><path d="M17.5 5.5C16.5 4 15 3 12 3s-5 1.5-5 4.5c0 2.5 2 3.5 5 4.5"/></svg>
        </TB>

        <SEP />

        {/* Lists */}
        <TB onClick={() => exec("insertUnorderedList")} title="Madde İşaretli Liste">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="9" x2="21" y1="6" y2="6"/>
            <line x1="9" x2="21" y1="12" y2="12"/>
            <line x1="9" x2="21" y1="18" y2="18"/>
            <line x1="5" x2="5.01" y1="6" y2="6"/>
            <line x1="5" x2="5.01" y1="12" y2="12"/>
            <line x1="5" x2="5.01" y1="18" y2="18"/>
          </svg>
        </TB>
        <TB onClick={() => exec("insertOrderedList")} title="Numaralı Liste">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" x2="21" y1="6" y2="6"/>
            <line x1="10" x2="21" y1="12" y2="12"/>
            <line x1="10" x2="21" y1="18" y2="18"/>
            <path d="M4 6h1v4"/>
            <path d="M4 10h2"/>
            <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>
          </svg>
        </TB>

        <SEP />

        {/* Alignment */}
        <TB onClick={() => exec("justifyLeft")} title="Sola Hizala">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
        </TB>
        <TB onClick={() => exec("justifyCenter")} title="Ortala">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/></svg>
        </TB>
        <TB onClick={() => exec("justifyRight")} title="Sağa Hizala">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
        </TB>
        <TB onClick={() => exec("justifyFull")} title="İki Yana Yasla">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/></svg>
        </TB>

        <SEP />

        {/* Text / Highlight colors */}
        <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-white">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Yazı</span>
          <input type="color" title="Yazı Rengi"
            onFocus={saveSelection}
            onChange={e => exec("foreColor", e.target.value)}
            className="w-4 h-4 p-0 border border-slate-200 rounded cursor-pointer bg-transparent" />
          <div className="h-3 w-px bg-slate-200" />
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Vurgu</span>
          <input type="color" title="Arkaplan Vurgusu"
            onFocus={saveSelection}
            onChange={e => exec("backColor", e.target.value)}
            className="w-4 h-4 p-0 border border-slate-200 rounded cursor-pointer bg-transparent" />
        </div>

        <SEP />

        {/* Link */}
        <TB onClick={handleLinkClick} title="Bağlantı Ekle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        </TB>

        {/* Image */}
        <TB onClick={handleImageClick} title="Resim Ekle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </TB>
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />

        {/* Blockquote */}
        <TB onClick={() => exec("formatBlock", "blockquote")} title="Alıntı Ekle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21c3 0 7-1 7-8V5H3v8h4c0 3.5-1 5.5-4 8z"/><path d="M14 21c3 0 7-1 7-8V5h-7v8h4c0 3.5-1 5.5-4 8z"/></svg>
        </TB>

        {/* Table */}
        <TB onClick={insertTable} title="Tablo Ekle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
        </TB>

        {/* Clear Format */}
        <TB onClick={() => exec("removeFormat")} title="Biçimlendirmeyi Temizle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 20H7L3 16c-1.5-1.5-1.5-3.5 0-5l7-7c1.5-1.5 3.5-1.5 5 0l5 5c1.5 1.5 1.5 3.5 0 5l-5 5Z"/><line x1="22" y1="20" x2="13" y2="20"/><line x1="6" y1="11" x2="13" y2="18"/></svg>
        </TB>

        <SEP />

        {/* Source toggle */}
        <button type="button" onClick={() => setIsSourceMode(v => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer border ${
            isSourceMode
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white hover:bg-slate-100 border-slate-200 text-slate-700"
          }`}
          title="Kaynak Kodu Düzenle">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          Kaynak
        </button>
      </div>

      {/* ── EDITOR AREA ── */}
      <div className="relative bg-white flex-1 min-h-[300px]">
        {isSourceMode ? (
          <textarea
            value={value}
            onChange={e => onChange(e.target.value)}
            className="w-full min-h-[300px] p-4 font-mono text-sm bg-slate-900 text-green-400 outline-none border-none resize-y leading-relaxed text-left"
            dir="ltr"
            placeholder="HTML kaynak kodunu buraya yazabilirsiniz..."
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleInput}
            onBlur={() => { saveSelection(); handleInput(); }}
            onKeyUp={saveSelection}
            onMouseUp={saveSelection}
            onKeyDown={handleKeyDown}
            className="pekefe-rich-content w-full min-h-[300px] p-4 text-sm text-slate-800 outline-none overflow-y-auto leading-relaxed text-left"
            dir="ltr"
            style={{ minHeight: "300px", direction: "ltr", textAlign: "left" }}
          />
        )}
        {/* Placeholder overlay */}
        {!isSourceMode && !value && (
          <div className="absolute top-4 left-4 text-slate-350 text-sm pointer-events-none select-none">
            Ürün açıklamasını buraya yazıp biçimlendirebilirsiniz...
          </div>
        )}
      </div>

    </div>
  );
}
