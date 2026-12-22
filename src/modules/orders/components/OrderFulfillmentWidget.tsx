"use client";

import React, { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Truck, Check, FileDown, Printer, PackageCheck } from "lucide-react";
import {
  getFulfillmentDetailsAction,
  createInvoiceAndWaybillAction,
} from "@/modules/orders/server/orderActions";

interface FulfillmentLineItem {
  lineKey?: string;
  productName: string;
  price: number;
  vatRate?: number;
  orderedQty: number;
  shippedQty: number;
  invoicedQty: number;
}

export function OrderFulfillmentWidget({
  orderId,
  onCompleted,
}: {
  orderId: string;
  onCompleted?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<FulfillmentLineItem[]>([]);
  const [waybills, setWaybills] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  const [together, setTogether] = useState(true);
  const [quantities, setQuantities] = useState<Record<string, { ship: number; invoice: number }>>({});
  const [lotInfo, setLotInfo] = useState<Record<string, { lotCode: string; expiryDate: string }>>({});

  const getKey = (item: FulfillmentLineItem, idx: number) =>
    item.lineKey || `${item.productName}::${idx}`;

  const applyDetailsResponse = useCallback((res: any) => {
    if (res.success && res.items) {
      setItems(res.items);
      setWaybills(res.waybills || []);
      setInvoices(res.invoices || []);

      const initQuant: Record<string, { ship: number; invoice: number }> = {};
      const initLots: Record<string, { lotCode: string; expiryDate: string }> = {};
      res.items.forEach((it: FulfillmentLineItem, idx: number) => {
        const key = getKey(it, idx);
        initQuant[key] = {
          ship: Math.max(0, it.orderedQty - it.shippedQty),
          invoice: Math.max(0, it.orderedQty - it.invoicedQty),
        };
        initLots[key] = { lotCode: "", expiryDate: "" };
      });
      setQuantities(initQuant);
      setLotInfo(initLots);
    } else {
      toast.error(res.error || "Sevkiyat detayları alınamadı.");
    }
  }, []);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFulfillmentDetailsAction(orderId);
      applyDetailsResponse(res);
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  }, [orderId, applyDetailsResponse]);

  useEffect(() => {
    let cancelled = false;
    getFulfillmentDetailsAction(orderId)
      .then((res) => {
        if (!cancelled) applyDetailsResponse(res);
      })
      .catch(() => {
        if (!cancelled) toast.error("Bağlantı hatası.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, applyDetailsResponse]);

  const handleFulfill = async () => {
    setSaving(true);
    try {
      const payloadItems = items.map((it, idx) => {
        const key = getKey(it, idx);
        const lot = lotInfo[key];
        return {
          productName: it.productName,
          price: it.price,
          vatRate: it.vatRate ?? (/kargo|sevkiyat/i.test(it.productName) ? 20 : 1),
          orderedQty: it.orderedQty,
          shipQty: together ? Math.max(0, it.orderedQty - it.shippedQty) : (quantities[key]?.ship || 0),
          invoiceQty: together ? Math.max(0, it.orderedQty - it.invoicedQty) : (quantities[key]?.invoice || 0),
          lotCode: lot?.lotCode?.trim() || undefined,
          expiryDate: lot?.expiryDate?.trim() || undefined,
        };
      });

      const res = await createInvoiceAndWaybillAction(orderId, together, payloadItems);
      if (res.success) {
        toast.success("Fatura ve irsaliye belgeleri oluşturuldu.");
        await fetchDetails();
        if (onCompleted) onCompleted();
      } else {
        toast.error(res.error || "Belgeler oluşturulamadı.");
      }
    } catch {
      toast.error("İşlem sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-900 text-slate-300 rounded-2xl p-6 text-center text-xs font-bold border border-slate-800">
        Sevkiyat ve Lot Verileri Yükleniyor...
      </div>
    );
  }

  const isFullyFulfilled = items.every(
    (it) =>
      (it.shippedQty >= it.orderedQty || /kargo|sevkiyat/i.test(it.productName)) &&
      it.invoicedQty >= it.orderedQty
  );

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-orange-400" />
          <span className="font-bold text-sm">İrsaliye, Fatura &amp; Parti (Lot/SKT) Çıkışı</span>
        </div>
        <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
          %1 Gıda · %20 Kargo KDV
        </span>
      </div>

      {!isFullyFulfilled && (
        <div className="space-y-3">
          <label className="flex items-start gap-2.5 cursor-pointer select-none bg-slate-800/60 p-3 rounded-xl border border-slate-700/80 hover:border-orange-500/40 transition-colors">
            <input
              type="checkbox"
              checked={together}
              onChange={(e) => setTogether(e.target.checked)}
              className="mt-0.5 rounded border-slate-600 bg-slate-950 text-orange-500 focus:ring-orange-500 cursor-pointer"
            />
            <div>
              <span className="font-bold text-xs text-white">Kalan Kalemleri Tek Seferde İrsaliye &amp; Faturala</span>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Tüm kalan kalemler için E-İrsaliye ve E-Fatura/E-Arşiv kesilir (Durum &quot;Faturalandı&quot; yapılır).
              </p>
            </div>
          </label>

          <div className="overflow-x-auto bg-slate-950/60 rounded-xl border border-slate-800 p-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 border-b border-slate-800 uppercase">
                  <th className="p-2">Kalem</th>
                  <th className="p-2 text-center">KDV</th>
                  <th className="p-2 text-center">Kalan</th>
                  {!together && (
                    <>
                      <th className="p-2 text-center">Sevk</th>
                      <th className="p-2 text-center">Fatura</th>
                    </>
                  )}
                  <th className="p-2">Parti / Lot No</th>
                  <th className="p-2">SKT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {items.map((it, idx) => {
                  const key = getKey(it, idx);
                  const isShip = /kargo|sevkiyat/i.test(it.productName);
                  const remShip = Math.max(0, it.orderedQty - it.shippedQty);
                  const remInv = Math.max(0, it.orderedQty - it.invoicedQty);
                  const qState = quantities[key] || { ship: remShip, invoice: remInv };
                  const lot = lotInfo[key] || { lotCode: "", expiryDate: "" };

                  return (
                    <tr key={key} className="hover:bg-slate-900/40">
                      <td className="p-2 font-bold text-slate-200 max-w-[160px] truncate" title={it.productName}>
                        {it.productName}
                      </td>
                      <td className="p-2 text-center font-mono text-[11px] text-slate-400">
                        %{it.vatRate ?? (isShip ? 20 : 1)}
                      </td>
                      <td className="p-2 text-center font-black text-amber-400">
                        {Math.max(remShip, remInv)} / {it.orderedQty}
                      </td>
                      {!together && (
                        <>
                          <td className="p-2 text-center">
                            <input
                              type="number"
                              min={0}
                              max={remShip}
                              disabled={remShip === 0 || isShip}
                              value={isShip ? 0 : qState.ship}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(remShip, Number(e.target.value)));
                                setQuantities((p) => ({ ...p, [key]: { ...qState, ship: val } }));
                              }}
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-center font-bold text-white text-xs"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <input
                              type="number"
                              min={0}
                              max={remInv}
                              disabled={remInv === 0}
                              value={qState.invoice}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(remInv, Number(e.target.value)));
                                setQuantities((p) => ({ ...p, [key]: { ...qState, invoice: val } }));
                              }}
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-center font-bold text-white text-xs"
                            />
                          </td>
                        </>
                      )}
                      <td className="p-2">
                        {!isShip ? (
                          <input
                            type="text"
                            placeholder="Örn: LOT-2612"
                            value={lot.lotCode}
                            onChange={(e) =>
                              setLotInfo((p) => ({ ...p, [key]: { ...lot, lotCode: e.target.value } }))
                            }
                            className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-white placeholder:text-slate-600"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-600">—</span>
                        )}
                      </td>
                      <td className="p-2">
                        {!isShip ? (
                          <input
                            type="date"
                            value={lot.expiryDate}
                            onChange={(e) =>
                              setLotInfo((p) => ({ ...p, [key]: { ...lot, expiryDate: e.target.value } }))
                            }
                            className="w-28 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-white"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isFullyFulfilled && (
        <div className="bg-emerald-950/30 border border-emerald-500/30 p-3.5 rounded-xl flex items-center gap-3 text-emerald-400">
          <PackageCheck className="w-4 h-4 shrink-0" />
          <p className="font-bold text-xs">Tüm kalemler için irsaliye ve faturalandırma tamamlanmış.</p>
        </div>
      )}

      {(waybills.length > 0 || invoices.length > 0) && (
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Oluşturulan Belgeler</p>
          <div className="grid grid-cols-1 gap-2">
            {waybills.map((w) => (
              <div
                key={w.id}
                className="bg-slate-800/60 p-3 border border-slate-700 rounded-xl flex items-center justify-between"
              >
                <div className="flex flex-col">
                  <span className="font-mono text-slate-200 font-black text-xs">{w.despatchNo}</span>
                  <span className="text-[10px] text-slate-400">{new Date(w.date).toLocaleString("tr-TR")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded font-black">
                    İRSALİYE
                  </span>
                  <button
                    type="button"
                    onClick={() => window.open(`/api/despatch/${w.id}/pdf`, "_blank")}
                    className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-700 rounded transition cursor-pointer"
                    title="İrsaliye PDF Yazdır"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.open(`/api/despatch/${w.id}/xml`, "_blank")}
                    className="p-1.5 text-slate-400 hover:text-orange-400 hover:bg-slate-700 rounded transition cursor-pointer"
                    title="UBL XML İndir"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {invoices.map((inv) => {
              const formattedNo = `${inv.type === "IADE" ? "IAD" : "FAT"}-${
                inv.date ? inv.date.substring(0, 10).replace(/-/g, "") : "DOC"
              }`;
              return (
                <div
                  key={inv.id}
                  className="bg-slate-800/60 p-3 border border-slate-700 rounded-xl flex items-center justify-between"
                >
                  <div className="flex flex-col">
                    <span className="font-mono text-slate-200 font-black text-xs">{formattedNo}</span>
                    <span className="text-[10px] text-slate-400">
                      Tutar: ₺{Number(inv.totalAmount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] bg-blue-500/15 text-blue-400 px-2 py-0.5 rounded font-black">
                      {inv.type || "FATURA"}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.open(`/api/integrations/efatura/pdf?id=${inv.id}`, "_blank")}
                      className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-700 rounded transition cursor-pointer"
                      title="Görüntüle / PDF Yazdır"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!isFullyFulfilled && (
        <div className="flex justify-between items-center pt-3 border-t border-slate-800">
          <span className="text-slate-400 text-[11px] font-bold">Yasal fatura süresi irsaliyeden sonra 7 gündür.</span>
          <button
            type="button"
            onClick={handleFulfill}
            disabled={saving}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-slate-950 font-black rounded-lg text-xs flex items-center gap-1.5 shadow-lg transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? "Oluşturuluyor..." : "Belgeleri Oluştur"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
