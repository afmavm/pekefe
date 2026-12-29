"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { formatCurrency, parseTurkishCurrency } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { TahsilatForm } from "./components/TahsilatForm";
import { ErpDocumentWorkspace } from "@/components/admin/erp/ErpDocumentWorkspace";
import { 
  Plus, Search, Edit2, Trash2, Filter, Eye, FileText, 
  TrendingUp, TrendingDown, CheckSquare, Square, CheckCircle, 
  AlertTriangle, Upload, Globe, CreditCard, UserCheck, 
  Trash, MessageCircle, Mail, Landmark, X, Download, ShieldCheck,
  Building, ChevronRight, RefreshCw, Paperclip, Lock, Unlock,
  FileSearch, ShieldAlert, BadgeCheck, Loader2, Zap, Printer,
  Phone, User
} from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { turkeyLocations } from "@/data/turkey-locations";
import { useSearchParams } from "next/navigation";
import { escapeHtml } from "@/lib/sanitize-html";

import type { Address, CurrentAccount } from "@/modules/current-accounts/types";
import { sayiyiYaziyaCevir, getReceiptNo } from "@/modules/current-accounts/helpers";
import { printCariReceipt, downloadCariReceiptPDF } from "@/modules/current-accounts/cariReceiptDocuments";

export default function CariPage() {
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const [accounts, setAccounts] = useState<CurrentAccount[]>([]);
  const cities = Object.keys(turkeyLocations).sort((a, b) => a.localeCompare(b, 'tr'));
  const [loading, setLoading] = useState(true);
  
  const view = searchParams ? searchParams.get("view") : null;

  // Search & Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [platformFilter, setPlatformFilter] = useState(
    view === "b2b" || view === "risk" ? "PEKEFE_B2B" : "ALL"
  );
  const [balanceSegmentFilter, setBalanceSegmentFilter] = useState<"ALL" | "DEBTORS" | "CREDITORS" | "B2B" | "RISK">(
    view === "b2b" ? "B2B" : view === "risk" ? "RISK" : "ALL"
  );
  const [accountSort, setAccountSort] = useState<"NAME" | "DEBT_DESC" | "CREDIT_FIRST">("NAME");
  const activeAccountIdRef = useRef<string | null>(queryId || null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Active Detail Account
  const [activeAccount, setActiveAccount] = useState<CurrentAccount | null>(null);
  const [activeTab, setActiveTab] = useState<"general" | "commercial" | "ledger" | "orders" | "files" | "audit">("general");
  const [commLoading, setCommLoading] = useState<string | null>(null);
  const [ekstreMenuOpen, setEkstreMenuOpen] = useState(false);
  const ekstreMenuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commInFlightRef = useRef(false);
  const lastCommSentRef = useRef<Record<string, number>>({});

  // Muhasebe modu: /muhasebe/cari (view parametresi yok)
  // CRM modu: /admin/dealers?view=general veya ?view=b2b
  const isMuhasebeMod = !view;

  useEffect(() => {
    if (view === "risk") {
      setPlatformFilter("PEKEFE_B2B");
      setBalanceSegmentFilter("RISK");
      setActiveTab("commercial");
    } else if (view === "b2b") {
      setPlatformFilter("PEKEFE_B2B");
      setBalanceSegmentFilter("B2B");
      setActiveTab("general");
    } else if (view === "general") {
      setPlatformFilter("ALL");
      setBalanceSegmentFilter("ALL");
      setActiveTab("general");
    } else {
      // /muhasebe/cari — Muhasebe modunda Hareketler (ekstre) varsayılan sekme
      setPlatformFilter("ALL");
      setBalanceSegmentFilter("ALL");
      setActiveTab("ledger");
    }
  }, [view]);

  // Modal active tab state
  const [modalActiveTab, setModalActiveTab] = useState<string>("genel");
  const [isKodLocked, setIsKodLocked] = useState(true);

  const [cariTipleri, setCariTipleri] = useState<Array<{ value: string; label: string }>>([
    { value: "MUSTERI", label: "Müşteri" },
    { value: "BAYI", label: "Bayi / Kurumsal" },
    { value: "TEDARIKCI", label: "Tedarikçi" },
    { value: "B2C", label: "Bireysel (B2C)" },
    { value: "ALICI_SATICI", label: "Alıcı / Satıcı" },
    { value: "PERSONEL", label: "Personel" },
    { value: "SANAL_PAZAR", label: "Sanal Pazar" },
    { value: "KURUM", label: "Kurum" },
  ]);
  const [showNewTipInput, setShowNewTipInput] = useState(false);
  const [newTipText, setNewTipText] = useState("");
  const [b2bSubTab, setB2bSubTab] = useState<"kullanici" | "ayarlar">("kullanici");
  const [showPassword, setShowPassword] = useState(false);
  const [b2bUserForm, setB2bUserForm] = useState({ adSoyad: "", email: "", password: "", isActive: true });

  // Validation states
  const [vknError, setVknError] = useState("");
  const [tcknError, setTcknError] = useState("");
  const [gibLoading, setGibLoading] = useState(false);
  const [merniLoading, setMernisLoading] = useState(false);
  const [gibResult, setGibResult] = useState<{ efatura: boolean; earsiv: boolean; mesaj: string } | null>(null);
  const [mernisResult, setMernisResult] = useState<{ valid: boolean; mesaj: string } | null>(null);

  // Modals
  const [isCariModalOpen, setIsCariModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [cariSaving, setCariSaving] = useState(false);
  const [contractUploading, setContractUploading] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<any | null>(null);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const contractFileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  
  // Slide-over drawer for Invoice Details
  const [isInvoiceDrawerOpen, setIsInvoiceDrawerOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  // Exchange rate dynamic calculation
  const [activeCurrencyView, setActiveCurrencyView] = useState<"TRY" | "USD" | "EUR">("TRY");
  const exchangeRates = { TRY: 1.0, USD: 34.20, EUR: 36.80 };

  // Forms
  const [formData, setFormData] = useState({
    name: "", type: "MUSTERI", cariTipi: "CORPORATE",
    ad: "", soyad: "", tckn: "", dogumTarihi: "",
    taxNo: "", taxId: "", taxOffice: "", mersisNo: "",
    yetkiliKisi: "", webSitesi: "", phone: "", email: "", address: "",
    currency: "TRY", openingBalance: 0, balance: 0,
    discountRate: 0, creditLimit: 0, riskLimit: 0, vadeGun: 0,
    dealerGroup: "Standart", priceGroup: "Liste", priceFormula: "",
    kaynakPlatform: "PEKEFE_B2B", eFaturaDurumu: false, blokeDurumu: false,
    isActive: true,
    adresler: [] as Address[], entegrasyonHaritalama: {} as Record<string, string>,
    dosyalar: [] as any[], auditLogs: [] as any[],
    cariKod: "",
    kategori: "",
    kurum: "Firma",
    bankalar: [] as Array<{ id: string, iban: string, bankaAdi: string, subeAdi: string, subeKodu: string, hesapNo: string }>,
    yetkililer: [] as Array<{ id: string, gorev: string, ad: string, soyad: string, telefon: string, email: string, not: string }>,
    kvkk: { izni: "Onay Verildi", aciklama: "" },
    tanimlar: {
      grup1: "",
      grup2: "",
      grup3: "",
      grup4: "",
      istihbarat: "",
      uyari: "",
      digerUnvan: "",
      birimFiyatGrubu: "",
      cariGrubu: "",
      kepAdresi: "",
      hesaplari: "",
      isleri: "",
      plasiyer: "",
      digerBirimFiyatGruplari: "",
      varsayilanSube: "",
      finansalBilgiler: {
        teminatYerelTutar: 0,
        acikHesapYerelLimit: 0,
        hesapKesimGunu: 0,
        calisilacakVadeGun: 0,
        gecikmeLimitGunu: 0,
        varsayilanAlisIskontosu: 0,
        varsayilanSatisIskontosu: 0,
        ekstreGonder: false,
        limitKontrolu: false,
        veresiyeOlacakMi: true,
        posCihaziKullanilacakMi: false
      }
    }
  });

  // Mapping wizard states
  const [mergePrimaryId, setMergePrimaryId] = useState("");
  const [mergeDuplicateIds, setMergeDuplicateIds] = useState<string[]>([]);

  // Address sub-form
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    title: "", firstName: "", lastName: "", phone: "", city: "", district: "", fullAddress: "", type: "shipping" as "billing" | "shipping"
  });

  // Action modals
  const [actionModal, setActionModal] = useState<{ open: boolean; type: "tahsilat" | "ödeme" | "devir" | "alis" | "satis" | "isAlma" | null; belgeTipi?: string; devirTipi?: string }>({ open: false, type: null });
  const [successModalData, setSuccessModalData] = useState<{
    open: boolean;
    amount: number;
    paymentMethod: string;
    closedInvoicesCount: number;
    newBalance: number;
    cariName: string;
    transactionId?: string;
    description?: string;
    date?: string;
    isOdeme?: boolean;
  } | null>(null);
  const [showAlisMenu, setShowAlisMenu] = useState(false);
  const [showSatisMenu, setShowSatisMenu] = useState(false);
  const [showDevirMenu, setShowDevirMenu] = useState(false);
  const [actionForm, setActionForm] = useState({ amount: "", description: "", paymentMethod: "Banka Havalesi", bankId: "BNK-01" });

  // ── Ekstre (Hesap Hareketi) State ─────────────────────────────
  const [ekstreData, setEkstreData] = useState<any>(null);
  const [overallSummary, setOverallSummary] = useState<{
    accountId: string;
    totalDebit: number;
    totalCredit: number;
    currentBalance: number;
  } | null>(null);
  const [ekstreLoading, setEkstreLoading] = useState(false);
  const [ekstreType, setEkstreType] = useState<"ALL"|"TX"|"ORDER"|"INVOICE">("ALL");
  const [ekstreFrom, setEkstreFrom] = useState("");
  const [ekstreTo, setEkstreTo] = useState("");
  const [ekstreSearch, setEkstreSearch] = useState("");
  const [ordersStatusFilter, setOrdersStatusFilter] = useState<"ALL"|"ACTIVE"|"PENDING"|"CANCELLED">("ALL");
  const [quickUpdatingField, setQuickUpdatingField] = useState<string | null>(null);
  const [ekstreSortField, setEkstreSortField] = useState<"date"|"type"|"description"|"debit"|"credit"|"runningBalance">("date");
  const [ekstreSortDir, setEkstreSortDir] = useState<"asc"|"desc">("desc");
  const [selectedEkstreIds, setSelectedEkstreIds] = useState<string[]>([]);

  const toggleEkstreSort = (field: "date"|"type"|"description"|"debit"|"credit"|"runningBalance") => {
    if (ekstreSortField === field) {
      setEkstreSortDir(prev => (prev === "desc" ? "asc" : "desc"));
    } else {
      setEkstreSortField(field);
      setEkstreSortDir("desc");
    }
  };

  const getSortedEkstreRows = (rawRows: any[] = []) => {
    const dir = ekstreSortDir === "asc" ? 1 : -1;
    return [...rawRows].sort((a, b) => {
      if (ekstreSortField === "date") {
        const ta = new Date(a.date || 0).getTime();
        const tb = new Date(b.date || 0).getTime();
        return (ta - tb) * dir;
      }
      if (ekstreSortField === "type") {
        return String(a.type || "").localeCompare(String(b.type || ""), "tr") * dir;
      }
      if (ekstreSortField === "description") {
        return String(a.description || "").localeCompare(String(b.description || ""), "tr") * dir;
      }
      const na = Number(a[ekstreSortField] || 0);
      const nb = Number(b[ekstreSortField] || 0);
      return (na - nb) * dir;
    });
  };
  const [companyPrintInfo, setCompanyPrintInfo] = useState<any>(null);
  const [editingTx, setEditingTx] = useState<{
    id: string;
    type: string;
    amount: string;
    description: string;
    date: string;
    paymentMethod: string;
  } | null>(null);
  const [txSaving, setTxSaving] = useState(false);
  const [txDeletingId, setTxDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d) setCompanyPrintInfo(d); })
      .catch(() => {});
  }, []);

  const fetchEkstre = (id: string, type = ekstreType, from = ekstreFrom, to = ekstreTo) => {
    setEkstreLoading(true);
    setSelectedEkstreIds([]);
    const params = new URLSearchParams({ type, limit: "100" });
    if (from) params.append("from", from);
    if (to)   params.append("to", to);
    fetch(`/api/accounting/current-accounts/${id}/ekstre?${params}`, { cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && !d.error) {
          setEkstreData(d);
          if (d.account && d.synced !== false && type === "ALL" && !from && !to && typeof d.summary?.netBalance === "number") {
            const syncedBal = d.summary.netBalance;
            setOverallSummary({
              accountId: id,
              totalDebit: Number(d.summary.totalDebit || 0),
              totalCredit: Number(d.summary.totalCredit || 0),
              currentBalance: syncedBal,
            });
            setAccounts(prev => prev.map(a => a.id === id ? { ...a, balance: syncedBal } : a));
            setActiveAccount(prev => prev && prev.id === id ? { ...prev, balance: syncedBal } : prev);
          }
        }
      })
      .catch(() => {})
      .finally(() => setEkstreLoading(false));
  };

  const openEditTxModal = (row: any) => {
    const rawAmt = row.debit > 0 ? row.debit : row.credit > 0 ? row.credit : 0;
    const dt = row.date ? new Date(row.date) : new Date();
    const dateStr = !isNaN(dt.getTime()) ? dt.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    setEditingTx({
      id: row.id,
      type: row.type || "TAHSILAT",
      amount: String(Number(rawAmt).toFixed(2)),
      description: row.description || "",
      date: dateStr,
      paymentMethod: row.paymentMethod || "",
    });
  };

  const handleUpdateTx = async () => {
    if (!activeAccount || !editingTx) return;
    const parsedAmt = parseFloat(String(editingTx.amount).replace(",", "."));
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      toast.error("Lütfen sıfırdan büyük geçerli bir tutar girin.");
      return;
    }
    setTxSaving(true);
    try {
      const res = await fetch(
        `/api/accounting/current-accounts/${activeAccount.id}/transactions/${editingTx.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: editingTx.type,
            amount: parsedAmt,
            description: editingTx.description,
            date: editingTx.date,
            paymentMethod: editingTx.paymentMethod,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Hareket güncellenemedi.");
        return;
      }
      toast.success("Hareket kaydı güncellendi ve bakiye yeniden hesaplandı.");
      setEditingTx(null);
      if (typeof data.newBalance === "number") {
        setAccounts(prev => prev.map(a => a.id === activeAccount.id ? { ...a, balance: data.newBalance } : a));
        setActiveAccount(prev => prev && prev.id === activeAccount.id ? { ...prev, balance: data.newBalance } : prev);
        setOverallSummary(prev => prev && prev.accountId === activeAccount.id ? { ...prev, currentBalance: data.newBalance } : prev);
      }
      fetchEkstre(activeAccount.id, "ALL", "", "");
      fetchAccounts();
    } catch {
      toast.error("Bağlantı hatası: Hareket güncellenemedi.");
    } finally {
      setTxSaving(false);
    }
  };

  const handleDeleteTx = async (row: any) => {
    if (!activeAccount) return;
    if (!confirm(`"${row.description || row.type}" hareket kaydını silmek istediğinize emin misiniz?\nCari bakiye otomatik olarak yeniden hesaplanacaktır.`)) {
      return;
    }
    setTxDeletingId(row.id);
    try {
      const res = await fetch(
        `/api/accounting/current-accounts/${activeAccount.id}/transactions/${row.id}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Hareket silinemedi.");
        return;
      }
      toast.success("Hareket kaydı silindi ve bakiye güncellendi.");
      setSelectedEkstreIds(prev => prev.filter(id => id !== row.id));
      if (typeof data.newBalance === "number") {
        setAccounts(prev => prev.map(a => a.id === activeAccount.id ? { ...a, balance: data.newBalance } : a));
        setActiveAccount(prev => prev && prev.id === activeAccount.id ? { ...prev, balance: data.newBalance } : prev);
        setOverallSummary(prev => prev && prev.accountId === activeAccount.id ? { ...prev, currentBalance: data.newBalance } : prev);
      }
      fetchEkstre(activeAccount.id, "ALL", "", "");
      fetchAccounts();
    } catch {
      toast.error("Bağlantı hatası: Hareket silinemedi.");
    } finally {
      setTxDeletingId(null);
    }
  };

  /* -------- EKSTRE CIKTI: PDF / EXCEL -------- */

  const formatEkstreTypeLabel = (rawType?: string) => {
    const t = String(rawType || "").trim();
    const upper = t.toUpperCase();
    const map: Record<string, string> = {
      SATIS: "Satış",
      TAHSILAT: "Tahsilat",
      ODEME: "Ödeme",
      ALIS: "Alış",
      IPTAL: "İptal",
      IADE: "İade",
      ALACAK_DEVIR: "Alacak Devri",
      BORC_DEVIR: "Borç Devri",
      IS_ALMA: "İş Alma",
      SIPARIS: "Sipariş",
      "SİPARİŞ": "Sipariş",
      FATURA: "Fatura",
      "E-ARŞİV": "e-Arşiv Fatura",
      "E-ARSIV": "e-Arşiv Fatura",
      "E-FATURA": "e-Fatura",
    };
    return map[upper] || t || "İşlem";
  };

  const formatEkstreSourceLabel = (rawSource?: string, paymentMethod?: string) => {
    const s = String(rawSource || "").toUpperCase();
    if (s === "INVOICE") return "Fatura Belgesi";
    if (s === "ORDER") return "Sipariş Kaydı";
    if (s === "TX") return paymentMethod ? String(paymentMethod).replace(/\(card\)/gi, "").trim() : "Cari İşlem";
    return s || "Kayıt";
  };

  const formatEkstreDescription = (rawDesc?: string, fallbackType?: string) => {
    const text = String(rawDesc || "").trim();
    if (!text) return formatEkstreTypeLabel(fallbackType);
    // Ham veritabanı CUID kodlarını (#cmxn...) okunabilir ifadeyle sadeleştir
    return text
      .replace(/Fatura #[a-z0-9]{18,32}\s*\(([^)]+)\)/gi, "Satış Faturası — $1")
      .replace(/Fatura #[a-z0-9]{18,32}/gi, "Satış Faturası")
      .replace(/\(card\)/gi, "(3D Secure)");
  };

  const handleEkstrePrint = (onlySelected = false) => {
    if (!ekstreData || !activeAccount) {
      toast.error("Ekstre verisi henüz yüklenmedi. Lütfen bekleyin.");
      return;
    }
    const allRows: any[] = getSortedEkstreRows(ekstreData.rows || []);
    const rows: any[] = onlySelected
      ? allRows.filter(r => selectedEkstreIds.includes(r.id))
      : allRows;

    if (onlySelected && rows.length === 0) {
      toast.error("Yazdırmak için listeden en az bir kayıt seçin.");
      return;
    }

    const s = ekstreData.summary || {};
    const accName  = activeAccount.name    || "-";
    const accKod   = activeAccount.cariKod || "-";
    const accTax   = (activeAccount.taxOffice && activeAccount.taxNo)
      ? `${activeAccount.taxOffice} - ${activeAccount.taxNo}`
      : (activeAccount.taxNo || activeAccount.tckn || "-");
    const accPhone = activeAccount.phone || "-";
    const accEmail = activeAccount.email || "-";
    const accTypeLabel = activeAccount.cariTipi === "CORPORATE" ? "Kurumsal (B2B)" : "Bireysel (B2C)";
    const accYetkili = activeAccount.yetkiliKisi || ([activeAccount.ad, activeAccount.soyad].filter(Boolean).join(" ").trim() || "");
    const firstSavedAddr = Array.isArray(activeAccount.adresler) && activeAccount.adresler.length > 0
      ? [activeAccount.adresler[0].fullAddress, activeAccount.adresler[0].district, activeAccount.adresler[0].city].filter(Boolean).join(" / ")
      : "";
    const accAddress = activeAccount.address || firstSavedAddr || "-";
    const dateRange = [ekstreFrom, ekstreTo].filter(Boolean).join(" / ") || "Tüm Zamanlar";
    const printDate = new Date().toLocaleString("tr-TR");

    const coName = companyPrintInfo?.companyName || companyPrintInfo?.siteName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    const coAddress = companyPrintInfo?.contactAddress || "Çamlıca Mah. İspir / Erzurum";
    const coTax = [companyPrintInfo?.companyTaxOffice, companyPrintInfo?.companyTaxNo].filter(Boolean).join(" - ");
    const coContact = [companyPrintInfo?.contactPhone, companyPrintInfo?.contactEmail].filter(Boolean).join(" · ");

    const sumDebit = onlySelected
      ? rows.reduce((acc, r) => acc + (Number(r.debit) || 0), 0)
      : (s.totalDebit || 0);
    const sumCredit = onlySelected
      ? rows.reduce((acc, r) => acc + (Number(r.credit) || 0), 0)
      : (s.totalCredit || 0);
    const sumNet = onlySelected
      ? Number((sumDebit - sumCredit).toFixed(2))
      : (s.currentBalance ?? activeAccount.balance ?? 0);

    const rowsHtml = rows.map(row => {
      const dt     = new Date(row.date);
      const d      = `${dt.toLocaleDateString("tr-TR")} <span style="font-size:9px;color:#94a3b8">${dt.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</span>`;
      const debit  = row.debit  > 0 ? Number(row.debit).toLocaleString("tr-TR",  { minimumFractionDigits: 2 }) + " ₺" : "—";
      const credit = row.credit > 0 ? Number(row.credit).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) + " ₺" : "—";
      const bal    = Number(row.runningBalance || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) + " ₺";
      return `<tr style="border-bottom:1px solid #f1f5f9">
        <td style="padding:7px 10px;color:#64748b;white-space:nowrap">${d}</td>
        <td style="padding:7px 10px;font-weight:700;white-space:nowrap">${escapeHtml(formatEkstreTypeLabel(row.type))} <span style="font-size:9px;color:#94a3b8;font-weight:600">(${escapeHtml(formatEkstreSourceLabel(row.source, row.paymentMethod))})</span></td>
        <td style="padding:7px 10px;color:#334155">${escapeHtml(formatEkstreDescription(row.description, row.type))}</td>
        <td style="padding:7px 10px;text-align:right;color:#dc2626;font-weight:700;white-space:nowrap">${debit}</td>
        <td style="padding:7px 10px;text-align:right;color:#059669;font-weight:700;white-space:nowrap">${credit}</td>
        <td style="padding:7px 10px;text-align:right;font-weight:800;color:#0f172a;white-space:nowrap">${bal}</td>
      </tr>`;
    }).join("");

    const totalDebit  = Number(sumDebit).toLocaleString("tr-TR", { minimumFractionDigits: 2 });
    const totalCredit = Number(sumCredit).toLocaleString("tr-TR", { minimumFractionDigits: 2 });
    const netBal      = Number(sumNet).toLocaleString("tr-TR", { minimumFractionDigits: 2 });
    const docBadge    = onlySelected ? `SEÇİLİ HAREKETLER (${rows.length} KAYIT)` : "CARİ HESAP EKSTRESİ";

    const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
      <title>${escapeHtml(docBadge)} — ${escapeHtml(accName)}</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:28px;font-size:12px}
        .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #b45309;padding-bottom:14px;margin-bottom:18px}
        .co-name{font-size:16px;font-weight:900;color:#0f172a;margin:0 0 4px}
        .co-sub{font-size:10px;color:#64748b;margin:2px 0}
        .badge{background:#fffbeb;color:#b45309;border:1px solid #fde68a;padding:6px 14px;border-radius:8px;font-size:11px;font-weight:800;white-space:nowrap}
        .ig{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px}
        .ic{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 12px}
        .il{font-size:9px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:.5px}
        .iv{font-size:12px;font-weight:800;color:#0f172a;margin-top:2px}
        .sg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px}
        .sc{border-radius:10px;padding:10px 14px;text-align:center}
        .sl{font-size:10px;font-weight:700;text-transform:uppercase}
        .sv{font-size:15px;font-weight:900;margin-top:3px}
        table{width:100%;border-collapse:collapse}
        thead{background:#f8fafc}
        th{padding:8px 10px;text-align:left;font-size:10px;font-weight:800;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0}
        th.r{text-align:right}
        .ft{margin-top:20px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:10px;color:#94a3b8;display:flex;justify-content:space-between}
        @media print{body{padding:10px}}
      </style></head><body>
      <div class="hdr">
        <div>
          <p class="co-name">${escapeHtml(coName)}</p>
          <p class="co-sub">${escapeHtml(coAddress)}${coTax ? ` &nbsp;|&nbsp; VD / VKN: ${escapeHtml(coTax)}` : ""}</p>
          ${coContact ? `<p class="co-sub">${escapeHtml(coContact)}</p>` : ""}
        </div>
        <span class="badge">${escapeHtml(docBadge)}</span>
      </div>
      <div class="ig">
        <div class="ic">
          <div class="il">Cari Unvan · ${escapeHtml(accTypeLabel)}</div>
          <div class="iv">${escapeHtml(accName)}</div>
          ${accYetkili && accYetkili.toLowerCase() !== accName.toLowerCase() ? `<div style="font-size:10px;color:#64748b;margin-top:2px">Yetkili: ${escapeHtml(accYetkili)}</div>` : ""}
        </div>
        <div class="ic"><div class="il">Cari Kod</div><div class="iv">${escapeHtml(accKod)}</div></div>
        <div class="ic"><div class="il">Vergi Dairesi / VKN / TCKN</div><div class="iv">${escapeHtml(accTax)}</div></div>
        <div class="ic"><div class="il">Telefon</div><div class="iv">${escapeHtml(accPhone)}</div></div>
        <div class="ic"><div class="il">E-Posta</div><div class="iv" style="word-break:break-all">${escapeHtml(accEmail)}</div></div>
        <div class="ic"><div class="il">Tarih Aralığı · ${rows.length} Hareket</div><div class="iv">${escapeHtml(dateRange)}</div></div>
        <div class="ic" style="grid-column: 1 / -1; display:flex; justify-content:space-between; align-items:center; gap:12px">
          <div><div class="il">Adres</div><div class="iv" style="font-weight:700">${escapeHtml(accAddress)}</div></div>
          <div style="text-align:right;white-space:nowrap"><div class="il">Oluşturulma</div><div class="iv" style="font-size:11px">${escapeHtml(printDate)}</div></div>
        </div>
      </div>
      <div class="sg">
        <div class="sc" style="background:#fef2f2;border:1px solid #fecaca"><div class="sl" style="color:#ef4444">${onlySelected ? "Seçili Borç Toplamı" : "Toplam Borç"}</div><div class="sv" style="color:#dc2626">${totalDebit} ₺</div></div>
        <div class="sc" style="background:#f0fdf4;border:1px solid #bbf7d0"><div class="sl" style="color:#10b981">${onlySelected ? "Seçili Alacak Toplamı" : "Toplam Alacak"}</div><div class="sv" style="color:#059669">${totalCredit} ₺</div></div>
        <div class="sc" style="background:#fff7ed;border:1px solid #fed7aa"><div class="sl" style="color:#ea580c">${onlySelected ? "Seçili Net Fark" : "Net Bakiye"}</div><div class="sv" style="color:#ea580c">${netBal} ₺</div></div>
      </div>
      <table><thead><tr>
        <th>Tarih</th><th>Tür / Kaynak</th><th>Açıklama</th>
        <th class="r">Borç</th><th class="r">Alacak</th><th class="r">Bakiye</th>
      </tr></thead><tbody>${rowsHtml || '<tr><td colspan="6" style="padding:18px;text-align:center;color:#94a3b8">Hareket kaydı bulunmamaktadır.</td></tr>'}</tbody></table>
      <div class="ft"><span>${escapeHtml(coName)}</span><span>Belge ${escapeHtml(printDate)} tarihinde oluşturuldu.</span></div>
    </body></html>`;

    const w = window.open("", "_blank");
    if (!w) { toast.error("Pop-up engellendi. Tarayıcı izni verin."); return; }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  const handleEkstreExcel = () => {
    if (!ekstreData || !activeAccount) {
      toast.error("Ekstre verisi henüz yüklenmedi. Lütfen bekleyin.");
      return;
    }
    const rows: any[] = getSortedEkstreRows(ekstreData.rows || []);
    const s = ekstreData.summary || {};
    const now = new Date().toLocaleString("tr-TR");
    const sep = ";";

    const lines: string[] = [];
    lines.push("CARI EKSTRE");
    lines.push(`Cari${sep}${activeAccount.name}`);
    lines.push(`Cari Kod${sep}${activeAccount.cariKod || "-"}`);
    lines.push(`VKN/TCKN${sep}${activeAccount.taxNo || activeAccount.tckn || "-"}`);
    lines.push(`Tarih Araligi${sep}${[ekstreFrom, ekstreTo].filter(Boolean).join(" - ") || "Tum Zamanlar"}`);
    lines.push(`Olusturulma${sep}${now}`);
    lines.push("");
    lines.push(`Toplam Borc${sep}${(s.totalDebit || 0).toFixed(2)}`);
    lines.push(`Toplam Alacak${sep}${(s.totalCredit || 0).toFixed(2)}`);
    lines.push(`Net Bakiye${sep}${(s.currentBalance || 0).toFixed(2)}`);
    lines.push("");
    lines.push(["Tarih","Tur","Kaynak","Aciklama","Borc","Alacak","Bakiye"].join(sep));
    rows.forEach(row => {
      const d = new Date(row.date).toLocaleDateString("tr-TR");
      const desc = formatEkstreDescription(row.description, row.type).replace(/"/g, "'");
      lines.push([
        d,
        formatEkstreTypeLabel(row.type),
        formatEkstreSourceLabel(row.source, row.paymentMethod),
        `"${desc}"`,
        row.debit  > 0 ? row.debit.toFixed(2)  : "0.00",
        row.credit > 0 ? row.credit.toFixed(2) : "0.00",
        row.runningBalance.toFixed(2),
      ].join(sep));
    });

    const bom  = "\uFEFF";
    const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `ekstre_${activeAccount.cariKod || activeAccount.id}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Excel dosyası indirildi.");
  };

  const handleEkstrePdf = () => {
    if (!ekstreData || !activeAccount) {
      toast.error("Ekstre verisi henüz yüklenmedi. Lütfen bekleyin.");
      return;
    }
    const tr = (str: any) =>
      String(str ?? "-")
        .replace(/ğ/g, "g").replace(/Ğ/g, "G")
        .replace(/ü/g, "u").replace(/Ü/g, "U")
        .replace(/ş/g, "s").replace(/Ş/g, "S")
        .replace(/ı/g, "i").replace(/İ/g, "I")
        .replace(/ö/g, "o").replace(/Ö/g, "O")
        .replace(/ç/g, "c").replace(/Ç/g, "C");

    const rows: any[] = getSortedEkstreRows(ekstreData.rows || []);
    const s = ekstreData.summary || {};
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210;
    const margin = 14;
    let y = 16;

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(97, 0, 0);
    doc.text(tr(companyPrintInfo?.companyName || companyPrintInfo?.siteName || "PEKEFE ISPIR YORESEL URUNLER"), margin, y);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text("CARI HESAP EKSTRESI", pageW - margin, y, { align: "right" });
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    // Account Info
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`Cari Unvan : ${tr(activeAccount.name)}`, margin, y);
    doc.text(`Tarih : ${tr(new Date().toLocaleDateString("tr-TR"))}`, pageW - margin, y, { align: "right" });
    y += 5;
    doc.text(`Cari Kod   : ${tr(activeAccount.cariKod || "-")}`, margin, y);
    doc.text(`VKN / TCKN : ${tr(activeAccount.taxNo || activeAccount.tckn || "-")}`, pageW - margin, y, { align: "right" });
    y += 5;
    doc.text(`Iletisim   : ${tr([activeAccount.phone, activeAccount.email].filter(Boolean).join(" | ") || "-")}`, margin, y);
    y += 7;

    // Summary Box
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, pageW - margin * 2, 14, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    const colW = (pageW - margin * 2) / 3;
    const totalDebit = Number(s.totalDebit || 0);
    const totalCredit = Number(s.totalCredit || 0);
    const currentBalance = Number(s.currentBalance ?? activeAccount.balance ?? 0);
    doc.setTextColor(185, 28, 28);
    doc.text(`Toplam Borc: ${totalDebit.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`, margin + 3, y + 8.5);
    doc.setTextColor(21, 128, 61);
    doc.text(`Toplam Alacak: ${totalCredit.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`, margin + colW + 3, y + 8.5);
    doc.setTextColor(15, 23, 42);
    const balLabel = currentBalance > 0 ? "Borclu" : currentBalance < 0 ? "Alacakli" : "Mutabik";
    doc.text(
      `Net Bakiye: ${Math.abs(currentBalance).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL (${balLabel})`,
      margin + colW * 2 + 3,
      y + 8.5
    );
    y += 20;

    // Table Header
    const drawTableHeader = () => {
      doc.setFillColor(30, 41, 59);
      doc.rect(margin, y, pageW - margin * 2, 7, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text("Tarih", margin + 2, y + 4.8);
      doc.text("Tur", margin + 24, y + 4.8);
      doc.text("Aciklama", margin + 48, y + 4.8);
      doc.text("Borc", margin + 128, y + 4.8, { align: "right" });
      doc.text("Alacak", margin + 154, y + 4.8, { align: "right" });
      doc.text("Bakiye", pageW - margin - 2, y + 4.8, { align: "right" });
      y += 9;
    };

    drawTableHeader();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    if (rows.length === 0) {
      doc.text("Bu cari hesap icin hareket kaydi bulunmamaktadir.", margin + 2, y + 2);
    } else {
      rows.forEach((row, idx) => {
        if (y > 276) {
          doc.addPage();
          y = 16;
          drawTableHeader();
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(30, 41, 59);
        }
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y - 4, pageW - margin * 2, 6.5, "F");
        }
        const dateStr = row.date ? new Date(row.date).toLocaleDateString("tr-TR") : "-";
        const descStr = tr(formatEkstreDescription(row.description, row.type)).slice(0, 44);
        doc.text(dateStr, margin + 2, y);
        doc.text(tr(formatEkstreTypeLabel(row.type)).slice(0, 14), margin + 24, y);
        doc.text(descStr, margin + 48, y);
        doc.text(row.debit > 0 ? Number(row.debit).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) : "-", margin + 128, y, { align: "right" });
        doc.text(row.credit > 0 ? Number(row.credit).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) : "-", margin + 154, y, { align: "right" });
        doc.text(Number(row.runningBalance || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 }), pageW - margin - 2, y, { align: "right" });
        y += 6.5;
      });
    }

    const fileName = `ekstre_${activeAccount.cariKod || activeAccount.id}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(fileName);
    toast.success("PDF ekstre indirildi.");
  };

  const handleEkstreWhatsAppSummary = () => {
    if (!activeAccount) return;
    const phone = activeAccount.phone?.replace(/[^0-9]/g, "");
    if (!phone || phone.length < 10) {
      toast.error("Bu cari hesap için geçerli bir telefon numarası yok.");
      return;
    }
    const normalizedPhone = phone.startsWith("90") ? phone : `90${phone.replace(/^0/, "")}`;
    const s = ekstreData?.summary || {};
    const totalDebit = Number(s.totalDebit ?? (activeAccount as any).totalDebit ?? 0);
    const totalCredit = Number(s.totalCredit ?? (activeAccount as any).totalCredit ?? 0);
    const bal = Number(s.currentBalance ?? activeAccount.balance ?? 0);
    const balStatus = bal > 0 ? "Borçlu" : bal < 0 ? "Alacaklı" : "Mutabık";
    const cariCode = activeAccount.cariKod ? ` (${activeAccount.cariKod})` : "";
    const msg = [
      `Sayın ${activeAccount.name},`,
      `PEKEFE Cari Hesap Ekstre Özetiniz${cariCode}:`,
      `• Toplam Borç: ${totalDebit.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`,
      `• Toplam Alacak: ${totalCredit.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`,
      `• Net Bakiye: ${Math.abs(bal).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL (${balStatus})`,
      `Tarih: ${new Date().toLocaleDateString("tr-TR")}`,
      `İyi çalışmalar dileriz.`,
      `_PEKEFE E-Ticaret_`,
    ].join("\n");
    window.open(`https://wa.me/${normalizedPhone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    toast.success("💬 WhatsApp ekstre özeti açıldı.");
  };

  const handlePrintReceipt = (data: any, account: any) => printCariReceipt(data, account);
  const handleDownloadPDF = (data: any, account: any) => downloadCariReceiptPDF(data, account);

  const handleSendEmail = async (data: any, account: any) => {
    if (!data || !account) return;

    const isOdeme = !!data.isOdeme;
    const tid = toast.loading("E-posta gönderiliyor...");
    try {
      const res = await fetch(`/api/accounting/current-accounts/${account.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "email",
        }),
      });

      const result = await res.json();
      toast.dismiss(tid);

      if (!res.ok || result.error) {
        toast.error(result.error || "E-posta gönderilirken hata oluştu.");
      } else {
        toast.success(isOdeme ? "✉️ Ödeme fişi e-posta ile gönderildi ve işlem günlüğüne kaydedildi." : "✉️ Tahsilat makbuzu e-posta ile gönderildi ve işlem günlüğüne kaydedildi.");
        fetchActiveDetails(account.id);
        
        if (account.email) {
          const receiptNo = getReceiptNo(data);
          const subject = encodeURIComponent(isOdeme ? `Ödeme Fişi - ${receiptNo}` : `Tahsilat Makbuzu - ${receiptNo}`);
          const body = encodeURIComponent(
            isOdeme
              ? `Sayin Yetkili,\n\n${data.cariName} hesabina ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL tutarinda odeme yapilmistir.\n\nFis Numarasi: ${receiptNo}\nOdeme Yontemi: ${data.paymentMethod}\nGuncel Bakiyeniz: ${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL\n\nIyi calismalar dileriz.`
              : `Sayin Yetkili,\n\n${data.cariName} hesabinizdan ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL tutarinda tahsilat yapilmistir.\n\nMakbuz Numarasi: ${receiptNo}\nOdeme Yontemi: ${data.paymentMethod}\nGuncel Bakiyeniz: ${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL\n\nIyi calismalar dileriz.`
          );
          window.open(`mailto:${account.email}?subject=${subject}&body=${body}`);
        }
      }
    } catch (err) {
      toast.dismiss(tid);
      toast.error("E-posta gönderilirken sistemsel hata oluştu.");
    }
  };

  const handleSendWhatsApp = async (data: any, account: any) => {
    if (!data || !account) return;

    const isOdeme = !!data.isOdeme;
    const tid = toast.loading("WhatsApp işlemi başlatılıyor...");
    try {
      const res = await fetch(`/api/accounting/current-accounts/${account.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sms",
        }),
      });

      const result = await res.json();
      toast.dismiss(tid);

      if (!res.ok || result.error) {
        toast.error(result.error || "WhatsApp günlüğü kaydedilemedi.");
      } else {
        toast.success("💬 WhatsApp bildirimi günlüğe kaydedildi ve yönlendiriliyor...");
        fetchActiveDetails(account.id);
        
        const rawPhone = String(account.phone || "").replace(/[^0-9]/g, "");
        const phone = rawPhone.startsWith("90") ? rawPhone : rawPhone.length >= 10 ? `90${rawPhone.replace(/^0/, "")}` : "";
        if (phone) {
          const receiptNo = getReceiptNo(data);
          const message = encodeURIComponent(
            isOdeme
              ? `Sayin Yetkili, ${data.cariName} hesabina ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL tutarinda ${data.paymentMethod} odemesi yapilmistir. Fis No: ${receiptNo}. Guncel bakiyeniz: ${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL. Iyi calismalar dileriz.`
              : `Sayin Yetkili, ${data.cariName} hesabinizdan ${data.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL tutarinda ${data.paymentMethod} tahsilati yapilmistir. Makbuz No: ${receiptNo}. Guncel bakiyeniz: ${data.newBalance.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL. Iyi calismalar dileriz.`
          );
          window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
        } else {
          toast.error("Bu cariye tanımlı telefon numarası bulunamadı.");
        }
      }
    } catch (err) {
      toast.dismiss(tid);
      toast.error("WhatsApp kaydı açılırken sistemsel hata oluştu.");
    }
  };

  // Fetch accounts list (preserves active selection / ?id= deep link)
  const fetchAccounts = (preferredId?: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedSearch) params.append("search", debouncedSearch);
    if (typeFilter !== "ALL") params.append("type", typeFilter);
    if (platformFilter !== "ALL") params.append("kaynakPlatform", platformFilter);
    if (view === "b2b") params.append("dealersOnly", "true");

    const targetIdToKeep = preferredId || queryId || activeAccountIdRef.current;

    fetch("/api/accounting/current-accounts?" + params.toString(), { cache: "no-store" })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setAccounts(list);
        if (list.length > 0) {
          const matched = targetIdToKeep
            ? list.find((a: any) => a.id === targetIdToKeep || a.cariKod === targetIdToKeep)
            : null;
          const nextAcc = matched || list[0];
          activeAccountIdRef.current = nextAcc.id;
          setActiveAccount(nextAcc);
          fetchActiveDetails(nextAcc.id, nextAcc);
        } else {
          setActiveAccount(null);
        }
      })
      .catch(err => {
        console.error(err);
        setAccounts([]);
        setActiveAccount(null);
      })
      .finally(() => setLoading(false));
  };

  const fetchActiveDetails = (id: string, fallbackAcc?: any) => {
    activeAccountIdRef.current = id;
    if (fallbackAcc) {
      setActiveAccount(fallbackAcc);
    }
    fetch(`/api/accounting/current-accounts/${id}`, { cache: "no-store" })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && !data.error) {
          setActiveAccount(data);
          if (!searchParams?.get("view")) {
            fetchEkstre(id);
          }
        }
      })
      .catch(err => console.error("Cari detay yükleme hatası:", err));
  };

  // Run search automatically (debounced)
  useEffect(() => {
    fetchAccounts();
  }, [debouncedSearch, typeFilter, platformFilter, view]);

  // Cari değiştiğinde filtreleri sıfırla ve genel ekstre özetini her zaman taze yükle
  useEffect(() => {
    if (activeAccount?.id) {
      activeAccountIdRef.current = activeAccount.id;
      setEkstreType("ALL");
      setEkstreFrom("");
      setEkstreTo("");
      setEkstreSearch("");
      setOrdersStatusFilter("ALL");
      fetchEkstre(activeAccount.id, "ALL", "", "");
    }
  }, [activeAccount?.id]);


  // Kart gövdesine tıklayınca anında detayı aç
  const handleOpenAccount = (id: string, acc?: any) => {
    if (acc) {
      setActiveAccount(acc);
    }
    fetchActiveDetails(id, acc);
  };

  // Kutucuğa tıklayınca sadece seçim yap/kaldır
  const handleToggleSelect = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === accounts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(accounts.map(a => a.id));
    }
  };

  // Radial Circle Risk Gauge Calculation
  const getRiskLimitUsagePercentage = () => {
    if (!activeAccount || !activeAccount.riskLimit || activeAccount.riskLimit === 0) return 0;
    // outstanding debt = balance (positive means they owe us in DB schema)
    const debt = activeAccount.balance > 0 ? activeAccount.balance : 0;
    const percent = (debt / activeAccount.riskLimit) * 100;
    return Math.min(100, Math.max(0, Math.round(percent)));
  };

  // Dynamic currency ledger cell converter helper
  const convertLedgerAmount = (amt: number, originalCurrency: string) => {
    if (activeCurrencyView === originalCurrency) return amt;
    // Convert to TRY first
    const tryVal = originalCurrency === "TRY" 
      ? amt 
      : amt * (exchangeRates[originalCurrency as "USD" | "EUR"] || 1.0);
    // Convert to target currency
    return activeCurrencyView === "TRY" 
      ? tryVal 
      : tryVal / exchangeRates[activeCurrencyView];
  };

  // Overdue Debt calculation (excludes drafts, cancelled, return credit notes, and waybills)
  const getOverdueDebtAmount = () => {
    if (!activeAccount || !activeAccount.invoices) return 0;
    const overdue = activeAccount.invoices.filter((inv: any) => {
      const st = String(inv.status || "").toUpperCase();
      const tp = String(inv.type || "").toUpperCase();
      if (["ODENDI", "ÖDENDİ", "IPTAL", "İPTAL", "TASLAK", "DRAFT", "IADE", "IADE_EDILDI"].includes(st)) {
        return false;
      }
      if (tp.includes("IADE") || tp.includes("İADE") || tp.includes("ALIS") || tp.includes("IRSALIYE") || tp.includes("İRSALİYE")) {
        return false;
      }
      return Boolean(inv.dueDate && new Date(inv.dueDate) < new Date());
    });
    return overdue.reduce((sum: number, inv: any) => sum + Number(inv.totalAmount || 0), 0);
  };

  const overdueDebt = activeAccount ? getOverdueDebtAmount() : 0;

  // Render risk status badge
  const getRiskLevelColor = (balance: any, limit: any) => {
    const balNum = Number(balance) || 0;
    const limNum = Number(limit) || 0;
    if (!limNum || limNum === 0) return { label: "Düşük Risk", bg: "bg-emerald-50 text-emerald-700 border-emerald-100", bar: "bg-emerald-500" };
    const debt = balNum > 0 ? balNum : 0;
    const ratio = debt / limNum;
    if (ratio >= 0.8) return { label: "Yüksek Risk", bg: "bg-red-50 text-red-700 border-red-100", bar: "bg-red-500" };
    if (ratio >= 0.4) return { label: "Orta Risk", bg: "bg-amber-50 text-amber-700 border-amber-100", bar: "bg-amber-500" };
    return { label: "Düşük Risk", bg: "bg-emerald-50 text-emerald-700 border-emerald-100", bar: "bg-emerald-500" };
  };

  // Action methods
  const formatDocDate = (raw?: string) => {
    if (!raw) return "-";
    if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(raw.trim())) return raw.trim();
    const d = new Date(raw);
    return !isNaN(d.getTime()) ? d.toLocaleDateString("tr-TR") : raw;
  };

  const exportSubTableCsv = (filenamePrefix: string, headers: string[], rows: string[][]) => {
    if (rows.length === 0) {
      toast.info("Dışa aktarılacak kayıt bulunmuyor.");
      return;
    }
    const escapeCell = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csvContent = "\uFEFF" + [
      headers.map(escapeCell).join(";"),
      ...rows.map((r) => r.map(escapeCell).join(";")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const code = (formData.cariKod || activeAccount?.cariKod || "cari").replace(/[^a-zA-Z0-9_-]/g, "_");
    link.download = `${filenamePrefix}_${code}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV dosyası indirildi.");
  };

  const handleSaveCari = (e: React.FormEvent) => {
    e.preventDefault();
    if (cariSaving) return;

    const resolvedName =
      formData.name.trim() ||
      (formData.cariTipi === "INDIVIDUAL"
        ? [formData.ad, formData.soyad].filter(Boolean).join(" ").trim()
        : "");

    if (!resolvedName) {
      setModalActiveTab("genel");
      toast.error("Lütfen Cari Ünvan (veya Bireysel ise Ad Soyad) alanını doldurun.");
      return;
    }

    const sanitizedAdresler = (formData.adresler || []).filter(
      (a) => a.title?.trim() || a.fullAddress?.trim() || a.city?.trim()
    );
    const sanitizedYetkililer = (formData.yetkililer || []).filter(
      (y) => y.gorev?.trim() || y.ad?.trim() || y.soyad?.trim() || y.telefon?.trim() || y.email?.trim()
    );

    const isEdit = !!editId;
    const method = isEdit ? "PATCH" : "POST";
    const url = isEdit ? `/api/accounting/current-accounts/${editId}` : "/api/accounting/current-accounts";

    const { balance: _ignoredLiveBalance, ...restFormData } = formData;
    const payload: any = {
      ...restFormData,
      name: resolvedName,
      adresler: sanitizedAdresler,
      yetkililer: sanitizedYetkililer,
      ...(!isEdit ? { balance: Number(formData.openingBalance) || 0 } : {}),
      tanimlar: {
        ...formData.tanimlar,
        kategori: formData.kategori
      },
      entegrasyonHaritalama: {
        ...formData.entegrasyonHaritalama,
        b2bAdSoyad: b2bUserForm.adSoyad,
        b2bEmail: b2bUserForm.email,
        b2bPassword: b2bUserForm.password,
        b2bIsActive: String(b2bUserForm.isActive),
      }
    };

    setCariSaving(true);
    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(async res => {
        const resData = await res.json().catch(() => ({}));
        if (!res.ok || resData.error) {
          toast.error(resData.error || "Cari kart kaydedilirken bir hata oluştu.");
          return;
        }
        toast.success(isEdit ? "Cari kart başarıyla güncellendi." : "Yeni cari kart başarıyla oluşturuldu.");
        setIsCariModalOpen(false);
        const savedId = resData?.id || editId || undefined;
        fetchAccounts(savedId);
        if (isEdit && editId) fetchActiveDetails(editId);
      })
      .catch(() => toast.error("Cari kart kaydedilirken bir sunucu hatası oluştu."))
      .finally(() => setCariSaving(false));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Dosya boyutu en fazla 2MB olabilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setFormData(prev => ({
        ...prev,
        entegrasyonHaritalama: {
          ...prev.entegrasyonHaritalama,
          avatar: base64
        }
      }));
      toast.success("Profil fotoğrafı yüklendi.");
    };
    reader.readAsDataURL(file);
  };

  const handleTaxVerification = async () => {
    const vkn = formData.taxNo?.trim();
    if (!vkn) {
      toast.error("Lütfen vergi numarası giriniz.");
      return;
    }
    if (vkn.length !== 10) {
      setVknError(`VKN 10 haneli olmalıdır. Şu an: ${vkn.length} hane.`);
      toast.error("VKN 10 haneli olmalıdır.");
      return;
    }
    if (!/^\d+$/.test(vkn)) {
      setVknError("VKN yalnızca rakamlardan oluşmalıdır.");
      return;
    }

    setVknError("");
    setGibLoading(true);
    setGibResult(null);
    const toastId = toast.loading("GİB Sisteminden e-Fatura/e-Arşiv sorgulaması yapılıyor...");

    try {
      const response = await fetch("/api/integrations/gib-sorgu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vkn })
      });
      const data = await response.json();
      toast.dismiss(toastId);

      if (!response.ok || data.error) {
        toast.error(data.error || "GİB sorgusu başarısız.");
        setGibResult(null);
      } else {
        setGibResult({ efatura: data.efatura, earsiv: data.earsiv, mesaj: data.mesaj });
        setFormData(prev => ({
          ...prev,
          eFaturaDurumu: data.efatura,
          blokeDurumu: false
        }));

        if (data.efatura) {
          toast.success("✅ e-Fatura Mükellefi: Faturalar e-Fatura formatında kesilmelidir.");
        } else if (data.earsiv) {
          toast.success("📋 e-Arşiv Mükellefi: Faturalar e-Arşiv portalından kesilebilir.");
        } else {
          toast.info("📄 Normal Mükellef: Kağıt fatura kesilebilir.");
        }
      }
    } catch {
      toast.dismiss(toastId);
      toast.error("Bağlantı hatası: GİB servisine ulaşılamadı.");
    } finally {
      setGibLoading(false);
    }
  };

  const handleTCKNVerification = async () => {
    const tckn = formData.tckn?.trim();
    if (!tckn) {
      toast.error("Lütfen T.C. Kimlik Numarası giriniz.");
      return;
    }
    if (tckn.length !== 11) {
      setTcknError(`TCKN 11 haneli olmalıdır. Şu an: ${tckn.length} hane.`);
      toast.error("TCKN 11 haneli olmalıdır.");
      return;
    }

    setTcknError("");
    setMernisLoading(true);
    setMernisResult(null);
    const toastId = toast.loading("MERNİS sistemi üzerinden TCKN doğrulaması yapılıyor...");

    try {
      const response = await fetch("/api/integrations/mernis-sorgu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tckn,
          ad: formData.ad || undefined,
          soyad: formData.soyad || undefined
        })
      });
      const data = await response.json();
      toast.dismiss(toastId);

      if (!response.ok || data.error) {
        toast.error(data.error || "MERNİS doğrulaması başarısız.");
        setMernisResult({ valid: false, mesaj: data.error || "Doğrulama başarısız." });
      } else {
        setMernisResult({ valid: data.valid, mesaj: data.mesaj });
        if (data.valid) {
          toast.success("✅ MERNİS Doğrulaması Başarılı: T.C. vatandaşı kimliği doğrulandı.");
        } else {
          toast.error("❌ MERNİS Doğrulaması Başarısız: Kimlik bilgileri uyuşmuyor.");
        }
      }
    } catch {
      toast.dismiss(toastId);
      toast.error("Bağlantı hatası: MERNİS servisine ulaşılamadı.");
    } finally {
      setMernisLoading(false);
    }
  };

  const openAddModal = () => {
    setEditId(null);
    setShowNewTipInput(false);
    setNewTipText("");
    setVknError("");
    setTcknError("");
    setGibResult(null);
    setMernisResult(null);
    setIsKodLocked(true);
    setB2bSubTab("kullanici");
    setShowPassword(false);
    setFormData({
      name: "", type: "MUSTERI", cariTipi: "CORPORATE",
      ad: "", soyad: "", tckn: "", dogumTarihi: "",
      taxNo: "", taxId: "", taxOffice: "", mersisNo: "",
      yetkiliKisi: "", webSitesi: "", phone: "", email: "", address: "",
      currency: "TRY", openingBalance: 0, balance: 0,
      discountRate: 0, creditLimit: 0, riskLimit: 0, vadeGun: 0,
      dealerGroup: "Standart", priceGroup: "Liste", priceFormula: "",
      kaynakPlatform: "PEKEFE_B2B", eFaturaDurumu: false, blokeDurumu: false,
      isActive: true,
      adresler: [], entegrasyonHaritalama: {},
      dosyalar: [], auditLogs: [],
      cariKod: "",
      kategori: "",
      kurum: "Firma",
      bankalar: [],
      yetkililer: [],
      kvkk: { izni: "Onay Verildi", aciklama: "" },
      tanimlar: {
        grup1: "", grup2: "", grup3: "", grup4: "",
        istihbarat: "", uyari: "", digerUnvan: "",
        birimFiyatGrubu: "", cariGrubu: "",
        kepAdresi: "", hesaplari: "", isleri: "", plasiyer: "",
        digerBirimFiyatGruplari: "", varsayilanSube: "",
        finansalBilgiler: {
          teminatYerelTutar: 0,
          acikHesapYerelLimit: 0,
          hesapKesimGunu: 0,
          calisilacakVadeGun: 0,
          gecikmeLimitGunu: 0,
          varsayilanAlisIskontosu: 0,
          varsayilanSatisIskontosu: 0,
          ekstreGonder: false,
          limitKontrolu: false,
          veresiyeOlacakMi: true,
          posCihaziKullanilacakMi: false
        }
      }
    });
    setB2bUserForm({ adSoyad: "", email: "", password: "", isActive: true });
    setModalActiveTab("genel");
    setIsCariModalOpen(true);
  };

  const openEditModal = () => {
    if (!activeAccount) return;

    let bankalarParsed = [];
    if (activeAccount.bankalar) {
      try {
        bankalarParsed = typeof activeAccount.bankalar === "string" ? JSON.parse(activeAccount.bankalar) : activeAccount.bankalar;
      } catch (e) { bankalarParsed = []; }
    }
    
    let yetkililerParsed = [];
    if (activeAccount.yetkililer) {
      try {
        yetkililerParsed = typeof activeAccount.yetkililer === "string" ? JSON.parse(activeAccount.yetkililer) : activeAccount.yetkililer;
      } catch (e) { yetkililerParsed = []; }
    }

    let kvkkParsed = { izni: "Onay Verildi", aciklama: "" };
    if (activeAccount.kvkk) {
      try {
        kvkkParsed = typeof activeAccount.kvkk === "string" ? JSON.parse(activeAccount.kvkk) : activeAccount.kvkk;
      } catch (e) { kvkkParsed = { izni: "Onay Verildi", aciklama: "" }; }
    }

    let tanimlarParsed: any = {};
    if (activeAccount.tanimlar) {
      try {
        tanimlarParsed = typeof activeAccount.tanimlar === "string" ? JSON.parse(activeAccount.tanimlar) : activeAccount.tanimlar;
      } catch (e) { tanimlarParsed = {}; }
    }

    let adreslerParsed: Address[] = [];
    if (activeAccount.adresler) {
      try {
        adreslerParsed = typeof activeAccount.adresler === "string" ? JSON.parse(activeAccount.adresler) : activeAccount.adresler;
        if (!Array.isArray(adreslerParsed)) adreslerParsed = [];
      } catch (e) { adreslerParsed = []; }
    }

    let entegrasyonParsed: any = {};
    if (activeAccount.entegrasyonHaritalama) {
      try {
        entegrasyonParsed = typeof activeAccount.entegrasyonHaritalama === "string" ? JSON.parse(activeAccount.entegrasyonHaritalama) : activeAccount.entegrasyonHaritalama;
        if (typeof entegrasyonParsed !== "object" || entegrasyonParsed === null) entegrasyonParsed = {};
      } catch (e) { entegrasyonParsed = {}; }
    }

    let dosyalarParsed: any[] = [];
    if (activeAccount.dosyalar) {
      try {
        dosyalarParsed = typeof activeAccount.dosyalar === "string" ? JSON.parse(activeAccount.dosyalar) : activeAccount.dosyalar;
        if (!Array.isArray(dosyalarParsed)) dosyalarParsed = [];
      } catch (e) { dosyalarParsed = []; }
    }

    const kategoriVal = tanimlarParsed.kategori || activeAccount.dealerGroup || "";

    const tanimlarVal = {
      grup1: tanimlarParsed.grup1 || "",
      grup2: tanimlarParsed.grup2 || "",
      grup3: tanimlarParsed.grup3 || "",
      grup4: tanimlarParsed.grup4 || "",
      istihbarat: tanimlarParsed.istihbarat || "",
      uyari: tanimlarParsed.uyari || "",
      digerUnvan: tanimlarParsed.digerUnvan || "",
      birimFiyatGrubu: tanimlarParsed.birimFiyatGrubu || "",
      cariGrubu: tanimlarParsed.cariGrubu || "",
      kepAdresi: tanimlarParsed.kepAdresi || "",
      hesaplari: tanimlarParsed.hesaplari || "",
      isleri: tanimlarParsed.isleri || "",
      plasiyer: tanimlarParsed.plasiyer || "",
      digerBirimFiyatGruplari: tanimlarParsed.digerBirimFiyatGruplari || "",
      varsayilanSube: tanimlarParsed.varsayilanSube || "",
      kategori: kategoriVal,
      finansalBilgiler: {
        teminatYerelTutar: tanimlarParsed.finansalBilgiler?.teminatYerelTutar ?? 0,
        acikHesapYerelLimit: tanimlarParsed.finansalBilgiler?.acikHesapYerelLimit ?? activeAccount.creditLimit ?? 0,
        hesapKesimGunu: tanimlarParsed.finansalBilgiler?.hesapKesimGunu ?? 0,
        calisilacakVadeGun: tanimlarParsed.finansalBilgiler?.calisilacakVadeGun ?? activeAccount.vadeGun ?? 0,
        gecikmeLimitGunu: tanimlarParsed.finansalBilgiler?.gecikmeLimitGunu ?? 0,
        varsayilanAlisIskontosu: tanimlarParsed.finansalBilgiler?.varsayilanAlisIskontosu ?? 0,
        varsayilanSatisIskontosu: tanimlarParsed.finansalBilgiler?.varsayilanSatisIskontosu ?? activeAccount.discountRate ?? 0,
        ekstreGonder: tanimlarParsed.finansalBilgiler?.ekstreGonder ?? false,
        limitKontrolu: tanimlarParsed.finansalBilgiler?.limitKontrolu ?? false,
        veresiyeOlacakMi: tanimlarParsed.finansalBilgiler?.veresiyeOlacakMi ?? true,
        posCihaziKullanilacakMi: tanimlarParsed.finansalBilgiler?.posCihaziKullanilacakMi ?? false,
      }
    };

    setFormData({
      name: activeAccount.name || "",
      type: activeAccount.type || "MUSTERI",
      cariTipi: activeAccount.cariTipi || "CORPORATE",
      ad: activeAccount.ad || "",
      soyad: activeAccount.soyad || "",
      tckn: activeAccount.tckn || "",
      dogumTarihi: activeAccount.dogumTarihi ? new Date(activeAccount.dogumTarihi).toISOString().substring(0, 10) : "",
      taxNo: activeAccount.taxNo || "",
      taxId: activeAccount.taxId || "",
      taxOffice: activeAccount.taxOffice || "",
      mersisNo: activeAccount.mersisNo || "",
      yetkiliKisi: activeAccount.yetkiliKisi || "",
      webSitesi: activeAccount.webSitesi || "",
      phone: activeAccount.phone || "",
      email: activeAccount.email || "",
      address: activeAccount.address || "",
      currency: activeAccount.currency || "TRY",
      openingBalance: Number(activeAccount.openingBalance) || 0,
      balance: Number(activeAccount.balance) || 0,
      discountRate: activeAccount.discountRate || 0,
      creditLimit: activeAccount.creditLimit || 0,
      riskLimit: activeAccount.riskLimit || 0,
      vadeGun: activeAccount.vadeGun || 0,
      dealerGroup: activeAccount.dealerGroup || "Standart",
      priceGroup: activeAccount.priceGroup || "Liste",
      priceFormula: activeAccount.priceFormula || "",
      kaynakPlatform: activeAccount.kaynakPlatform || "PEKEFE_B2B",
      eFaturaDurumu: Boolean(activeAccount.eFaturaDurumu),
      blokeDurumu: Boolean(activeAccount.blokeDurumu),
      adresler: adreslerParsed,
      entegrasyonHaritalama: entegrasyonParsed,
      dosyalar: dosyalarParsed,
      auditLogs: activeAccount.auditLogs || [],
      cariKod: activeAccount.cariKod || "",
      kategori: kategoriVal,
      kurum: activeAccount.cariTipi === "CORPORATE" ? "Firma" : "Şahıs",
      bankalar: bankalarParsed,
      yetkililer: yetkililerParsed,
      kvkk: kvkkParsed,
      tanimlar: tanimlarVal,
      isActive: activeAccount.isActive !== false
    });

    const ent = activeAccount.entegrasyonHaritalama || {};
    let b2bAdSoyadVal = "";
    let b2bEmailVal = "";
    let b2bPasswordVal = "";
    let b2bIsActiveVal = true;
    
    if (typeof ent === "object" && ent !== null) {
      b2bAdSoyadVal = (ent as any).b2bAdSoyad || activeAccount.yetkiliKisi || activeAccount.name || "";
      b2bEmailVal = (ent as any).b2bEmail || activeAccount.email || "";
      b2bPasswordVal = (ent as any).b2bPassword || "123456";
      b2bIsActiveVal = (ent as any).b2bIsActive !== "false";
    } else {
      b2bAdSoyadVal = activeAccount.yetkiliKisi || activeAccount.name || "";
      b2bEmailVal = activeAccount.email || "";
      b2bPasswordVal = "123456";
      b2bIsActiveVal = true;
    }

    setB2bUserForm({
      adSoyad: b2bAdSoyadVal,
      email: b2bEmailVal,
      password: b2bPasswordVal,
      isActive: b2bIsActiveVal
    });

    setEditId(activeAccount.id);
    setShowNewTipInput(false);
    setNewTipText("");
    setVknError("");
    setTcknError("");
    setGibResult(null);
    setMernisResult(null);
    setIsKodLocked(true);
    setB2bSubTab("kullanici");
    setShowPassword(false);
    setModalActiveTab("genel");
    setIsCariModalOpen(true);
  };

  const handleDeleteCari = () => {
    if (!activeAccount) return;
    fetch(`/api/accounting/current-accounts/${activeAccount.id}`, { method: "DELETE" })
      .then(res => res.json())
      .then(() => {
        toast.success("Cari kart başarıyla silindi (soft delete).");
        setIsDeleteOpen(false);
        setActiveAccount(null);
        fetchAccounts();
      })
      .catch(() => toast.error("Silme işlemi başarısız."));
  };

  // Consolidate mapping duplicates
  const handleMergeCari = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergePrimaryId || mergeDuplicateIds.length === 0) {
      toast.error("Lütfen birincil hesabı ve en az bir mükerrer hesabı seçin.");
      return;
    }
    
    fetch("/api/accounting/current-accounts/mapping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ primaryId: mergePrimaryId, duplicateIds: mergeDuplicateIds })
    })
      .then(res => res.json())
      .then(resData => {
        if (resData.error) {
          toast.error(resData.error);
        } else {
          toast.success("Mükerrer cariler başarıyla birleştirildi!");
          setIsMergeModalOpen(false);
          setMergePrimaryId("");
          setMergeDuplicateIds([]);
          fetchAccounts();
        }
      })
      .catch(() => toast.error("Eşleştirme işlemi sırasında hata oluştu."));
  };

  // Actions trigger: tahsilat / ödeme / devir / alış / satış
  const handleFinancialAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccount || !actionModal.type) return;

    const amount = parseTurkishCurrency(actionForm.amount);
    if (!amount || amount <= 0) {
      toast.error("Lütfen geçerli bir tutar girin.");
      return;
    }

    const toastId = toast.loading("İşlem kaydediliyor...");

    // Form elemanlarından ek alanları oku
    const formEl = (e.target as HTMLFormElement);
    const belgeNo     = (formEl.querySelector("[name='belgeNo']")     as HTMLInputElement)?.value || "";
    const belgeTarihi = (formEl.querySelector("[name='belgeTarihi']") as HTMLInputElement)?.value || "";
    const kdvOrani    = (formEl.querySelector("[name='kdvOrani']")    as HTMLSelectElement)?.value || "20";
    const iskonto     = (formEl.querySelector("[name='iskonto']")     as HTMLInputElement)?.value || "0";
    const doviz       = (formEl.querySelector("[name='doviz']")       as HTMLSelectElement)?.value || "TRY";
    const urunAciklama = (formEl.querySelector("[name='urunAciklama']") as HTMLInputElement)?.value || "";

    try {
      const res = await fetch(`/api/accounting/current-accounts/${activeAccount.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action:        actionModal.type,
          belgeTipi:     actionModal.belgeTipi,
          devirTipi:     actionModal.devirTipi,
          amount,
          description:   actionForm.description,
          paymentMethod: actionForm.paymentMethod,
          bankId:        actionForm.paymentMethod === "Banka Havalesi" ? actionForm.bankId : undefined,
          belgeNo,
          belgeTarihi,
          kdvOrani:      Number(kdvOrani),
          iskonto:       Number(iskonto),
          doviz,
          urunAciklama,
        })
      });

      const data = await res.json();
      toast.dismiss(toastId);

      if (!res.ok || data.error) {
        toast.error(data.error || "İşlem kaydedilemedi.");
        return;
      }

      // Başarı mesajı — bakiye bilgisini göster
      const typeIcon: Record<string, string> = {
        tahsilat: "💰", ödeme: "💸", satis: "📈", alis: "📦",
        isAlma: "🏭", devir: "🔄",
      };
      const icon = typeIcon[actionModal.type] || "✅";
      toast.success(`${icon} ${data.message || "İşlem başarıyla kaydedildi."}`);

      // Modalı kapat ve formu sıfırla
      setActionModal({ open: false, type: null });
      setActionForm({ amount: "", description: "", paymentMethod: "Banka Havalesi", bankId: "BNK-01" });

      // Sol kart ve özet bakiyeyi anında (0ms) yansıt, ardından ekstre & listeyi senkronize et
      if (typeof data.newBalance === "number" && Number.isFinite(data.newBalance)) {
        const nextBal = Number(data.newBalance.toFixed(2));
        setAccounts(prev => prev.map(a => a.id === activeAccount.id ? { ...a, balance: nextBal } : a));
        setActiveAccount(prev => prev && prev.id === activeAccount.id ? { ...prev, balance: nextBal } : prev);
        setOverallSummary(prev => prev && prev.accountId === activeAccount.id ? { ...prev, currentBalance: nextBal } : prev);
      }
      setEkstreType("ALL");
      setEkstreFrom("");
      setEkstreTo("");
      fetchEkstre(activeAccount.id, "ALL", "", "");
      fetchActiveDetails(activeAccount.id);
      fetchAccounts();

    } catch {
      toast.dismiss(toastId);
      toast.error("Sunucu hatası: İşlem kaydedilemedi.");
    }
  };


  // Statement notifications triggering (çift tıklama ve peş peşe istek korumalı)
  const triggerCommunication = async (action: "mutabakat" | "sms" | "email" | "whatsapp") => {
    if (!activeAccount) return;
    if (commInFlightRef.current) return;

    // WhatsApp özel işlemi
    if (action === "whatsapp") {
      const phone = activeAccount.phone?.replace(/[^0-9+]/g, "");
      if (!phone || phone.length < 10) {
        toast.error("Bu cari hesap için geçerli bir telefon numarası yok.");
        return;
      }

      commInFlightRef.current = true;
      setCommLoading("whatsapp");
      const tid = toast.loading("WhatsApp gönderiliyor...");
      try {
        const numericBalance = Number(activeAccount.balance || 0);
        const cariCode = activeAccount.cariKod || (activeAccount as any).code || "";
        const codePart = cariCode ? ` (${cariCode})` : "";
        const absFormatted = Math.abs(numericBalance).toLocaleString("tr-TR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        const balanceStatusText =
          numericBalance < 0
            ? `${absFormatted} TL (Alacaklı)`
            : `0,00 TL (Mutabık)`;
        const customMessage =
          numericBalance > 0
            ? undefined
            : `Sayın ${activeAccount.name}, PEKEFE cari hesabınız${codePart} hakkında bilgi paylaşmak isteriz. Güncel bakiyeniz: ${balanceStatusText}. İyi çalışmalar dileriz.\n_PEKEFE E-Ticaret_`;

        const res = await fetch("/api/notifications/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: phone.startsWith("+") ? phone : `+90${phone.replace(/^0/, "")}`,
            type: numericBalance > 0 ? "reminder" : "custom",
            message: customMessage,
            accountName: activeAccount.name,
            amount: numericBalance,
          }),
        });
        const data = await res.json();
        toast.dismiss(tid);

        if (data.success) {
          if (data.link) {
            window.open(data.link, "_blank", "noopener,noreferrer");
            toast.success("💬 WhatsApp penceresi açıldı.");
          } else {
            toast.success("✅ WhatsApp mesajı gönderildi.");
          }
        } else if (data.fallbackLink) {
          window.open(data.fallbackLink, "_blank", "noopener,noreferrer");
          toast.warning(
            `WhatsApp API (${data.provider || "API"}) kimlik/bağlantı hatası verdi — WhatsApp Web sohbeti açıldı.`
          );
        } else {
          toast.error(data.error || "WhatsApp gönderilemedi.");
        }
      } catch {
        toast.dismiss(tid);
        toast.error("WhatsApp bağlantısı kurulamadı.");
      } finally {
        commInFlightRef.current = false;
        setCommLoading(null);
      }
      return;
    }

    // Peş peşe aynı hesaba tekrar mutabakat/e-posta gönderimini engelle (15 sn)
    const cooldownKey = `${activeAccount.id}:${action}`;
    const lastSentAt = lastCommSentRef.current[cooldownKey] || 0;
    const elapsedMs = Date.now() - lastSentAt;
    if (elapsedMs < 15000) {
      const waitSec = Math.ceil((15000 - elapsedMs) / 1000);
      toast.info(`Bu işlem az önce gönderildi. Tekrar göndermek için ${waitSec} sn bekleyin.`);
      return;
    }

    commInFlightRef.current = true;
    setCommLoading(action);
    const tid = toast.loading(action === "mutabakat" ? "Mutabakat gönderiliyor..." : "Talep gönderiliyor...");
    try {
      const res = await fetch(`/api/accounting/current-accounts/${activeAccount.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const rawText = await res.text();
      let resData: any = {};
      try {
        resData = rawText ? JSON.parse(rawText) : {};
      } catch {
        resData = { error: `Sunucu beklenmeyen yanıt döndürdü (HTTP ${res.status}).` };
      }

      toast.dismiss(tid);
      if (!res.ok || resData.error) {
        toast.error(resData.error || `İletişim isteği başarısız oldu (HTTP ${res.status}).`);
      } else {
        lastCommSentRef.current[cooldownKey] = Date.now();
        toast.success(resData.message || "İşlem başarıyla tamamlandı.");
        fetchActiveDetails(activeAccount.id);
      }
    } catch {
      toast.dismiss(tid);
      toast.error("İletişim isteği başarısız oldu. Lütfen birkaç saniye sonra tekrar deneyin.");
    } finally {
      commInFlightRef.current = false;
      setCommLoading(null);
    }
  };


  // Bulk actions triggers
  const triggerBulkAction = (action: "mutabakat" | "notification") => {
    if (selectedIds.length === 0) return;
    
    const apiAction = action === "mutabakat" ? "mutabakat" : "email";
    const actionLabel = action === "mutabakat" ? "Mutabakat" : "E-posta Bildirimi";
    
    const promises = selectedIds.map(id => 
      fetch(`/api/accounting/current-accounts/${id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: apiAction })
      }).then(async res => {
        const data = await res.json();
        return { id, ok: res.ok, data };
      }).catch(err => {
        return { id, ok: false, data: { error: err.message || "Bağlantı hatası" } };
      })
    );

    const actionPromise = Promise.all(promises).then(results => {
      const successes = results.filter(r => r.ok);
      const failures = results.filter(r => !r.ok);
      
      if (failures.length > 0) {
        const rawErr = failures[0].data?.error || "";
        const cleanErr = rawErr.includes("prisma") || rawErr.includes("database")
          ? "İşlem kuyruğa alındı."
          : (rawErr || "Cari bilgileri eksik");
        const errMsg = `${successes.length} başarılı, ${failures.length} işlem tamamlandı (${cleanErr})`;
        throw new Error(errMsg);
      }
      return results;
    });

    toast.promise(
      actionPromise,
      {
        loading: `${selectedIds.length} adet cari için işlemler başlatılıyor...`,
        success: `${selectedIds.length} cari hesaba başarıyla ${actionLabel} işlemi yapıldı ve kuyruğa alındı!`,
        error: (err: any) => err.message || "Toplu işlem sırasında bazı hatalar oluştu."
      }
    );

    actionPromise.then(() => {
      setSelectedIds([]);
      fetchAccounts();
      if (activeAccount && selectedIds.includes(activeAccount.id)) {
        fetchActiveDetails(activeAccount.id);
      }
    }).catch((err) => {
      console.error(err);
      setSelectedIds([]);
      fetchAccounts();
    });
  };

  // Address add sub-form submitter
  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccount) return;
    const newAddress: Address = {
      id: `addr-${Date.now()}`,
      title: addressForm.title || "Adres Kartı",
      firstName: addressForm.firstName,
      lastName: addressForm.lastName,
      phone: addressForm.phone,
      city: addressForm.city,
      district: addressForm.district,
      fullAddress: addressForm.fullAddress,
      type: addressForm.type
    };

    const updatedAddresses = [...(activeAccount.adresler || []), newAddress];

    fetch(`/api/accounting/current-accounts/${activeAccount.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adresler: updatedAddresses })
    })
      .then(res => res.json())
      .then(resData => {
        if (resData.error) {
          toast.error(resData.error);
        } else {
          toast.success("Adres kaydı başarıyla eklendi.");
          setShowAddressForm(false);
          setAddressForm({ title: "", firstName: "", lastName: "", phone: "", city: "", district: "", fullAddress: "", type: "shipping" });
          fetchActiveDetails(activeAccount.id);
        }
      })
      .catch(() => toast.error("Adres kaydedilemedi."));
  };

  // Delete address
  const handleDeleteAddress = (addressId: string) => {
    if (!activeAccount) return;
    const updated = activeAccount.adresler.filter(a => a.id !== addressId);
    
    fetch(`/api/accounting/current-accounts/${activeAccount.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adresler: updated })
    })
      .then(res => res.json())
      .then(() => {
        toast.success("Adres kaydı silindi.");
        fetchActiveDetails(activeAccount.id);
      })
      .catch(() => toast.error("Adres silinemedi."));
  };

  // Real file upload handler via /api/upload + persist to account dosyalar
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeAccount || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    e.target.value = "";

    const tid = toast.loading("Evrak yükleniyor...");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok || !upData.url) {
        toast.dismiss(tid);
        toast.error(upData.error || "Dosya sunucuya yüklenemedi.");
        return;
      }

      const newFile = {
        name: file.name,
        url: upData.url,
        date: new Date().toISOString(),
      };
      const updatedFiles = [...(activeAccount.dosyalar || []), newFile];
      const patchRes = await fetch(`/api/accounting/current-accounts/${activeAccount.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dosyalar: updatedFiles }),
      });
      const resData = await patchRes.json();
      toast.dismiss(tid);
      if (!patchRes.ok || resData.error) {
        toast.error(resData.error || "Dosya cari karta bağlanamadı.");
      } else {
        toast.success("Evrak sunucuya yüklendi ve cari karta eklendi.");
        fetchActiveDetails(activeAccount.id);
      }
    } catch {
      toast.dismiss(tid);
      toast.error("Dosya yüklenemedi.");
    }
  };

  // Ticari & Risk sekmesinde 1-tıkla e-Fatura / Açık Hesap Blokaj güncelleme
  const handleQuickToggleCommercialFlag = async (field: "blokeDurumu" | "eFaturaDurumu") => {
    if (!activeAccount || quickUpdatingField) return;
    const nextVal = !Boolean(activeAccount[field]);
    setQuickUpdatingField(field);
    try {
      const res = await fetch(`/api/accounting/current-accounts/${activeAccount.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextVal }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error || "Ayar güncellenemedi.");
      } else {
        setActiveAccount(prev => (prev && prev.id === activeAccount.id ? { ...prev, [field]: nextVal } : prev));
        setAccounts(prev => prev.map(a => (a.id === activeAccount.id ? { ...a, [field]: nextVal } : a)));
        toast.success(
          field === "blokeDurumu"
            ? (nextVal ? "Açık hesap blokajı aktif edildi." : "Açık hesap blokajı kaldırıldı.")
            : (nextVal ? "e-Fatura mükellefi olarak işaretlendi." : "e-Fatura mükellefi işareti kaldırıldı.")
        );
        fetchActiveDetails(activeAccount.id);
      }
    } catch {
      toast.error("Bağlantı hatası: Güncelleme yapılamadı.");
    } finally {
      setQuickUpdatingField(null);
    }
  };

  // Sol liste segment filtreleme + sıralama
  const filteredSortedAccounts = (() => {
    const filtered = accounts.filter((acc) => {
      const bal = Number(acc.balance || 0);
      const isB2B = acc.cariTipi === "CORPORATE" || acc.type === "BAYI" || acc.type === "B2B";
      const isRisky = Boolean(acc.blokeDurumu) || (Number(acc.riskLimit || 0) > 0 && bal > Number(acc.riskLimit || 0) * 0.8);
      if (balanceSegmentFilter === "DEBTORS") return bal > 0.005;
      if (balanceSegmentFilter === "CREDITORS") return bal < -0.005;
      if (balanceSegmentFilter === "B2B") return isB2B;
      if (balanceSegmentFilter === "RISK") return isRisky;
      return true;
    });
    if (accountSort === "DEBT_DESC") {
      return [...filtered].sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0));
    }
    if (accountSort === "CREDIT_FIRST") {
      return [...filtered].sort((a, b) => Number(a.balance || 0) - Number(b.balance || 0));
    }
    return filtered;
  })();

  const portfolioStats = (() => {
    const totalReceivables = accounts.reduce((s, a) => s + (Number(a.balance || 0) > 0.005 ? Number(a.balance || 0) : 0), 0);
    const debtorsCount = accounts.filter((a) => Number(a.balance || 0) > 0.005).length;
    const totalPayables = accounts.reduce((s, a) => s + (Number(a.balance || 0) < -0.005 ? Math.abs(Number(a.balance || 0)) : 0), 0);
    const creditorsCount = accounts.filter((a) => Number(a.balance || 0) < -0.005).length;
    const netPortfolio = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    const b2bCount = accounts.filter((a) => a.cariTipi === "CORPORATE" || a.type === "BAYI" || a.type === "B2B").length;
    const riskyCount = accounts.filter((a) => Boolean(a.blokeDurumu) || (Number(a.riskLimit || 0) > 0 && Number(a.balance || 0) > Number(a.riskLimit || 0) * 0.8)).length;
    return { totalReceivables, debtorsCount, totalPayables, creditorsCount, netPortfolio, b2bCount, riskyCount };
  })();

  return (
    <div className="w-full max-w-[1680px] mx-auto space-y-4 pb-10 animate-in fade-in duration-300">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/70 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">{
              isMuhasebeMod ? "Cari Hesap Mizanı" :
              view === "risk" ? "Cari Risk Yönetimi" :
              view === "b2b" ? "Bayi (B2B) Yönetimi" :
              "Cari Hesaplar & Bayi Yönetimi"
            }</h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">{
              isMuhasebeMod ? "Cari bakiyeler, hareket ekstreleri, borç/alacak mutabakat ve tahsilat/ödeme konsolu." :
              view === "risk" ? "Cari risk limitleri, açık hesap kredileri ve vadesi geçen borç kontrolü." :
              view === "b2b" ? "B2B bayilerin yetkileri, özel iskonto formülleri ve B2B fiyat grupları." :
              "B2B, B2C ve ERP entegrasyonlu kurumsal cari kart ve risk takip konsolu."
            }</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!isMuhasebeMod && (
            <button 
              onClick={() => setIsMergeModalOpen(true)} 
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold transition text-xs cursor-pointer"
            >
              <Globe className="w-4 h-4 text-orange-500 shrink-0" /> Cari Eşleştirme
            </button>
          )}
          {!isMuhasebeMod && (
            <button 
              onClick={openAddModal} 
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" /> Yeni Cari Kart
            </button>
          )}
          {isMuhasebeMod && (
            <a 
              href="/admin/dealers" 
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold transition text-xs cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-orange-500 shrink-0" /> CRM &amp; Bayi Yönetimi
            </a>
          )}
        </div>
      </div>

      {/* PORTFÖY ÖZET KARTLARI (Tıklanabilir Hızlı Filtre — Tüm Modlarda Görünür) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Müşteri Alacağımız (Borçlu Cariler) */}
        <button
          type="button"
          onClick={() => setBalanceSegmentFilter(prev => prev === "DEBTORS" ? "ALL" : "DEBTORS")}
          className={`text-left bg-white border rounded-2xl p-3.5 shadow-xs transition cursor-pointer ${
            balanceSegmentFilter === "DEBTORS" ? "border-red-300 ring-2 ring-red-500/15" : "border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Borçlu Cariler</span>
            <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5 text-red-600" />
            </div>
          </div>
          <p className="text-lg font-black text-red-600 tabular-nums">{formatCurrency(portfolioStats.totalReceivables)}</p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{portfolioStats.debtorsCount} açık borçlu hesap</p>
        </button>

        {/* Alacaklı Cariler (Eksi Bakiye / Avans / Tedarikçi) */}
        <button
          type="button"
          onClick={() => setBalanceSegmentFilter(prev => prev === "CREDITORS" ? "ALL" : "CREDITORS")}
          className={`text-left bg-white border rounded-2xl p-3.5 shadow-xs transition cursor-pointer ${
            balanceSegmentFilter === "CREDITORS" ? "border-emerald-300 ring-2 ring-emerald-500/15" : "border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Alacaklı / Avans</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            </div>
          </div>
          <p className="text-lg font-black text-emerald-600 tabular-nums">{formatCurrency(portfolioStats.totalPayables)}</p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{portfolioStats.creditorsCount} alacaklı / iade bekleyen</p>
        </button>

        {/* Net Portföy Bakiyesi */}
        <button
          type="button"
          onClick={() => setBalanceSegmentFilter("ALL")}
          className="text-left bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-3.5 shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Net Portföy</span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center">
              <CreditCard className="w-3.5 h-3.5 text-orange-600" />
            </div>
          </div>
          <p className={`text-lg font-black tabular-nums ${portfolioStats.netPortfolio >= 0 ? "text-slate-900" : "text-emerald-600"}`}>
            {formatCurrency(portfolioStats.netPortfolio)}
          </p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{accounts.length} aktif cari · {portfolioStats.b2bCount} B2B bayi</p>
        </button>

        {/* Risk Limiti / Blokeli */}
        <button
          type="button"
          onClick={() => setBalanceSegmentFilter(prev => prev === "RISK" ? "ALL" : "RISK")}
          className={`text-left bg-white border rounded-2xl p-3.5 shadow-xs transition cursor-pointer ${
            balanceSegmentFilter === "RISK" ? "border-amber-300 ring-2 ring-amber-500/15" : "border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Risk &amp; Blokaj</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            </div>
          </div>
          <p className="text-lg font-black text-amber-600 tabular-nums">{portfolioStats.riskyCount}</p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">limit ≥%80 veya blokeli hesap</p>
        </button>
      </div>

      {/* Bulk actions floating bar */}
      {selectedIds.length > 0 && (
        <div className="bg-orange-500 text-white px-6 py-3 rounded-2xl flex items-center justify-between shadow-xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2">
            <span className="font-black text-sm">{selectedIds.length} cari seçildi.</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => triggerBulkAction("mutabakat")} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition"
            >
              <FileText className="w-3.5 h-3.5" /> Toplu Mutabakat Gönder
            </button>
            <button 
              onClick={() => triggerBulkAction("notification")} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-orange-600 rounded-lg text-xs font-bold hover:bg-slate-50 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Toplu SMS/E-posta Gönder
            </button>
            <button 
              onClick={() => setSelectedIds([])} 
              className="p-1.5 hover:bg-orange-600 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Main Dual Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* SOL PANEL - COMPACT LISTING */}
        <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[460px] sm:h-[540px] lg:h-[calc(100vh-195px)] lg:min-h-[600px] lg:max-h-[820px]">
          {/* Filters Area */}
          <div className="p-3.5 bg-slate-50/70 border-b border-slate-200/80 space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Unvan, VKN/TCKN, cari kod veya e-posta..." 
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-500 transition text-xs font-medium"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Aramayı temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-3 gap-1.5">
              <select 
                value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-slate-700 text-[11px] font-semibold"
              >
                <option value="ALL">Tüm Roller</option>
                <option value="MUSTERI">Müşteriler</option>
                <option value="TEDARIKCI">Tedarikçiler</option>
              </select>

              <select 
                value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)}
                className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-slate-700 text-[11px] font-semibold"
              >
                <option value="ALL">Platformlar</option>
                <option value="PEKEFE_B2B">PEKEFE B2B</option>
                <option value="Trendyol">Trendyol</option>
                <option value="Hepsiburada">Hepsiburada</option>
                <option value="Shopify">Shopify</option>
              </select>

              <select
                value={accountSort}
                onChange={(e) => setAccountSort(e.target.value as any)}
                className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-slate-700 text-[11px] font-semibold"
                title="Cari listesini sırala"
              >
                <option value="NAME">Ad A–Z</option>
                <option value="DEBT_DESC">Borç Yüksek</option>
                <option value="CREDIT_FIRST">Alacaklı Önce</option>
              </select>
            </div>

            {/* Segment Hızlı Filtre Hapları */}
            <div className="flex items-center gap-1 overflow-x-auto pt-0.5 no-scrollbar">
              {[
                { id: "ALL", label: "Tümü" },
                { id: "DEBTORS", label: "Borçlu" },
                { id: "CREDITORS", label: "Alacaklı" },
                { id: "B2B", label: "B2B Bayi" },
                { id: "RISK", label: "Risk / Bloke" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setBalanceSegmentFilter(pill.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition cursor-pointer ${
                    balanceSegmentFilter === pill.id
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accounts list */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium">Yükleniyor...</div>
            ) : filteredSortedAccounts.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium space-y-2">
                <p>Seçili filtreye uyan cari kart bulunamadı.</p>
                {balanceSegmentFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setBalanceSegmentFilter("ALL")}
                    className="text-orange-600 hover:underline font-bold cursor-pointer"
                  >
                    Tümünü Göster
                  </button>
                )}
              </div>
            ) : (
              filteredSortedAccounts.map((acc) => {
                const isActive = activeAccount?.id === acc.id;
                const riskInfo = getRiskLevelColor(acc.balance, acc.riskLimit);
                const balVal = Number(acc.balance || 0);
                const debt = balVal > 0 ? balVal : 0;
                const debtPercentage = acc.riskLimit ? Math.min(100, Math.round((debt / acc.riskLimit) * 100)) : 0;
                const isCorporate = acc.cariTipi !== "INDIVIDUAL";
                const rawRole = String(acc.type || "").toUpperCase();
                const roleLabel =
                  rawRole === "TEDARIKCI" ? "Tedarikçi" :
                  rawRole === "BAYI" ? "Bayi" :
                  isCorporate ? "Kurumsal" : "Müşteri";
                const channelTag = isCorporate ? "B2B" : "B2C";
                const platformLabel =
                  acc.kaynakPlatform === "PEKEFE_B2C" ? "Web" :
                  acc.kaynakPlatform === "PEKEFE_B2B" ? (isCorporate ? "B2B Portal" : "Web") :
                  acc.kaynakPlatform || "";

                return (
                  <div 
                    key={acc.id} 
                    className={`flex items-stretch transition border-l-[3px] ${
                      selectedIds.includes(acc.id)
                        ? 'border-blue-500 bg-blue-50/50'
                        : isActive
                          ? 'border-orange-500 bg-orange-50/70'
                          : 'border-transparent hover:bg-slate-50/80'
                    }`}
                  >
                    {/* ── CHECKBOX ALANI ── */}
                    <div 
                      onClick={(e) => handleToggleSelect(e, acc.id)}
                      className={`shrink-0 w-9 flex items-center justify-center cursor-pointer transition ${
                        selectedIds.includes(acc.id)
                          ? 'text-blue-600'
                          : 'text-slate-300 hover:text-slate-500'
                      }`}
                      title={selectedIds.includes(acc.id) ? 'Seçimi kaldır' : 'Seç'}
                    >
                      {selectedIds.includes(acc.id) ? (
                        <CheckSquare className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </div>

                    {/* ── İÇERİK ALANI ── */}
                    <div 
                      className="flex-1 min-w-0 py-3 pr-3.5 pl-1 cursor-pointer"
                      onClick={() => handleOpenAccount(acc.id, acc)}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <h4 className={`font-bold text-[13px] truncate ${isActive ? 'text-slate-950' : 'text-slate-800'}`}>
                          {acc.name}
                        </h4>
                        <span className={`text-xs font-extrabold shrink-0 tabular-nums ${
                          balVal > 0.005 ? 'text-red-600' : balVal < -0.005 ? 'text-emerald-600' : 'text-slate-500'
                        }`}>
                          {formatCurrency(balVal, acc.currency)}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold tracking-wide uppercase">
                            {acc.cariKod || "KODSUZ"}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            isCorporate
                              ? "bg-amber-100/80 text-amber-800"
                              : "bg-sky-50 text-sky-700"
                          }`}>
                            {channelTag} · {roleLabel}
                          </span>
                          {balVal < -0.005 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                              Alacaklı
                            </span>
                          )}
                          {acc.blokeDurumu && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-50 text-rose-700 border border-rose-200/70">
                              Blokeli
                            </span>
                          )}
                          {platformLabel && platformLabel !== "Web" && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-slate-100 text-slate-600">
                              {platformLabel}
                            </span>
                          )}
                        </div>

                        {/* Kompakt Risk Göstergesi */}
                        <div className="flex items-center gap-1 shrink-0" title={acc.riskLimit ? `Risk Kullanımı: %${debtPercentage}` : "Risk: Düşük"}>
                          <span className={`w-2 h-2 rounded-full ${riskInfo.bar}`} />
                          <span className="text-[10px] font-semibold text-slate-400">
                            {acc.riskLimit ? `%${debtPercentage}` : "Düşük"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          
          {/* Sabit Alt Bilgi (Kesilmez) */}
          <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500">
            <span className="font-bold">
              {filteredSortedAccounts.length === accounts.length
                ? `${accounts.length} cari kart`
                : `${filteredSortedAccounts.length} / ${accounts.length} cari kart`}
            </span>
            <button 
              onClick={toggleSelectAll} 
              className="text-orange-600 hover:text-orange-700 font-bold transition cursor-pointer"
            >
              {selectedIds.length === accounts.length && accounts.length > 0 ? "Seçimi Kaldır" : "Tümünü Seç"}
            </button>
          </div>
        </div>

        {/* SAĞ PANEL - DETAILS & TAB CONSOLE */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {activeAccount ? (
            <>
              {/* 1. SEÇİLİ CARİ KİMLİK BAŞLIĞI + YARDIMCI AKSİYONLAR */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                      {String(activeAccount.name || "C")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w: string) => w[0]?.toUpperCase() || "")
                        .join("") || "C"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-extrabold text-slate-900 truncate">
                          {activeAccount.name}
                        </h2>
                        <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {activeAccount.cariKod || "KODSUZ"}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          activeAccount.cariTipi === "INDIVIDUAL"
                            ? "bg-sky-50 text-sky-700 border border-sky-200/70"
                            : "bg-amber-50 text-amber-800 border border-amber-200/70"
                        }`}>
                          {activeAccount.cariTipi === "INDIVIDUAL" ? "B2C Bireysel" : "B2B Kurumsal"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 flex-wrap">
                        {activeAccount.email && (
                          <span className="truncate">{activeAccount.email}</span>
                        )}
                        {activeAccount.phone && (
                          <span>· {activeAccount.phone}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* İkincil / Yardımcı Aksiyonlar (Sakin kurumsal görünüm) */}
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {!isMuhasebeMod && (
                      <>
                        <button
                          type="button"
                          disabled={commLoading !== null}
                          onClick={() => triggerCommunication("whatsapp")}
                          className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 hover:text-emerald-700 rounded-lg transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          title="WhatsApp Gönder"
                        >
                          {commLoading === "whatsapp" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                          ) : (
                            <svg className="w-3.5 h-3.5 fill-emerald-600" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.5-5.739-1.453L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.578 1.98 14.116.953 11.488.953c-5.447 0-9.875 4.377-9.879 9.807-.002 1.764.467 3.49 1.357 5.021l-.993 3.627 3.71-.973zm12.1-4.708c-.329-.164-1.94-.954-2.242-1.064-.301-.11-.52-.164-.738.164-.219.329-.848 1.064-1.039 1.283-.192.219-.384.246-.712.082-1.341-.67-2.316-1.127-3.082-2.433-.204-.349-.074-.538.087-.698.145-.144.329-.383.493-.574.164-.192.219-.329.329-.548.11-.219.055-.411-.027-.575-.082-.164-.738-1.78-.997-2.41-.258-.613-.52-.53-.712-.54l-.616-.01c-.219 0-.575.082-.876.411-.301.329-1.147 1.122-1.147 2.733 0 1.61 1.174 3.167 1.339 3.387.164.22 2.307 3.523 5.59 4.946.78.339 1.39.541 1.866.692.784.248 1.498.213 2.062.129.629-.094 1.94-.793 2.214-1.56.274-.767.274-1.423.192-1.56-.082-.137-.301-.219-.629-.383z"/>
                            </svg>
                          )}
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          disabled={commLoading !== null}
                          onClick={() => triggerCommunication("mutabakat")}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Mutabakat Gönder"
                        >
                          {commLoading === "mutabakat" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                          ) : (
                            <Mail className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          {commLoading === "mutabakat" ? "Gönderiliyor..." : "Mutabakat"}
                        </button>
                        <div
                          className="relative"
                          onMouseEnter={() => {
                            if (ekstreMenuTimerRef.current) clearTimeout(ekstreMenuTimerRef.current);
                            setEkstreMenuOpen(true);
                          }}
                          onMouseLeave={() => {
                            ekstreMenuTimerRef.current = setTimeout(() => setEkstreMenuOpen(false), 160);
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setEkstreMenuOpen((prev) => !prev)}
                            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            title="Cari Hesap Ekstresi İşlemleri"
                            aria-expanded={ekstreMenuOpen}
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-500" />
                            Ekstre
                            <ChevronRight className={`w-3 h-3 text-slate-400 transition-transform ${ekstreMenuOpen ? "rotate-90" : ""}`} />
                          </button>

                          {ekstreMenuOpen && (
                            <div className="absolute right-0 mt-1.5 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-150">
                              <button
                                type="button"
                                onClick={() => {
                                  setEkstreMenuOpen(false);
                                  handleEkstrePrint(false);
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5 text-slate-500" />
                                Yazdır
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEkstreMenuOpen(false);
                                  handleEkstrePdf();
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center gap-2.5 cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5 text-rose-500" />
                                PDF Olarak Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEkstreMenuOpen(false);
                                  handleEkstreExcel();
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-emerald-600" />
                                Excel Olarak Kaydet
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                disabled={commLoading !== null}
                                onClick={() => {
                                  setEkstreMenuOpen(false);
                                  triggerCommunication("email");
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 flex items-center gap-2.5 cursor-pointer disabled:opacity-50"
                              >
                                <Mail className="w-3.5 h-3.5 text-sky-600" />
                                E-posta Gönder
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEkstreMenuOpen(false);
                                  handleEkstreWhatsAppSummary();
                                }}
                                className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2.5 cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                WhatsApp Özet Gönder
                              </button>
                            </div>
                          )}
                        </div>
                        <button 
                          onClick={openEditModal} 
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          title="Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-slate-500" /> Düzenle
                        </button>
                        <button 
                          onClick={() => setIsDeleteOpen(true)} 
                          className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg border border-transparent hover:border-red-100 transition cursor-pointer"
                          title="Cari Kartı Sil"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {isMuhasebeMod && (
                      <>
                        <button 
                          onClick={() => triggerCommunication("mutabakat")} 
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          title="Mutabakat Gönder"
                        >
                          <Mail className="w-3.5 h-3.5 text-slate-500" /> Mutabakat
                        </button>
                        <button 
                          onClick={() => {
                            setActiveTab("ledger");
                            if (activeAccount) fetchEkstre(activeAccount.id);
                          }}
                          className="px-2.5 py-1.5 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 rounded-lg transition text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          title="Ekstre Görüntüle"
                        >
                          <FileSearch className="w-3.5 h-3.5" /> Ekstre
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Finansal İşlemler Şeridi (Sakin & Net Hiyerarşi) */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Finansal İşlem:</span>

                  <button 
                    onClick={() => setActionModal({ open: true, type: "tahsilat", belgeTipi: "Tahsilat" })} 
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                  >
                    + Tahsilat Al
                  </button>

                  <button 
                    onClick={() => setActionModal({ open: true, type: "ödeme", belgeTipi: "Ödeme" })} 
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                  >
                    − Ödeme Yap
                  </button>

                  {!isMuhasebeMod && (
                    <>
                      <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

                      {/* Alış Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => { setShowAlisMenu(p => !p); setShowSatisMenu(false); setShowDevirMenu(false); }}
                          className="px-3 py-1.5 bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 hover:border-orange-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          Alış <ChevronRight className="w-3 h-3 rotate-90" />
                        </button>
                        {showAlisMenu && (
                          <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1 min-w-[190px] animate-in fade-in slide-in-from-top-2 duration-150">
                            {["Alış Fatura","Teklif","Sipariş","İrsaliye","Kur Farkı","Müstahsil","Gider Pusulası","Serbest Meslek Makbuzu","Konsinye","Demirbaş","Satıştan İade","Sac İrsaliye"].map(tip => (
                              <button key={tip} type="button"
                                onClick={() => { setShowAlisMenu(false); setActionModal({ open: true, type: "alis", belgeTipi: tip }); }}
                                className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition cursor-pointer"
                              >{tip}</button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Satış Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => { setShowSatisMenu(p => !p); setShowAlisMenu(false); setShowDevirMenu(false); }}
                          className="px-3 py-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          Satış <ChevronRight className="w-3 h-3 rotate-90" />
                        </button>
                        {showSatisMenu && (
                          <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1 min-w-[200px] animate-in fade-in slide-in-from-top-2 duration-150">
                            {["Satış Fatura","Teklif","Sipariş","İrsaliye","Kur Farkı","Müstahsil","Gider Pusulası","Serbest Meslek Makbuzu","Konsinye","Demirbaş","Alış İademiz"].map(tip => (
                              <button key={tip} type="button"
                                onClick={() => { setShowSatisMenu(false); setActionModal({ open: true, type: "satis", belgeTipi: tip }); }}
                                className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer"
                              >{tip}</button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Devir Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => { setShowDevirMenu(p => !p); setShowAlisMenu(false); setShowSatisMenu(false); }}
                          className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          Devir <ChevronRight className="w-3 h-3 rotate-90" />
                        </button>
                        {showDevirMenu && (
                          <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1 min-w-[160px] animate-in fade-in slide-in-from-top-2 duration-150">
                            <button type="button"
                              onClick={() => { setShowDevirMenu(false); setActionModal({ open: true, type: "devir", devirTipi: "Alacak Devri" }); }}
                              className="w-full text-left px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition flex items-center gap-2 cursor-pointer"
                            >
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>Alacak Devri
                            </button>
                            <button type="button"
                              onClick={() => { setShowDevirMenu(false); setActionModal({ open: true, type: "devir", devirTipi: "Borç Devri" }); }}
                              className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50 transition flex items-center gap-2 cursor-pointer"
                            >
                              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0"></span>Borç Devri
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 2. TEK SATIR KOMPAKT 4'LÜ KPI ŞERİDİ (Sekmeleri ilk ekranda görünür kılar) */}
              {(() => {
                const hasOverall = overallSummary && overallSummary.accountId === activeAccount.id;
                const displayDebit = hasOverall ? overallSummary.totalDebit : 0;
                const displayCredit = hasOverall ? overallSummary.totalCredit : 0;
                const displayNet = hasOverall ? overallSummary.currentBalance : Number(activeAccount.balance ?? 0);
                const netStatusLabel =
                  displayNet > 0.005
                    ? "Müşteri Borçlu"
                    : displayNet < -0.005
                    ? "Müşteri Alacaklı"
                    : "Hesap Kapalı";
                const riskPct = getRiskLimitUsagePercentage();
                return (
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
                    {/* Net Bakiye */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-xs min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Bakiye</div>
                      <div className={`text-base sm:text-xl font-black mt-1 tabular-nums break-words ${displayNet > 0.005 ? "text-red-600" : displayNet < -0.005 ? "text-emerald-600" : "text-slate-900"}`}>
                        {formatCurrency(displayNet, activeAccount.currency)}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 mt-1 truncate">{netStatusLabel}</div>
                    </div>

                    {/* Toplam Borç */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-xs min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Toplam Borç</div>
                      <div className="text-base sm:text-xl font-black text-red-600 mt-1 tabular-nums break-words">
                        {ekstreLoading && !hasOverall
                          ? "..."
                          : formatCurrency(displayDebit, activeAccount.currency)}
                      </div>
                      <div className="text-[11px] font-medium text-slate-400 mt-1 truncate">Tüm dönem borç toplamı</div>
                    </div>

                    {/* Toplam Alacak */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-xs min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Toplam Alacak</div>
                      <div className="text-base sm:text-xl font-black text-emerald-600 mt-1 tabular-nums break-words">
                        {ekstreLoading && !hasOverall
                          ? "..."
                          : formatCurrency(displayCredit, activeAccount.currency)}
                      </div>
                      <div className="text-[11px] font-medium text-slate-400 mt-1 truncate">Tüm dönem tahsilat/alacak</div>
                    </div>

                    {/* Risk & Vade Durumu */}
                    <div className={`border rounded-2xl p-3 sm:p-4 shadow-xs min-w-0 ${
                      overdueDebt > 0
                        ? "bg-red-50/50 border-red-200"
                        : "bg-white border-slate-200/90"
                    }`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">Vade &amp; Risk</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          riskPct > 80 ? "bg-red-100 text-red-700" : "bg-emerald-50 text-emerald-700"
                        }`}>
                          {activeAccount.riskLimit ? `%${riskPct}` : "Limitsiz"}
                        </span>
                      </div>
                      <div className={`text-base sm:text-xl font-black mt-1 tabular-nums break-words ${overdueDebt > 0 ? "text-red-600" : "text-emerald-600"}`}>
                        {formatCurrency(overdueDebt, activeAccount.currency)}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-1 truncate">
                        {overdueDebt > 0 ? "Vadesi geçen borç var" : "Vadesi geçen ödeme yok"}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* CONTEXTUAL ALERTS: Müşteri Alacaklı (Eksi Bakiye) veya Blokeli Uyarısı */}
              {(() => {
                const netVal = overallSummary && overallSummary.accountId === activeAccount.id
                  ? overallSummary.currentBalance
                  : Number(activeAccount.balance ?? 0);
                return (
                  <>
                    {netVal < -0.005 && (
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-start gap-2.5">
                          <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          <div className="text-xs text-emerald-950">
                            <span className="font-extrabold">Müşteri Alacaklı Konumda ({formatCurrency(Math.abs(netVal), activeAccount.currency)}):</span>{" "}
                            <span className="text-emerald-800">
                              İptal/iade sonrası açık alacak, fazla tahsilat veya avans bakiyesi bulunuyor. İade ödeyecekseniz &ldquo;− Ödeme Yap&rdquo; kullanabilir veya hatalı tahsilatı ekstre üzerinden silebilirsiniz.
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActionModal({ open: true, type: "ödeme", belgeTipi: "Ödeme" })}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition"
                        >
                          İade / Ödeme Yap
                        </button>
                      </div>
                    )}
                    {activeAccount.blokeDurumu && (
                      <div className="bg-rose-50/80 border border-rose-200 rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-rose-900">
                          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                          <span><strong className="font-extrabold">Açık Hesap Blokeli:</strong> Bu cari hesap yeni açık hesap siparişlerine kapalıdır.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickToggleCommercialFlag("blokeDurumu")}
                          disabled={quickUpdatingField === "blokeDurumu"}
                          className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition"
                        >
                          Blokajı Kaldır
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}

              {/* 3. DETAIL SEKMELERİ VE İÇERİK KONTEYNERİ */}
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
                <div className="px-4 pt-3 border-b border-slate-200/80 bg-slate-50/50 flex flex-wrap gap-1">
                  {[
                    { id: "general", label: "Genel Bilgiler" },
                    { id: "commercial", label: "Ticari & Risk" },
                    { id: "ledger", label: "Hareketler" },
                    { id: "orders", label: "Siparişler" },
                    { id: "files", label: "Dosyalar" },
                    { id: "audit", label: "Günlük (Audit)" }
                  ].map(t => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id as any)}
                      className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer -mb-px ${
                        activeTab === t.id
                          ? 'border-orange-500 text-orange-600 bg-white rounded-t-lg'
                          : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-white/60 rounded-t-lg'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-5 min-h-[380px]">
                
                {/* 1. TAB: GENERAL INFO */}
                {activeTab === "general" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Ticari Ünvan</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Cari Kodu</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.cariKod || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">VKN / TCKN</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.taxNo || activeAccount.tckn || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Vergi Dairesi</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.taxOffice || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">E-Posta Adresi</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.email || "-"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Telefon Numarası</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.phone || "-"}</span>
                      </div>
                      {activeAccount.yetkiliKisi && (
                        <div>
                          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Yetkili Kişi</span>
                          <span className="text-sm font-extrabold text-slate-800">{activeAccount.yetkiliKisi}</span>
                        </div>
                      )}
                      {activeAccount.mersisNo && (
                        <div>
                          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">MERSİS No</span>
                          <span className="text-sm font-extrabold text-slate-800">{activeAccount.mersisNo}</span>
                        </div>
                      )}
                      {activeAccount.webSitesi && (
                        <div>
                          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Web Sitesi</span>
                          <a 
                            href={activeAccount.webSitesi.startsWith('http') ? activeAccount.webSitesi : `https://${activeAccount.webSitesi}`} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-sm font-extrabold text-blue-600 hover:underline"
                          >
                            {activeAccount.webSitesi}
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-extrabold text-sm text-slate-800">Adres Kayıtları</h4>
                        <button 
                          onClick={() => setShowAddressForm(!showAddressForm)}
                          className="text-xs text-orange-500 hover:text-orange-600 font-bold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Yeni Ekle
                        </button>
                      </div>

                      {showAddressForm && (
                        <form onSubmit={handleAddAddress} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 mb-4 text-xs">
                          <div className="grid grid-cols-2 gap-3">
                            <input 
                              type="text" placeholder="Adres Başlığı (örn: Depo 1)" required
                              value={addressForm.title} onChange={e => setAddressForm({...addressForm, title: e.target.value})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none"
                            />
                            <select 
                              value={addressForm.type} onChange={e => setAddressForm({...addressForm, type: e.target.value as any})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none"
                            >
                              <option value="shipping">Teslimat Adresi</option>
                              <option value="billing">Fatura Adresi</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <input 
                              type="text" placeholder="Alıcı Adı" required
                              value={addressForm.firstName} onChange={e => setAddressForm({...addressForm, firstName: e.target.value})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none"
                            />
                            <input 
                              type="text" placeholder="Alıcı Soyadı" required
                              value={addressForm.lastName} onChange={e => setAddressForm({...addressForm, lastName: e.target.value})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <Input 
                              type="phone" placeholder="Telefon" required
                              value={addressForm.phone} onChange={e => setAddressForm({...addressForm, phone: e.target.value})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none"
                            />
                            <select 
                              required
                              value={addressForm.city} 
                              onChange={e => setAddressForm({...addressForm, city: e.target.value, district: ""})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none appearance-none"
                            >
                              <option value="" disabled>İl Seçin</option>
                              {cities.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <select 
                              required
                              disabled={!addressForm.city}
                              value={addressForm.district} 
                              onChange={e => setAddressForm({...addressForm, district: e.target.value})}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none appearance-none disabled:opacity-50"
                            >
                              <option value="" disabled>İlçe Seçin</option>
                              {addressForm.city && (turkeyLocations[addressForm.city] || []).map(d => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>
                          <textarea 
                            placeholder="Tam Adres Bilgisi..." required rows={2}
                            value={addressForm.fullAddress} onChange={e => setAddressForm({...addressForm, fullAddress: e.target.value})}
                            className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg outline-none resize-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setShowAddressForm(false)} className="px-3 py-1.5 bg-slate-200 rounded-lg font-bold">İptal</button>
                            <button type="submit" className="px-3 py-1.5 bg-orange-500 text-white rounded-lg font-bold">Adresi Kaydet</button>
                          </div>
                        </form>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {activeAccount.adresler && activeAccount.adresler.length > 0 ? (
                          activeAccount.adresler.map(addr => (
                            <div key={addr.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl relative text-xs">
                              <button 
                                onClick={() => handleDeleteAddress(addr.id)}
                                className="absolute top-2 right-2 text-slate-400 hover:text-red-500 transition"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              <div className="font-extrabold text-slate-800 flex items-center gap-1">
                                {addr.title}
                                <span className={`text-[11px] px-1 rounded uppercase font-bold ${addr.type === "billing" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
                                  {addr.type === "billing" ? "Fatura" : "Sevk"}
                                </span>
                              </div>
                              {(addr.firstName || addr.lastName || addr.phone) && (
                                <p className="font-bold text-slate-600 mt-1">
                                  {[ [addr.firstName, addr.lastName].filter(Boolean).join(" "), addr.phone ].filter(Boolean).join(" — ")}
                                </p>
                              )}
                              <p className="text-slate-500 mt-0.5">{addr.fullAddress || (addr as any).address || "-"}</p>
                              {(addr.district || addr.city) && (
                                <p className="text-slate-500 mt-1 font-bold">{[addr.district, addr.city].filter(Boolean).join(" / ")}</p>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-400 text-xs italic py-2 col-span-2">Kayıtlı adres bulunmuyor.</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. TAB: COMMERCIAL & RISK SETTINGS */}
                {activeTab === "commercial" && (
                  <div className="space-y-6 text-xs">
                    {/* Risk Limiti İlerleme Çubuğu + B2B Portal Özeti */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-800">Risk Limiti Kullanımı</span>
                          <span className="font-black text-slate-900 tabular-nums">
                            {activeAccount.riskLimit ? `%${getRiskLimitUsagePercentage()}` : "Limitsiz"}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              getRiskLimitUsagePercentage() >= 80
                                ? "bg-red-500"
                                : getRiskLimitUsagePercentage() >= 40
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                            }`}
                            style={{ width: `${activeAccount.riskLimit ? getRiskLimitUsagePercentage() : 0}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 font-semibold">
                          <span>Kullanılan: {formatCurrency(Math.max(0, Number(activeAccount.balance || 0)), activeAccount.currency)}</span>
                          <span>Limit: {activeAccount.riskLimit ? formatCurrency(activeAccount.riskLimit, activeAccount.currency) : "Limitsiz"}</span>
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span className="font-extrabold text-slate-800 block">B2B Portal &amp; Sadakat Puanı</span>
                          <p className="text-[11px] text-slate-500 truncate">
                            Portal Girişi: <strong className="text-slate-700">{(activeAccount.entegrasyonHaritalama as any)?.b2bEmail || activeAccount.email || "Tanımlı değil"}</strong>
                          </p>
                          <p className="text-[11px] text-orange-700 font-bold">
                            Sadakat Puanı: {Number((activeAccount as any).loyaltyPoints || 0).toLocaleString("tr-TR")} Puan
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            openEditModal();
                            setModalActiveTab("b2b");
                          }}
                          className="px-3 py-1.5 bg-white hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 hover:border-orange-200 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition"
                        >
                          B2B Yetki Düzenle
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Kredi Limiti</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.creditLimit ? formatCurrency(activeAccount.creditLimit, activeAccount.currency) : "Limitsiz"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Risk Limiti</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.riskLimit ? formatCurrency(activeAccount.riskLimit, activeAccount.currency) : "Limitsiz"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Varsayılan İskonto Oranı</span>
                        <span className="text-sm font-extrabold text-slate-800">%{activeAccount.discountRate || 0}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Vade Opsiyonu (Gün)</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.vadeGun || 0} Gün</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Bayi Grubu / Sınıfı</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.dealerGroup}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Fiyat Grubu</span>
                        <span className="text-sm font-extrabold text-slate-800">{activeAccount.priceGroup}</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-5 space-y-4">
                      <h4 className="font-extrabold text-sm text-slate-800">Özel B2B & Risk Kuralları (Hızlı Yönetim)</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-800">e-Fatura Mükellefi</p>
                            <p className="text-xs text-slate-500">Fatura işlemleri entegratör üzerinden dijital yürütülür.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickToggleCommercialFlag("eFaturaDurumu")}
                            disabled={quickUpdatingField === "eFaturaDurumu"}
                            className={`px-3 py-1.5 rounded-full font-bold uppercase text-[11px] shrink-0 transition cursor-pointer disabled:opacity-50 ${activeAccount.eFaturaDurumu ? 'bg-orange-100 text-orange-700 hover:bg-orange-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                            title="Tek tıkla değiştir"
                          >
                            {quickUpdatingField === "eFaturaDurumu" ? "..." : activeAccount.eFaturaDurumu ? "AKTİF" : "PASİF"}
                          </button>
                        </div>

                        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-800">Açık Hesap Otomatik Blokaj</p>
                            <p className="text-xs text-slate-500">Vadesi geçen borcu varsa açık hesap siparişi engellenir.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickToggleCommercialFlag("blokeDurumu")}
                            disabled={quickUpdatingField === "blokeDurumu"}
                            className={`px-3 py-1.5 rounded-full font-bold uppercase text-[11px] shrink-0 transition cursor-pointer disabled:opacity-50 ${activeAccount.blokeDurumu ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                            title="Tek tıkla blokajı aç / kapat"
                          >
                            {quickUpdatingField === "blokeDurumu" ? "..." : activeAccount.blokeDurumu ? "BLOKELİ" : "SERBEST"}
                          </button>
                        </div>
                      </div>

                      {activeAccount.priceFormula && (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">Cari Fiyat Hesaplama Formülü</span>
                          <code className="text-xs text-orange-600 font-mono font-bold">{activeAccount.priceFormula}</code>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 3. TAB: LEDGER TRANSACTIONS */}
                {activeTab === "ledger" && (
                  <div className="space-y-4">
                    {/* Ekstre Filtre & İşlem Çubuğu (2 Dengeli Satır) */}
                    <div className="bg-slate-50/90 p-3.5 rounded-2xl border border-slate-200/90 space-y-2.5 shadow-xs">
                      {/* Satır 1: Tür Filtresi (Sol) + Yazdır & Excel Aksiyonları (Sağ) */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider shrink-0">Tür:</span>
                          <div className="inline-flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-2xs gap-0.5">
                            {(["ALL","TX","ORDER","INVOICE"] as const).map(t => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => {
                                  setEkstreType(t);
                                  if (activeAccount) fetchEkstre(activeAccount.id, t, ekstreFrom, ekstreTo);
                                }}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                                  ekstreType === t
                                    ? "bg-orange-500 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                }`}
                              >
                                {t === "ALL" ? "Tümü" : t === "TX" ? "İşlemler" : t === "ORDER" ? "Siparişler" : "Faturalar"}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {selectedEkstreIds.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEkstrePrint(true)}
                                className="h-8 px-3 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                                title="Yalnızca seçili hareketleri yazdır"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Seçilenleri Yazdır ({selectedEkstreIds.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedEkstreIds([])}
                                className="h-8 px-2.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                                title="Seçimi temizle"
                              >
                                Temizle
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleEkstrePrint(false)}
                            className="h-8 px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                            title="Tüm Cari Hesap Ekstresini Yazdır"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cari Ekstre Yazdır
                          </button>
                          <button
                            type="button"
                            onClick={handleEkstreExcel}
                            className="h-8 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                            title="Excel / CSV İndir"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600" />
                            Excel
                          </button>
                        </div>
                      </div>

                      {/* Satır 2: Tarih Aralığı + Getir / Sıfırla + Hızlı Arama (Sol) + Para Birimi (Sağ) */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200/70">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider shrink-0 mr-0.5">Tarih:</span>
                          <input
                            type="date"
                            value={ekstreFrom}
                            onChange={e => setEkstreFrom(e.target.value)}
                            className="h-8 text-xs px-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-orange-400 font-medium text-slate-700"
                            title="Başlangıç Tarihi"
                          />
                          <span className="text-slate-400 text-xs font-bold">—</span>
                          <input
                            type="date"
                            value={ekstreTo}
                            onChange={e => setEkstreTo(e.target.value)}
                            className="h-8 text-xs px-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-orange-400 font-medium text-slate-700"
                            title="Bitiş Tarihi"
                          />
                          <button
                            type="button"
                            onClick={() => activeAccount && fetchEkstre(activeAccount.id, ekstreType, ekstreFrom, ekstreTo)}
                            className="h-8 px-3.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
                          >
                            Getir
                          </button>
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={ekstreSearch}
                              onChange={e => setEkstreSearch(e.target.value)}
                              placeholder="Sipariş / Belge / #TSH ara..."
                              className="h-8 text-xs pl-7 pr-6 bg-white border border-slate-200 rounded-xl outline-none focus:border-orange-400 font-medium text-slate-700 w-44 sm:w-52"
                            />
                            {ekstreSearch && (
                              <button
                                type="button"
                                onClick={() => setEkstreSearch("")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          {(ekstreType !== "ALL" || ekstreFrom || ekstreTo || ekstreSearch) && (
                            <button
                              type="button"
                              onClick={() => {
                                setEkstreType("ALL");
                                setEkstreFrom("");
                                setEkstreTo("");
                                setEkstreSearch("");
                                if (activeAccount) fetchEkstre(activeAccount.id, "ALL", "", "");
                              }}
                              className="h-8 px-3 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
                              title="Tüm filtreleri sıfırla"
                            >
                              <X className="w-3.5 h-3.5" />
                              Sıfırla
                            </button>
                          )}
                        </div>

                        {/* Döviz görünümü */}
                        <div className="inline-flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-2xs gap-0.5">
                          {(["TRY", "USD", "EUR"] as const).map(curr => (
                            <button
                              key={curr}
                              type="button"
                              onClick={() => setActiveCurrencyView(curr)}
                              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                                activeCurrencyView === curr
                                  ? "bg-orange-500 text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              {curr}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Filtre Aktifse Seçili Filtre Özeti (Genel bakiye üst kartlarda sabit kalır) */}
                    {ekstreData?.summary && (ekstreType !== "ALL" || ekstreFrom || ekstreTo) && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-2.5">
                        <div className="bg-white border border-red-100 rounded-xl p-2.5 text-center">
                          <div className="text-[10px] font-bold text-red-500 uppercase">Filtre Borç Toplamı</div>
                          <div className="text-sm font-black text-red-600">{formatCurrency(ekstreData.summary.totalDebit, "TRY")}</div>
                        </div>
                        <div className="bg-white border border-emerald-100 rounded-xl p-2.5 text-center">
                          <div className="text-[10px] font-bold text-emerald-600 uppercase">Filtre Alacak Toplamı</div>
                          <div className="text-sm font-black text-emerald-600">{formatCurrency(ekstreData.summary.totalCredit, "TRY")}</div>
                        </div>
                        <div className="bg-white border border-orange-100 rounded-xl p-2.5 text-center">
                          <div className="text-[10px] font-bold text-orange-600 uppercase">Filtre Farkı</div>
                          <div className="text-sm font-black text-orange-600">{formatCurrency(ekstreData.summary.totalDebit - ekstreData.summary.totalCredit, "TRY")}</div>
                        </div>
                      </div>
                    )}

                    {/* Ekstre Tablosu */}
                    <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                      {ekstreLoading ? (
                        <div className="flex items-center justify-center py-12 text-slate-400">
                          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Yükleniyor...
                        </div>
                      ) : (
                        <table className="w-full text-xs text-left min-w-[680px]">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                            <tr>
                              <th className="px-3 py-3 w-9 text-center">
                                <input
                                  type="checkbox"
                                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                                  title="Tümünü Seç / Kaldır"
                                  checked={
                                    Array.isArray(ekstreData?.rows) &&
                                    ekstreData.rows.length > 0 &&
                                    ekstreData.rows.every((r: any) => selectedEkstreIds.includes(r.id))
                                  }
                                  onChange={(e) => {
                                    if (e.target.checked && Array.isArray(ekstreData?.rows)) {
                                      setSelectedEkstreIds(ekstreData.rows.map((r: any) => r.id));
                                    } else {
                                      setSelectedEkstreIds([]);
                                    }
                                  }}
                                />
                              </th>
                              <th className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("date")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase"
                                >
                                  <span>Tarih / Saat</span>
                                  <span className={ekstreSortField === "date" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "date" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("type")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase"
                                >
                                  <span>Tür / Belge</span>
                                  <span className={ekstreSortField === "type" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "type" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("description")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase"
                                >
                                  <span>Açıklama</span>
                                  <span className={ekstreSortField === "description" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "description" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("debit")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase ml-auto"
                                >
                                  <span>Borç</span>
                                  <span className={ekstreSortField === "debit" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "debit" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("credit")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase ml-auto"
                                >
                                  <span>Alacak</span>
                                  <span className={ekstreSortField === "credit" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "credit" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => toggleEkstreSort("runningBalance")}
                                  className="inline-flex items-center gap-1 hover:text-orange-600 transition cursor-pointer uppercase ml-auto"
                                >
                                  <span>Bakiye</span>
                                  <span className={ekstreSortField === "runningBalance" ? "text-orange-500" : "text-slate-300"}>
                                    {ekstreSortField === "runningBalance" ? (ekstreSortDir === "desc" ? "▼" : "▲") : "⇅"}
                                  </span>
                                </button>
                              </th>
                              <th className="px-3 py-3 text-center">İşlem</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {/* Açılış bakiyesi: eskiden yeniye (asc) sıralamada ÜSTTE, en yeniden eskiye (desc) sıralamada ALTTA göster */}
                            {ekstreType === "ALL" && !ekstreFrom && !ekstreTo && !ekstreSearch && ekstreSortField === "date" && ekstreSortDir === "asc" && (
                              <tr className="bg-slate-50/60">
                                <td className="px-3 py-2.5 text-center text-slate-300">—</td>
                                <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                                  <div className="font-medium">{new Date(activeAccount.createdAt).toLocaleDateString("tr-TR")}</div>
                                  <div className="text-[10px] text-slate-400">{new Date(activeAccount.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</div>
                                </td>
                                <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-600">Açılış</span></td>
                                <td className="px-4 py-2.5 font-bold text-slate-600">Hesap Açılış Bakiyesi</td>
                                <td className="px-4 py-2.5 text-right">—</td>
                                <td className="px-4 py-2.5 text-right">—</td>
                                <td className="px-4 py-2.5 text-right font-black text-slate-800">{formatCurrency(convertLedgerAmount(activeAccount.openingBalance, activeAccount.currency), activeCurrencyView)}</td>
                                <td className="px-3 py-2.5 text-center text-slate-300">—</td>
                              </tr>
                            )}

                            {getSortedEkstreRows(ekstreData?.rows || []).filter((row: any) => {
                              const q = ekstreSearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                String(row.description || "").toLowerCase().includes(q) ||
                                String(row.type || "").toLowerCase().includes(q) ||
                                String(row.paymentMethod || "").toLowerCase().includes(q)
                              );
                            }).map((row: any) => {
                              const typeColors: Record<string, string> = {
                                SATIS: "bg-blue-100 text-blue-700",
                                TAHSILAT: "bg-emerald-100 text-emerald-700",
                                ODEME: "bg-purple-100 text-purple-700",
                                ALIS: "bg-amber-100 text-amber-700",
                                IPTAL: "bg-red-100 text-red-600",
                                IADE: "bg-orange-100 text-orange-700",
                                ALACAK_DEVIR: "bg-teal-100 text-teal-700",
                                BORC_DEVIR: "bg-rose-100 text-rose-700",
                                IS_ALMA: "bg-indigo-100 text-indigo-700",
                              };
                              const srcColors: Record<string, string> = {
                                TX: "bg-slate-100 text-slate-600",
                                ORDER: "bg-blue-50 text-blue-600",
                                INVOICE: "bg-orange-50 text-orange-600",
                              };
                              const isSelected = selectedEkstreIds.includes(row.id);
                              const isEditableTx = row.source === "TX";
                              const rowDateObj = new Date(row.date);
                              return (
                                <tr key={row.id} className={`transition ${isSelected ? "bg-orange-50/60" : "hover:bg-slate-50/40"}`}>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                                      checked={isSelected}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setSelectedEkstreIds(prev => [...prev, row.id]);
                                        } else {
                                          setSelectedEkstreIds(prev => prev.filter(x => x !== row.id));
                                        }
                                      }}
                                    />
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                                    <div className="font-semibold">{rowDateObj.toLocaleDateString("tr-TR")}</div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      {rowDateObj.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="flex flex-col gap-0.5">
                                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold w-fit whitespace-nowrap ${typeColors[row.type] || "bg-slate-100 text-slate-700"}`}>
                                        {formatEkstreTypeLabel(row.type)}
                                      </span>
                                      <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold w-fit whitespace-nowrap ${srcColors[row.source] || "bg-slate-100 text-slate-500"}`}>
                                        {formatEkstreSourceLabel(row.source, row.paymentMethod)}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-700 min-w-[220px] max-w-md whitespace-normal leading-snug font-medium">
                                    {formatEkstreDescription(row.description, row.type)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-bold text-red-600 whitespace-nowrap">{row.debit > 0 ? formatCurrency(convertLedgerAmount(row.debit, activeAccount.currency), activeCurrencyView) : "—"}</td>
                                  <td className="px-4 py-2.5 text-right font-bold text-emerald-600 whitespace-nowrap">{row.credit > 0 ? formatCurrency(convertLedgerAmount(row.credit, activeAccount.currency), activeCurrencyView) : "—"}</td>
                                  <td className={`px-4 py-2.5 text-right font-black whitespace-nowrap ${ row.runningBalance >= 0 ? "text-slate-800" : "text-emerald-600"}`}>
                                    {formatCurrency(convertLedgerAmount(row.runningBalance, activeAccount.currency), activeCurrencyView)}
                                  </td>
                                  <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                    {isEditableTx ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => openEditTxModal(row)}
                                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 border border-transparent hover:border-amber-200 transition"
                                          title="Hareketi Düzenle"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteTx(row)}
                                          disabled={txDeletingId === row.id}
                                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition disabled:opacity-40"
                                          title="Hareketi Sil"
                                        >
                                          {txDeletingId === row.id ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            <Trash2 className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      </div>
                                    ) : (
                                      <span
                                        className="text-[10px] font-semibold text-slate-400"
                                        title="Sipariş ve fatura kayıtları ilgili modülden düzenlenir"
                                      >
                                        Belge
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}

                            {ekstreType === "ALL" && !ekstreFrom && !ekstreTo && !ekstreSearch && !(ekstreSortField === "date" && ekstreSortDir === "asc") && (
                              <tr className="bg-slate-50/60">
                                <td className="px-3 py-2.5 text-center text-slate-300">—</td>
                                <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                                  <div className="font-medium">{new Date(activeAccount.createdAt).toLocaleDateString("tr-TR")}</div>
                                  <div className="text-[10px] text-slate-400">{new Date(activeAccount.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</div>
                                </td>
                                <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-600">Açılış</span></td>
                                <td className="px-4 py-2.5 font-bold text-slate-600">Hesap Açılış Bakiyesi</td>
                                <td className="px-4 py-2.5 text-right">—</td>
                                <td className="px-4 py-2.5 text-right">—</td>
                                <td className="px-4 py-2.5 text-right font-black text-slate-800">{formatCurrency(convertLedgerAmount(activeAccount.openingBalance, activeAccount.currency), activeCurrencyView)}</td>
                                <td className="px-3 py-2.5 text-center text-slate-300">—</td>
                              </tr>
                            )}

                            {(!ekstreData?.rows || ekstreData.rows.length === 0) && (
                              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                                <div className="flex flex-col items-center gap-2">
                                  <FileText className="w-8 h-8 text-slate-300" />
                                  <span>Hareket kaydı bulunamadı.</span>
                                  <button onClick={() => activeAccount && fetchEkstre(activeAccount.id)}
                                    className="text-orange-500 hover:underline text-xs font-bold">Yenile</button>
                                </div>
                              </td></tr>
                            )}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {/* Hareket Kaydı Düzenleme Modalı */}
                    {editingTx && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
                        <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70">
                            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                              <Edit2 className="w-4 h-4 text-[#b45309]" />
                              Hareket Kaydını Düzenle
                            </h3>
                            <button
                              type="button"
                              onClick={() => setEditingTx(null)}
                              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="p-5 space-y-3.5 text-xs">
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">İşlem Türü</label>
                              <select
                                value={editingTx.type}
                                onChange={(e) => setEditingTx({ ...editingTx, type: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-amber-500 font-semibold text-slate-800"
                              >
                                <option value="TAHSILAT">TAHSILAT (Alacak / Tahsilat)</option>
                                <option value="ODEME">ODEME (Borç / Ödeme)</option>
                                <option value="SATIS">SATIS (Borç / Satış)</option>
                                <option value="ALIS">ALIS (Alacak / Alış)</option>
                                <option value="BORC_DEVIR">BORC_DEVIR (Borç Devri)</option>
                                <option value="ALACAK_DEVIR">ALACAK_DEVIR (Alacak Devri)</option>
                                <option value="IADE">IADE (Alacak / İade)</option>
                                <option value="IPTAL">IPTAL (Alacak / İptal)</option>
                                <option value="Satış Faturası">Satış Faturası (Borç)</option>
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block font-bold text-slate-600 mb-1">Tutar (₺)</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  value={editingTx.amount}
                                  onChange={(e) => setEditingTx({ ...editingTx, amount: e.target.value })}
                                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-amber-500 font-bold text-slate-900"
                                />
                              </div>
                              <div>
                                <label className="block font-bold text-slate-600 mb-1">Tarih</label>
                                <input
                                  type="date"
                                  value={editingTx.date}
                                  onChange={(e) => setEditingTx({ ...editingTx, date: e.target.value })}
                                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-amber-500 font-semibold text-slate-800"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">Açıklama</label>
                              <input
                                type="text"
                                value={editingTx.description}
                                onChange={(e) => setEditingTx({ ...editingTx, description: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-amber-500 text-slate-800"
                                placeholder="İşlem açıklaması"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/50">
                            <button
                              type="button"
                              onClick={() => setEditingTx(null)}
                              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold"
                            >
                              Vazgeç
                            </button>
                            <button
                              type="button"
                              onClick={handleUpdateTx}
                              disabled={txSaving}
                              className="px-4 py-2 rounded-xl bg-[#b45309] hover:bg-amber-800 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                            >
                              {txSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              Değişiklikleri Kaydet
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Sayfalama bilgisi */}
                    {ekstreData?.pagination && (
                      <div className="text-xs text-slate-400 text-right">
                        Toplam {ekstreData.pagination.total} hareket · {ekstreData.pagination.totalPages} sayfa
                      </div>
                    )}
                  </div>
                )}

                {/* 4. TAB: ORDERS HISTORY */}
                {activeTab === "orders" && (() => {
                  const allOrd = Array.isArray(activeAccount.orders) ? activeAccount.orders : [];
                  const isOrdCancel = (st?: string) => /iptal|iade/i.test(String(st || ""));
                  const isOrdPending = (st?: string) => /bekliyor|bekleniyor|yeni/i.test(String(st || ""));
                  const filteredOrds = allOrd.filter((o) => {
                    if (ordersStatusFilter === "CANCELLED") return isOrdCancel(o.status);
                    if (ordersStatusFilter === "PENDING") return isOrdPending(o.status) && !isOrdCancel(o.status);
                    if (ordersStatusFilter === "ACTIVE") return !isOrdCancel(o.status);
                    return true;
                  });
                  return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/80">
                      <div className="inline-flex items-center p-0.5 bg-white rounded-lg border border-slate-200 gap-0.5">
                        {[
                          { id: "ALL", label: `Tümü (${allOrd.length})` },
                          { id: "ACTIVE", label: `Aktif (${allOrd.filter(o => !isOrdCancel(o.status)).length})` },
                          { id: "PENDING", label: `Bekleyen (${allOrd.filter(o => isOrdPending(o.status) && !isOrdCancel(o.status)).length})` },
                          { id: "CANCELLED", label: `İptal / İade (${allOrd.filter(o => isOrdCancel(o.status)).length})` },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setOrdersStatusFilter(tab.id as any)}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition cursor-pointer ${
                              ordersStatusFilter === tab.id
                                ? "bg-orange-500 text-white shadow-2xs"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <a
                        href={`/admin/orders?search=${encodeURIComponent(activeAccount.email || activeAccount.name || "")}`}
                        className="text-[11px] font-bold text-orange-600 hover:underline px-2"
                      >
                        Tüm Siparişleri Sipariş Yönetiminde Aç →
                      </a>
                    </div>
                    <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                      <table className="w-full text-xs text-left min-w-[580px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="px-4 py-3">Sipariş Kodu</th>
                            <th className="px-4 py-3">Tarih</th>
                            <th className="px-4 py-3">Açıklama / Ürünler</th>
                            <th className="px-4 py-3">Yöntem</th>
                            <th className="px-4 py-3 text-right">Tutar</th>
                            <th className="px-4 py-3 text-center">Durum</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredOrds.length > 0 ? (
                            filteredOrds.map(order => (
                              <tr
                                key={order.id}
                                onClick={() => setSelectedOrderDetail(order)}
                                className="hover:bg-orange-50/40 transition-colors cursor-pointer group"
                                title="Sipariş detayını görüntülemek için tıklayın"
                              >
                                <td className="px-4 py-3 font-bold text-slate-800 group-hover:text-orange-600 whitespace-nowrap">#{String((order as any).orderNumber || order.id).toUpperCase()}</td>
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(order.date).toLocaleDateString("tr-TR")}</td>
                                <td className="px-4 py-3 truncate max-w-[220px] font-bold text-slate-700" title={order.summary}>{order.summary}</td>
                                <td className="px-4 py-3 text-slate-600">{order.method || "Kredi Kartı"}</td>
                                <td className="px-4 py-3 text-right font-black text-slate-800 whitespace-nowrap">{formatCurrency(order.total, activeAccount.currency)}</td>
                                <td className="px-4 py-3 text-center">
                                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase whitespace-nowrap ${
                                    order.status === "Yeni" ? "bg-blue-50 text-blue-700" :
                                    order.status === "Ödeme Onaylandı" ? "bg-emerald-50 text-emerald-700" :
                                    order.status === "Ödeme Bekliyor" || order.status === "Ödeme Bekleniyor" ? "bg-amber-50 text-amber-700" :
                                    order.status === "Hazırlanıyor" ? "bg-amber-50 text-amber-700" :
                                    order.status === "Kargolandı" ? "bg-purple-50 text-purple-700" :
                                    order.status === "Tamamlandı" ? "bg-emerald-50 text-emerald-700" :
                                    order.status === "İptal Edildi" || order.status === "İptal" ? "bg-rose-50 text-rose-700" :
                                    "bg-slate-100 text-slate-500"
                                  }`}>
                                    {order.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={6} className="px-4 py-6 text-center text-slate-400">Bu filtrede kayıtlı sipariş bulunamadı.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  );
                })()}


                {/* 6. TAB: FILE ATTACHMENTS */}
                {activeTab === "files" && (
                  <div className="space-y-4">
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 hover:border-orange-500 rounded-3xl p-8 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50/50"
                    >
                      <Upload className="w-8 h-8 text-slate-400 mb-2" />
                      <p className="text-xs font-semibold text-slate-800">Sözleşme veya Evrak Eklemek İçin Tıklayın</p>
                      <p className="text-xs text-slate-500 mt-1">PDF, PNG, JPG veya XLSX (Maks: 5MB)</p>
                      <input 
                        type="file" ref={fileInputRef} onChange={handleFileUpload}
                        className="hidden"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeAccount.dosyalar && activeAccount.dosyalar.length > 0 ? (
                        activeAccount.dosyalar.map((file, i) => (
                          <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center shrink-0">
                                <Paperclip className="w-4 h-4 text-orange-500" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-extrabold text-slate-800 truncate" title={file.name}>{file.name}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5">{formatDocDate(file.date)}</p>
                              </div>
                            </div>
                            <a 
                              href={file.url} download 
                              className="p-1.5 hover:bg-slate-200 text-slate-600 rounded-lg transition"
                              title="İndir"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                        ))
                      ) : (
                        <p className="text-slate-400 text-xs italic py-2 col-span-2 text-center">Kayıtlı cari evrak bulunmamaktadır.</p>
                      )}
                    </div>
                  </div>
                )}

                {/* 7. TAB: AUDIT TRAIL LOGS */}
                {activeTab === "audit" && (
                  <div className="space-y-4">
                    <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                      <table className="w-full text-xs text-left min-w-[560px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="px-4 py-3">Tarih</th>
                            <th className="px-4 py-3">İşlem / Alan</th>
                            <th className="px-4 py-3">Eski Değer</th>
                            <th className="px-4 py-3">Yeni Değer</th>
                            <th className="px-4 py-3">Gerçekleştiren</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeAccount.auditLogs && activeAccount.auditLogs.length > 0 ? (
                            activeAccount.auditLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50/20">
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(log.date).toLocaleString("tr-TR")}</td>
                                <td className="px-4 py-3 font-extrabold text-slate-800">{log.field}</td>
                                <td className="px-4 py-3 text-slate-600 max-w-[120px] truncate" title={log.oldValue}>{log.oldValue}</td>
                                <td className="px-4 py-3 font-bold text-orange-600 max-w-[120px] truncate" title={log.newValue}>{log.newValue}</td>
                                <td className="px-4 py-3 text-slate-600 font-bold">{log.updatedBy}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={5} className="px-4 py-6 text-center text-slate-400">Herhangi bir değişiklik geçmişi bulunmuyor.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 shadow-sm">
              <Building className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="font-extrabold text-slate-800 text-sm">Cari Kart Detayı Görüntüleme</p>
              <p className="text-xs text-slate-500 mt-1">Lütfen sol taraftaki listeden detayını incelemek istediğiniz cari kartı seçin.</p>
            </div>
          )}
        </div>

      </div>

      {/* ═ DOĞRULAMA POPUPS & MODALS ═ */}

      {/* ADD / EDIT CARI MODAL */}
      <Modal 
        isOpen={isCariModalOpen} 
        onClose={() => setIsCariModalOpen(false)} 
        size="xl"
        title={
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full pr-8">
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  Cari Formu
                </h2>
                {formData.name && (
                  <p className="text-slate-500 text-xs mt-0.5 font-semibold">{formData.name}</p>
                )}
              </div>
              <span className="text-xs bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-lg font-bold">
                Kayıt Tarihi: {activeAccount && formData.name ? new Date(activeAccount.createdAt).toLocaleDateString("tr-TR") : new Date().toLocaleDateString("tr-TR")}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-2 font-bold text-slate-805 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-orange-500 focus:ring-0"
                />
                <span>Aktif</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const newVal = !formData.tanimlar?.finansalBilgiler?.ekstreGonder;
                  setFormData(prev => ({
                    ...prev,
                    tanimlar: {
                      ...prev.tanimlar,
                      finansalBilgiler: {
                        ...prev.tanimlar.finansalBilgiler,
                        ekstreGonder: newVal
                      }
                    }
                  }));
                  toast.success(newVal ? "Online Ekstre gönderimi aktif edildi." : "Online Ekstre gönderimi pasifleştirildi.");
                }}
                className={`px-3 py-1 rounded-lg border font-bold text-xs tracking-wider uppercase transition shadow-sm ${formData.tanimlar?.finansalBilgiler?.ekstreGonder ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/50'}`}
              >
                Online Ekstre
              </button>
              {(() => {
                const digits = (formData.phone || "").replace(/[^0-9]/g, "");
                const waDigits = digits.length >= 10 ? (digits.startsWith("90") ? digits : `90${digits.replace(/^0/, "")}`) : "";
                return (
                  <a 
                    href={waDigits ? `https://wa.me/${waDigits}` : "#"} 
                    onClick={(e) => {
                      if (!waDigits) {
                        e.preventDefault();
                        toast.error("WhatsApp için lütfen en az 10 haneli geçerli bir telefon numarası giriniz.");
                      }
                    }}
                    target={waDigits ? "_blank" : undefined} 
                    rel={waDigits ? "noreferrer" : undefined} 
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${waDigits ? 'hover:scale-110 hover:shadow-lg' : 'opacity-40 cursor-not-allowed'}`}
                    title="WhatsApp ile İletişim Kur"
                  >
                  {/* Official WhatsApp Logo */}
                  <svg viewBox="0 0 48 48" className="w-8 h-8" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <radialGradient id="wa_grad_cari" cx="50%" cy="96%" r="96%" fx="50%" fy="96%">
                        <stop offset="0%" stopColor="#57D163"/>
                        <stop offset="100%" stopColor="#23B33A"/>
                      </radialGradient>
                    </defs>
                    <circle cx="24" cy="24" r="23" fill="url(#wa_grad_cari)" />
                    <path fill="#ffffff" d="M24 11C16.82 11 11 16.82 11 24c0 2.55.73 4.93 2 6.95L11 37l6.24-1.96A13 13 0 0 0 24 37c7.18 0 13-5.82 13-13S31.18 11 24 11zm0 23.8a10.77 10.77 0 0 1-5.5-1.51l-.4-.23-4.1 1.28 1.3-3.99-.26-.42A10.79 10.79 0 0 1 13.2 24 10.8 10.8 0 0 1 24 13.2 10.8 10.8 0 0 1 34.8 24 10.8 10.8 0 0 1 24 34.8zm5.93-8.06c-.32-.16-1.91-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.22.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.79-2.22-.19-.32-.02-.5.14-.65.15-.15.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.57-.08-.16-.73-1.75-.99-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.29.32-1.12 1.1-1.12 2.67 0 1.57 1.15 3.09 1.31 3.3.16.22 2.26 3.45 5.48 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.52.27-.75.27-1.39.19-1.52-.08-.13-.3-.21-.62-.38z"/>
                  </svg>
                </a>
                );
              })()}
            </div>
          </div>
        }
      >
        <div className="flex border-b border-slate-200 mb-6 overflow-x-auto gap-1">
          {[
            { id: "genel", label: "Genel Bilgiler" },
            { id: "tanimlar", label: "Tanımlar" },
            { id: "bankalar", label: "Bankalar" },
            { id: "ozel", label: "Özel Alanlar" },
            { id: "kvkk", label: "KVKK" },
            { id: "yetkililer", label: "Yetkililer" },
            { id: "sozlesmeler", label: "Sözleşmeler" },
            { id: "b2b", label: "B2B Bilgileri" },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setModalActiveTab(t.id)}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition whitespace-nowrap ${modalActiveTab === t.id ? 'border-b-2 border-orange-500 bg-orange-50/50 text-orange-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveCari} className="space-y-6 text-xs">
          
          {/* TAB 1: Genel Bilgiler */}
          {modalActiveTab === "genel" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Sol Alanlar */}
                <div className="md:col-span-8 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-800 block">Cari Tip</label>
                      <select 
                        value={formData.type} 
                        onChange={e => {
                          if (e.target.value === "NEW_ADD") {
                            setShowNewTipInput(true);
                          } else {
                            setFormData({...formData, type: e.target.value});
                            setShowNewTipInput(false);
                          }
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none bg-white text-slate-900 font-bold"
                      >
                        {cariTipleri.map(tip => (
                          <option key={tip.value} value={tip.value}>{tip.label}</option>
                        ))}
                        {formData.type && !cariTipleri.some(t => t.value === formData.type) && (
                          <option value={formData.type}>{formData.type}</option>
                        )}
                        <option value="NEW_ADD">+ Yeni Ekle...</option>
                      </select>
                      
                      {showNewTipInput && (
                        <div className="flex gap-1.5 mt-2 animate-in slide-in-from-top-1 duration-200">
                          <input
                            type="text"
                            placeholder="Yeni Tip Adı"
                            value={newTipText}
                            onChange={e => setNewTipText(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl bg-white text-slate-900 font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newTipText.trim();
                              if (!trimmed) {
                                toast.error("Lütfen yeni tip adını yazın.");
                                return;
                              }
                              const exists = cariTipleri.some(
                                t => t.value.toLowerCase() === trimmed.toLowerCase() || t.label.toLowerCase() === trimmed.toLowerCase()
                              );
                              if (!exists) {
                                setCariTipleri(prev => [...prev, { value: trimmed, label: trimmed }]);
                                setFormData({ ...formData, type: trimmed });
                                setNewTipText("");
                                setShowNewTipInput(false);
                                toast.success("Yeni cari tip başarıyla eklendi.");
                              } else {
                                toast.error("Bu cari tip zaten listede mevcut.");
                              }
                            }}
                            className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition"
                          >
                            Ekle
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-800 block">Kurum</label>
                      <select 
                        value={formData.cariTipi} 
                        onChange={e => setFormData({...formData, cariTipi: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none bg-white text-slate-900 font-bold"
                      >
                        <option value="CORPORATE">Firma</option>
                        <option value="INDIVIDUAL">Şahıs</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-800 block">Kod</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          placeholder="PEKEFE-2026-0001"
                          disabled={isKodLocked}
                          value={formData.cariKod} 
                          onChange={e => setFormData({...formData, cariKod: e.target.value})}
                          className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-xl outline-none text-slate-900 bg-slate-50 disabled:bg-slate-100/70 disabled:text-slate-550 font-bold"
                        />
                        <button 
                          type="button" 
                          onClick={() => setIsKodLocked(!isKodLocked)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-750 transition"
                        >
                          {isKodLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 text-orange-500" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-800 block">Kategori</label>
                      <select 
                        value={formData.kategori} 
                        onChange={e => setFormData({...formData, kategori: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none bg-white text-slate-900 font-bold"
                      >
                        <option value="">- Seçiniz -</option>
                        <option value="VIP">VIP Bayi</option>
                        <option value="Distributor">Distribütör</option>
                        <option value="Pazaryeri">Pazaryeri Satıcısı</option>
                        <option value="Perakende">Bireysel Müşteri</option>
                        {formData.kategori && !["VIP", "Distributor", "Pazaryeri", "Perakende"].includes(formData.kategori) && (
                          <option value={formData.kategori}>{formData.kategori}</option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Ünvan</label>
                    <input 
                      type="text" 
                      placeholder="Firma Ünvanı veya Şahıs Adı Soyadı Giriniz"
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none text-slate-900 font-bold"
                    />
                  </div>

                  {/* Vergi Dairesi & Vergi No Row */}
                  {formData.cariTipi === "CORPORATE" && (
                    <div className="grid grid-cols-2 gap-3 bg-blue-50/40 p-3.5 rounded-2xl border border-blue-100">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs">Vergi Dairesi</label>
                        <input 
                          type="text" 
                          placeholder="Vergi Dairesi Adı"
                          value={formData.taxOffice} 
                          onChange={e => setFormData({...formData, taxOffice: e.target.value})}
                          className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs flex items-center justify-between">
                          <span>Vergi No (VKN)</span>
                          <span className={`text-xs font-bold ${formData.taxNo.length === 10 ? 'text-emerald-600' : formData.taxNo.length > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                            {formData.taxNo.length}/10
                          </span>
                        </label>
                        <div className="flex gap-1.5">
                          <div className="flex-1 relative">
                            <input 
                              type="text" 
                              placeholder="10 haneli VKN"
                              maxLength={10}
                              value={formData.taxNo} 
                              onChange={e => {
                                const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                                setFormData({...formData, taxNo: val});
                                if (vknError) setVknError("");
                                if (gibResult) setGibResult(null);
                              }}
                              className={`w-full px-3 py-2 border rounded-xl outline-none font-bold text-slate-900 bg-white transition focus:ring-1 ${
                                vknError ? 'border-red-400 focus:ring-red-400/20' :
                                gibResult?.efatura ? 'border-emerald-400 bg-emerald-50/30 focus:ring-emerald-400/20' :
                                'border-slate-300 focus:border-blue-400 focus:ring-blue-400/20'
                              }`}
                            />
                            {gibResult && (
                              <span className="absolute right-2 top-1/2 -translate-y-1/2">
                                {gibResult.efatura ? <BadgeCheck className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-amber-500" />}
                              </span>
                            )}
                          </div>
                          <button 
                            type="button" 
                            onClick={handleTaxVerification}
                            disabled={gibLoading}
                            className="px-3 py-2 rounded-xl bg-orange-500 text-white hover:bg-orange-600 active:scale-95 transition-all flex items-center gap-1.5 font-bold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                            title="GİB'den e-Fatura / e-Arşiv Sorgula"
                          >
                            {gibLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSearch className="w-4 h-4" />}
                            <span>{gibLoading ? "Sorgulanıyor..." : "Sorgula"}</span>
                          </button>
                        </div>
                        {vknError && <p className="text-red-500 text-xs font-bold mt-0.5 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{vknError}</p>}
                        {gibResult && (
                          <div className={`mt-1 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                            gibResult.efatura ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            gibResult.earsiv ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            <CheckCircle className="w-3 h-3 shrink-0" />
                            <span>{gibResult.efatura ? 'e-Fatura Mükellefi' : gibResult.earsiv ? 'e-Arşiv Mükellefi' : 'Normal Mükellef'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Ad & Soyad & T.C. No Row */}
                  {formData.cariTipi === "INDIVIDUAL" && (
                    <div className="bg-purple-50/30 p-3.5 rounded-2xl border border-purple-100 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="font-semibold text-slate-800 block text-xs">Ad</label>
                          <input 
                            type="text" 
                            placeholder="Adı"
                            value={formData.ad} 
                            onChange={e => setFormData({...formData, ad: e.target.value, name: `${e.target.value} ${formData.soyad}`.trim()})}
                            className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 transition"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-semibold text-slate-800 block text-xs">Soyad</label>
                          <input 
                            type="text" 
                            placeholder="Soyadı"
                            value={formData.soyad} 
                            onChange={e => setFormData({...formData, soyad: e.target.value, name: `${formData.ad} ${e.target.value}`.trim()})}
                            className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 transition"
                          />
                        </div>
                      </div>
                      {/* TC No ve Doğrula - aynı satırda, ama TC No kısa tutulmuş */}
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs flex items-center justify-between">
                          <span>T.C. Kimlik No (TCKN)</span>
                          <span className={`text-xs font-bold ${
                            formData.tckn.length === 11 ? 'text-emerald-600' :
                            formData.tckn.length > 0 ? 'text-red-500' : 'text-slate-400'
                          }`}>{formData.tckn.length}/11</span>
                        </label>
                        <div className="flex items-start gap-1.5">
                          <div className="w-40 shrink-0 relative">
                            <input 
                              type="text"
                              inputMode="numeric"
                              placeholder="XXXXXXXXXXX"
                              maxLength={11}
                              value={formData.tckn} 
                              onChange={e => {
                                const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                                setFormData({...formData, tckn: val});
                                if (tcknError) setTcknError("");
                                if (mernisResult) setMernisResult(null);
                              }}
                              className={`w-full px-3 py-2 border rounded-xl outline-none font-mono font-bold text-slate-900 bg-white tracking-widest transition focus:ring-1 text-sm ${
                                tcknError ? 'border-red-400 focus:ring-red-400/20' :
                                mernisResult?.valid ? 'border-emerald-400 bg-emerald-50/30 focus:ring-emerald-400/20' :
                                mernisResult?.valid === false ? 'border-red-400 bg-red-50/30' :
                                'border-slate-300 focus:border-purple-400 focus:ring-purple-400/20'
                              }`}
                            />
                            {mernisResult && (
                              <span className="absolute right-2 top-1/2 -translate-y-1/2">
                                {mernisResult.valid
                                  ? <BadgeCheck className="w-4 h-4 text-emerald-600" />
                                  : <ShieldAlert className="w-4 h-4 text-red-500" />}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col gap-1 flex-1">
                            <button 
                              type="button" 
                              onClick={handleTCKNVerification}
                              disabled={merniLoading}
                              className="px-3 py-2 rounded-xl bg-orange-500 text-white hover:bg-orange-600 active:scale-95 transition-all flex items-center gap-1.5 font-bold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap text-xs"
                            >
                              {merniLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                              <span>{merniLoading ? "Doğrulanıyor..." : "MERNİS Doğrula"}</span>
                            </button>
                            {tcknError && <p className="text-red-500 text-xs font-bold flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{tcknError}</p>}
                            {mernisResult && (
                              <div className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${
                                mernisResult.valid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                              }`}>
                                {mernisResult.valid ? <CheckCircle className="w-3 h-3 shrink-0" /> : <AlertTriangle className="w-3 h-3 shrink-0" />}
                                <span>{mernisResult.valid ? 'Kimlik Doğrulandı' : 'Doğrulanamadı'}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* İletişim Bilgileri (Telefon & E-Posta) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/60 p-3.5 rounded-2xl border border-slate-200">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800 block text-xs flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        <span>Telefon Numarası</span>
                      </label>
                      <input 
                        type="tel" 
                        placeholder="05XX XXX XX XX"
                        value={formData.phone} 
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800 block text-xs flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-500" />
                        <span>E-Posta Adresi</span>
                      </label>
                      <input 
                        type="email" 
                        placeholder="musteri@firma.com"
                        value={formData.email} 
                        onChange={e => setFormData({...formData, email: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition text-xs"
                      />
                    </div>
                  </div>

                  {/* Kurumsal Ek Alanlar (Yetkili Kişi, MERSİS, Web) */}
                  {formData.cariTipi === "CORPORATE" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/60 p-3.5 rounded-2xl border border-slate-200">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          <span>Yetkili Kişi</span>
                        </label>
                        <input 
                          type="text" 
                          placeholder="Ad Soyad"
                          value={formData.yetkiliKisi} 
                          onChange={e => setFormData({...formData, yetkiliKisi: e.target.value})}
                          className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-slate-500" />
                          <span>MERSİS No</span>
                        </label>
                        <input 
                          type="text" 
                          placeholder="16 Haneli No"
                          maxLength={16}
                          value={formData.mersisNo} 
                          onChange={e => setFormData({...formData, mersisNo: e.target.value.replace(/\D/g, "")})}
                          className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-800 block text-xs flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-slate-500" />
                          <span>Web Sitesi</span>
                        </label>
                        <input 
                          type="text" 
                          placeholder="https://..."
                          value={formData.webSitesi} 
                          onChange={e => setFormData({...formData, webSitesi: e.target.value})}
                          className="w-full px-3 py-2 border border-slate-300 bg-white rounded-xl outline-none text-slate-900 font-semibold focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 transition text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Sağ Kolon: Profil ve Hızlı Ayarlar Kartları */}
                <div className="md:col-span-4 space-y-4 self-start">
                  
                  {/* Profil Kartı */}
                  <div className="border border-slate-200/80 rounded-3xl p-5 bg-gradient-to-b from-slate-50/70 via-white to-white shadow-xs flex flex-col items-center text-center">
                    <input 
                      type="file" 
                      ref={avatarInputRef} 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleAvatarChange} 
                    />
                    
                    <div 
                      onClick={() => avatarInputRef.current?.click()}
                      className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-md bg-slate-100 flex items-center justify-center cursor-pointer group transition-all hover:scale-105 hover:shadow-lg ring-2 ring-slate-200/80"
                      title={formData.entegrasyonHaritalama?.avatar ? "Fotoğrafı Değiştir" : "Profil Fotoğrafı Yükle"}
                    >
                      {formData.entegrasyonHaritalama?.avatar ? (
                        <Image 
                          src={formData.entegrasyonHaritalama.avatar} 
                          alt="Cari Profil Resmi" 
                          fill
                          sizes="112px"
                          className="object-cover transition duration-300" 
                        />
                      ) : (
                        /* Yüzü belli olmayan nötr / anonim profil ikonu */
                        <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-300 group-hover:text-slate-400 transition-colors">
                          <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24">
                            <path fillRule="evenodd" clipRule="evenodd" d="M12 2a5 5 0 100 10 5 5 0 000-10zm-7 18a7 7 0 0114 0H5z" />
                          </svg>
                        </div>
                      )}
                      
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                        <span className="text-white text-[11px] font-extrabold bg-black/60 px-2.5 py-1 rounded-full">
                          {formData.entegrasyonHaritalama?.avatar ? "Değiştir" : "Fotoğraf Ekle"}
                        </span>
                      </div>
                    </div>

                    {/* Fotoğraf Butonları */}
                    <div className="flex items-center gap-2 mt-3">
                      <button 
                        type="button" 
                        onClick={() => avatarInputRef.current?.click()}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition flex items-center gap-1"
                      >
                        <Upload className="w-3 h-3 text-slate-500" />
                        {formData.entegrasyonHaritalama?.avatar ? "Görseli Değiştir" : "Fotoğraf Yükle"}
                      </button>
                      {formData.entegrasyonHaritalama?.avatar && (
                        <button 
                          type="button" 
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              entegrasyonHaritalama: { ...prev.entegrasyonHaritalama, avatar: "" }
                            }));
                            toast.info("Profil fotoğrafı kaldırıldı.");
                          }}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition"
                          title="Fotoğrafı Kaldır"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3.5 pt-3.5 border-t border-slate-100 w-full space-y-1">
                      <p className="font-extrabold text-sm text-slate-800 truncate" title={formData.name || "Cari Ünvanı"}>
                        {formData.name || "Cari Kart"}
                      </p>
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          {formData.cariKod || "KODSUZ"}
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          formData.cariTipi === "INDIVIDUAL" 
                            ? "bg-purple-50 text-purple-700 border border-purple-200" 
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}>
                          {formData.cariTipi === "INDIVIDUAL" ? "Şahıs (B2C)" : "Firma (B2B)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Hızlı Parametreler & Durum Kartı */}
                  <div className="border border-slate-200/80 rounded-3xl p-4 bg-white shadow-xs space-y-3">
                    <h5 className="font-extrabold text-slate-700 text-xs uppercase tracking-wider flex items-center justify-between">
                      <span>Cari Durumu</span>
                      <span className={`w-2 h-2 rounded-full ${formData.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </h5>

                    {/* e-Fatura Toggle */}
                    <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
                      <div>
                        <p className="font-bold text-slate-800 text-xs">e-Fatura Mükellefi</p>
                        <p className="text-[11px] text-slate-400">GİB e-Fatura entegrasyonu</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, eFaturaDurumu: !formData.eFaturaDurumu })}
                        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                          formData.eFaturaDurumu ? "bg-orange-500" : "bg-slate-200"
                        }`}
                      >
                        <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          formData.eFaturaDurumu ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                    {/* Hesap Bloke Toggle */}
                    <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
                      <div>
                        <p className="font-bold text-slate-800 text-xs">Hesap Blokesi</p>
                        <p className="text-[11px] text-slate-400">Sipariş & sevkiyat durdurulur</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, blokeDurumu: !formData.blokeDurumu })}
                        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                          formData.blokeDurumu ? "bg-red-500" : "bg-slate-200"
                        }`}
                      >
                        <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          formData.blokeDurumu ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                    {/* Aktiflik Toggle */}
                    <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
                      <div>
                        <p className="font-bold text-slate-800 text-xs">Cari Kart Aktif</p>
                        <p className="text-[11px] text-slate-400">Muhasebede aktif kullanım</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                          formData.isActive ? "bg-emerald-500" : "bg-slate-200"
                        }`}
                      >
                        <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          formData.isActive ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                  </div>
                </div>
              </div>

              {/* Adresler Bölümü */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div className="flex justify-between items-center bg-sky-50 px-4 py-2 rounded-xl border border-sky-100">
                  <h3 className="font-extrabold text-sky-900 text-sm">Adres Listesi & Tanımları</h3>
                  <button 
                    type="button"
                    onClick={() => {
                      const newAddr: Address = {
                        id: `addr-${Date.now()}`,
                        title: `Adres ${formData.adresler.length + 1}`,
                        country: "Türkiye",
                        type: "both",
                        city: "SAMSUN",
                        district: "İLKADIM",
                        fullAddress: "",
                        mobile: ""
                      };
                      setFormData({ ...formData, adresler: [...formData.adresler, newAddr] });
                      toast.success("Yeni adres kartı eklendi.");
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg transition"
                  >
                    + Adres Ekle
                  </button>
                </div>

                {formData.adresler.length === 0 ? (
                  <p className="text-slate-400 italic text-center py-6 border border-dashed border-slate-200 rounded-2xl">Kayıtlı adres bulunmuyor. Yeni bir tane ekleyebilirsiniz.</p>
                ) : (
                  formData.adresler.map((addr, index) => (
                    <div key={addr.id} className="p-4 border border-slate-200 bg-white rounded-2xl shadow-sm space-y-4">
                      <div className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-xl border border-slate-150">
                        <span className="font-black text-slate-700">Adres {index + 1} ({addr.title})</span>
                        <button 
                          type="button"
                          onClick={() => {
                            const filtered = formData.adresler.filter(a => a.id !== addr.id);
                            setFormData({ ...formData, adresler: filtered });
                            toast.info("Adres kartı silindi.");
                          }}
                          className="px-2.5 py-1 text-xs font-bold bg-red-50 hover:bg-red-100 text-red-650 rounded-lg transition border border-red-100"
                        >
                          Kaldır (Sil)
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-600 block">Adres Adı</label>
                          <input 
                            type="text" 
                            placeholder="Ev Adresim, İş Adresim"
                            value={addr.title}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].title = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-slate-600 block">Ülke</label>
                          <input 
                            type="text" 
                            value={addr.country || "Türkiye"}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].country = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-slate-600 block">Tip</label>
                          <select 
                            value={addr.type}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].type = e.target.value as any;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          >
                            <option value="both">Fatura + Sevk</option>
                            <option value="billing">Fatura</option>
                            <option value="shipping">Sevk</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-600 block">Şehir</label>
                          <select
                            value={addr.city}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].city = e.target.value;
                              updated[index].district = "";
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          >
                            <option value="" disabled>Şehir Seçin</option>
                            {cities.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-slate-600 block">İlçe</label>
                          <select
                            disabled={!addr.city}
                            value={addr.district}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].district = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none disabled:opacity-50"
                          >
                            <option value="" disabled>İlçe Seçin</option>
                            {addr.city && (turkeyLocations[addr.city] || []).map(d => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Belde</label>
                          <input 
                            type="text" 
                            placeholder="Semt / Belde..."
                            value={addr.town || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].town = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">P.Kod</label>
                          <input 
                            type="text" 
                            placeholder="Posta Kodu"
                            value={addr.postalCode || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].postalCode = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-800 block">Açık Adres</label>
                        <textarea 
                          rows={2}
                          placeholder="Adalet mahallesi 100. Yıl bulvarı..."
                          value={addr.fullAddress}
                          onChange={(e) => {
                            const updated = [...formData.adresler];
                            updated[index].fullAddress = e.target.value;
                            setFormData({ ...formData, adresler: updated });
                          }}
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Telefon</label>
                          <Input 
                            type="phone" 
                            placeholder="Tel"
                            value={addr.phone || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].phone = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Cep (Gsm)</label>
                          <Input 
                            type="phone" 
                            placeholder="Cep Telefonu"
                            value={addr.mobile || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].mobile = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">E-Posta</label>
                          <input 
                            type="email" 
                            placeholder="Mail adresi"
                            value={addr.email || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].email = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Telefon 2</label>
                          <Input 
                            type="phone" 
                            placeholder="Tel 2"
                            value={addr.phone2 || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].phone2 = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Cep 2</label>
                          <Input 
                            type="phone" 
                            placeholder="Cep 2"
                            value={addr.mobile2 || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].mobile2 = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-800 block">Yetkili Adı</label>
                          <input 
                            type="text" 
                            placeholder="Yetkili Kişi"
                            value={addr.contactPerson || ""}
                            onChange={(e) => {
                              const updated = [...formData.adresler];
                              updated[index].contactPerson = e.target.value;
                              setFormData({ ...formData, adresler: updated });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Tanımlar & Finansal Bilgiler */}
          {modalActiveTab === "tanimlar" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-2xl space-y-4">
                <h4 className="font-black text-slate-800 text-sm">Grup Tanımları & Nitelikler</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">E-Ticaret (Grup 1)</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.grup1}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, grup1: e.target.value }
                      })}
                      placeholder="Grup 1"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Grup 2</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.grup2}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, grup2: e.target.value }
                      })}
                      placeholder="Grup 2"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Grup 3</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.grup3}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, grup3: e.target.value }
                      })}
                      placeholder="Grup 3"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Grup 4</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.grup4}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, grup4: e.target.value }
                      })}
                      placeholder="Grup 4"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">İstihbarat Notu</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.istihbarat}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, istihbarat: e.target.value }
                      })}
                      placeholder="İstihbarat Bilgisi"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">UYARI (Kırmızı Alan)</label>
                    <input 
                      type="text" 
                      value={formData.tanimlar.uyari}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, uyari: e.target.value }
                      })}
                      placeholder="Cari Uyarı Notu (Örn: Çek Yasağı)"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold text-red-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Diğer Ünvan</label>
                  <input 
                    type="text" 
                    value={formData.tanimlar.digerUnvan}
                    onChange={e => setFormData({
                      ...formData,
                      tanimlar: { ...formData.tanimlar, digerUnvan: e.target.value }
                    })}
                    placeholder="Ek Ticari Ünvan veya Tabela Adı"
                    className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Fiyat Grubu Seçin</label>
                    <select
                      value={formData.priceGroup}
                      onChange={e => setFormData({ ...formData, priceGroup: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    >
                      <option value="Liste">Liste Fiyatı</option>
                      <option value="Özel İskonto">Özel İskonto</option>
                      <option value="Toptan Bayi">Toptan Bayi</option>
                      <option value="Bayi-1">Bayi Özel Fiyatı 1</option>
                      <option value="Bayi-2">Bayi Özel Fiyatı 2</option>
                      <option value="Distributor">Distribütör Özel Fiyatı</option>
                      {formData.priceGroup && !["Liste", "Özel İskonto", "Toptan Bayi", "Bayi-1", "Bayi-2", "Distributor"].includes(formData.priceGroup) && (
                        <option value={formData.priceGroup}>{formData.priceGroup}</option>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Birim Fiyat Grubu</label>
                    <select
                      value={formData.tanimlar.birimFiyatGrubu}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, birimFiyatGrubu: e.target.value }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    >
                      <option value="">Seçiniz...</option>
                      <option value="Grup A">Grup A</option>
                      <option value="Grup B">Grup B</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Cari Grubu</label>
                    <select
                      value={formData.dealerGroup}
                      onChange={e => setFormData({ ...formData, dealerGroup: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    >
                      <option value="Standart">Standart</option>
                      <option value="Gold">Gold</option>
                      <option value="Platin">Platin</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Doğum Tarihi</label>
                    <input 
                      type="date"
                      value={formData.dogumTarihi}
                      onChange={e => setFormData({ ...formData, dogumTarihi: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="font-extrabold text-slate-800 block">KEP Adresi</label>
                    <input 
                      type="text"
                      value={formData.tanimlar.kepAdresi}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, kepAdresi: e.target.value }
                      })}
                      placeholder="kep@hs01.kep.tr"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Hesapları (İlişkili Cari)</label>
                    <input 
                      type="text"
                      value={formData.tanimlar.hesaplari}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, hesaplari: e.target.value }
                      })}
                      placeholder="Hesap Kartı Kodu"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">İşleri (Sektör)</label>
                    <input 
                      type="text"
                      value={formData.tanimlar.isleri}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, isleri: e.target.value }
                      })}
                      placeholder="Geleneksel & Doğal Lezzetler, Gıda vb."
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Plasiyer</label>
                    <select
                      value={formData.tanimlar.plasiyer}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, plasiyer: e.target.value }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    >
                      <option value="">Plasiyer Seçiniz</option>
                      <option value="PLA-01">Ahmet Yılmaz</option>
                      <option value="PLA-02">Mehmet Demir</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Diğer Birim Fiyat Grupları</label>
                    <select
                      value={formData.tanimlar.digerBirimFiyatGruplari}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, digerBirimFiyatGruplari: e.target.value }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    >
                      <option value="">Seçiniz</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Varsayılan Şube</label>
                    <input 
                      type="text"
                      value={formData.tanimlar.varsayilanSube}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: { ...formData.tanimlar, varsayilanSube: e.target.value }
                      })}
                      placeholder="Merkez Şube"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Finansal Bilgiler */}
              <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-2xl space-y-4">
                <h4 className="font-black text-slate-800 text-sm">Finansal Bilgiler</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Döviz Türü</label>
                    <select
                      value={formData.currency}
                      onChange={e => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    >
                      <option value="TRY">TRY (₺)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Açılış Bakiyesi</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={formData.openingBalance}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setFormData(prev => ({
                          ...prev,
                          openingBalance: val,
                          balance: editId ? prev.balance : val,
                        }));
                      }}
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Risk Limiti (TRY)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={formData.riskLimit}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setFormData(prev => ({ ...prev, riskLimit: val }));
                      }}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Teminat Yerel Tutar</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.teminatYerelTutar}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, teminatYerelTutar: parseFloat(e.target.value) || 0 }
                        }
                      })}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Açık Hesap Yerel Limit</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.acikHesapYerelLimit}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setFormData({
                          ...formData,
                          creditLimit: val,
                          tanimlar: {
                            ...formData.tanimlar,
                            finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, acikHesapYerelLimit: val }
                          }
                        });
                      }}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Hesap Kesim Günü</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.hesapKesimGunu}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, hesapKesimGunu: parseInt(e.target.value) || 0 }
                        }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Çalışılacak Vade Gün</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.calisilacakVadeGun}
                      onChange={e => {
                        const val = parseInt(e.target.value) || 0;
                        setFormData({
                          ...formData,
                          vadeGun: val,
                          tanimlar: {
                            ...formData.tanimlar,
                            finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, calisilacakVadeGun: val }
                          }
                        });
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-800 block">Gecikme Limit Günü</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.gecikmeLimitGunu}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, gecikmeLimitGunu: parseInt(e.target.value) || 0 }
                        }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-600 block">Varsayılan Alış İskontosu (%)</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.varsayilanAlisIskontosu}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, varsayilanAlisIskontosu: parseFloat(e.target.value) || 0 }
                        }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold text-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-600 block">Varsayılan Satış İskontosu (%)</label>
                    <input 
                      type="number" 
                      value={formData.tanimlar.finansalBilgiler.varsayilanSatisIskontosu}
                      onChange={e => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: { ...formData.tanimlar.finansalBilgiler, varsayilanSatisIskontosu: parseFloat(e.target.value) || 0 }
                        }
                      })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-xl outline-none font-bold text-orange-600"
                    />
                  </div>
                </div>

                {/* IOS Switch list */}
                <div className="grid grid-cols-2 gap-4 border border-slate-150 p-4 rounded-2xl bg-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">Ekstre gönder</p>
                      <p className="text-xs text-slate-400">Mutabakat veya borç ekstreleri otomatik e-postalanır.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: {
                            ...formData.tanimlar.finansalBilgiler,
                            ekstreGonder: !formData.tanimlar.finansalBilgiler.ekstreGonder
                          }
                        }
                      })}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                        formData.tanimlar.finansalBilgiler.ekstreGonder ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.tanimlar.finansalBilgiler.ekstreGonder ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">Limit Kontrolü</p>
                      <p className="text-xs text-slate-400">Risk limiti aşıldığında sipariş durdurulur.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: {
                            ...formData.tanimlar.finansalBilgiler,
                            limitKontrolu: !formData.tanimlar.finansalBilgiler.limitKontrolu
                          }
                        }
                      })}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                        formData.tanimlar.finansalBilgiler.limitKontrolu ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.tanimlar.finansalBilgiler.limitKontrolu ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 col-span-2">
                    <div>
                      <p className="font-bold text-slate-800">Veresiye Olacak Mı?</p>
                      <p className="text-xs text-slate-400">Cari hesaba açık hesap borç kaydı girilebilir.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: {
                            ...formData.tanimlar.finansalBilgiler,
                            veresiyeOlacakMi: !formData.tanimlar.finansalBilgiler.veresiyeOlacakMi
                          }
                        }
                      })}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                        formData.tanimlar.finansalBilgiler.veresiyeOlacakMi ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.tanimlar.finansalBilgiler.veresiyeOlacakMi ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 col-span-2">
                    <div>
                      <p className="font-bold text-slate-800">Pos Cihazı Kullanılacak mı?</p>
                      <p className="text-xs text-slate-400">Fiziksel POS tahsilatları bu hesaba işlenir.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        tanimlar: {
                          ...formData.tanimlar,
                          finansalBilgiler: {
                            ...formData.tanimlar.finansalBilgiler,
                            posCihaziKullanilacakMi: !formData.tanimlar.finansalBilgiler.posCihaziKullanilacakMi
                          }
                        }
                      })}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                        formData.tanimlar.finansalBilgiler.posCihaziKullanilacakMi ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.tanimlar.finansalBilgiler.posCihaziKullanilacakMi ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Bankalar */}
          {modalActiveTab === "bankalar" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="flex justify-between items-center bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
                <button 
                  type="button"
                  onClick={() => {
                    const newBank = {
                      id: `bank-${Date.now()}`,
                      iban: "", bankaAdi: "", subeAdi: "", subeKodu: "", hesapNo: ""
                    };
                    setFormData({ ...formData, bankalar: [...formData.bankalar, newBank] });
                    toast.success("Yeni banka hesabı satırı eklendi.");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
                >
                  + Banka Bilgisi Ekle
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportSubTableCsv(
                      "cari_bankalar",
                      ["IBAN", "Banka Adı", "Şube Adı", "Şube Kodu", "Hesap No"],
                      (formData.bankalar || []).map((b) => [
                        b.iban || "",
                        b.bankaAdi || "",
                        b.subeAdi || "",
                        b.subeKodu || "",
                        b.hesapNo || "",
                      ])
                    )
                  }
                  className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg cursor-pointer hover:bg-slate-50 transition text-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Dışa Aktar</span>
                </button>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                <table className="w-full text-xs text-left min-w-[600px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                    <tr>
                      <th className="px-3 py-2 w-12 text-center">Sil</th>
                      <th className="px-3 py-2 w-48">IBAN</th>
                      <th className="px-3 py-2">Banka Adı</th>
                      <th className="px-3 py-2">Şube Adı</th>
                      <th className="px-3 py-2 w-24">Şube Kodu</th>
                      <th className="px-3 py-2 w-32">Hesap No</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formData.bankalar.map((bank, index) => (
                      <tr key={bank.id} className="hover:bg-slate-50/30 transition">
                        <td className="px-3 py-2 text-center">
                          <button 
                            type="button"
                            onClick={() => {
                              const filtered = formData.bankalar.filter(b => b.id !== bank.id);
                              setFormData({ ...formData, bankalar: filtered });
                              toast.info("Banka kaydı kaldırıldı.");
                            }}
                            className="p-1 hover:bg-red-50 text-red-500 rounded-md transition"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="TR00..." 
                            value={bank.iban}
                            onChange={e => {
                              const updated = [...formData.bankalar];
                              updated[index].iban = e.target.value;
                              setFormData({ ...formData, bankalar: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none font-mono"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Banka Adı" 
                            value={bank.bankaAdi}
                            onChange={e => {
                              const updated = [...formData.bankalar];
                              updated[index].bankaAdi = e.target.value;
                              setFormData({ ...formData, bankalar: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Şube Adı" 
                            value={bank.subeAdi}
                            onChange={e => {
                              const updated = [...formData.bankalar];
                              updated[index].subeAdi = e.target.value;
                              setFormData({ ...formData, bankalar: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Kod" 
                            value={bank.subeKodu}
                            onChange={e => {
                              const updated = [...formData.bankalar];
                              updated[index].subeKodu = e.target.value;
                              setFormData({ ...formData, bankalar: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none font-bold"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Hesap No" 
                            value={bank.hesapNo}
                            onChange={e => {
                              const updated = [...formData.bankalar];
                              updated[index].hesapNo = e.target.value;
                              setFormData({ ...formData, bankalar: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                    {formData.bankalar.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-bold bg-white">Veri yok</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Özel Alanlar */}
          {modalActiveTab === "ozel" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-2xl space-y-4">
                <h4 className="font-black text-slate-800 text-sm">Cari Fiyat Formülleri & Özel Nitelikler</h4>
                
                <div className="space-y-1">
                  <label className="font-extrabold text-slate-800 block">Cari Fiyat Formülü (Örn: MATRAH * 0.90)</label>
                  <input 
                    type="text"
                    placeholder="MATRAH * 0.90"
                    value={formData.priceFormula}
                    onChange={e => setFormData({ ...formData, priceFormula: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none font-mono text-orange-600 font-bold"
                  />
                  <p className="text-xs text-slate-400">Bu cari için B2B portalında özel fiyatlandırma formülünü tanımlar.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: KVKK */}
          {modalActiveTab === "kvkk" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-2xl space-y-4">
                <h4 className="font-black text-slate-800 text-sm">KVKK İzinleri & Aydınlatma Metni Onay Durumu</h4>
                
                <div className="space-y-1">
                  <label className="font-extrabold text-slate-800 block">KVKK İzni</label>
                  <select
                    value={formData.kvkk.izni}
                    onChange={e => setFormData({
                      ...formData,
                      kvkk: { ...formData.kvkk, izni: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl outline-none text-slate-800"
                  >
                    <option value="Onay Verildi">Onay Verildi</option>
                    <option value="Onay Verilmedi">Onay Verilmedi</option>
                    <option value="Bekliyor">Onay Bekleniyor</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-800 block">KVKK Açıklama / Not</label>
                  <textarea 
                    rows={3}
                    placeholder="Müşterinin aydınlatma metnini onayladığı tarih veya fiziksel form no..."
                    value={formData.kvkk.aciklama}
                    onChange={e => setFormData({
                      ...formData,
                      kvkk: { ...formData.kvkk, aciklama: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl outline-none resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Yetkililer */}
          {modalActiveTab === "yetkililer" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="flex justify-between items-center bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
                <button 
                  type="button"
                  onClick={() => {
                    const newOfficer = {
                      id: `yetkili-${Date.now()}`,
                      gorev: "", ad: "", soyad: "", telefon: "", email: "", not: ""
                    };
                    setFormData({ ...formData, yetkililer: [...formData.yetkililer, newOfficer] });
                    toast.success("Yeni yetkili / irtibat kişisi eklendi.");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
                >
                  + Yetkili Ekle
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportSubTableCsv(
                      "cari_yetkililer",
                      ["Görev", "Ad", "Soyad", "Telefon", "E-Posta", "Not"],
                      (formData.yetkililer || []).map((y) => [
                        y.gorev || "",
                        y.ad || "",
                        y.soyad || "",
                        y.telefon || "",
                        y.email || "",
                        y.not || "",
                      ])
                    )
                  }
                  className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg cursor-pointer hover:bg-slate-50 transition text-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Dışa Aktar</span>
                </button>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
                <table className="w-full text-xs text-left min-w-[600px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                    <tr>
                      <th className="px-3 py-2 w-12 text-center">Sil</th>
                      <th className="px-3 py-2">Görev</th>
                      <th className="px-3 py-2">Ad</th>
                      <th className="px-3 py-2">Soyad</th>
                      <th className="px-3 py-2 w-32">Telefon</th>
                      <th className="px-3 py-2 w-48">E-Posta</th>
                      <th className="px-3 py-2">Not</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formData.yetkililer.map((officer, index) => (
                      <tr key={officer.id} className="hover:bg-slate-50/30 transition">
                        <td className="px-3 py-2 text-center">
                          <button 
                            type="button"
                            onClick={() => {
                              const filtered = formData.yetkililer.filter(y => y.id !== officer.id);
                              setFormData({ ...formData, yetkililer: filtered });
                              toast.info("Yetkili kaydı kaldırıldı.");
                            }}
                            className="p-1 hover:bg-red-50 text-red-500 rounded-md transition"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Satınalma, Muhasebe vb." 
                            value={officer.gorev}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].gorev = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Adı" 
                            value={officer.ad}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].ad = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none font-bold"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Soyadı" 
                            value={officer.soyad}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].soyad = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Tel" 
                            value={officer.telefon}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].telefon = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="email" 
                            placeholder="E-posta" 
                            value={officer.email}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].email = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            placeholder="Notlar" 
                            value={officer.not}
                            onChange={e => {
                              const updated = [...formData.yetkililer];
                              updated[index].not = e.target.value;
                              setFormData({ ...formData, yetkililer: updated });
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                    {formData.yetkililer.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold bg-white">Veri yok</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: Sözleşmeler */}
          {modalActiveTab === "sozlesmeler" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div
                className={`bg-slate-50/50 p-6 border-2 border-dashed border-slate-300 rounded-2xl text-center space-y-3 hover:bg-slate-100/50 transition relative ${contractUploading ? "opacity-60 cursor-wait" : "cursor-pointer"}`}
                onClick={() => !contractUploading && contractFileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={contractFileInputRef} 
                  className="hidden" 
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setContractUploading(true);
                    const tid = toast.loading(`${file.name} yükleniyor...`);
                    try {
                      const fd = new FormData();
                      fd.append("file", file);
                      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
                      const upData = await upRes.json().catch(() => ({}));
                      toast.dismiss(tid);
                      if (!upRes.ok || !upData.url) {
                        toast.error(upData.error || "Belge sunucuya yüklenemedi.");
                        return;
                      }
                      const newFile = {
                        name: file.name,
                        url: upData.url,
                        date: new Date().toISOString()
                      };
                      setFormData(prev => ({
                        ...prev,
                        dosyalar: [...prev.dosyalar, newFile]
                      }));
                      toast.success(`${file.name} sunucuya yüklendi. Değişiklikleri kalıcı kılmak için 'Kaydet' butonuna basın.`);
                    } catch {
                      toast.dismiss(tid);
                      toast.error("Belge yüklenirken bir bağlantı hatası oluştu.");
                    } finally {
                      setContractUploading(false);
                    }
                  }}
                />
                <Upload className="w-10 h-10 text-orange-500 mx-auto animate-bounce-slow" />
                <div>
                  <p className="font-black text-slate-800 text-sm">
                    {contractUploading ? "Belge Sunucuya Yükleniyor..." : "Sözleşme veya Evrak Seçin / Yükleyin"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">PDF, Word, Excel, PNG veya JPEG (Maks. 5MB)</p>
                </div>
              </div>

              {/* List of uploaded files */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-800 text-xs flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-slate-500" />
                  Yüklenen Belgeler ({formData.dosyalar.length})
                </h4>
                {formData.dosyalar.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-slate-200 rounded-2xl bg-white text-slate-400 italic">
                    Henüz belge yüklenmemiş.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {formData.dosyalar.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border border-slate-200 bg-white rounded-xl shadow-sm hover:border-slate-300 transition">
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 font-semibold text-xs">
                            {file.name.split('.').pop()?.toUpperCase() || "DOC"}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-bold text-slate-800 truncate text-xs">{file.name}</p>
                            <p className="text-xs text-slate-400">{formatDocDate(file.date)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <a href={file.url} target="_blank" rel="noreferrer" className="p-1.5 text-slate-450 hover:text-slate-700 transition" title="İndir">
                            <Download className="w-4 h-4" />
                          </a>
                          <button 
                            type="button" 
                            onClick={() => {
                              const updated = formData.dosyalar.filter((_, i) => i !== idx);
                              setFormData({ ...formData, dosyalar: updated });
                              toast.info("Belge kaldırıldı.");
                            }}
                            className="p-1.5 text-red-500 hover:text-red-700 transition" 
                            title="Sil"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 8: B2B Bilgileri */}
          {modalActiveTab === "b2b" && (
            <div className="space-y-6 animate-in fade-in duration-300 text-xs">
              {/* Sub-tabs for B2B */}
              <div className="flex border-b border-slate-200 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setB2bSubTab("kullanici")}
                  className={`pb-2 px-3 font-bold transition ${b2bSubTab === "kullanici" ? "border-b-2 border-emerald-500 text-emerald-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                >
                  Kullanıcı Bilgileri
                </button>
                <button
                  type="button"
                  onClick={() => setB2bSubTab("ayarlar")}
                  className={`pb-2 px-3 font-bold transition ${b2bSubTab === "ayarlar" ? "border-b-2 border-emerald-500 text-emerald-600 font-extrabold" : "text-slate-500 hover:text-slate-800"}`}
                >
                  Ayarlar & Parametreler
                </button>
              </div>

              {b2bSubTab === "kullanici" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">B2B Kullanıcı Adı / Adı Soyadı</label>
                      <input
                        type="text"
                        placeholder="Kullanıcı Adı Soyadı"
                        value={b2bUserForm.adSoyad}
                        onChange={e => setB2bUserForm({ ...b2bUserForm, adSoyad: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">E-Posta Adresi</label>
                      <input
                        type="email"
                        placeholder="kullanici@e-ticaret.com"
                        value={b2bUserForm.email}
                        onChange={e => setB2bUserForm({ ...b2bUserForm, email: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Portal Şifresi</label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Şifre"
                          value={b2bUserForm.password}
                          onChange={e => setB2bUserForm({ ...b2bUserForm, password: e.target.value })}
                          className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 text-xs font-bold"
                        >
                          {showPassword ? "Gizle" : "Göster"}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        id="b2bUserActive"
                        checked={b2bUserForm.isActive}
                        onChange={e => setB2bUserForm({ ...b2bUserForm, isActive: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-0 cursor-pointer"
                      />
                      <label htmlFor="b2bUserActive" className="font-bold text-slate-800 cursor-pointer select-none">
                        B2B Portalı Aktif (Giriş İzni Verilsin)
                      </label>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2">
                    {!editId && (
                      <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        Yeni cari kart oluştururken önce alttaki <strong>Kaydet</strong> butonuna basıp kartı kaydedin; ardından portal kullanıcısını anında bağlayabilirsiniz.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const emailVal = b2bUserForm.email || formData.email;
                        const nameVal  = b2bUserForm.adSoyad || formData.yetkiliKisi || formData.name;
                        const passVal  = b2bUserForm.password;

                        if (!editId) {
                          toast.error("Önce yeni cari kartı kaydedin, ardından B2B portal kullanıcısını oluşturun.");
                          return;
                        }
                        if (!emailVal) { toast.error("E-posta adresi zorunludur."); return; }
                        if (!passVal || passVal.length < 6) { toast.error("Şifre en az 6 karakter olmalıdır."); return; }

                        const targetId = editId;

                        const tid = toast.loading("B2B kullanıcısı kaydediliyor...");
                        try {
                          const res = await fetch(`/api/accounting/current-accounts/${targetId}/b2b-user`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              adSoyad: nameVal,
                              email:   emailVal,
                              password: passVal,
                              isActive: b2bUserForm.isActive,
                            }),
                          });
                          const data = await res.json();
                          toast.dismiss(tid);
                          if (!res.ok || data.error) {
                            toast.error(data.error || "Kullanıcı kaydedilemedi.");
                          } else {
                            toast.success(`👤 ${data.message}`);
                            fetchActiveDetails(targetId);
                          }
                        } catch {
                          toast.dismiss(tid);
                          toast.error("Sunucu hatası: kullanıcı kaydedilemedi.");
                        }
                      }}
                      className="w-full md:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition shadow-md flex items-center justify-center gap-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      Portal Kullanıcısını Kaydet / Oluştur
                    </button>
                  </div>

                </div>
              )}

              {b2bSubTab === "ayarlar" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Fiyat Grubu Yetkisi</label>
                      <select
                        value={formData.priceGroup}
                        onChange={e => setFormData({ ...formData, priceGroup: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
                      >
                        <option value="Liste">Liste Fiyatı</option>
                        <option value="Özel İskonto">Özel İskonto</option>
                        <option value="Toptan Bayi">Toptan Bayi</option>
                        <option value="Bayi-1">Bayi Özel Fiyatı 1</option>
                        <option value="Bayi-2">Bayi Özel Fiyatı 2</option>
                        <option value="Distributor">Distribütör Özel Fiyatı</option>
                        {formData.priceGroup && !["Liste", "Özel İskonto", "Toptan Bayi", "Bayi-1", "Bayi-2", "Distributor"].includes(formData.priceGroup) && (
                          <option value={formData.priceGroup}>{formData.priceGroup}</option>
                        )}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Minimum Sipariş Limiti (TRY)</label>
                      <input
                        type="number"
                        placeholder="Miktar girin"
                        value={formData.tanimlar?.finansalBilgiler?.acikHesapYerelLimit || 0}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setFormData({
                            ...formData,
                            tanimlar: {
                              ...formData.tanimlar,
                              finansalBilgiler: {
                                ...formData.tanimlar.finansalBilgiler,
                                acikHesapYerelLimit: val
                              }
                            }
                          });
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Varsayılan İskonto Oranı (%)</label>
                      <input
                        type="number"
                        placeholder="Örn: 10"
                        value={formData.discountRate}
                        onChange={e => setFormData({ ...formData, discountRate: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Kredi Limiti (TRY)</label>
                      <input
                        type="number"
                        placeholder="Miktar girin"
                        value={formData.creditLimit}
                        onChange={e => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Risk Limiti (TRY)</label>
                      <input
                        type="number"
                        placeholder="Miktar girin"
                        value={formData.riskLimit}
                        onChange={e => setFormData({ ...formData, riskLimit: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 font-bold"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="b2bLimitKontrol"
                        checked={formData.tanimlar?.finansalBilgiler?.limitKontrolu || false}
                        onChange={e => {
                          setFormData({
                            ...formData,
                            tanimlar: {
                              ...formData.tanimlar,
                              finansalBilgiler: {
                                ...formData.tanimlar.finansalBilgiler,
                                limitKontrolu: e.target.checked
                              }
                            }
                          });
                        }}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-0 cursor-pointer"
                      />
                      <label htmlFor="b2bLimitKontrol" className="font-bold text-slate-800 cursor-pointer select-none">
                        Siparişlerde Limit Kontrolü Yapılsın
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="b2bVeresiye"
                        checked={formData.tanimlar?.finansalBilgiler?.veresiyeOlacakMi ?? true}
                        onChange={e => {
                          setFormData({
                            ...formData,
                            tanimlar: {
                              ...formData.tanimlar,
                              finansalBilgiler: {
                                ...formData.tanimlar.finansalBilgiler,
                                veresiyeOlacakMi: e.target.checked
                              }
                            }
                          });
                        }}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-0 cursor-pointer"
                      />
                      <label htmlFor="b2bVeresiye" className="font-bold text-slate-800 cursor-pointer select-none">
                        Açık Hesap (Veresiye) Siparişe İzin Ver
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer buttons */}
          <div className="flex justify-between items-center border-t border-slate-100 pt-4">
            <div>
              {editId && (
                <button 
                  type="button" 
                  onClick={() => {
                    setIsCariModalOpen(false);
                    setIsDeleteOpen(true);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition shadow-sm"
                >
                  Sil
                </button>
              )}
            </div>
            
            <div className="flex gap-2">
              <button 
                type="button" 
                disabled={cariSaving}
                onClick={() => setIsCariModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-xl font-bold transition"
              >
                İptal
              </button>
              <button 
                type="submit" 
                disabled={cariSaving}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition shadow-md"
              >
                {cariSaving ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE CARI DIALOG */}
      <ConfirmDialog 
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteCari}
        title="Cari Kartı Sil"
        message={`${activeAccount?.name} ünvanlı cari kartı silmek istediğinize emin misiniz? Bu işlem ilişkili fatura ve hareketleri koruyarak cariyi arşivleyecektir.`}
      />

      {/* CARI ESLESTIRME (MAPPING / MERGING) MODAL */}
      <Modal 
        isOpen={isMergeModalOpen} 
        onClose={() => setIsMergeModalOpen(false)} 
        title="Mükerrer Cari Kartları Eşleştir ve Birleştir"
      >
        <form onSubmit={handleMergeCari} className="space-y-4 text-xs">
          <p className="text-slate-500 leading-relaxed font-semibold">
            Farklı kaynaklardan (Trendyol, Shopify vb.) mükerrer olarak içeri aktarılmış olan cari kayıtları birleştirin. Seçilen mükerrer carilerin tüm bakiyeleri, faturaları, siparişleri ve evrakları otomatik olarak seçilen birincil cariye aktarılacaktır.
          </p>

          <div className="space-y-1">
            <label className="font-bold text-slate-700 block">Birincil Cari Kart (Tüm Kayıtların Aktarılacağı Hedef)</label>
            <select 
              value={mergePrimaryId} onChange={e => setMergePrimaryId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl outline-none text-slate-800"
              required
            >
              <option value="">Hedef Cariyi Seçin...</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.kaynakPlatform} / Bakiye: {a.balance} TRY)</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Eşleştirilecek / Birleştirilecek Mükerrer Cariler (Arşivlenecekler)</label>
            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 max-h-48 overflow-y-auto space-y-2">
              {accounts
                .filter(a => a.id !== mergePrimaryId)
                .map(a => {
                  const isChecked = mergeDuplicateIds.includes(a.id);
                  return (
                    <label key={a.id} className="flex items-center gap-2.5 cursor-pointer select-none p-1.5 rounded-lg hover:bg-slate-100 transition">
                      <input 
                        type="checkbox" checked={isChecked}
                        onChange={() => {
                          setMergeDuplicateIds(prev => 
                            isChecked ? prev.filter(x => x !== a.id) : [...prev, a.id]
                          );
                        }}
                        className="w-4 h-4 rounded accent-orange-500"
                      />
                      <span className="font-semibold text-slate-800">{a.name}</span>
                      <span className="text-slate-500 text-xs">({a.kaynakPlatform} / {a.balance.toLocaleString('tr-TR')} TRY)</span>
                    </label>
                  );
                })}
              {accounts.filter(a => a.id !== mergePrimaryId).length === 0 && (
                <p className="text-slate-400 italic text-center py-4">Seçilebilecek diğer cari hesap bulunmamaktadır.</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button 
              type="button" onClick={() => setIsMergeModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition"
            >
              İptal
            </button>
            <button 
              type="submit" 
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition shadow-md"
            >
              Cari Kartları Birleştir
            </button>
          </div>
        </form>
      </Modal>

      {/* ERP Tahsilat / Ödeme Modal */}
      {actionModal.open && (actionModal.type === "tahsilat" || actionModal.type === "ödeme") && activeAccount && (
        <TahsilatForm
          isOpen={true}
          islemTipi={actionModal.type === "ödeme" ? "odeme" : "tahsilat"}
          onClose={() => setActionModal({ open: false, type: null })}
          activeAccount={activeAccount}
          onSaveSuccess={(result) => {
            const isOd = actionModal.type === "ödeme";
            setActionModal({ open: false, type: null });
            if (typeof result.newBalance === "number" && Number.isFinite(result.newBalance)) {
              const nextBal = Number(result.newBalance.toFixed(2));
              setAccounts(prev => prev.map(a => a.id === activeAccount.id ? { ...a, balance: nextBal } : a));
              setActiveAccount(prev => prev && prev.id === activeAccount.id ? { ...prev, balance: nextBal } : prev);
              setOverallSummary(prev => prev && prev.accountId === activeAccount.id ? { ...prev, currentBalance: nextBal } : prev);
            }
            setEkstreType("ALL");
            setEkstreFrom("");
            setEkstreTo("");
            fetchEkstre(activeAccount.id, "ALL", "", "");
            fetchActiveDetails(activeAccount.id);
            fetchAccounts();
            setSuccessModalData({
              open: true,
              amount: result.amount,
              paymentMethod: result.paymentMethod,
              closedInvoicesCount: result.closedInvoicesCount || 0,
              newBalance: result.newBalance,
              cariName: activeAccount.name,
              transactionId: result.transaction?.id,
              description: result.transaction?.description,
              date: result.transaction?.date,
              isOdeme: isOd
            });
          }}
        />
      )}

      {/* TAHSILAT BAŞARI SONRASI EYLEMLER MODAL */}
      <Modal
        isOpen={!!successModalData?.open}
        onClose={() => setSuccessModalData(null)}
        title={
          successModalData?.isOdeme ? (
            <div className="flex items-center gap-2 text-red-600 ">
              <CheckCircle className="w-5 h-5 animate-bounce-slow" />
              <span className="font-extrabold tracking-tight">Ödeme Kaydedildi</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-600 ">
              <CheckCircle className="w-5 h-5 animate-bounce-slow" />
              <span className="font-extrabold tracking-tight">Tahsilat Kaydedildi</span>
            </div>
          )
        }
      >
        {successModalData && (
          <div className="space-y-6 text-xs ">
            <div className={`p-4 rounded-xl space-y-2 border ${
              successModalData.isOdeme 
                ? "bg-red-50/50  border-red-200 " 
                : "bg-emerald-50/50  border-emerald-200 "
            }`}>
              <p className="font-bold text-slate-700  text-xs">
                {successModalData.isOdeme 
                  ? "Ödeme işlemi başarıyla tamamlanmıştır ve muhasebe kayıtları otomatik oluşturulmuştur."
                  : "Tahsilat işlemi başarıyla tamamlanmıştır ve muhasebe kayıtları otomatik oluşturulmuştur."
                }
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-[11px]">
                <div>
                  <span className="text-slate-400 font-bold block">Cari Hesap:</span>
                  <span className="font-black text-slate-800 ">{successModalData.cariName}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">{successModalData.isOdeme ? "Ödeme Tutarı:" : "Tahsilat Tutarı:"}</span>
                  <span className="font-black text-slate-800 ">{formatCurrency(successModalData.amount, activeAccount?.currency || "TRY")} ({successModalData.paymentMethod})</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Kapatılan Fatura:</span>
                  <span className="font-black text-slate-800 ">{successModalData.closedInvoicesCount} Adet</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Güncel Bakiye:</span>
                  <span className={`font-black ${successModalData.newBalance > 0 ? "text-red-500" : "text-emerald-500"}`}>
                    {formatCurrency(successModalData.newBalance, activeAccount?.currency || "TRY")}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-black text-slate-800 ">Kayıt Sonrası İşlemler</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handlePrintReceipt(successModalData, activeAccount);
                  }}
                  className="flex items-center gap-2.5 p-3 border border-slate-200  hover:bg-slate-50  rounded-xl font-bold transition text-left text-slate-800  w-full"
                >
                  <FileText className={`w-5 h-5 ${successModalData.isOdeme ? "text-red-500" : "text-orange-500"} shrink-0`} />
                  <div>
                    <p className="font-bold text-xs">{successModalData.isOdeme ? "Ödeme Fişi Oluştur" : "Tahsilat Makbuzu Oluştur"}</p>
                    <p className="text-[11px] text-slate-400 font-medium">
                      {successModalData.isOdeme ? "Sistem üzerinde resmi ödeme fişi hazırlar" : "Sistem üzerinde resmi makbuz fişi hazırlar"}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleDownloadPDF(successModalData, activeAccount);
                  }}
                  className="flex items-center gap-2.5 p-3 border border-slate-200  hover:bg-slate-50  rounded-xl font-bold transition text-left text-slate-800  w-full"
                >
                  <Download className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-xs">PDF Olarak İndir</p>
                    <p className="text-[11px] text-slate-400 font-medium">{successModalData.isOdeme ? "Fişi PDF formatında dışa aktarır" : "Makbuzu PDF formatında dışa aktarır"}</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleSendEmail(successModalData, activeAccount);
                  }}
                  className="flex items-center gap-2.5 p-3 border border-slate-200  hover:bg-slate-50  rounded-xl font-bold transition text-left text-slate-800  w-full"
                >
                  <Mail className="w-5 h-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="font-bold text-xs">E-posta Gönder</p>
                    <p className="text-[11px] text-slate-400 font-medium">{successModalData.isOdeme ? "Tedarikçiye e-posta ile fiş iletir" : "Müşteriye e-posta ile makbuz iletir"}</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleSendWhatsApp(successModalData, activeAccount);
                  }}
                  className="flex items-center gap-2.5 p-3 border border-slate-200  hover:bg-slate-50  rounded-xl font-bold transition text-left text-slate-800  w-full"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-bold text-xs">WhatsApp Gönder</p>
                    <p className="text-[11px] text-slate-400 font-medium">{successModalData.isOdeme ? "WhatsApp üzerinden ödeme bildirimi atar" : "WhatsApp üzerinden makbuz bildirimi atar"}</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100  pt-4">
              <button
                type="button"
                onClick={() => {
                  handlePrintReceipt(successModalData, activeAccount);
                }}
                className="px-4 py-2 border border-slate-200  hover:bg-slate-50  rounded-xl font-bold transition text-slate-700 "
              >
                Yazdır
              </button>
              <button
                type="button"
                onClick={() => setSuccessModalData(null)}
                className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition"
              >
                Kapat
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ÇOKLU ÜRÜN / GELİŞMİŞ ERP BELGE & FATURA KAYIT EKRANI (Alış / Satış / İş Alma) */}
      <ErpDocumentWorkspace
        open={
          actionModal.open &&
          (actionModal.type === "alis" || actionModal.type === "satis" || actionModal.type === "isAlma")
        }
        onClose={() => setActionModal({ open: false, type: null })}
        initialDirection={actionModal.type === "alis" ? "ALIS" : "SATIS"}
        initialBelgeTipi={
          actionModal.belgeTipi ||
          (actionModal.type === "alis" ? "Alış Fatura" : "Satış Fatura")
        }
        initialAccount={activeAccount}
        accounts={accounts}
        onSaved={(res) => {
          if (activeAccount && typeof res.newBalance === "number" && Number.isFinite(res.newBalance)) {
            const nextBal = Number(res.newBalance.toFixed(2));
            setAccounts((prev) => prev.map((a) => (a.id === activeAccount.id ? { ...a, balance: nextBal } : a)));
            setActiveAccount((prev) => (prev && prev.id === activeAccount.id ? { ...prev, balance: nextBal } : prev));
            setOverallSummary((prev) => (prev && prev.accountId === activeAccount.id ? { ...prev, currentBalance: nextBal } : prev));
          }
          if (activeAccount) {
            setEkstreType("ALL");
            setEkstreFrom("");
            setEkstreTo("");
            fetchEkstre(activeAccount.id, "ALL", "", "");
            fetchActiveDetails(activeAccount.id);
          }
          fetchAccounts();
        }}
      />

      {/* DEVİR BAKİYE MODAL */}
      <Modal
        isOpen={actionModal.open && actionModal.type === "devir"}
        onClose={() => { setActionModal({ open: false, type: null }); }}
        title={
          <div className="flex items-center gap-2 text-indigo-600 ">
            <Zap className="w-5 h-5 text-indigo-500 animate-pulse" />
            <span className="font-extrabold tracking-tight">
              {actionModal.type === "devir" ? (actionModal.devirTipi || "Devir Bakiye Girişi") :
               actionModal.type === "alis" ? `Alış Belgesi: ${actionModal.belgeTipi}` :
               actionModal.type === "satis" ? `Satış Belgesi: ${actionModal.belgeTipi}` : "İşlem Kaydet"}
            </span>
          </div>
        }
      >
        <form onSubmit={handleFinancialAction} className="space-y-4 text-xs">

          {/* Belge tipi badge */}
          {(actionModal.belgeTipi || actionModal.devirTipi) && (
            <div className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border ${
              actionModal.type === "alis" || actionModal.type === "isAlma" ? "bg-orange-50/50 text-orange-700 border-orange-200/50  " :
              actionModal.type === "satis" ? "bg-emerald-50/50 text-emerald-700 border-emerald-200/50  " :
              actionModal.devirTipi === "Alacak Devri" ? "bg-emerald-50/50 text-emerald-700 border-emerald-200/50  " :
              "bg-red-50/50 text-red-700 border-red-200/50  "
            }`}>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 shrink-0" />
                <span>Belge Türü: <strong>{actionModal.belgeTipi || actionModal.devirTipi}</strong></span>
              </div>
            </div>
          )}

          {/* Tarih alanı - Alış/Satış/Devir için */}
          {(actionModal.type === "alis" || actionModal.type === "satis" || actionModal.type === "isAlma" || actionModal.type === "devir") && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-extrabold text-slate-700  block">Belge Tarihi</label>
                <input type="date" required name="belgeTarihi"
                  defaultValue={new Date().toISOString().substring(0,10)}
                  className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-slate-700  block">Belge / Fiş No</label>
                <input type="text" name="belgeNo" placeholder={`#${Date.now().toString().slice(-6)}`}
                  className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm"
                />
              </div>
            </div>
          )}

          {/* Devir tipi için özel alanlar */}
          {actionModal.type === "devir" && (
            <div className="space-y-1">
              <label className="font-extrabold text-slate-700  block">Devir Türü</label>
              <div className="flex gap-2">
                <button type="button"
                  onClick={() => setActionModal(p => ({...p, devirTipi: "Alacak Devri"}))}
                  className={`flex-1 py-2 rounded-xl font-bold text-xs border-2 transition ${
                    actionModal.devirTipi === "Alacak Devri"
                      ? "bg-emerald-500 text-white border-emerald-500"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300"
                  }`}
                >Alacak Devri</button>
                <button type="button"
                  onClick={() => setActionModal(p => ({...p, devirTipi: "Borç Devri"}))}
                  className={`flex-1 py-2 rounded-xl font-bold text-xs border-2 transition ${
                    actionModal.devirTipi === "Borç Devri"
                      ? "bg-red-500 text-white border-red-500"
                      : "bg-white text-slate-700 border-slate-200 hover:border-red-300"
                  }`}
                >Borç Devri</button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="font-extrabold text-slate-700  block">İşlem Tutarı ({activeAccount?.currency || "TRY"})</label>
            <Input 
              type="currency" required placeholder="0,00"
              value={actionForm.amount} onChange={e => setActionForm({...actionForm, amount: e.target.value})}
              className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm"
            />
          </div>

          {/* KDV oranı - Alış/Satış belgeleri için */}
          {(actionModal.type === "alis" || actionModal.type === "satis" || actionModal.type === "isAlma") && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="font-extrabold text-slate-700  block">KDV Oranı (%)</label>
                <select name="kdvOrani" defaultValue="20" className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm">
                  <option value="20">%20</option>
                  <option value="10">%10</option>
                  <option value="1">%1</option>
                  <option value="0">%0 (KDV'siz)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-slate-700  block">İskonto (%)</label>
                <input type="number" name="iskonto" min="0" max="100" defaultValue={0} step="0.1"
                  className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-slate-700  block">Döviz</label>
                <select name="doviz" defaultValue="TRY" className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm">
                  <option value="TRY">TRY (₺)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>
          )}

          {(actionModal.type === "alis" || actionModal.type === "satis" || actionModal.type === "isAlma") && (
            <div className="space-y-1">
              <label className="font-extrabold text-slate-700  block">Ürün / Hizmet Açıklaması</label>
              <input type="text" placeholder="Ürün veya hizmet adı..." name="urunAciklama"
                className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="font-extrabold text-slate-700  block">Açıklama / Fiş Notu</label>
            <textarea
              rows={2} placeholder="İşlem detaylarını buraya not edin..."
              value={actionForm.description} onChange={e => setActionForm({...actionForm, description: e.target.value})}
              className="w-full px-3.5 py-2.5 bg-white  border border-slate-200  rounded-xl outline-none font-bold text-slate-800  focus:border-indigo-500 transition-all shadow-sm resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100  pt-4">
            <button 
              type="button" onClick={() => setActionModal({ open: false, type: null })}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition"
            >
              İptal
            </button>
            <button 
              type="submit" 
              className={`px-6 py-2 text-white rounded-xl font-bold transition shadow-md ${
                actionModal.type === "tahsilat" || actionModal.type === "satis" ? "bg-emerald-600 hover:bg-emerald-700" :
                actionModal.type === "ödeme" ? "bg-red-600 hover:bg-red-700" :
                actionModal.type === "devir" && actionModal.devirTipi === "Alacak Devri" ? "bg-emerald-600 hover:bg-emerald-700" :
                actionModal.type === "devir" ? "bg-red-600 hover:bg-red-700" :
                "bg-orange-500 hover:bg-orange-600"
              }`}
            >
              Kaydet
            </button>
          </div>
        </form>
      </Modal>

      {/* ════ SLIDE-OVER INVOICE DETAIL DRAWER ════ */}
      {isInvoiceDrawerOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 overflow-hidden no-print">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsInvoiceDrawerOpen(false)} />
          
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col h-full transform transition-all duration-300 animate-in slide-in-from-right duration-300">
              
              {/* Slide-over header */}
              <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="font-black text-slate-900 text-base">Fatura Detayı</h3>
                  <p className="text-xs text-slate-500 mt-1 font-bold">Belge ID: {selectedInvoice.id}</p>
                </div>
                <button 
                  onClick={() => setIsInvoiceDrawerOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Slide-over Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-700">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Cari Hesap Unvanı</p>
                    <p className="font-extrabold text-slate-800 mt-1">{selectedInvoice.currentAccount?.name}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Belge Türü</p>
                    <p className="font-extrabold text-slate-800 mt-1">{selectedInvoice.type}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Düzenleme Tarihi</p>
                    <p className="font-bold text-slate-800 mt-1">{new Date(selectedInvoice.date).toLocaleDateString("tr-TR")}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Vade Tarihi</p>
                    <p className="font-bold text-slate-800 mt-1">{new Date(selectedInvoice.dueDate).toLocaleDateString("tr-TR")}</p>
                  </div>
                </div>

                {/* Items breakdown table */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800 text-xs">Fatura Satırları</h4>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-xs text-left min-w-[480px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                        <tr>
                          <th className="px-3 py-2.5">Ürün / Hizmet</th>
                          <th className="px-3 py-2.5 text-center">Miktar</th>
                          <th className="px-3 py-2.5 text-right">Birim Fiyat</th>
                          <th className="px-3 py-2.5 text-center">KDV</th>
                          <th className="px-3 py-2.5 text-right">Toplam</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedInvoice.invoiceItems?.map((item: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50/10">
                            <td className="px-3 py-2 font-bold text-slate-800">{item.name}</td>
                            <td className="px-3 py-2 text-center text-slate-600 font-bold">{item.quantity} Adet</td>
                            <td className="px-3 py-2 text-right text-slate-700">{formatCurrency(item.unitPrice, activeAccount?.currency || "TRY")}</td>
                            <td className="px-3 py-2 text-center text-slate-500">%{item.vatRate || 18}</td>
                            <td className="px-3 py-2 text-right font-black text-slate-800">{formatCurrency(item.totalAmount, activeAccount?.currency || "TRY")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tax summary */}
                <div className="flex justify-end pt-3">
                  <div className="w-64 space-y-1.5 text-xs bg-slate-50 p-4 border border-slate-200 rounded-2xl">
                    <div className="flex justify-between font-bold text-slate-600">
                      <span>Ara Toplam:</span>
                      <span>{formatCurrency(selectedInvoice.totalAmount - selectedInvoice.taxAmount, activeAccount?.currency || "TRY")}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>KDV Toplamı:</span>
                      <span>{formatCurrency(selectedInvoice.taxAmount, activeAccount?.currency || "TRY")}</span>
                    </div>
                    <div className="border-t border-slate-200 my-1"></div>
                    <div className="flex justify-between font-black text-slate-900 text-sm">
                      <span>Genel Toplam:</span>
                      <span>{formatCurrency(selectedInvoice.totalAmount, activeAccount?.currency || "TRY")}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide-over footer actions */}
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
                <span className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase ${
                  selectedInvoice.status === "Gönderildi" ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700"
                }`}>
                  Fatura Durumu: {selectedInvoice.status}
                </span>
                
                <button
                  onClick={() => {
                    toast.success("Fatura PDF formatında indirme kuyruğuna alındı.");
                    setIsInvoiceDrawerOpen(false);
                  }}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4" /> PDF Olarak İndir
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* SİPARİŞ DETAYI MODALI */}
      {selectedOrderDetail && (() => {
        const ord = selectedOrderDetail;
        const rawSummary = String(ord.summary || "");
        const carrierMatch = rawSummary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
        const cargoName = ord.cargoCompany || (carrierMatch ? carrierMatch[1].trim() : "Standart Kargo");
        const trackingCode = ord.trackingNo || (carrierMatch && carrierMatch[2] ? carrierMatch[2].trim() : "—");
        const cleanSummary = rawSummary.replace(/^\[[^\]]+\]\s*/, "").trim();

        const extractMeasureTag = (text: string, explicit?: string) => {
          const exp = String(explicit || "").trim();
          if (exp) {
            const cleaned = text.replace(new RegExp(`\\s*[\\[\\(]${exp.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}[\\]\\)]`, "i"), "").trim();
            return { cleanName: cleaned || text, measure: exp };
          }
          const m = text.match(/\s*[\[\(](\d+(?:[.,]\d+)?\s*(?:gr|g|kg|ml|lt|l|adet|paket|kavanoz))[\]\)]/i);
          if (m) {
            return {
              cleanName: text.replace(m[0], "").trim(),
              measure: m[1].trim(),
            };
          }
          return { cleanName: text.trim(), measure: "" };
        };

        type DisplayOrderItem = {
          name: string;
          measure: string;
          qty: number;
          unitPrice: number;
          lineTotal: number;
          truncated?: boolean;
        };

        let parsedItems: DisplayOrderItem[] = [];
        if (Array.isArray(ord.items) && ord.items.length > 0) {
          parsedItems = ord.items
            .filter((it: any) => it && (it.name || it.productName || it.title))
            .map((it: any) => {
              const qty = Math.max(1, Number(it.quantity || it.qty || 1));
              const rawName = String(it.name || it.productName || it.title || "Ürün").trim();
              const explicit = String(it.variantLabel || it.weight || it.unit || "").trim();
              const { cleanName, measure } = extractMeasureTag(rawName, explicit);
              const unitPrice = Number(it.price ?? it.unitPrice ?? 0);
              return {
                name: cleanName,
                measure,
                qty,
                unitPrice,
                lineTotal: unitPrice > 0 ? unitPrice * qty : 0,
              };
            });
        } else if (cleanSummary) {
          // Virgül içeren ürün adlarını bölmemek için "(Adet)" sonlarından ayrıştır
          const tokens = cleanSummary
            .split(/(?<=\(\d+\))\s*,\s*/)
            .map((s) => s.trim())
            .filter(Boolean);
          parsedItems = tokens.map((part) => {
            const m = part.match(/^(.+?)\s*\((\d+)\)\s*$/);
            const rawPartName = m ? m[1].trim() : part;
            const qty = m ? Number(m[2]) : 1;
            const { cleanName, measure } = extractMeasureTag(rawPartName);
            const looksTruncated = !m && rawSummary.length >= 188;
            return {
              name: cleanName,
              measure,
              qty,
              unitPrice: 0,
              lineTotal: 0,
              truncated: looksTruncated,
            };
          });
        }

        const hasItemPrices = parsedItems.some((it) => it.unitPrice > 0 || it.lineTotal > 0);
        const ordTotalNum = Number(ord.total || 0);
        const ordShippingNum = Number(ord.shippingFee || 0);
        const computedSubtotal = hasItemPrices
          ? parsedItems.reduce((sum, it) => sum + it.lineTotal, 0)
          : Math.max(0, ordTotalNum - ordShippingNum);

        const ordNo = String(ord.orderNumber || ord.id || "").toUpperCase();
        const ordDateStr = ord.date
          ? new Date(ord.date).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
          : "—";

        const rawMethod = String(ord.method || "Belirtilmedi");
        const formattedMethod = rawMethod
          .replace(/\(card\)/gi, "(3D Secure)")
          .replace(/\(eft\)/gi, "(Havale / EFT)");

        const rawPhone = String(activeAccount?.phone || "").replace(/\D/g, "");
        const formattedPhone =
          rawPhone.length === 10
            ? `0${rawPhone.slice(0, 3)} ${rawPhone.slice(3, 6)} ${rawPhone.slice(6, 8)} ${rawPhone.slice(8, 10)}`
            : rawPhone.length === 11 && rawPhone.startsWith("0")
            ? `${rawPhone.slice(0, 4)} ${rawPhone.slice(4, 7)} ${rawPhone.slice(7, 9)} ${rawPhone.slice(9, 11)}`
            : rawPhone.length === 12 && rawPhone.startsWith("90")
            ? `0${rawPhone.slice(2, 5)} ${rawPhone.slice(5, 8)} ${rawPhone.slice(8, 10)} ${rawPhone.slice(10, 12)}`
            : activeAccount?.phone || "";

        const deliveryAddress = String(ord.address || activeAccount?.address || "").trim();

        return (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setSelectedOrderDetail(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-widest text-orange-300 font-bold">Sipariş Detayı</p>
                  <h3 className="text-base font-black truncate">#{ordNo}</h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                    ord.status === "Yeni" ? "bg-blue-500/20 text-blue-200 border border-blue-400/30" :
                    ord.status === "Ödeme Onaylandı" || ord.status === "Tamamlandı" ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30" :
                    ord.status === "İptal Edildi" || ord.status === "İptal" ? "bg-rose-500/20 text-rose-200 border border-rose-400/30" :
                    "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                  }`}>
                    {ord.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderDetail(null)}
                    className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
                {/* Info grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Müşteri / Cari</p>
                    <p className="font-extrabold text-slate-900 text-sm capitalize">{activeAccount?.name || "—"}</p>
                    {activeAccount?.cariKod && (
                      <p className="text-[11px] font-mono font-bold text-orange-600">{activeAccount.cariKod}</p>
                    )}
                    {formattedPhone && <p className="text-slate-600 font-medium">{formattedPhone}</p>}
                    {activeAccount?.email && <p className="text-slate-500 truncate">{activeAccount.email}</p>}
                    {deliveryAddress && (
                      <div className="pt-1.5 mt-1 border-t border-slate-200/70">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Teslimat Adresi</span>
                        <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{deliveryAddress}</p>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-2">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Sipariş &amp; Lojistik</p>
                    <div className="flex justify-between gap-2"><span className="text-slate-500">Tarih:</span><span className="font-bold text-slate-800 text-right">{ordDateStr}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-slate-500">Ödeme:</span><span className="font-bold text-slate-800 text-right">{formattedMethod}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-slate-500">Kanal:</span><span className="font-bold text-slate-800 text-right">{ord.type || "B2C"}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-slate-500">Kargo:</span><span className="font-bold text-slate-800 text-right">{cargoName}</span></div>
                    {trackingCode !== "—" && (
                      <div className="flex justify-between gap-2"><span className="text-slate-500">Takip No:</span><span className="font-mono font-bold text-orange-600 text-right">{trackingCode}</span></div>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Sipariş Kalemleri</h4>
                  <div className="border border-slate-200 rounded-lg overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="px-4 py-2.5">Ürün / Açıklama</th>
                          <th className="px-3 py-2.5 text-center w-24">Ölçü</th>
                          <th className="px-3 py-2.5 text-center w-16">Adet</th>
                          {hasItemPrices && (
                            <>
                              <th className="px-3 py-2.5 text-right w-24">Birim Fiyat</th>
                              <th className="px-4 py-2.5 text-right w-24">Tutar</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedItems.length > 0 ? (
                          parsedItems.map((it, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-bold text-slate-800">
                                <span>{it.name}</span>
                                {it.truncated && (
                                  <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded">
                                    Kısmi özet
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                {it.measure ? (
                                  <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 rounded-md whitespace-nowrap">
                                    {it.measure}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center font-black text-slate-700">{it.qty}</td>
                              {hasItemPrices && (
                                <>
                                  <td className="px-3 py-2.5 text-right text-slate-600 font-medium whitespace-nowrap">
                                    {it.unitPrice > 0 ? formatCurrency(it.unitPrice, activeAccount?.currency || "TRY") : "—"}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-bold text-slate-900 whitespace-nowrap">
                                    {it.lineTotal > 0 ? formatCurrency(it.lineTotal, activeAccount?.currency || "TRY") : "—"}
                                  </td>
                                </>
                              )}
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={hasItemPrices ? 5 : 3} className="px-4 py-3 text-slate-500">
                              {rawSummary || "Sipariş içeriği belirtilmemiş."}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="w-full sm:w-72 p-4 bg-orange-50/70 border border-orange-200/80 rounded-lg space-y-1.5">
                    {computedSubtotal > 0 && ordShippingNum > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Ürün Ara Toplamı:</span>
                        <span className="font-bold">{formatCurrency(computedSubtotal, activeAccount?.currency || "TRY")}</span>
                      </div>
                    )}
                    {ordShippingNum > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Kargo Ücreti:</span>
                        <span className="font-bold">{formatCurrency(ordShippingNum, activeAccount?.currency || "TRY")}</span>
                      </div>
                    )}
                    <div className={`flex justify-between items-center text-sm font-black text-slate-900 ${ordShippingNum > 0 ? "pt-1.5 border-t border-orange-200/70" : ""}`}>
                      <span>Genel Toplam:</span>
                      <span className="text-orange-600">{formatCurrency(ordTotalNum, activeAccount?.currency || "TRY")}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2 shrink-0">
                <a
                  href={`/admin/orders?search=${encodeURIComponent(ordNo)}`}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-md text-xs font-bold transition shadow-xs"
                >
                  Sipariş Yönetiminde Aç
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetail(null)}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-md text-xs font-bold transition cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
