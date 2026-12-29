"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, X, Check, Package, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { ErpCatalogProduct } from "./erpDocumentTypes";

interface ErpMultiProductPickerModalProps {
  open: boolean;
  onClose: () => void;
  products: ErpCatalogProduct[];
  priceGroup: "SALE" | "LIST" | "COST";
  onAddMultiple: (selections: Array<{ product: ErpCatalogProduct; quantity: number }>) => void;
}

export function ErpMultiProductPickerModal({
  open,
  onClose,
  products,
  priceGroup,
  onAddMultiple,
}: ErpMultiProductPickerModalProps) {
  const [query, setQuery] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [selectedQtyMap, setSelectedQtyMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open) {
      setQuery("");
      setOnlyInStock(false);
      setSelectedQtyMap({});
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return products.filter((p) => {
      if (onlyInStock && Number(p.stock || 0) <= 0) return false;
      if (!q) return true;
      return (
        p.name.toLocaleLowerCase("tr-TR").includes(q) ||
        (p.sku && p.sku.toLocaleLowerCase("tr-TR").includes(q)) ||
        (p.barcode && p.barcode.toLocaleLowerCase("tr-TR").includes(q)) ||
        (p.category && p.category.toLocaleLowerCase("tr-TR").includes(q))
      );
    });
  }, [products, query, onlyInStock]);

  if (!open) return null;

  const selectedCount = Object.keys(selectedQtyMap).length;

  const toggleProduct = (id: string) => {
    setSelectedQtyMap((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) {
        delete next[id];
      } else {
        next[id] = 1;
      }
      return next;
    });
  };

  const handleConfirm = () => {
    const list: Array<{ product: ErpCatalogProduct; quantity: number }> = [];
    for (const [pid, qty] of Object.entries(selectedQtyMap)) {
      const p = products.find((x) => x.id === pid);
      if (p && qty > 0) list.push({ product: p, quantity: qty });
    }
    if (list.length > 0) {
      onAddMultiple(list);
      setSelectedQtyMap({});
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Çoklu Ürün Seçimi</h3>
              <p className="text-[11px] text-slate-500">
                Birden fazla ürünü işaretleyip miktarlarını belirleyerek tek seferde faturaya/belgeye ekleyin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center gap-3 bg-white">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ürün adı, SKU, barkod veya kategori ile ara..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="accent-emerald-600"
            />
            Yalnızca Stokta Olanlar
          </label>
          <div className="text-xs font-bold text-slate-600">
            {filtered.length} ürün · <span className="text-emerald-700">{selectedCount} seçili</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Aramanızla eşleşen ürün bulunamadı.
            </div>
          ) : (
            filtered.map((p) => {
              const checked = selectedQtyMap[p.id] !== undefined;
              const qty = selectedQtyMap[p.id] ?? 1;
              const priceVal =
                priceGroup === "COST"
                  ? Number(p.cost || p.sale_price || p.price || 0)
                  : priceGroup === "LIST"
                  ? Number(p.list_price || p.price || 0)
                  : Number(p.sale_price || p.price || 0);
              const stockNum = Number(p.stock || 0);
              return (
                <div
                  key={p.id}
                  onClick={() => toggleProduct(p.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition ${
                    checked ? "bg-emerald-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      checked
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "bg-white border-slate-300"
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-2 mt-0.5">
                      <span className="font-mono">{p.sku}</span>
                      {p.category && <span>· {p.category}</span>}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      stockNum > 5
                        ? "bg-emerald-100 text-emerald-800"
                        : stockNum > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    Stok: {stockNum}
                  </span>
                  <div className="text-right w-28 shrink-0">
                    <div className="text-xs font-extrabold text-slate-900">{formatCurrency(priceVal)}</div>
                    <div className="text-[10px] text-slate-400">
                      {priceGroup === "COST" ? "Maliyet / Birim" : "KDV Dahil"}
                    </div>
                  </div>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-24 shrink-0 flex items-center justify-end"
                  >
                    {checked && (
                      <input
                        type="number"
                        min="0.01"
                        step="1"
                        value={qty}
                        onChange={(e) =>
                          setSelectedQtyMap((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0.01, Number(e.target.value) || 1),
                          }))
                        }
                        className="w-20 px-2 py-1 text-right text-xs font-bold border border-emerald-400 rounded-lg bg-white focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedQtyMap({})}
            className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Seçimi Temizle
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleConfirm}
              className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Seçilen {selectedCount} Ürünü Ekle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
