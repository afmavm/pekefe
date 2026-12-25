"use client";

import React, { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  X,
  CheckCircle2,
  Printer,
  Edit3,
  RotateCcw,
  Truck,
  Barcode,
  Lock,
  Unlock,
  TrendingUp,
  AlertTriangle,
  ExternalLink,
  History,
  FileText,
  Package,
  ShieldAlert,
} from "lucide-react";
import { Order } from "@/context/OrderContext";
import { CurrentAccount } from "@/context/FinanceContext";
import { pickBestAddress, pickBestPhone } from "@/lib/order-address";
import { buildCarrierTrackingUrl } from "@/lib/cargo-tracking-url";
import {
  getOrderErpDetailAction,
  reserveOrReleaseOrderStockAction,
  generateCargoShipmentAction,
  type OrderErpDetailResult,
} from "../server/erpOrderActions";
import { extractCarrierAndChannel } from "../utils/orderHelpers";
import {
  calculateLogisticDetailsClient,
  calculateTaxBreakdownClient,
  getStatusBadgeStyle,
  parseOrderSummaryClient,
} from "../utils/orderParsers";
import { OrderFulfillmentWidget } from "./OrderFulfillmentWidget";

type DrawerTabKey = "general" | "items" | "client" | "logistic" | "timeline";

interface OrderDetailDrawerProps {
  order: Order | null;
  clientAcc?: CurrentAccount;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: string) => Promise<void>;
  onConfirmPayment: (order: Order) => Promise<void>;
  confirmingPaymentId: string | null;
  onPrintReceipt: (order: Order) => void;
  onPrintKargoLabel: (order: Order) => void;
  onOpenCancelModal: (order: Order) => void;
  onOpenEditModal: (order: Order) => void;
  onOpenRmaModal: (order: Order) => void;
  onRefreshOrders: () => Promise<void> | void;
}

export function OrderDetailDrawer({
  order,
  clientAcc,
  onClose,
  onUpdateStatus,
  onConfirmPayment,
  confirmingPaymentId,
  onPrintReceipt,
  onPrintKargoLabel,
  onOpenCancelModal,
  onOpenEditModal,
  onOpenRmaModal,
  onRefreshOrders,
}: OrderDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTabKey>("general");
  const [erpDetail, setErpDetail] = useState<OrderErpDetailResult | null>(null);
  const [loadingErp, setLoadingErp] = useState(true);
  const [reservingStock, setReservingStock] = useState(false);
  const [generatingCargo, setGeneratingCargo] = useState(false);
  const [issuingNes, setIssuingNes] = useState(false);
  const [selectedCarrier, setSelectedCarrier] = useState(() =>
    order
      ? extractCarrierAndChannel(order.summary, order.cargoCompany, order.trackingNo, order.type).carrier ||
        "Sürat Kargo"
      : "Sürat Kargo"
  );

  const clientAccountId = (order as any)?.currentAccountId || clientAcc?.id;

  const fetchErpSnapshot = useCallback(async () => {
    if (!order) return null;
    return getOrderErpDetailAction({
      orderId: order.id,
      orderNumber: order.orderNumber,
      currentAccountId: clientAccountId,
      email: order.email,
      summary: order.summary,
      amount: order.amount,
      shippingFee: order.shippingFee,
      type: order.type,
      method: order.method,
      items: order.items,
    });
  }, [order, clientAccountId]);

  const loadErpDetail = useCallback(async () => {
    if (!order) return;
    setLoadingErp(true);
    try {
      const res = await fetchErpSnapshot();
      if (res) setErpDetail(res);
    } catch {
      // ignore
    } finally {
      setLoadingErp(false);
    }
  }, [order, fetchErpSnapshot]);

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    fetchErpSnapshot()
      .then((res) => {
        if (!cancelled && res) setErpDetail(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingErp(false);
      });
    return () => {
      cancelled = true;
    };
  }, [order, fetchErpSnapshot]);

  if (!order) return null;

  const badge = getStatusBadgeStyle(order.status);
  const parsedItems = parseOrderSummaryClient(
    order.summary,
    order.amount,
    order.items,
    order.shippingFee,
    order.cargoCompany
  );
  const taxBreakdown = calculateTaxBreakdownClient(parsedItems, order.amount);
  const logistics = calculateLogisticDetailsClient(order.summary, parsedItems, order.items);
  const { carrier, trackingNo, channelLabel } = extractCarrierAndChannel(
    order.summary,
    order.cargoCompany,
    order.trackingNo,
    order.type
  );
  const trackingUrl = trackingNo ? buildCarrierTrackingUrl(carrier, trackingNo) : null;
  const resolvedAddress = pickBestAddress(order.address, clientAcc?.address) || "Açık adres bulunmamaktadır.";
  const resolvedPhone = pickBestPhone(order.phone, clientAcc?.phone) || "Belirtilmedi";

  const handleReserveToggle = async () => {
    if (!erpDetail) return;
    setReservingStock(true);
    try {
      const mode = erpDetail.stockReservedForOrder ? "release" : "reserve";
      const res = await reserveOrReleaseOrderStockAction({
        orderId: order.id,
        mode,
        items: parsedItems
          .filter((i) => !i.isShipping)
          .map((i) => ({ sku: i.sku, name: i.name, quantity: i.quantity })),
      });
      if (res.success) {
        toast.success(
          mode === "reserve"
            ? "Sipariş kalemleri için depo stoğu rezerve edildi."
            : "Siparişe ait stok rezervasyonu serbest bırakıldı."
        );
        await loadErpDetail();
      } else {
        toast.error(res.error || "Stok rezervasyonu güncellenemedi.");
      }
    } finally {
      setReservingStock(false);
    }
  };

  const handleGenerateCargo = async (markShipped: boolean) => {
    setGeneratingCargo(true);
    try {
      const res = await generateCargoShipmentAction({
        orderId: order.id,
        orderNumber: order.orderNumber,
        carrierName: selectedCarrier,
        markShipped,
      });
      if (res.success) {
        toast.success(`Kargo barkodu üretildi: ${res.trackingNumber}`);
        await onRefreshOrders();
        await loadErpDetail();
      } else {
        toast.error(res.error || "Kargo gönderisi oluşturulamadı.");
      }
    } finally {
      setGeneratingCargo(false);
    }
  };

  const handleIssueNesInvoice = async () => {
    setIssuingNes(true);
    try {
      const res = await fetch("/api/integrations/efatura", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const providerName =
          data.provider === "IZIBIZ" ? "İzibiz" : data.provider === "NES" ? "NES" : "";
        toast.success(
          providerName
            ? `${providerName} ${data.documentKind === "EFATURA" ? "e-Fatura" : "e-Arşiv"} kesildi (${data.documentNumber || data.data?.invoiceNumber})`
            : `Yerel taslak fatura oluşturuldu (${data.documentNumber || data.data?.invoiceNumber})`
        );
        await onRefreshOrders();
        await loadErpDetail();
      } else {
        toast.error(data.error || "e-Belge gönderilemedi.");
      }
    } catch {
      toast.error("e-Belge API bağlantısında hata oluştu.");
    } finally {
      setIssuingNes(false);
    }
  };

  const tabs: Array<{ key: DrawerTabKey; label: string }> = [
    { key: "general", label: "Genel" },
    { key: "items", label: "Kalemler & Stok" },
    { key: "client", label: "Cari & Faturalar" },
    { key: "logistic", label: "Lojistik" },
    { key: "timeline", label: "Tarihçe (Audit)" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs shrink-0 ${
                order.type === "B2B"
                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                  : "bg-indigo-100 text-indigo-800 border border-indigo-200"
              }`}
            >
              {order.type}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-black text-slate-900 font-outfit">#{order.orderNumber}</h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border ${badge.bg} ${badge.text} ${badge.border}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                  {order.status}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 truncate">
                {order.client} · {order.date} · {channelLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenEditModal(order)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 hover:border-amber-400 text-slate-700 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Siparişi Düzenle"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">Düzenle</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenRmaModal(order)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 hover:border-purple-400 text-slate-700 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Kısmi İade / Alacak Dekontu"
            >
              <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
              <span className="hidden sm:inline">RMA / İade</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-2.5 border-b border-slate-100 flex items-center gap-4 overflow-x-auto no-scrollbar bg-white shrink-0">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`pb-2.5 text-xs font-black tracking-tight transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === t.key
                  ? "text-orange-600 border-orange-500"
                  : "text-slate-400 border-transparent hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === "general" && (
            <div className="space-y-4">
              {erpDetail?.cariFinance?.isRiskExceeded && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-black text-rose-800">
                      {erpDetail.cariFinance.blokeDurumu
                        ? "CARİ HESAP BLOKELİ!"
                        : "RİSK / KREDİ LİMİTİ AŞILDI!"}
                    </p>
                    <p className="text-rose-700 mt-0.5">
                      Güncel Bakiye: ₺{erpDetail.cariFinance.balance.toLocaleString("tr-TR")} / Limit: ₺
                      {erpDetail.cariFinance.riskLimit.toLocaleString("tr-TR")}. Sevkiyat öncesi tahsilat veya yönetici onayı gerekir.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Genel Toplam</p>
                  <p className="text-lg font-black text-slate-900 mt-1 font-outfit">
                    ₺{taxBreakdown.grandTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{order.method || "Kredi Kartı"}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">KDV Ayrımı (%1 / %20)</p>
                  <p className="text-xs font-black text-slate-800 mt-1.5">
                    Gıda (%1): ₺{taxBreakdown.vat1.toFixed(2)}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 mt-0.5">
                    Kargo (%20): ₺{taxBreakdown.vat20.toFixed(2)}
                  </p>
                </div>

                <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200/70 col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Tahmini Net Kâr
                  </p>
                  <p className="text-lg font-black text-emerald-800 mt-1 font-outfit">
                    {loadingErp
                      ? "..."
                      : `₺${(erpDetail?.profitability.netProfit || 0).toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}`}
                  </p>
                  <p className="text-[10px] font-bold text-emerald-700 mt-0.5">
                    Marj: %{erpDetail?.profitability.marginPercent ?? 0}
                  </p>
                </div>
              </div>

              {/* Hızlı Operasyon & Ödeme Onayı */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-700">Operasyon Durumu</span>
                  {erpDetail && (
                    <button
                      type="button"
                      disabled={reservingStock}
                      onClick={handleReserveToggle}
                      className={`px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 border cursor-pointer transition ${
                        erpDetail.stockReservedForOrder
                          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                      }`}
                    >
                      {erpDetail.stockReservedForOrder ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      <span>
                        {reservingStock
                          ? "İşleniyor..."
                          : erpDetail.stockReservedForOrder
                            ? "Stok Rezervini Çöz"
                            : "Stoku Rezerve Et"}
                      </span>
                    </button>
                  )}
                </div>

                {order.method?.toLowerCase().includes("havale") &&
                  !order.status.toLowerCase().includes("onaylandı") &&
                  !order.status.toLowerCase().includes("iptal") &&
                  !order.status.toLowerCase().includes("teslim") && (
                    <button
                      type="button"
                      disabled={confirmingPaymentId === order.id}
                      onClick={() => onConfirmPayment(order)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {confirmingPaymentId === order.id
                          ? "Onaylanıyor..."
                          : "Banka Havalesi Ödemesini Onayla & Tahsilat İşle"}
                      </span>
                    </button>
                  )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    "Ödeme Onaylandı",
                    "Hazırlanıyor",
                    "Paketlendi",
                    "Faturalandı",
                    "Kargolandı",
                    "Teslim Edildi",
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onUpdateStatus(order.id, s)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all border cursor-pointer ${
                        order.status === s
                          ? "bg-orange-600 text-white border-orange-600 shadow-xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <OrderFulfillmentWidget
                orderId={order.id}
                onCompleted={async () => {
                  await onRefreshOrders();
                  await loadErpDetail();
                }}
              />
            </div>
          )}

          {activeTab === "items" && (
            <div className="space-y-4">
              {/* Kalemler & Depo/Lot Durumu */}
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-600 uppercase flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-orange-500" /> Sipariş Kalemleri &amp; Depo/Lot
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    Ara Toplam: ₺{taxBreakdown.subtotal.toFixed(2)} + KDV: ₺{taxBreakdown.totalVat.toFixed(2)}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {parsedItems.map((it, idx) => {
                    const st = erpDetail?.stockStatus.find((s) => s.name === it.name);
                    return (
                      <div key={idx} className="p-3.5 space-y-1.5 hover:bg-slate-50/60">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-black text-slate-800">{it.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {it.measure} · {it.quantity} Adet × ₺{it.price.toFixed(2)} (KDV %{it.taxRate})
                            </p>
                          </div>
                          <span className="text-xs font-black text-slate-900">
                            ₺{(it.price * it.quantity).toFixed(2)}
                          </span>
                        </div>
                        {st && !it.isShipping && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                                st.availableStock >= st.orderedQty
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              Depo ({st.warehouseName}): {st.availableStock} Mevcut · {st.reservedStock} Rezerve
                              {st.rack ? ` · Raf ${st.rack}` : ""}
                            </span>
                            {st.recentLots.map((lot, li) => (
                              <span
                                key={li}
                                className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200"
                              >
                                {lot.lotCode}
                                {lot.expiryDate ? ` (SKT: ${lot.expiryDate})` : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Kârlılık ve Maliyet (COGS) Kartı */}
              {erpDetail && (
                <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-400" /> Sipariş Kârlılık &amp; Marj Analizi
                    </span>
                    <span className="text-xs font-black text-emerald-400">
                      Net Marj: %{erpDetail.profitability.marginPercent}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-400">Gıda Net Hasılat</p>
                      <p className="font-black text-white mt-0.5">
                        ₺{erpDetail.profitability.foodNetRevenue.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Ürün Maliyeti (COGS)</p>
                      <p className="font-black text-amber-400 mt-0.5">
                        -₺{erpDetail.profitability.cogsTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Tahmini POS &amp; Paket</p>
                      <p className="font-black text-slate-300 mt-0.5">
                        -₺
                        {(
                          erpDetail.profitability.estimatedPosFee + erpDetail.profitability.estimatedPackagingCost
                        ).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Net Katkı Payı</p>
                      <p
                        className={`font-black mt-0.5 ${
                          erpDetail.profitability.netProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        ₺{erpDetail.profitability.netProfit.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  {erpDetail.profitability.hasMissingCosts && (
                    <p className="text-[10px] text-amber-300 flex items-center gap-1 pt-1">
                      <AlertTriangle className="w-3 h-3" /> Bazı ürün kartlarında alış maliyeti (cost) 0 girilmiş; gerçek kâr için ürün maliyetlerini tamamlayın.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "client" && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Alıcı &amp; İletişim</p>
                <p className="font-black text-sm text-slate-900">{order.client}</p>
                <p className="text-slate-600 font-medium">{resolvedAddress}</p>
                <p className="text-slate-600">
                  <b>Tel:</b> {resolvedPhone} · <b>E-posta:</b> {order.email || clientAcc?.email || "-"}
                </p>
                {order.type === "B2B" && (
                  <p className="text-slate-600">
                    <b>VKN/TCKN:</b> {order.taxId || clientAcc?.taxId || "-"} · <b>Vergi Dairesi:</b>{" "}
                    {order.taxOffice || clientAcc?.taxOffice || "-"}
                  </p>
                )}
              </div>

              {/* Gerçek B2B / B2C Cari Finans Kartı (Sıfır Sahte Veri) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">
                    {erpDetail?.cariFinance.hasAccount
                      ? `Cari Hesap Özeti (${erpDetail.cariFinance.cariKod || "Kayıtlı Cari"})`
                      : "Müşteri Finans Özeti"}
                  </span>
                  {erpDetail?.cariFinance.blokeDurumu && (
                    <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded-full text-[10px] font-black">
                      BLOKELİ CARİ
                    </span>
                  )}
                </div>

                {loadingErp ? (
                  <p className="text-xs text-slate-400">Canlı cari verileri yükleniyor...</p>
                ) : erpDetail?.cariFinance.hasAccount ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-400">Güncel Cari Bakiye</p>
                        <p className="text-sm font-black text-slate-900 mt-0.5">
                          ₺{erpDetail.cariFinance.balance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Risk Limiti</p>
                        <p className="text-sm font-black text-slate-900 mt-0.5">
                          {erpDetail.cariFinance.riskLimit > 0
                            ? `₺${erpDetail.cariFinance.riskLimit.toLocaleString("tr-TR")}`
                            : "Limitsiz"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Risk Kullanımı</p>
                        <p className="text-sm font-black text-orange-600 mt-0.5">
                          %{erpDetail.cariFinance.usedRiskPercent}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Vade &amp; Açık Fatura</p>
                        <p className="text-sm font-black text-slate-900 mt-0.5">
                          {erpDetail.cariFinance.vadeGun > 0 ? `${erpDetail.cariFinance.vadeGun} Gün` : "Peşin"} (
                          {erpDetail.cariFinance.openInvoiceCount})
                        </p>
                      </div>
                    </div>
                    {erpDetail.cariFinance.riskLimit > 0 && (
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            erpDetail.cariFinance.isRiskExceeded ? "bg-rose-500" : "bg-amber-500"
                          }`}
                          style={{ width: `${erpDetail.cariFinance.usedRiskPercent}%` }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Bu sipariş misafir / bireysel perakende (B2C) sipariştir; açık cari kredi hesabı tanımlı değildir.
                  </p>
                )}
              </div>

              {/* Siparişe Bağlı Kesilmiş Faturalar */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" /> Siparişe Bağlı Faturalar / Alacak Dekontları
                  </p>
                  <button
                    type="button"
                    disabled={issuingNes}
                    onClick={handleIssueNesInvoice}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-[11px] font-black cursor-pointer shadow-xs"
                  >
                    {issuingNes ? "e-Belge İletiliyor..." : "e-Fatura / e-Arşiv Kes"}
                  </button>
                </div>
                {erpDetail?.invoices && erpDetail.invoices.length > 0 ? (
                  <div className="space-y-2">
                    {erpDetail.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs"
                      >
                        <div>
                          <p className="font-black text-slate-800">
                            {inv.type} · #{inv.id.slice(-8).toUpperCase()}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(inv.date).toLocaleDateString("tr-TR")} · Durum: {inv.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900">
                            ₺{inv.totalAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                          </span>
                          <button
                            type="button"
                            onClick={() => window.open(`/api/integrations/efatura/pdf?id=${inv.id}`, "_blank")}
                            className="p-1.5 bg-white border border-slate-200 hover:border-blue-400 rounded-lg text-blue-600 cursor-pointer"
                            title="Fatura Önizle / PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open(`/api/integrations/efatura/pdf?id=${inv.id}&source=nes&format=pdf`, "_blank")}
                            className="px-2 py-1 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg text-[10px] font-black text-blue-700 cursor-pointer"
                            title="NES Resmi PDF İndir"
                          >
                            NES PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open(`/api/integrations/efatura/pdf?id=${inv.id}&source=nes&format=xml`, "_blank")}
                            className="px-2 py-1 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-lg text-[10px] font-black text-slate-700 cursor-pointer"
                            title="NES UBL XML İndir"
                          >
                            XML
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Bu sipariş için henüz resmî fatura kesilmemiş.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === "logistic" && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-orange-500" /> Lojistik &amp; Koli Özeti
                  </h4>
                  <span className="text-[10px] font-bold text-slate-500">{channelLabel}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl text-xs">
                  <div>
                    <p className="text-[10px] text-slate-400">Tahmini Koli</p>
                    <p className="font-black text-slate-900 mt-0.5">{logistics.koli} Koli</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Net Ağırlık</p>
                    <p className="font-black text-slate-900 mt-0.5">{logistics.netWeight} kg</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Brüt / Desi</p>
                    <p className="font-black text-slate-900 mt-0.5">
                      {logistics.weight} kg / {logistics.desi} Desi
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Toplam Parça</p>
                    <p className="font-black text-slate-900 mt-0.5">{logistics.totalPieces} Adet</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3">
                <p className="text-xs font-black flex items-center gap-1.5">
                  <Barcode className="w-4 h-4 text-amber-400" /> Otomatik Kargo Barkodu &amp; Takip Üretimi
                </p>
                <div className="flex flex-wrap gap-2 items-center">
                  <select
                    value={selectedCarrier}
                    onChange={(e) => setSelectedCarrier(e.target.value)}
                    className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-white"
                  >
                    <option value="Sürat Kargo">Sürat Kargo</option>
                    <option value="Yurtiçi Kargo">Yurtiçi Kargo</option>
                    <option value="Aras Kargo">Aras Kargo</option>
                    <option value="MNG Kargo">MNG Kargo</option>
                    <option value="PTT Kargo">PTT Kargo</option>
                  </select>
                  <button
                    type="button"
                    disabled={generatingCargo}
                    onClick={() => handleGenerateCargo(false)}
                    className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs cursor-pointer disabled:opacity-50"
                  >
                    {generatingCargo ? "Üretiliyor..." : "Barkod / Takip Kodu Üret"}
                  </button>
                  <button
                    type="button"
                    disabled={generatingCargo}
                    onClick={() => handleGenerateCargo(true)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs cursor-pointer disabled:opacity-50"
                  >
                    Kargoya Ver &amp; Bildir
                  </button>
                </div>

                {trackingNo && (
                  <div className="flex items-center justify-between bg-slate-800 p-3 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400">Aktif Takip No ({carrier}): </span>
                      <span className="font-mono font-black text-amber-400">{trackingNo}</span>
                    </div>
                    {trackingUrl && (
                      <a
                        href={trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 font-bold flex items-center gap-1 hover:underline"
                      >
                        Takip Et <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onPrintKargoLabel(order)}
                  className="py-3 bg-white border border-slate-200 hover:border-orange-400 rounded-2xl text-xs font-black text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Barcode className="w-4 h-4 text-orange-600" />
                  <span>Barkodlu Kargo Etiketi</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPrintReceipt(order)}
                  className="py-3 bg-white border border-slate-200 hover:border-slate-400 rounded-2xl text-xs font-black text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-700" />
                  <span>Sipariş Fişi (PDF)</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "timeline" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-4 h-4 text-orange-500" /> Gerçek Denetim İzi (System Audit Log)
                </h4>
                <button
                  type="button"
                  onClick={loadErpDetail}
                  className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                >
                  Yenile
                </button>
              </div>

              {loadingErp ? (
                <p className="text-xs text-slate-400">Denetim kayıtları yükleniyor...</p>
              ) : (
                <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {erpDetail?.timeline && erpDetail.timeline.length > 0 ? (
                    erpDetail.timeline.map((ev) => (
                      <div key={ev.id} className="relative">
                        <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-orange-100 border-2 border-white flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-orange-600" />
                        </div>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-slate-800">{ev.action}</span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {new Date(ev.createdAt).toLocaleString("tr-TR")}
                            </span>
                          </div>
                          {ev.note && <p className="text-xs text-slate-600 mt-1">{ev.note}</p>}
                          <p className="text-[10px] font-bold text-slate-400 mt-1">
                            Operatör: {ev.actorName} ({ev.source})
                          </p>
                        </div>
                      </div>
                    ))
                  ) : null}

                  {/* Başlangıç Sipariş Oluşturma Kaydı */}
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-slate-500" />
                    </div>
                    <div className="bg-white border border-slate-100 rounded-xl p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Sipariş Oluşturuldu ({channelLabel})</span>
                        <span className="text-[10px] text-slate-400">{order.date}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Müşteri: {order.client} · Ödeme: {order.method || "-"} · Durum: {order.status}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenCancelModal(order)}
            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black cursor-pointer"
          >
            Siparişi İptal Et
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintKargoLabel(order)}
              className="px-3.5 py-2 bg-white border border-slate-200 hover:border-orange-300 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Barcode className="w-4 h-4 text-orange-600" /> Kargo Etiketi
            </button>
            <button
              type="button"
              onClick={() => onPrintReceipt(order)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Fiş Yazdır
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
