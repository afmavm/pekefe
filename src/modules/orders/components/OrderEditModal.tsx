"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, Save, Edit3 } from "lucide-react";
import { toast } from "sonner";
import { Order } from "@/context/OrderContext";
import { editOrderAction } from "../server/erpOrderActions";
import { parseOrderSummaryClient } from "../utils/orderParsers";

interface EditItemRow {
  name: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPrice: number;
}

interface OrderEditModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function OrderEditModal({ order, isOpen, onClose, onSaved }: OrderEditModalProps) {
  const [address, setAddress] = useState(() => order?.address || "");
  const [phone, setPhone] = useState(() => order?.phone || "");
  const [cargoCompany, setCargoCompany] = useState(() => order?.cargoCompany || "");
  const [trackingNo, setTrackingNo] = useState(() => order?.trackingNo || "");
  const [shippingFee, setShippingFee] = useState(() => Number(order?.shippingFee || 0));
  const [note, setNote] = useState("");
  const [items, setItems] = useState<EditItemRow[]>(() => {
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
      variantLabel: it.measure === "Standart Paket" ? "" : it.measure,
      sku: it.sku || "",
      quantity: it.quantity,
      unitPrice: Number(it.grossUnit ?? Math.round(it.price * (1 + (it.taxRate ?? 1) / 100) * 100) / 100),
    }));
  });
  const [saving, setSaving] = useState(false);

  if (!isOpen || !order) return null;

  const newItemsTotal = items.reduce((s, it) => s + Number(it.unitPrice || 0) * Number(it.quantity || 1), 0);
  const newGrandTotal = Number((newItemsTotal + Math.max(0, Number(shippingFee || 0))).toFixed(2));
  const delta = Number((newGrandTotal - Number(order.amount || 0)).toFixed(2));

  const handleSave = async () => {
    const cleanItems = items.filter((it) => it.name.trim() && it.quantity > 0);
    if (cleanItems.length === 0) {
      toast.error("Siparişte en az 1 ürün kalemi bulunmalıdır.");
      return;
    }

    setSaving(true);
    try {
      const res = await editOrderAction({
        orderId: order.id,
        orderNumber: order.orderNumber,
        address: address.trim(),
        phone: phone.trim(),
        cargoCompany: cargoCompany.trim(),
        trackingNo: trackingNo.trim(),
        shippingFee: Math.max(0, Number(shippingFee || 0)),
        note: note.trim(),
        items: cleanItems,
      });

      if (res.success) {
        toast.success(`Sipariş güncellendi. Yeni tutar: ₺${newGrandTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`);
        onSaved();
        onClose();
      } else {
        toast.error(res.error || "Sipariş düzenlenemedi.");
      }
    } catch {
      toast.error("Düzenleme sırasında bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 font-outfit">
                Sipariş Düzenle — #{order.orderNumber}
              </h3>
              <p className="text-[11px] text-slate-500">
                Kalem, kargo ve teslimat değişikliği cari bakiyeye ve denetim günlüğüne (Audit) yansır.
              </p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Telefon</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Kargo Firması</label>
              <input
                type="text"
                value={cargoCompany}
                onChange={(e) => setCargoCompany(e.target.value)}
                placeholder="Sürat / Yurtiçi"
                className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Takip Kodu</label>
              <input
                type="text"
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                placeholder="TRK..."
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Teslimat Adresi</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
              Sipariş Kalemleri (KDV Dâhil Birim Fiyat)
            </label>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { name: "", variantLabel: "", sku: "", quantity: 1, unitPrice: 0 },
                ])
              }
              className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Kalem Ekle
            </button>
          </div>

          <div className="space-y-2">
            {items.map((it, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/70"
              >
                <div className="col-span-5">
                  <input
                    type="text"
                    placeholder="Ürün adı"
                    value={it.name}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="text"
                    placeholder="Gramaj"
                    value={it.variantLabel}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, variantLabel: e.target.value } : row))
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: Math.max(1, Number(e.target.value)) } : row
                        )
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs font-bold text-center bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={it.unitPrice}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, unitPrice: Math.max(0, Number(e.target.value)) } : row
                        )
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs font-bold text-right bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Kargo Bedeli (₺)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={shippingFee}
              onChange={(e) => setShippingFee(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Düzenleme Nedeni (Audit)</label>
            <input
              type="text"
              placeholder="Müşteri talebi / gramaj farkı..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase">Yeni Sipariş Tutarı</p>
            <p className="text-xl font-black font-outfit">
              ₺{newGrandTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Cari Bakiye Farkı</p>
            <p className={`text-sm font-black ${delta > 0 ? "text-amber-400" : delta < 0 ? "text-emerald-400" : "text-slate-300"}`}>
              {delta > 0 ? `+₺${delta.toFixed(2)}` : delta < 0 ? `-₺${Math.abs(delta).toFixed(2)}` : "Değişiklik Yok"}
            </p>
          </div>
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
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Kaydediliyor..." : "Değişiklikleri Uygula"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
