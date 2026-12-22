"use client";

import React from "react";
import { ShoppingBag, Layers, CheckCircle2, Clock, Calculator, Users } from "lucide-react";

export interface OrderMetricsData {
  totalVolume: number;
  totalCount: number;
  allCount: number;
  cancelledCount: number;
  returnsCount: number;
  processing: number;
  shipped: number;
  pendingTransfers: number;
  avgBasket: number;
  activeDealers: number;
  b2bCount: number;
  b2cCount: number;
}

export function OrderMetricsGrid({ metrics }: { metrics: OrderMetricsData }) {
  const denom = Math.max(1, metrics.allCount);
  const activeDenom = Math.max(1, metrics.totalCount);
  const cancelledPct = Math.round((metrics.cancelledCount / denom) * 100);
  const inFlightPct = Math.min(
    100,
    Math.round(((metrics.processing + metrics.shipped) / activeDenom) * 100)
  );
  const completedCount = Math.max(0, metrics.totalCount - metrics.processing - metrics.shipped);
  const completedPct = Math.min(100, Math.round((completedCount / activeDenom) * 100));
  const pendingTransferPct = Math.min(100, Math.round((metrics.pendingTransfers / activeDenom) * 100));
  const b2bSharePct = Math.min(100, Math.round((metrics.b2bCount / activeDenom) * 100));
  const volumeBarPct = metrics.totalVolume > 0 ? Math.max(12, Math.min(100, 100 - cancelledPct)) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-600 group-hover:scale-110 transition-transform">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-black text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">
            {metrics.totalCount} Aktif · {metrics.allCount} Toplam
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
          Aktif Sipariş Hacmi
        </p>
        <p className="text-lg font-black text-slate-800 tracking-tight font-outfit">
          ₺{metrics.totalVolume.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}
        </p>
        <p className="text-[10px] font-bold text-slate-400 mt-0.5">
          {metrics.cancelledCount > 0 || metrics.returnsCount > 0
            ? `${metrics.cancelledCount} İptal / ${metrics.returnsCount} İade hariç`
            : "Tüm siparişler geçerli"}
        </p>
        <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${volumeBarPct}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-600 group-hover:scale-110 transition-transform">
            <Layers className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
            %{inFlightPct} Oran
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Hazırlanıyor / Sevk</p>
        <p className="text-lg font-black text-slate-800 tracking-tight font-outfit">
          {metrics.processing}{" "}
          <span className="text-xs font-semibold text-slate-400">Haz.</span> · {metrics.shipped}{" "}
          <span className="text-xs font-semibold text-slate-400">Kargoda</span>
        </p>
        <div className="mt-3 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${inFlightPct}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-emerald-50 rounded-2xl text-emerald-600 group-hover:scale-110 transition-transform">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            %{completedPct} Oran
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tamamlanan Sipariş</p>
        <p className="text-lg font-black text-emerald-700 tracking-tight font-outfit">
          {completedCount} <span className="text-xs font-semibold text-slate-400">Teslim / Diğer</span>
        </p>
        <div className="mt-3 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${completedPct}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-rose-50 rounded-2xl text-rose-600 group-hover:scale-110 transition-transform">
            <Clock className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
            Havale Bekleyen
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Bekleyen Havale</p>
        <p className="text-lg font-black text-rose-600 tracking-tight font-outfit">
          {metrics.pendingTransfers}{" "}
          <span className="text-xs font-semibold text-slate-400">Onay Bekliyor</span>
        </p>
        <div className="mt-3 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-rose-500 rounded-full transition-all" style={{ width: `${pendingTransferPct}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:scale-110 transition-transform">
            <Calculator className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
            B2C + B2B
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Ort. Sipariş Tutarı</p>
        <p className="text-lg font-black text-slate-800 tracking-tight font-outfit">
          ₺{metrics.avgBasket.toLocaleString("tr-TR")}
        </p>
        <div className="mt-3 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.min(100, Math.round((metrics.avgBasket / 5000) * 100))}%` }} />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2.5 bg-teal-50 rounded-2xl text-teal-600 group-hover:scale-110 transition-transform">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full">
            B2B: %{b2bSharePct}
          </span>
        </div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Aktif Bayi (B2B)</p>
        <p className="text-lg font-black text-slate-800 tracking-tight font-outfit">
          {metrics.activeDealers} <span className="text-xs font-semibold text-slate-400">Bayi</span>
        </p>
        <p className="text-[10px] font-bold text-slate-400 mt-0.5">Son 30 günde sipariş veren</p>
        <div className="mt-1.5 h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${b2bSharePct}%` }} />
        </div>
      </div>
    </div>
  );
}
