"use client";

import { useState, useMemo } from "react";
import {
  FileText, Truck, Receipt, Mail, CreditCard, Plus, Trash2,
  RefreshCw, Copy, Globe, ShieldCheck, Eye, FileCode,
} from "lucide-react";
import { turkeyLocations } from "@/data/turkey-locations";
import type { CurrentAccount } from "@/modules/current-accounts/types";
import {
  type ErpDirection,
  type ErpAddressFields,
  type ErpDispatchFields,
  type ErpEInvoiceFields,
  type ErpCargoFields,
  type ErpCommFields,
  type ErpReferenceEntry,
  PRICE_GROUPS,
  PAYMENT_METHOD_GIB,
} from "./erpDocumentTypes";

export interface ErpBranchOption {
  id: string;
  name: string;
  warehouses?: Array<{ id: string; name: string }>;
}

interface ErpLeftSidebarProps {
  direction: ErpDirection;
  belgeTipi: string;
  activeAccount: CurrentAccount | null;
  accounts: CurrentAccount[];
  onSelectAccount?: (accountId: string) => void;
  branches: ErpBranchOption[];
  // Genel fields
  issueDate: string;
  setIssueDate: (v: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  docNo: string;
  setDocNo: (v: string) => void;
  onRegenerateDocNo: () => void;
  muhasebeDurumu: "GENEL" | "TASLAK" | "ETKISIZ";
  setMuhasebeDurumu: (v: "GENEL" | "TASLAK" | "ETKISIZ") => void;
  branchId: string;
  setBranchId: (v: string) => void;
  warehouseId: string;
  setWarehouseId: (v: string) => void;
  cariIsi: string;
  setCariIsi: (v: string) => void;
  plasiyer: string;
  setPlasiyer: (v: string) => void;
  proje: string;
  setProje: (v: string) => void;
  internalNote: string;
  setInternalNote: (v: string) => void;
  invoiceDescription: string;
  setInvoiceDescription: (v: string) => void;
  specialCode1: string;
  setSpecialCode1: (v: string) => void;
  specialCode2: string;
  setSpecialCode2: (v: string) => void;
  extraExpense: number;
  setExtraExpense: (v: number) => void;
  extraCostAmount: number;
  setExtraCostAmount: (v: number) => void;
  extraCostRate: number;
  setExtraCostRate: (v: number) => void;
  etkisiz: boolean;
  setEtkisiz: (v: boolean) => void;
  updateStock: boolean;
  setUpdateStock: (v: boolean) => void;
  priceGroup: "SALE" | "LIST" | "COST";
  onChangePriceGroup: (v: "SALE" | "LIST" | "COST") => void;
  despatchRefs: ErpReferenceEntry[];
  setDespatchRefs: React.Dispatch<React.SetStateAction<ErpReferenceEntry[]>>;
  orderRefs: ErpReferenceEntry[];
  setOrderRefs: React.Dispatch<React.SetStateAction<ErpReferenceEntry[]>>;
  // Diger
  billingAddr: ErpAddressFields;
  setBillingAddr: React.Dispatch<React.SetStateAction<ErpAddressFields>>;
  shippingAddr: ErpAddressFields;
  setShippingAddr: React.Dispatch<React.SetStateAction<ErpAddressFields>>;
  dispatchInfo: ErpDispatchFields;
  setDispatchInfo: React.Dispatch<React.SetStateAction<ErpDispatchFields>>;
  // E-Fatura
  eInvoice: ErpEInvoiceFields;
  setEInvoice: React.Dispatch<React.SetStateAction<ErpEInvoiceFields>>;
  izibizSeriesOptions: string[];
  onPreviewEInvoice?: (format: "html" | "xml") => void;
  previewLoading?: boolean;
  // Kargo
  cargo: ErpCargoFields;
  setCargo: React.Dispatch<React.SetStateAction<ErpCargoFields>>;
  // Iletisim & Odeme
  comm: ErpCommFields;
  setComm: React.Dispatch<React.SetStateAction<ErpCommFields>>;
  paymentMethod: string;
  setPaymentMethod: (v: string) => void;
}

const INPUT_CLS =
  "w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-500 transition";
const LABEL_CLS = "block text-[11px] font-semibold text-slate-600 mb-1";

export function ErpLeftSidebar(props: ErpLeftSidebarProps) {
  const [mainTab, setMainTab] = useState<"genel" | "diger" | "efatura" | "kargo" | "iletisim">("genel");
  const [digerSubTab, setDigerSubTab] = useState<"fatura" | "teslimat" | "sevk">("fatura");

  const cities = useMemo(
    () => Object.keys(turkeyLocations).sort((a, b) => a.localeCompare(b, "tr")),
    []
  );

  const billingDistricts = useMemo(() => {
    const loc = (turkeyLocations as Record<string, string[]>)[props.billingAddr.city];
    return Array.isArray(loc) ? loc : [];
  }, [props.billingAddr.city]);

  const shippingDistricts = useMemo(() => {
    const loc = (turkeyLocations as Record<string, string[]>)[props.shippingAddr.city];
    return Array.isArray(loc) ? loc : [];
  }, [props.shippingAddr.city]);

  const selectedBranch = useMemo(
    () => props.branches.find((b) => b.id === props.branchId) || props.branches[0],
    [props.branches, props.branchId]
  );

  const addQuickDueDays = (days: number) => {
    const base = props.issueDate ? new Date(props.issueDate) : new Date();
    base.setDate(base.getDate() + days);
    props.setDueDate(base.toISOString().slice(0, 10));
  };

  return (
    <aside className="flex flex-col bg-white border-r border-slate-200 h-full overflow-hidden">
      {/* Ana Sekme Şeridi */}
      <div className="flex items-center border-b border-slate-200 bg-slate-50 px-1.5 pt-1.5 gap-0.5 overflow-x-auto shrink-0">
        {[
          { id: "genel", label: "Genel", icon: null },
          { id: "diger", label: "Diğer", icon: null },
          { id: "efatura", label: "E-Fatura", icon: null },
          { id: "kargo", label: "Kargo", icon: Truck },
          { id: "iletisim", label: "İletişim", icon: Mail },
        ].map((t) => {
          const active = mainTab === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMainTab(t.id as any)}
              className={`px-2.5 py-2 text-[11.5px] font-bold rounded-t-lg border-b-2 transition flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-white text-slate-900 border-emerald-600 shadow-2xs"
                  : "text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* İçerik Gövdesi */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {/* ═══ 1. GENEL SEKMESİ ═══ */}
        {mainTab === "genel" && (
          <>
            <div className="space-y-2">
              <div>
                <label className={LABEL_CLS}>Evrak Tarihi</label>
                <input
                  type="date"
                  value={props.issueDate}
                  onChange={(e) => props.setIssueDate(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-600">Vade Tarihi</label>
                  <div className="flex items-center gap-1">
                    {[
                      { l: "Peşin", d: 0 },
                      { l: "+7g", d: 7 },
                      { l: "+15g", d: 15 },
                      { l: "+30g", d: 30 },
                    ].map((x) => (
                      <button
                        key={x.l}
                        type="button"
                        onClick={() => addQuickDueDays(x.d)}
                        className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                      >
                        {x.l}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  value={props.dueDate}
                  onChange={(e) => props.setDueDate(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Evrak No</label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={props.docNo}
                    onChange={(e) => props.setDocNo(e.target.value)}
                    className={`${INPUT_CLS} font-mono`}
                  />
                  <button
                    type="button"
                    onClick={props.onRegenerateDocNo}
                    title="Yeni Numara Üret"
                    className="px-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <label className={LABEL_CLS}>Muhasebe Durumu</label>
                <select
                  value={props.muhasebeDurumu}
                  onChange={(e) => {
                    const next = e.target.value as "GENEL" | "TASLAK" | "ETKISIZ";
                    props.setMuhasebeDurumu(next);
                    props.setEtkisiz(next === "ETKISIZ");
                  }}
                  className={INPUT_CLS}
                >
                  <option value="GENEL">Genel (Cariye İşle)</option>
                  <option value="TASLAK">Taslak (Cariye İşleme)</option>
                  <option value="ETKISIZ">Etkisiz (Salt Belge)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Şube</label>
                <select
                  value={props.branchId}
                  onChange={(e) => {
                    props.setBranchId(e.target.value);
                    const b = props.branches.find((x) => x.id === e.target.value);
                    if (b?.warehouses?.[0]) props.setWarehouseId(b.warehouses[0].id);
                  }}
                  className={INPUT_CLS}
                >
                  {props.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Depo</label>
                <select
                  value={props.warehouseId}
                  onChange={(e) => props.setWarehouseId(e.target.value)}
                  className={INPUT_CLS}
                >
                  {(selectedBranch?.warehouses || []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                  {(!selectedBranch?.warehouses || selectedBranch.warehouses.length === 0) && (
                    <option value="1">Merkez Depo</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Cari Hesabı</label>
                {props.onSelectAccount && props.accounts.length > 0 ? (
                  <select
                    value={props.activeAccount?.id || ""}
                    onChange={(e) => props.onSelectAccount?.(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="">Cari Seçin...</option>
                    {props.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.cariKod || "CARI"})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={props.activeAccount?.name || "Cari seçilmedi"}
                    className={`${INPUT_CLS} bg-slate-50 text-slate-700 font-semibold`}
                  />
                )}
              </div>
              <div>
                <label className={LABEL_CLS}>Cari İşi / Şube</label>
                <input
                  type="text"
                  placeholder="Proje / şube..."
                  value={props.cariIsi}
                  onChange={(e) => props.setCariIsi(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Plasiyer</label>
                <input
                  type="text"
                  placeholder="Plasiyer seçiniz..."
                  value={props.plasiyer}
                  onChange={(e) => props.setPlasiyer(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Proje</label>
                <input
                  type="text"
                  placeholder="Proje kodu..."
                  value={props.proje}
                  onChange={(e) => props.setProje(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLS}>
                Not <span className="text-[10px] font-bold text-rose-600">(E-FATURADA GÖZÜKMEZ)</span>
              </label>
              <input
                type="text"
                placeholder="Sadece iç muhasebe notu..."
                value={props.internalNote}
                onChange={(e) => props.setInternalNote(e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label className={LABEL_CLS}>
                Açıklama <span className="text-[10px] font-bold text-emerald-700">(BELGEDE YAZILIR)</span>
              </label>
              <textarea
                rows={2}
                placeholder="Fatura / belge üzerinde görünecek notlar..."
                value={props.invoiceDescription}
                onChange={(e) => props.setInvoiceDescription(e.target.value)}
                className={`${INPUT_CLS} resize-none`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Özel Kod 1</label>
                <input
                  type="text"
                  value={props.specialCode1}
                  onChange={(e) => props.setSpecialCode1(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Özel Kod 2</label>
                <input
                  type="text"
                  value={props.specialCode2}
                  onChange={(e) => props.setSpecialCode2(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
            </div>

            {/* Maliyet & Ek Masraf */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-slate-700">Fatura Maliyet Bilgileri</div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Ek Masraf</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={props.extraExpense}
                    onChange={(e) => props.setExtraExpense(Number(e.target.value) || 0)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Ek Maliyet</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={props.extraCostAmount}
                    onChange={(e) => props.setExtraCostAmount(Number(e.target.value) || 0)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Maliyet %</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={props.extraCostRate}
                    onChange={(e) => props.setExtraCostRate(Number(e.target.value) || 0)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>

            {/* Anahtarlar: Etkisiz & Stok Güncelle */}
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                <span className="text-[11px] font-semibold text-slate-700">Etkisiz</span>
                <input
                  type="checkbox"
                  checked={props.etkisiz}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    props.setEtkisiz(checked);
                    props.setMuhasebeDurumu(checked ? "ETKISIZ" : "GENEL");
                  }}
                  className="accent-rose-600"
                />
              </label>
              <label className="flex items-center justify-between px-2.5 py-2 bg-emerald-50/70 border border-emerald-200 rounded-lg cursor-pointer">
                <span className="text-[11px] font-semibold text-emerald-900">Stok Güncelle</span>
                <input
                  type="checkbox"
                  checked={props.updateStock}
                  onChange={(e) => props.setUpdateStock(e.target.checked)}
                  className="accent-emerald-600"
                />
              </label>
            </div>

            {/* Fiyat Grubu */}
            <div>
              <label className={LABEL_CLS}>Fiyat Grubu Seçiniz (Satırlara Uygular)</label>
              <select
                value={props.priceGroup}
                onChange={(e) => props.onChangePriceGroup(e.target.value as any)}
                className={INPUT_CLS}
              >
                {PRICE_GROUPS.map((pg) => (
                  <option key={pg.value} value={pg.value}>
                    {pg.label}
                  </option>
                ))}
              </select>
            </div>

            {/* İrsaliye Referansları */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  props.setDespatchRefs((p) => [
                    ...p,
                    { id: `d-${Date.now()}`, no: "", date: props.issueDate },
                  ])
                }
                className="w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Yeni İrsaliye Bilgisi Ekle
              </button>
              {props.despatchRefs.length === 0 ? (
                <div className="text-[10.5px] text-slate-400 text-center py-1.5 bg-slate-50 rounded border border-dashed border-slate-200">
                  İrsaliye referansı yok
                </div>
              ) : (
                props.despatchRefs.map((ref) => (
                  <div key={ref.id} className="flex gap-1 items-center">
                    <input
                      type="text"
                      placeholder="İrsaliye No"
                      value={ref.no}
                      onChange={(e) =>
                        props.setDespatchRefs((p) =>
                          p.map((x) => (x.id === ref.id ? { ...x, no: e.target.value } : x))
                        )
                      }
                      className={INPUT_CLS}
                    />
                    <input
                      type="date"
                      value={ref.date}
                      onChange={(e) =>
                        props.setDespatchRefs((p) =>
                          p.map((x) => (x.id === ref.id ? { ...x, date: e.target.value } : x))
                        )
                      }
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() => props.setDespatchRefs((p) => p.filter((x) => x.id !== ref.id))}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Sipariş Referansları */}
            <div className="space-y-1.5 pb-2">
              <button
                type="button"
                onClick={() =>
                  props.setOrderRefs((p) => [
                    ...p,
                    { id: `o-${Date.now()}`, no: "", date: props.issueDate },
                  ])
                }
                className="w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Yeni Sipariş Bilgisi Ekle
              </button>
              {props.orderRefs.length === 0 ? (
                <div className="text-[10.5px] text-slate-400 text-center py-1.5 bg-slate-50 rounded border border-dashed border-slate-200">
                  Sipariş referansı yok
                </div>
              ) : (
                props.orderRefs.map((ref) => (
                  <div key={ref.id} className="flex gap-1 items-center">
                    <input
                      type="text"
                      placeholder="Sipariş No"
                      value={ref.no}
                      onChange={(e) =>
                        props.setOrderRefs((p) =>
                          p.map((x) => (x.id === ref.id ? { ...x, no: e.target.value } : x))
                        )
                      }
                      className={INPUT_CLS}
                    />
                    <input
                      type="date"
                      value={ref.date}
                      onChange={(e) =>
                        props.setOrderRefs((p) =>
                          p.map((x) => (x.id === ref.id ? { ...x, date: e.target.value } : x))
                        )
                      }
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() => props.setOrderRefs((p) => p.filter((x) => x.id !== ref.id))}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* ═══ 2. DİĞER SEKMESİ (Fatura Adresi / Teslimat / Sevk) ═══ */}
        {mainTab === "diger" && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              {[
                { id: "fatura", label: "Fatura Adr." },
                { id: "teslimat", label: "Teslimat Adr." },
                { id: "sevk", label: "Sevk" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDigerSubTab(st.id as any)}
                  className={`py-1.5 text-[11px] font-bold rounded-md transition cursor-pointer ${
                    digerSubTab === st.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {digerSubTab === "fatura" && (
              <div className="space-y-2">
                <label className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                  <span className="text-[11px] font-bold text-slate-700">Bu Bilgileri Kullan</span>
                  <input
                    type="checkbox"
                    checked={props.billingAddr.useCustom}
                    onChange={(e) =>
                      props.setBillingAddr((p) => ({ ...p, useCustom: e.target.checked }))
                    }
                  />
                </label>

                {props.activeAccount?.adresler && props.activeAccount.adresler.length > 0 && (
                  <select
                    onChange={(e) => {
                      const adr = props.activeAccount?.adresler?.find((x) => x.id === e.target.value);
                      if (!adr) return;
                      props.setBillingAddr((p) => ({
                        ...p,
                        useCustom: true,
                        title: adr.title || props.activeAccount?.name || "",
                        firstName: adr.firstName || p.firstName,
                        lastName: adr.lastName || p.lastName,
                        city: adr.city || "",
                        district: adr.district || "",
                        town: adr.town || "",
                        neighborhood: adr.neighborhood || "",
                        mobile: adr.mobile || adr.phone || p.mobile,
                        email: adr.email || p.email,
                        address: adr.fullAddress || "",
                        country: adr.country || "TÜRKİYE",
                      }));
                    }}
                    className={INPUT_CLS}
                  >
                    <option value="">Kayıtlı Cari Adresi Seçebilirsiniz...</option>
                    {props.activeAccount.adresler.map((adr) => (
                      <option key={adr.id} value={adr.id}>
                        {adr.title} — {adr.city}/{adr.district}
                      </option>
                    ))}
                  </select>
                )}

                <div>
                  <label className={LABEL_CLS}>Ünvan</label>
                  <input
                    type="text"
                    value={props.billingAddr.title}
                    onChange={(e) => props.setBillingAddr((p) => ({ ...p, title: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Vergi Dairesi</label>
                    <input
                      type="text"
                      value={props.billingAddr.taxOffice}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, taxOffice: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>TC / Vergi No</label>
                    <input
                      type="text"
                      value={props.billingAddr.taxNo}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, taxNo: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Ad</label>
                    <input
                      type="text"
                      value={props.billingAddr.firstName}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, firstName: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Soyad</label>
                    <input
                      type="text"
                      value={props.billingAddr.lastName}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, lastName: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Şehir</label>
                    <select
                      value={props.billingAddr.city}
                      onChange={(e) =>
                        props.setBillingAddr((p) => ({ ...p, city: e.target.value, district: "" }))
                      }
                      className={INPUT_CLS}
                    >
                      <option value="">Seçiniz...</option>
                      {cities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>İlçe</label>
                    <select
                      value={props.billingAddr.district}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, district: e.target.value }))}
                      className={INPUT_CLS}
                    >
                      <option value="">Seçiniz...</option>
                      {billingDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Belde</label>
                    <input
                      type="text"
                      value={props.billingAddr.town}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, town: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Mahalle</label>
                    <input
                      type="text"
                      value={props.billingAddr.neighborhood}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, neighborhood: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Cep</label>
                    <input
                      type="text"
                      value={props.billingAddr.mobile}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, mobile: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Tel</label>
                    <input
                      type="text"
                      value={props.billingAddr.phone}
                      onChange={(e) => props.setBillingAddr((p) => ({ ...p, phone: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Mail</label>
                  <input
                    type="email"
                    value={props.billingAddr.email}
                    onChange={(e) => props.setBillingAddr((p) => ({ ...p, email: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Adres</label>
                  <textarea
                    rows={2}
                    value={props.billingAddr.address}
                    onChange={(e) => props.setBillingAddr((p) => ({ ...p, address: e.target.value }))}
                    className={`${INPUT_CLS} resize-none`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Ülke</label>
                  <input
                    type="text"
                    value={props.billingAddr.country}
                    onChange={(e) => props.setBillingAddr((p) => ({ ...p, country: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            )}

            {digerSubTab === "teslimat" && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => props.setShippingAddr({ ...props.billingAddr, useCustom: true })}
                  className="w-full py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Fatura Adresinden Kopyala
                </button>
                <div>
                  <label className={LABEL_CLS}>Ülke</label>
                  <input
                    type="text"
                    value={props.shippingAddr.country}
                    onChange={(e) => props.setShippingAddr((p) => ({ ...p, country: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Şehir</label>
                    <select
                      value={props.shippingAddr.city}
                      onChange={(e) =>
                        props.setShippingAddr((p) => ({ ...p, city: e.target.value, district: "" }))
                      }
                      className={INPUT_CLS}
                    >
                      <option value="">Seçiniz...</option>
                      {cities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>İlçe</label>
                    <select
                      value={props.shippingAddr.district}
                      onChange={(e) => props.setShippingAddr((p) => ({ ...p, district: e.target.value }))}
                      className={INPUT_CLS}
                    >
                      <option value="">Seçiniz...</option>
                      {shippingDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Belde</label>
                    <input
                      type="text"
                      value={props.shippingAddr.town}
                      onChange={(e) => props.setShippingAddr((p) => ({ ...p, town: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Mahalle</label>
                    <input
                      type="text"
                      value={props.shippingAddr.neighborhood}
                      onChange={(e) => props.setShippingAddr((p) => ({ ...p, neighborhood: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Ünvan</label>
                  <input
                    type="text"
                    value={props.shippingAddr.title}
                    onChange={(e) => props.setShippingAddr((p) => ({ ...p, title: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Adres</label>
                  <textarea
                    rows={2}
                    value={props.shippingAddr.address}
                    onChange={(e) => props.setShippingAddr((p) => ({ ...p, address: e.target.value }))}
                    className={`${INPUT_CLS} resize-none`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Posta Kodu</label>
                    <input
                      type="text"
                      value={props.shippingAddr.postalCode}
                      onChange={(e) => props.setShippingAddr((p) => ({ ...p, postalCode: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Cep</label>
                    <input
                      type="text"
                      value={props.shippingAddr.mobile}
                      onChange={(e) => props.setShippingAddr((p) => ({ ...p, mobile: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Tslm Alan</label>
                  <input
                    type="text"
                    value={props.shippingAddr.receiverName}
                    onChange={(e) => props.setShippingAddr((p) => ({ ...p, receiverName: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Tslm. Eden</label>
                  <input
                    type="text"
                    value={props.shippingAddr.senderName}
                    onChange={(e) => props.setShippingAddr((p) => ({ ...p, senderName: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            )}

            {digerSubTab === "sevk" && (
              <div className="space-y-2">
                <div>
                  <label className={LABEL_CLS}>Fiili Sevk Tarihi</label>
                  <input
                    type="date"
                    value={props.dispatchInfo.date}
                    onChange={(e) => props.setDispatchInfo((p) => ({ ...p, date: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Firma Ünvan</label>
                    <input
                      type="text"
                      placeholder="Taşıyıcı firma"
                      value={props.dispatchInfo.carrierTitle}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, carrierTitle: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Firma VKN</label>
                    <input
                      type="text"
                      placeholder="VKN"
                      value={props.dispatchInfo.carrierVkn}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, carrierVkn: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Şoför Ad</label>
                    <input
                      type="text"
                      value={props.dispatchInfo.driverFirstName}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, driverFirstName: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Şoför Soyad</label>
                    <input
                      type="text"
                      value={props.dispatchInfo.driverLastName}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, driverLastName: e.target.value }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Şoför T.C. No</label>
                  <input
                    type="text"
                    maxLength={11}
                    value={props.dispatchInfo.driverTc}
                    onChange={(e) => props.setDispatchInfo((p) => ({ ...p, driverTc: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Araç Plaka</label>
                    <input
                      type="text"
                      placeholder="25 PKF 2026"
                      value={props.dispatchInfo.plate}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, plate: e.target.value.toUpperCase() }))}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Dorse Plaka</label>
                    <input
                      type="text"
                      value={props.dispatchInfo.trailerPlate}
                      onChange={(e) => props.setDispatchInfo((p) => ({ ...p, trailerPlate: e.target.value.toUpperCase() }))}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Kargo Firması</label>
                  <input
                    type="text"
                    value={props.dispatchInfo.cargoCompany}
                    onChange={(e) => props.setDispatchInfo((p) => ({ ...p, cargoCompany: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Pazaryeri Kampanya Kod</label>
                  <input
                    type="text"
                    value={props.dispatchInfo.campaignCode}
                    onChange={(e) => props.setDispatchInfo((p) => ({ ...p, campaignCode: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ 3. E-FATURA SEKMESİ ═══ */}
        {mainTab === "efatura" && (
          <div className="space-y-2.5">
            {["Teklif", "Sipariş", "Konsinye"].includes(props.belgeTipi) && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[10.5px] font-semibold text-amber-800">
                Seçili belge türü (<b>{props.belgeTipi}</b>) resmi GİB e-Belgesi değildir; kaydettiğinizde cariye taslak/bilgi belgesi olarak kaydedilir.
              </div>
            )}
            <div>
              <label className={LABEL_CLS}>Senaryo</label>
              <select
                value={props.eInvoice.scenario}
                onChange={(e) => props.setEInvoice((p) => ({ ...p, scenario: e.target.value }))}
                className={INPUT_CLS}
              >
                <option value="TEMELFATURA">TEMELFATURA</option>
                <option value="TICARIFATURA">TICARIFATURA</option>
                <option value="EARSIVFATURA">EARSIVFATURA</option>
                <option value="TEMELIRSALIYE">TEMELIRSALIYE</option>
                <option value="IHRACAT">IHRACAT</option>
                <option value="KAMU">KAMU</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>E-Fatura Tip</label>
                <select
                  value={props.eInvoice.invoiceType}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, invoiceType: e.target.value }))}
                  className={INPUT_CLS}
                >
                  <option value="SATIS">SATIS</option>
                  <option value="IADE">IADE</option>
                  <option value="TEVKIFAT">TEVKIFAT</option>
                  <option value="ISTISNA">ISTISNA</option>
                  <option value="OZELMATRAH">OZELMATRAH</option>
                  <option value="SEVK">SEVK</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>E-Arşiv Gönderim Tip</label>
                <select
                  disabled={props.eInvoice.scenario !== "EARSIVFATURA"}
                  value={props.eInvoice.sendType || "ELEKTRONIK"}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, sendType: e.target.value as any }))}
                  className={`${INPUT_CLS} disabled:opacity-50`}
                >
                  <option value="ELEKTRONIK">ELEKTRONİK (Normal / İnternet)</option>
                  <option value="KAGIT">KAĞIT</option>
                </select>
              </div>
            </div>
            <div>
              <label className={LABEL_CLS}>Fatura Seri</label>
              <select
                value={props.eInvoice.seriesPrefix}
                onChange={(e) => props.setEInvoice((p) => ({ ...p, seriesPrefix: e.target.value }))}
                className={INPUT_CLS}
              >
                {props.izibizSeriesOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>E-Fatura No (Boşsa İzibiz Atar)</label>
              <input
                type="text"
                placeholder="Otomatik numara..."
                value={props.eInvoice.invoiceNo}
                onChange={(e) => props.setEInvoice((p) => ({ ...p, invoiceNo: e.target.value }))}
                className={`${INPUT_CLS} font-mono`}
              />
            </div>

            {props.direction === "SATIS" && (
              <label className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <div>
                    <div className="text-[11px] font-bold text-emerald-950">Kaydedince İzibiz&apos;e Gönder</div>
                    <div className="text-[10px] text-emerald-700">e-Fatura / e-Arşiv API taslağı oluşturur</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={props.eInvoice.sendToIzibiz}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, sendToIzibiz: e.target.checked }))}
                  className="accent-emerald-600"
                />
              </label>
            )}

            {props.onPreviewEInvoice && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={props.previewLoading}
                  onClick={() => props.onPreviewEInvoice?.("html")}
                  className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-lg text-[11px] font-extrabold tracking-wide flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {props.previewLoading ? "ÖNİZLENİYOR..." : "E-FATURA ÖNİZLEME"}
                </button>
                <button
                  type="button"
                  disabled={props.previewLoading}
                  onClick={() => props.onPreviewEInvoice?.("xml")}
                  className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition"
                  title="UBL-TR XML Önizle / İndir"
                >
                  <FileCode className="w-3.5 h-3.5" /> XML
                </button>
              </div>
            )}

            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-800">E-Fatura Diğer Bilgiler</span>
                <button
                  type="button"
                  onClick={() =>
                    props.setEInvoice((p) => ({
                      ...p,
                      scenario: "EARSIVFATURA",
                      paymentDate: props.issueDate,
                      paymentMethod: "KREDIKARTI/BANKAKARTI",
                      paymentAgent: "PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş.",
                      carrierName: props.cargo.company || "Sürat Kargo A.Ş.",
                      sendDate: props.issueDate,
                      website: "https://www.pekefe.com",
                    }))
                  }
                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Globe className="w-3 h-3" /> İnternet Bilgilerini Doldur
                </button>
              </div>
              <div>
                <label className={LABEL_CLS}>Ödeme / Vade Tarihi</label>
                <input
                  type="date"
                  value={props.eInvoice.paymentDate}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, paymentDate: e.target.value }))}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Ödeme Şekli</label>
                <select
                  value={props.eInvoice.paymentMethod}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, paymentMethod: e.target.value }))}
                  className={INPUT_CLS}
                >
                  <option value="">Seçiniz...</option>
                  {PAYMENT_METHOD_GIB.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Ödeme Aracı Kurum</label>
                <input
                  type="text"
                  placeholder="Örn: PayTR / Garanti POS"
                  value={props.eInvoice.paymentAgent}
                  onChange={(e) => props.setEInvoice((p) => ({ ...p, paymentAgent: e.target.value }))}
                  className={INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={LABEL_CLS}>Taşıyıcı Firma</label>
                  <input
                    type="text"
                    value={props.eInvoice.carrierName}
                    onChange={(e) => props.setEInvoice((p) => ({ ...p, carrierName: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Taşıyıcı VKN/TCKN</label>
                  <input
                    type="text"
                    value={props.eInvoice.carrierVkn}
                    onChange={(e) => props.setEInvoice((p) => ({ ...p, carrierVkn: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
                <div>
                  <label className={LABEL_CLS}>Gönderim Tarihi</label>
                  <input
                    type="date"
                    value={props.eInvoice.sendDate}
                    onChange={(e) => props.setEInvoice((p) => ({ ...p, sendDate: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Satış Web Sitesi</label>
                  <input
                    type="text"
                    value={props.eInvoice.website}
                    onChange={(e) => props.setEInvoice((p) => ({ ...p, website: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
            </div>
          </div>
        )}

        {/* ═══ 4. KARGO SEKMESİ ═══ */}
        {mainTab === "kargo" && (
          <div className="space-y-2.5">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-slate-600" /> Kargo Bilgileri
              </div>
              <div>
                <label className={LABEL_CLS}>Kargo Seçiniz</label>
                <select
                  value={props.cargo.company}
                  onChange={(e) => {
                    const nextCompany = e.target.value;
                    props.setCargo((p) => ({ ...p, company: nextCompany }));
                    props.setEInvoice((p) => ({ ...p, carrierName: nextCompany }));
                    props.setDispatchInfo((p) => ({ ...p, cargoCompany: nextCompany }));
                  }}
                  className={INPUT_CLS}
                >
                  <option value="Sürat Kargo">Sürat Kargo</option>
                  <option value="Yurtiçi Kargo">Yurtiçi Kargo</option>
                  <option value="MNG Kargo">MNG Kargo</option>
                  <option value="Aras Kargo">Aras Kargo</option>
                  <option value="PTT Kargo">PTT Kargo</option>
                  <option value="HepsiJET">HepsiJET</option>
                  <option value="DHL">DHL</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={LABEL_CLS}>Teslimat Tipi</label>
                  <select
                    value={props.cargo.deliveryType}
                    onChange={(e) => props.setCargo((p) => ({ ...p, deliveryType: e.target.value }))}
                    className={INPUT_CLS}
                  >
                    <option value="Standart Teslimat">Standart Teslimat</option>
                    <option value="Gün İçi Teslimat">Gün İçi Teslimat</option>
                    <option value="Şubeden Teslim">Şubeden Teslim</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>Kargo Boyutu</label>
                  <select
                    value={props.cargo.packageSize}
                    onChange={(e) => props.setCargo((p) => ({ ...p, packageSize: e.target.value }))}
                    className={INPUT_CLS}
                  >
                    <option value="Paket">Paket</option>
                    <option value="Koli">Koli</option>
                    <option value="Palet">Palet</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={LABEL_CLS}>Kargo Teslim Tipi</label>
                  <select
                    value={props.cargo.pickupType}
                    onChange={(e) => props.setCargo((p) => ({ ...p, pickupType: e.target.value }))}
                    className={INPUT_CLS}
                  >
                    <option value="Adresten Alım">Adresten Alım</option>
                    <option value="Şubeye Teslim">Şubeye Teslim</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>Ödeme Tipi</label>
                  <select
                    value={props.cargo.payerType}
                    onChange={(e) => props.setCargo((p) => ({ ...p, payerType: e.target.value }))}
                    className={INPUT_CLS}
                  >
                    <option value="Gönderici Ödemeli">Gönderici Ödemeli</option>
                    <option value="Alıcı Ödemeli">Alıcı Ödemeli</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 items-end">
                <div>
                  <label className={LABEL_CLS}>Desi</label>
                  <input
                    type="text"
                    value={props.cargo.desi}
                    onChange={(e) => props.setCargo((p) => ({ ...p, desi: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Kg</label>
                  <input
                    type="text"
                    value={props.cargo.kg}
                    onChange={(e) => props.setCargo((p) => ({ ...p, kg: e.target.value }))}
                    className={INPUT_CLS}
                  />
                </div>
                <label className="flex items-center gap-1.5 pb-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.cargo.cashOnDelivery}
                    onChange={(e) => props.setCargo((p) => ({ ...p, cashOnDelivery: e.target.checked }))}
                  />
                  <span className="text-[10.5px] font-semibold text-slate-700">Kapıda Ödeme</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* ═══ 5. İLETİŞİM & ÖDEME SEKMESİ ═══ */}
        {mainTab === "iletisim" && (
          <div className="space-y-3">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-600" /> Ödeme & Tahsilat Yöntemi
              </div>
              <select
                value={props.paymentMethod}
                onChange={(e) => props.setPaymentMethod(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="Açık Hesap">Açık Hesap (Cari Bakiye / Vadeli)</option>
                <option value="Banka Havalesi">Banka Havalesi / EFT</option>
                <option value="Kredi Kartı">Kredi Kartı / POS</option>
                <option value="Nakit">Nakit Kasa</option>
                <option value="Çek / Senet">Çek / Senet</option>
              </select>
            </div>

            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-600" /> SMS Bilgilendirme
              </div>
              <input
                type="text"
                placeholder="GSM Numarası"
                value={props.comm.smsPhone}
                onChange={(e) => props.setComm((p) => ({ ...p, smsPhone: e.target.value }))}
                className={INPUT_CLS}
              />
              <textarea
                rows={2}
                placeholder="SMS metni..."
                value={props.comm.smsText}
                onChange={(e) => props.setComm((p) => ({ ...p, smsText: e.target.value }))}
                className={`${INPUT_CLS} resize-none`}
              />
              <label className="flex items-center justify-between text-[11px] font-semibold text-slate-500 cursor-not-allowed">
                <span>Kaydedince Otomatik SMS Gönder (Pasif)</span>
                <input
                  type="checkbox"
                  disabled
                  checked={false}
                  onChange={() => {}}
                />
              </label>
              <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                SMS sağlayıcı entegrasyonu henüz tanımlanmadı; bilgilendirme için aşağıdaki e-posta gönderimini kullanabilirsiniz.
              </p>
            </div>

            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-600" /> E-Posta Bilgilendirme
              </div>
              <input
                type="email"
                placeholder="Alıcı e-posta adresi..."
                value={props.comm.emailAddress}
                onChange={(e) => props.setComm((p) => ({ ...p, emailAddress: e.target.value }))}
                className={INPUT_CLS}
              />
              <textarea
                rows={2}
                placeholder="E-Posta açıklama notu..."
                value={props.comm.emailText}
                onChange={(e) => props.setComm((p) => ({ ...p, emailText: e.target.value }))}
                className={`${INPUT_CLS} resize-none`}
              />
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.comm.sendEArchiveMail}
                    onChange={(e) => props.setComm((p) => ({ ...p, sendEArchiveMail: e.target.checked }))}
                  />
                  e-Arşiv Mail Gön.
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.comm.sendNormalMail}
                    onChange={(e) => props.setComm((p) => ({ ...p, sendNormalMail: e.target.checked }))}
                  />
                  Normal Mail Gön.
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
