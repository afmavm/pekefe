"use client";

import React, { useState } from "react";
import { RotateCcw, X, Check } from "lucide-react";
import { toast } from "sonner";
import { Order } from "@/context/OrderContext";
import { processRmaReturnAction } from "../server/erpOrderActions";
import { parseOrderSummaryClient } from "../utils/orderParsers";

interface RmaLineRow {
  name: string;
  sku?: string;
  orderedQty: number;
  returnQty: number;
  unitPrice: number;
}

interface OrderRmaModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onProcessed: () => void;
}

export function OrderRmaModal({ order, isOpen, onClose, onProcessed }: OrderRmaModalProps) {
  const [rows, setRows] = useState<RmaLineRow[]>(() => {
    if (!order) return [];
    const parsed = parseOrderSummaryClient(
      order.summary,
      order.amount,
      order.items,
      order.shippingFee,
      order.cargoCompany
    ).filter((it) => !it.isShipping);

    return parsed.map((it) => ({
      name: it.name,
      sku: it.sku,
      orderedQty: it.quantity,
      returnQty: 0,
      unitPrice: Number(it.grossUnit ?? Math.round(it.price * (1 + (it.taxRate ?? 1) / 100) * 100) / 100),
    }));
  });
  const [reason, setReason] = useState("Hasarlı Kargo / Kırık Cam");
  const [restock, setRestock] = useState(false);
  const [issueCreditNote, setIssueCreditNote] = useState(true);
  const [triggerPaytrRefund, setTriggerPaytrRefund] = useState(() =>
    Boolean(order && /paytr|kredi|kart/i.test(String(order.method || "")))
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !order) return null;

  const totalReturnAmount = rows.reduce((s, r) => s + r.returnQty * r.unitPrice, 0);

  const handleSubmit = async () => {
    if (rows.every((r) => r.returnQty <= 0)) {
      toast.error("Lütfen iade edilecek en az 1 ürün adedi seçin.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await processRmaReturnAction({
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason: reason.trim() || "Müşteri İadesi",
        restock,
        issueCreditNote,
        triggerPaytrRefund,
        returnedItems: rows,
      });

      if (res.success) {
        toast.success(
          `RMA işlendi (${res.nextStatus}) • Tutar: ₺${Number(res.totalReturnGross || 0).toLocaleString("tr-TR", {
            minimumFractionDigits: 2,
          })}`
        );
        if (res.paytrRefundResult && !res.paytrRefundResult.success) {
          toast.warning(`PayTR otomatik iade uyarısı: ${res.paytrRefundResult.error || "Manuel kontrol edin"}`);
        }
        onProcessed();
        onClose();
      } else {
        toast.error(res.error || "RMA işlemi başarısız.");
      }
    } catch {
      toast.error("RMA işlemi sırasında hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 font-outfit">
                Kısmi İade &amp; Alacak Dekontu (RMA)
              </h3>
              <p className="text-[11px] text-slate-500">Sipariş #{order.orderNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">İade Kalemleri &amp; Adetler</p>
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                <tr>
                  <th className="p-3">Ürün</th>
                  <th className="p-3 text-center">Sipariş</th>
                  <th className="p-3 text-center">İade Adedi</th>
                  <th className="p-3 text-right">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="p-3 font-bold text-slate-800">{r.name}</td>
                    <td className="p-3 text-center text-slate-500 font-semibold">{r.orderedQty}</td>
                    <td className="p-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={r.orderedQty}
                        value={r.returnQty}
                        onChange={(e) => {
                          const v = Math.max(0, Math.min(r.orderedQty, Number(e.target.value)));
                          setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, returnQty: v } : x)));
                        }}
                        className="w-16 px-2 py-1 text-center font-black bg-purple-50/50 border border-purple-200 rounded-lg text-purple-700"
                      />
                    </td>
                    <td className="p-3 text-right font-black text-slate-800">
                      ₺{(r.returnQty * r.unitPrice).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">İade Nedeni</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="Hasarlı Kargo / Kırık Cam">Hasarlı Kargo / Kırık Cam</option>
              <option value="Müşteri İadesi / Cayma">Müşteri İadesi / Cayma</option>
              <option value="Yanlış Ürün Gönderimi">Yanlış Ürün Gönderimi</option>
              <option value="SKT / Kalite Kontrol">SKT / Kalite Kontrol</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={restock}
                onChange={(e) => setRestock(e.target.checked)}
                className="rounded text-purple-600"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">Sağlam Ürünleri Stoğa Geri Al (Restock)</p>
                <p className="text-[10px] text-slate-500">Kırık/bozuk olmayan iade ürünleri depo stoğuna eklenir.</p>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={issueCreditNote}
                onChange={(e) => setIssueCreditNote(e.target.checked)}
                className="rounded text-purple-600"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">Alacak Dekontu / İade Faturası Kes &amp; Cariden Düş</p>
                <p className="text-[10px] text-slate-500">İade faturası oluşturur ve müşteri cari bakiyesini günceller.</p>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={triggerPaytrRefund}
                onChange={(e) => setTriggerPaytrRefund(e.target.checked)}
                className="rounded text-purple-600"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">PayTR Sanal POS Kısmi/Tam İade Tetikle</p>
                <p className="text-[10px] text-slate-500">Kredi kartı ödemesi ise PayTR üzerinden iade isteği yollar.</p>
              </div>
            </label>
          </div>
        </div>

        <div className="bg-purple-950 text-white p-4 rounded-2xl flex items-center justify-between">
          <span className="text-xs font-bold text-purple-200">Toplam İade / Alacak Tutarı</span>
          <span className="text-xl font-black font-outfit">
            ₺{totalReturnAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
          </span>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={submitting || totalReturnAmount <= 0}
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{submitting ? "İşleniyor..." : "RMA / İadeyi Onayla"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
