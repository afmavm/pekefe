"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import {
  Search, Eye, ShoppingCart, X, Package, 
  Truck, User, FileText, CheckCircle2, Printer, 
  ArrowUpDown, ChevronLeft, ChevronRight, ChevronDown,
  Clock, Mail, Phone, MapPin, Award, Headset, 
  UserCheck, ShieldCheck, BadgePercent, Layers, Check,
  Filter, RotateCcw, Columns, KanbanSquare, 
  List, MessageSquare, Send, UserMinus, FileDown, 
  SendHorizontal, Calendar, CreditCard, Ban, Scale, Inbox
} from "lucide-react";
import { useFinance, CurrentAccount } from "@/context/FinanceContext";
import { useOrders, Order } from "@/context/OrderContext";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Import Server Actions
import { 
  updateOrderStatusAction, 
  cancelOrderAction,
  bulkCancelOrdersAction,
  bulkUpdateOrderStatusAction, 
  bulkGenerateInvoicesAction,
  getFulfillmentDetailsAction,
  createInvoiceAndWaybillAction
} from "../server/orderActions";

interface SavedFilter {
  name: string;
  searchTerm: string;
  statusFilter: string;
  clientType: string;
  paymentMethod: string;
}

export default function OrderCommandCenter() {
  const { type } = useParams();
  const { orders, refreshOrders } = useOrders();
  const { accounts } = useFinance();

  // View Mode: 'list' or 'kanban'
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  // Search & Basic Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [clientTypeFilter, setClientTypeFilter] = useState("Tümü"); // B2B, B2C
  const [paymentFilter, setPaymentFilter] = useState("Tümü"); // Havale, Kredi Kartı, Cari
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  // Saved Filters
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([
    { name: "Bekleyen Havaleler", searchTerm: "", statusFilter: "Yeni", clientType: "Tümü", paymentMethod: "Havale" },
    { name: "Hazırlanan B2B Siparişler", searchTerm: "", statusFilter: "Hazırlanıyor", clientType: "B2B", paymentMethod: "Tümü" }
  ]);
  const [newFilterName, setNewFilterName] = useState("");

  // Pagination & Sorting States
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(10);
  const [sortField, setSortField] = useState<keyof Order>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Columns visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    orderNumber: true,
    client: true,
    summary: true,
    logistic: true,
    amount: true,
    status: true
  });
  const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
  const [isExcelDropdownOpen, setIsExcelDropdownOpen] = useState(false);
  const [isPdfDropdownOpen, setIsPdfDropdownOpen] = useState(false);

  // Selection States
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());

  // Slide-over Sheet / Drawer State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeDrawerTab, setActiveDrawerTab] = useState<"general" | "items" | "client" | "logistic" | "timeline">("general");

  // Actions Loader States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);

  // Cancellation Modal State
  const [cancelModal, setCancelModal] = useState<{
    isOpen: boolean;
    orderId: string | null;
    orderNumber: string | null;
    isBulk: boolean;
    reason: string;
  }>({
    isOpen: false,
    orderId: null,
    orderNumber: null,
    isBulk: false,
    reason: "",
  });

  // Invoices for slide-over drawer
  const [orderInvoices, setOrderInvoices] = useState<any[]>([]);
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(false);

  // AI Assistant States
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState<any[]>([
    { role: "assistant", content: "Merhaba! PEKEFE Geleneksel & Doğal Lezzetler Akıllı Lojistik & Sipariş Asistanıyım. Sipariş havuzundaki kritik riskleri analiz edebilir, en çok satan yöresel ürünlernı raporlayabilir veya cari durumları sorgulayabilirim. Nasıl yardımcı olabilirim?" }
  ]);

  // Settings
  const [cmsSettings, setCmsSettings] = useState<any>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) setCmsSettings(data);
      })
      .catch(err => console.error("Error loading CMS settings:", err));
  }, []);

  // Fetch invoices for slide-over drawer
  useEffect(() => {
    if (selectedOrder) {
      setIsLoadingInvoices(true);
      fetch(`/api/invoices?orderId=${selectedOrder.id}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setOrderInvoices(data);
        })
        .catch(err => console.error("Error loading order invoices:", err))
        .finally(() => setIsLoadingInvoices(false));
    } else {
      setOrderInvoices([]);
    }
  }, [selectedOrder]);

  const isB2B = Array.isArray(type) ? type[0] === "b2b" : type === "b2b";
  const isAll = Array.isArray(type) ? (!type[0] || type[0] === "all") : (!type || type === "all");
  const pageTitle = isAll ? "Tüm Siparişler" : (isB2B ? "B2B Bayi Siparişleri" : "B2C Perakende Satışlar");
  const primaryColor = cmsSettings?.primaryColor || "#f97316";

  // Reset page & selection on filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedRows(new Set());
  }, [searchTerm, statusFilter, clientTypeFilter, paymentFilter, type]);

  // Refresh orders on mount & honor ?search= query param
  useEffect(() => {
    refreshOrders();
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("search");
      if (q && q.trim()) {
        setSearchTerm(q.trim());
      }
    }
  }, []);

  // Auto-open matching order slide-over if ?search= exactly matches an order ID/orderNumber
  const autoOpenedQueryRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === "undefined" || !Array.isArray(orders) || orders.length === 0) return;
    const q = new URLSearchParams(window.location.search).get("search")?.trim();
    if (!q || autoOpenedQueryRef.current === q) return;
    const cleanQ = q.replace(/^#/, "").toUpperCase();
    const match = orders.find(
      (o) =>
        String(o.id || "").replace(/^#/, "").toUpperCase() === cleanQ ||
        String(o.orderNumber || "").replace(/^#/, "").toUpperCase() === cleanQ
    );
    if (match) {
      autoOpenedQueryRef.current = q;
      setSelectedOrder(match);
    }
  }, [orders]);

  // Ölçü / Gramaj çıkarıcı yardımcı (Örn: [500 gr], (1 kg), 700g, 850 gr)
  const extractMeasureFromName = (rawName: string, explicitMeasure?: string): { cleanName: string; measure: string } => {
    const trimmedExplicit = String(explicitMeasure || "").trim();
    if (trimmedExplicit) {
      const cleaned = rawName.replace(new RegExp(`\\s*[\\[\\(]${trimmedExplicit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\]\\)]`, 'i'), '').trim();
      return { cleanName: cleaned || rawName, measure: trimmedExplicit };
    }
    const bracketMatch = rawName.match(/\[([^\]]*(?:gr|g|kg|ml|lt|l|adet|paket|kavanoz|koli)[^\]]*)\]/i);
    if (bracketMatch) {
      return {
        cleanName: rawName.replace(bracketMatch[0], "").replace(/\s{2,}/g, " ").trim(),
        measure: bracketMatch[1].trim(),
      };
    }
    const inlineMatch = rawName.match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt))\b/i);
    if (inlineMatch) {
      return { cleanName: rawName.trim(), measure: inlineMatch[1].trim() };
    }
    return { cleanName: rawName.trim(), measure: "Standart Paket" };
  };

  // Parsing Summary to Receipts Helper (Öncelik 1: Gerçek order.items · Kargo asla ürün fiyatına oranlanmaz!)
  const parseOrderSummary = (
    summaryText: string,
    orderTotal?: number,
    rawItems?: any[],
    shippingFee?: number,
    cargoCompany?: string
  ) => {
    const safeShipping = Math.max(0, Number(shippingFee || 0));
    const appendShippingLine = (
      list: Array<{ name: string; measure: string; quantity: number; price: number; grossUnit?: number; taxRate: number; isShipping?: boolean }>
    ) => {
      if (safeShipping > 0 && !list.some((x) => x.isShipping || /kargo|sevkiyat/i.test(x.name))) {
        const netShip = Math.round((safeShipping / 1.20) * 100) / 100;
        list.push({
          name: cargoCompany ? `Kargo / Sevkiyat Bedeli (${cargoCompany})` : "Kargo / Sevkiyat Bedeli",
          measure: "Hizmet",
          quantity: 1,
          price: netShip,
          grossUnit: safeShipping,
          taxRate: 20,
          isShipping: true,
        });
      }
      return list;
    };

    // 1. Siparişin gerçek items dizisi varsa sitedeki birebir gerçek birim fiyat ve ölçü/varyant kullan
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      const mapped = rawItems
        .filter((it) => it && (it.name || it.productName))
        .map((it) => {
          const quantity = Math.max(1, Number(it.quantity || 1));
          const rawName = String(it.name || it.productName || "PEKEFE Ürün").trim();
          const isCargo = /kargo|sevkiyat|hizmet/i.test(rawName);
          const taxRate = Number(it.vatRate ?? it.taxRate ?? (isCargo ? 20 : 1));
          const grossUnit = Number(it.price ?? it.unitPrice ?? 0);
          const netUnit = grossUnit > 0 ? Math.round((grossUnit / (1 + taxRate / 100)) * 100) / 100 : 0;
          const explicitMeasure = String(it.variantLabel || it.weight || it.unit || "").trim();
          const { cleanName, measure } = extractMeasureFromName(rawName, explicitMeasure);
          return {
            name: cleanName,
            measure,
            quantity,
            price: netUnit,
            grossUnit,
            taxRate,
            isShipping: isCargo,
          };
        });
      if (mapped.length > 0 && mapped.some((m) => m.price > 0)) {
        return appendShippingLine(mapped);
      }
    }

    if (!summaryText) return appendShippingLine([]);

    const cleanSummary = summaryText.replace(/^\[[^\]]+\]\s*/, "");
    let processedSummary = cleanSummary;
    const platformMatch = cleanSummary.match(/^(?:\d+\s*-\s*)(.*)/);
    if (platformMatch) {
      processedSummary = platformMatch[1];
    }

    const parts = processedSummary.split(/,\s*/);
    const items: Array<{ name: string; measure: string; quantity: number; price: number; taxRate: number; isShipping?: boolean }> = [];

    for (const part of parts) {
      const trimmedPart = part.trim();
      if (!trimmedPart) continue;

      let name = trimmedPart;
      let quantity = 1;

      const parentheseMatch = trimmedPart.match(/(.+)\s*\((\d+)\)$/);
      const prefixMatch = trimmedPart.match(/^(\d+)\s*[xX*]\s*(.+)/);
      const suffixMatch = trimmedPart.match(/(.+?)\s*[xX*]\s*(\d+)$/);

      if (parentheseMatch) {
        name = parentheseMatch[1].trim();
        quantity = parseInt(parentheseMatch[2], 10);
      } else if (prefixMatch) {
        quantity = parseInt(prefixMatch[1], 10);
        name = prefixMatch[2].trim();
      } else if (suffixMatch) {
        name = suffixMatch[1].trim();
        quantity = parseInt(suffixMatch[2], 10);
      }

      const { cleanName, measure } = extractMeasureFromName(name);
      const isCargo = /kargo|sevkiyat|hizmet/i.test(cleanName);
      items.push({
        name: cleanName,
        measure,
        quantity,
        price: 100,
        taxRate: isCargo ? 20 : 1,
        isShipping: isCargo,
      });
    }

    // Kargo bedelini kesinlikle ürün tutarından düş; kargo ürün birim fiyatlarına oranlanmasın!
    const productGrossTotal = Math.max(0, Number(orderTotal || 0) - safeShipping);
    if (productGrossTotal > 0 && items.length > 0) {
      const avgTaxRate = items[0]?.taxRate ?? 1;
      const targetSubtotal = Math.round((productGrossTotal / (1 + avgTaxRate / 100)) * 100) / 100;
      const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

      if (totalQty > 0) {
        let calculatedSubtotal = 0;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (i === items.length - 1) {
            const remainingSubtotal = Math.max(0, targetSubtotal - calculatedSubtotal);
            item.price = Math.round((remainingSubtotal / item.quantity) * 100) / 100;
          } else {
            item.price = Math.round((targetSubtotal / totalQty) * 100) / 100;
            calculatedSubtotal += item.price * item.quantity;
          }
        }
      }
    }

    return appendShippingLine(items);
  };

  // Kuruşu kuruşuna tutarlı Ara Toplam + KDV = Genel Toplam hesaplayıcı
  const calculateTaxBreakdown = (
    items: Array<{ price: number; grossUnit?: number; quantity: number; taxRate?: number; isShipping?: boolean }>,
    orderAmount?: number
  ) => {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const subtotal = r2(items.reduce((s, it) => s + r2(it.price * it.quantity), 0));

    const calcRateVat = (filterFn: (rate: number) => boolean) => {
      const group = items.filter((it) => filterFn(it.taxRate ?? (it.isShipping ? 20 : 1)));
      if (group.length === 0) return 0;
      const groupNet = r2(group.reduce((s, it) => s + r2(it.price * it.quantity), 0));
      const hasGross = group.every((it) => typeof it.grossUnit === "number" && it.grossUnit > 0);
      if (hasGross) {
        const groupGross = r2(group.reduce((s, it) => s + r2((it.grossUnit || 0) * it.quantity), 0));
        return r2(Math.max(0, groupGross - groupNet));
      }
      return r2(group.reduce((s, it) => s + (r2(it.price * it.quantity) * (it.taxRate ?? 1)) / 100, 0));
    };

    let vat1 = calcRateVat((r) => r === 1);
    const vat20 = calcRateVat((r) => r === 20);
    const vatOther = calcRateVat((r) => r !== 1 && r !== 20);
    let totalVat = r2(vat1 + vat20 + vatOther);
    const grandTotal = orderAmount && orderAmount > 0 ? r2(orderAmount) : r2(subtotal + totalVat);

    // 1 kuruşluk yuvarlama farkı kalırsa KDV (%1) kaleminde dengele (Ara Toplam + KDV === Genel Toplam)
    const drift = r2(grandTotal - r2(subtotal + totalVat));
    if (Math.abs(drift) > 0 && Math.abs(drift) <= 0.05) {
      if (vat1 > 0) {
        vat1 = r2(vat1 + drift);
        totalVat = r2(vat1 + vat20 + vatOther);
      }
    }

    return { subtotal, vat1, vat20, vatOther, totalVat, grandTotal };
  };

  const calculateLogisticDetails = (summaryText: string, parsedItems?: { name: string; measure?: string; quantity: number }[]) => {
    const items = parsedItems && parsedItems.length > 0 ? parsedItems : parseOrderSummary(summaryText);
    if (!items || items.length === 0) {
      return { koli: 1, netWeight: 0.5, weight: 1.0, desi: 1.0, totalPieces: 1 };
    }

    let totalNetWeight = 0;
    let totalWeight = 0;
    let totalVolumeDesi = 0;
    let totalPieces = 0;

    for (const item of items) {
      const q = item.quantity || 1;
      totalPieces += q;
      const combined = `${item.name || ""} ${item.measure || ""}`.toLowerCase();
      const isGlassJar = /cam|kavanoz|şişe|sise|pekmez|bal|reçel|recel/.test(combined);

      // Akıllı Gramaj ve Ağırlık Tespiti (Ürün adı + Ölçü/Varyant birlikte: 500 Gr, 850g, 1 Kg, 700ml)
      const kgMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);
      const grMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:gr|gram|g)\b/i);
      const ltMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:lt|litre)\b/i);
      const mlMatch = combined.match(/(\d+)\s*ml\b/i);

      let netKg = 0.6;
      if (kgMatch) {
        netKg = parseFloat(kgMatch[1].replace(",", "."));
      } else if (grMatch) {
        netKg = parseFloat(grMatch[1].replace(",", ".")) / 1000;
      } else if (ltMatch) {
        netKg = parseFloat(ltMatch[1].replace(",", ".")) * 1.15;
      } else if (mlMatch) {
        netKg = (parseInt(mlMatch[1], 10) / 1000) * 1.15;
      } else if (combined.includes("pekmez") || combined.includes("bal")) {
        netKg = 0.85;
      } else if (combined.includes("pestil") || combined.includes("köme") || combined.includes("kome")) {
        netKg = 0.5;
      }

      // Gerçekçi brüt ağırlık: net gramaj + ambalaj darası (cam kavanoz + koruyucu patpat ~0.30kg, vakum/kutu ~0.08kg)
      const tareKg = isGlassJar ? (netKg >= 2 ? 0.45 : 0.30) : (netKg >= 2 ? 0.20 : 0.08);
      const itemWeight = netKg + tareKg;
      // Hacimsel desi: cam kavanoz koruyucu ambalajla ~1.05x, kuru gıda kutusu ~0.9x
      const itemDesi = isGlassJar ? Math.max(0.6, itemWeight * 1.05) : Math.max(0.4, itemWeight * 0.9);

      totalNetWeight += netKg * q;
      totalWeight += itemWeight * q;
      totalVolumeDesi += itemDesi * q;
    }

    // Dış oluklu kargo kolisi + koruyucu dolgu darası (+0.25 kg)
    totalWeight += 0.25;
    // Türkiye kargo standartlarında faturalandırılan desi = max(hacimsel desi, brüt ağırlık kg)
    const effectiveDesi = Math.max(totalVolumeDesi, totalWeight);
    const koli = (effectiveDesi > 15 || totalWeight > 20) ? Math.ceil(Math.max(effectiveDesi / 15, totalWeight / 20)) : 1;

    return {
      koli,
      netWeight: Math.max(0.1, Math.round(totalNetWeight * 100) / 100),
      weight: Math.max(0.5, Math.round(totalWeight * 10) / 10),
      desi: Math.max(0.5, Math.round(effectiveDesi * 10) / 10),
      totalPieces: Math.max(1, totalPieces)
    };
  };

  // Find corresponding finance account
  const findClientAccount = (clientName: string): CurrentAccount | undefined => {
    return accounts.find(
      a => a.name.toLowerCase() === clientName.toLowerCase() ||
           a.email?.toLowerCase() === clientName.toLowerCase()
    );
  };

  // Checkbox functions
  const toggleSelectRow = (id: string) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (visibleOrders: Order[]) => {
    const allSelected = visibleOrders.length > 0 && visibleOrders.every(o => selectedRows.has(o.id));
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (allSelected) {
        visibleOrders.forEach(o => next.delete(o.id));
      } else {
        visibleOrders.forEach(o => next.add(o.id));
      }
      return next;
    });
  };

  // Sorting Handler
  const handleSort = (field: keyof Order) => {
    if (sortField === field) {
      setSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const normalizeTrStatus = (status?: string) => {
    if (!status) return "";
    return String(status)
      .replace(/İ/g, "i")
      .replace(/I/g, "ı")
      .toLocaleLowerCase("tr-TR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  };

  const isCancelled = (status?: string) => {
    const s = normalizeTrStatus(status);
    return s.includes("iptal") || s.includes("cancel");
  };

  const isReturned = (status?: string) => {
    const s = normalizeTrStatus(status);
    return s.includes("iade") || s.includes("refund");
  };

  // Metrikler & KPI'lar
  const metrics = useMemo(() => {
    const relevant = orders.filter((o) => isAll ? true : (isB2B ? o.type === "B2B" : o.type === "B2C"));
    const activeOrders = relevant.filter(o => !isCancelled(o.status) && !isReturned(o.status));
    const totalVolume = activeOrders.reduce((sum, o) => sum + (Number(o.amount || (o as any).total) || 0), 0);
    const totalCount = activeOrders.length;
    const cancelledCount = relevant.filter(o => isCancelled(o.status)).length;
    const returnsCount = relevant.filter(o => isReturned(o.status)).length;
    const avgBasket = totalCount > 0 ? Math.round(totalVolume / totalCount) : 0;
    
    return {
      totalVolume,
      totalCount,
      allCount: relevant.length,
      cancelledCount,
      returnsCount,
      processing: activeOrders.filter((o) => o.status === "Hazırlanıyor").length,
      shipped: activeOrders.filter((o) => o.status === "Kargolandı" || (o.status as any) === "Kargoya Verildi").length,
      pendingTransfers: activeOrders.filter((o) => o.status === "Yeni" && o.method?.toLowerCase().includes("havale")).length,
      avgBasket,
      activeDealers: new Set(activeOrders.filter(o => o.type === "B2B").map(o => o.client)).size,
    };
  }, [orders, isAll, isB2B]);

  // Filtering & Sorting logic
  const filteredAndSortedOrders = useMemo(() => {
    const matches = orders.filter((order) => {
      const matchesType = isAll ? true : (isB2B ? order.type === "B2B" : order.type === "B2C");
      const matchSearch = order.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.summary.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchStatus = true;
      if (statusFilter === "Tümü") {
        matchStatus = true;
      } else if (statusFilter === "Aktif") {
        matchStatus = !isCancelled(order.status) && !isReturned(order.status);
      } else if (statusFilter === "İptal Edildi" || statusFilter === "İptal") {
        matchStatus = isCancelled(order.status);
      } else if (statusFilter === "İade" || statusFilter === "İade Talebi" || statusFilter === "İade Tamamlandı") {
        matchStatus = isReturned(order.status);
      } else {
        matchStatus = order.status === statusFilter;
      }
      
      let matchClientType = true;
      if (clientTypeFilter !== "Tümü") {
        matchClientType = order.type === clientTypeFilter;
      }

      let matchPayment = true;
      if (paymentFilter !== "Tümü") {
        matchPayment = order.method?.toLowerCase().includes(paymentFilter.toLowerCase()) || false;
      }
      
      return matchesType && matchSearch && matchStatus && matchClientType && matchPayment;
    });

    const parseOrderTimestamp = (o: any): number => {
      if (o?.createdAt) {
        const t = new Date(o.createdAt).getTime();
        if (!isNaN(t)) return t;
      }
      const raw = String(o?.date || "").trim();
      // Match DD.MM.YYYY HH:mm or DD.MM.YYYY
      const trMatch = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
      if (trMatch) {
        const [, dd, mm, yyyy, hh = "00", min = "00"] = trMatch;
        return new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:00`).getTime();
      }
      const fallback = new Date(raw).getTime();
      return isNaN(fallback) ? 0 : fallback;
    };

    return [...matches].sort((a, b) => {
      if (sortField === "date") {
        const timeA = parseOrderTimestamp(a);
        const timeB = parseOrderTimestamp(b);
        return sortDirection === "asc" ? timeA - timeB : timeB - timeA;
      }

      let valA = a[sortField] ?? "";
      let valB = b[sortField] ?? "";

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [orders, isAll, isB2B, searchTerm, statusFilter, clientTypeFilter, paymentFilter, sortField, sortDirection]);

  // Paginated visible list
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredAndSortedOrders.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredAndSortedOrders, currentPage, rowsPerPage]);

  const totalPages = Math.ceil(filteredAndSortedOrders.length / rowsPerPage);

  // Single Status Update
  const handleUpdateStatus = async (orderId: string, status: Order["status"]) => {
    setIsActionPending(true);
    const result = await updateOrderStatusAction(orderId, status);
    setIsActionPending(false);
    
    if (result.success) {
      toast.success("Sipariş durumu başarıyla güncellendi.");
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, status } : null);
      }
      refreshOrders();
    } else {
      toast.error(result.error || "Güncelleme sırasında bir hata oluştu.");
    }
  };

  // Bank Transfer Payment Confirmation & Financial Collection
  const handleConfirmPaymentAndCollection = async (orderId: string, nextStatus: Order["status"] = "Ödeme Onaylandı") => {
    setIsActionPending(true);
    try {
      const res = await fetch("/api/orders/confirm-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, nextStatus }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Ödeme onaylandı ve tahsilat işlemi veritabanına kaydedildi.");
        if (selectedOrder?.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
        }
        await refreshOrders();
      } else {
        toast.error(result.error || "Ödeme onayı işlenemedi.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Ödeme onayı sırasında hata oluştu.");
    } finally {
      setIsActionPending(false);
    }
  };

  // Cancellation Handlers
  const handleOpenCancelModal = (orderId: string, orderNumber: string) => {
    setCancelModal({
      isOpen: true,
      orderId,
      orderNumber,
      isBulk: false,
      reason: "",
    });
  };

  const handleOpenBulkCancelModal = () => {
    if (selectedRows.size === 0) return;
    setCancelModal({
      isOpen: true,
      orderId: null,
      orderNumber: `${selectedRows.size} Adet Seçili Sipariş`,
      isBulk: true,
      reason: "",
    });
  };

  const handleConfirmCancel = async () => {
    setIsActionPending(true);
    try {
      if (cancelModal.isBulk) {
        const ids = Array.from(selectedRows);
        const orderItems = ids.map(id => {
          const found = orders.find(o => o.id === id);
          return { id, orderNumber: found?.orderNumber || id };
        });
        const res = await fetch("/api/orders/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderItems, orderIds: ids, reason: cancelModal.reason }),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          toast.success(`${result.succeededCount ?? ids.length} adet sipariş iptal edildi ve müşterilere bilgilendirme e-postası gönderildi.`);
          setSelectedRows(new Set());
          await refreshOrders();
        } else if (res.ok && result.partial) {
          toast.warning(`${result.succeededCount} sipariş iptal edildi, ${result.failedCount} sipariş iptal edilemedi (${result.failed?.[0]?.error || result.failed?.[0]?.id || "hata"}).`);
          setSelectedRows(new Set());
          await refreshOrders();
        } else {
          toast.error(result.error || "Toplu iptal işlemi başarısız oldu.");
        }
      } else if (cancelModal.orderId) {
        const res = await fetch("/api/orders/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: cancelModal.orderId,
            orderNumber: cancelModal.orderNumber || cancelModal.orderId,
            reason: cancelModal.reason,
          }),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          toast.success("Sipariş iptal edildi, stok/cari güncellendi ve müşteriye bilgilendirme e-postası gönderildi.");
          if (selectedOrder?.id === cancelModal.orderId) {
            setSelectedOrder(prev => prev ? { ...prev, status: "İptal Edildi" } : null);
          }
          await refreshOrders();
        } else {
          toast.error(result.error || "İptal işlemi başarısız oldu.");
        }
      }
    } catch (err: any) {
      toast.error(err.message || "İptal sırasında hata oluştu.");
    } finally {
      setIsActionPending(false);
      setCancelModal({ isOpen: false, orderId: null, orderNumber: null, isBulk: false, reason: "" });
    }
  };

  // Bulk Invoicing
  const handleBulkGenerateInvoices = async () => {
    const selectedOrders = orders.filter(o => 
      selectedRows.has(o.id) || 
      (o.orderNumber && selectedRows.has(o.orderNumber))
    );
    
    if (selectedOrders.length === 0) {
      toast.error("Lütfen faturalandırmak için en az bir sipariş seçiniz.");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazıcı penceresi engellendi. Tarayıcınızdan pop-up izni veriniz.");
      return;
    }

    const rawCompanyName = String(cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER").trim();
    const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
    const companyAddress = cmsSettings?.contactAddress || "Çamlıca Mah. No:00 İspir / Erzurum";
    const companyPhone = cmsSettings?.contactPhone || cmsSettings?.companyGsm || "+90 534 270 91 40";
    const companyEmail = cmsSettings?.contactEmail || "info@pekefe.com";
    const companyTaxNo = cmsSettings?.companyTaxNo || "3250088534";
    const logoUrl = cmsSettings?.logoUrl || "/logo.png";
    const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;
    const fmtTry = (v: number) => Number(v || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const invoicesHtml = selectedOrders.map(order => {
      const clientAcc = findClientAccount(order.client);
      const orderShipping = Math.max(0, Number((order as any).shippingFee || 0));
      let receiptItems = parseOrderSummary(
        order.summary,
        order.amount,
        (order as any).items,
        orderShipping,
        (order as any).cargoCompany
      );
      if (!receiptItems || receiptItems.length === 0) {
        const netFallback = Math.round(((order.amount || 0) / 1.01) * 100) / 100;
        receiptItems = [{ name: order.summary || "PEKEFE Geleneksel Ürün", measure: "Standart Paket", quantity: 1, price: netFallback, taxRate: 1 }];
      }

      const { subtotal, vat1, vat20, vatOther, totalVat, grandTotal } = calculateTaxBreakdown(receiptItems, order.amount);

      const itemsRowsHtml = receiptItems.map((item, idx) => `
        <tr style="border-bottom: 1px solid #f1f5f9; background-color: ${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
          <td style="padding: 12px 10px; font-weight: 700; font-size: 12px; color: #1e293b;">${item.name}</td>
          <td style="padding: 12px 10px; text-align: center; font-size: 11px; color: #475569; font-weight: 700;">${item.measure || "Standart Paket"}</td>
          <td style="padding: 12px 10px; text-align: center; font-size: 12px; color: #475569; font-weight: 600;">${item.quantity} Adet</td>
          <td style="padding: 12px 10px; text-align: center; font-size: 11px; color: #64748b; font-weight: 600;">%${item.taxRate ?? 1}</td>
          <td style="padding: 12px 10px; text-align: right; font-size: 12px; color: #475569; font-weight: 600;">₺${fmtTry(item.price)}</td>
          <td style="padding: 12px 10px; text-align: right; font-size: 12px; font-weight: 800; color: #1e293b;">₺${fmtTry(item.price * item.quantity)}</td>
        </tr>
      `).join("");

      const clientAddress = order.address || clientAcc?.address || "Adres bilgisi girilmemiştir.";
      const clientPhone = order.phone || clientAcc?.phone || "Belirtilmedi";
      const clientEmail = order.email || clientAcc?.email || "Belirtilmedi";

      return `
        <div class="card" style="padding: 40px; border: 1px solid #e2e8f0; border-radius: 20px; margin: 20px auto; max-width: 800px; background: #fff; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.04); page-break-after: always; box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid ${primaryColor}; padding-bottom: 20px; margin-bottom: 25px;">
            <div style="display: flex; align-items: center; gap: 16px;">
              <img src="${fullLogoUrl}" alt="PEKEFE" style="max-height: 55px; max-width: 140px; object-fit: contain;" onerror="this.style.display='none'" />
              <div>
                <h2 style="margin: 0; font-family: 'Outfit', sans-serif; font-size: 18px; font-weight: 900; color: #1e293b; letter-spacing: -0.5px;">${companyName.toUpperCase()}</h2>
                <p style="margin: 4px 0 0 0; font-size: 11px; color: #64748b; font-weight: 600; line-height: 1.4;">${companyAddress}</p>
                <p style="margin: 2px 0 0 0; font-size: 10px; color: #64748b;">Tel: ${companyPhone} · ${companyEmail} · VKN: ${companyTaxNo}</p>
              </div>
            </div>
            <div style="text-align: right;">
              <span class="badge" style="background: ${primaryColor}1a; color: ${primaryColor}; padding: 6px 12px; font-size: 10px; font-weight: 800; border-radius: 8px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid ${primaryColor}26; display: inline-block;">${order.type || 'B2C'} SİPARİŞ</span>
              <p style="margin: 8px 0 0 0; font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 17px; color: #1e293b; letter-spacing: -0.5px;">#${order.orderNumber || order.id}</p>
              <p style="margin: 3px 0 0 0; font-size: 10px; color: #94a3b8; font-weight: 600;">Tarih: ${order.date || new Date().toLocaleDateString("tr-TR")}</p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
            <div>
              <div class="section-title" style="font-family: 'Outfit', sans-serif; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; border-bottom: 1px dashed #e2e8f0; padding-bottom: 6px; margin-bottom: 12px;">Alıcı Bilgileri</div>
              <div style="font-size: 12px; line-height: 1.6; color: #1e293b;">
                <p style="margin: 0; font-weight: 800; font-size: 13px;">${order.client}</p>
                <p style="margin: 4px 0 0 0; color: #475569; font-weight: 500; max-width: 320px;">${clientAddress}</p>
                <p style="margin: 4px 0 0 0; color: #475569; font-weight: 500;"><b>Tel:</b> ${clientPhone} | <b>E-Posta:</b> ${clientEmail}</p>
              </div>
            </div>
            <div style="border-left: 1px solid #f1f5f9; padding-left: 30px;">
              <div class="section-title" style="font-family: 'Outfit', sans-serif; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; border-bottom: 1px dashed #e2e8f0; padding-bottom: 6px; margin-bottom: 12px;">Ödeme & Sevkiyat</div>
              <div style="font-size: 12px; line-height: 1.6; color: #1e293b;">
                <p style="margin: 0; font-weight: 500;"><b>Sipariş Tarihi:</b> <span style="font-weight: 700;">${order.date}</span></p>
                <p style="margin: 4px 0 0 0; font-weight: 500;"><b>Ödeme Yöntemi:</b> <span style="font-weight: 700;">${order.method || 'Kredi Kartı / Havale'}</span></p>
                <p style="margin: 4px 0 0 0; font-weight: 500;"><b>Durum:</b> <span style="font-weight: 700; color: ${primaryColor};">${order.status || 'Hazırlanıyor'}</span></p>
              </div>
            </div>
          </div>

          <div style="border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; margin-bottom: 25px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Ürün Açıklaması</th>
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">Ölçü / Birim</th>
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">Miktar</th>
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">KDV</th>
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">Birim Fiyat</th>
                  <th style="padding: 12px 10px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">Toplam Tutar</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRowsHtml}
              </tbody>
            </table>
          </div>

          <div style="display: flex; justify-content: flex-end;">
            <div style="width: 280px; font-size: 12px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                <span>Ara Toplam (KDV Hariç):</span>
                <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(subtotal)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                <span>KDV (%1 — Gıda):</span>
                <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(vat1 + vatOther)}</span>
              </div>
              ${vat20 > 0 ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                <span>KDV (%20 — Kargo):</span>
                <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(vat20)}</span>
              </div>` : ""}
              <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 15px; color: ${primaryColor}; margin-top: 12px; border-top: 1px dashed #e2e8f0; padding-top: 12px;">
                <span>Genel Toplam:</span>
                <span>₺${fmtTry(grandTotal)}</span>
              </div>
            </div>
          </div>

          <div style="margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 16px; text-align: center; font-size: 11px; color: #94a3b8; line-height: 1.6;">
            <p style="margin: 0; color: #475569; font-weight: 800;">PEKEFE · Geleneksel ve Doğal Lezzetleri Tercih Ettiğiniz İçin Teşekkür Ederiz!</p>
            <p style="margin: 4px 0 0 0;">Müşteri Destek & Sipariş Takibi: ${companyEmail} · www.pekefe.com</p>
          </div>
        </div>
      `;
    }).join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Toplu Sipariş Faturaları - PEKEFE</title>
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800;900&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 20px; background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; }
            @media print {
              body { background: #fff; padding: 0; }
              .card { border: none !important; box-shadow: none !important; margin: 0 !important; padding: 20px !important; page-break-after: always; }
            }
          </style>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          </script>
        </head>
        <body>
          ${invoicesHtml}
        </body>
      </html>
    `);
    printWindow.document.close();

    // Background invoice sync
    const selectedIds = selectedOrders.map(o => o.id);
    bulkGenerateInvoicesAction(selectedIds)
      .then(res => {
        if (res && res.success) {
          refreshOrders();
        }
      })
      .catch(() => {});

    toast.success(`${selectedOrders.length} adet fatura hazırlandı ve yazdırılıyor.`);
    setSelectedRows(new Set());
  };

  // Bulk Kargo Labels Print
  const handleBulkPrintKargoLabels = () => {
    const selectedOrders = orders.filter(o => selectedRows.has(o.id));
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazıcı penceresi engellendi.");
      return;
    }

    const rawCompanyName = cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
    const companyAddress = cmsSettings?.contactAddress || "Çamlıca Mah. No: 00, İspir / ERZURUM";
    const companyPhone = cmsSettings?.contactPhone || cmsSettings?.companyGsm || "0534 270 91 40";
    const companyTaxNo = cmsSettings?.companyTaxNo || "3250088534";
    const logoUrl = cmsSettings?.logoUrl || "/logo.png";
    const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;

    const labelsHtml = selectedOrders.map(o => {
      const clientAcc = findClientAccount(o.client);
      const clientAddress = o.address || clientAcc?.address || "Açık adres belirtilmemiştir.";
      const clientPhone = o.phone || clientAcc?.phone || "Belirtilmedi";
      
      const orderItems = parseOrderSummary(o.summary, o.amount, o.items, o.shippingFee, o.cargoCompany)
        .filter(it => !it.isShipping);
      const logistics = calculateLogisticDetails(o.summary, orderItems);

      const isCompactItems = orderItems.length >= 4;
      const cleanMeasureLabel = (m?: string) => {
        const s = String(m || "").trim();
        if (!s) return "";
        if (/ilave\s*şeker|koruyucu|katkısız|doğal/i.test(s) && !/\d+\s*(g|gr|kg|ml|lt|adet|paket)/i.test(s)) {
          return "";
        }
        return s;
      };

      const itemsHtml = orderItems.length > 0 
        ? orderItems.slice(0, 12).map(item => {
            const safeMeasure = cleanMeasureLabel(item.measure);
            return `
            <tr style="border-bottom: 1px dotted #ccc;">
              <td style="padding: ${isCompactItems ? "0.45mm 0" : "0.75mm 0"}; font-weight: 700; color: #000; max-width: 64mm; overflow: hidden; text-overflow: ellipsis;">
                <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: ${isCompactItems ? "7.2px" : "8px"};">${item.name}</div>
                ${safeMeasure ? `<div style="font-size: ${isCompactItems ? "6.2px" : "6.8px"}; font-weight: 800; color: #333; margin-top: 0.15mm;">Ölçü: ${safeMeasure}</div>` : ""}
              </td>
              <td style="padding: ${isCompactItems ? "0.45mm 0" : "0.75mm 0"}; text-align: right; font-weight: 900; color: #000; font-size: ${isCompactItems ? "7.4px" : "8px"}; white-space: nowrap; vertical-align: top;">${item.quantity} Adet</td>
            </tr>
          `;
          }).join("") + (orderItems.length > 12 ? `<tr><td colspan="2" style="font-size: 6.8px; font-weight: 800; color: #555; padding-top: 0.4mm;">+ ${orderItems.length - 12} kalem daha...</td></tr>` : "")
        : `<tr><td colspan="2" style="padding: 0.8mm 0; font-weight: 600; color: #333;">${o.summary || 'Standart Sevkiyat Paketi'}</td></tr>`;

      // Gerçek Kargo Şirketi ve Takip Kodu
      const orderCarrier = o.cargoCompany || 
        (o.summary && o.summary.startsWith("[") ? o.summary.match(/^\[([^\]|]+)/)?.[1]?.trim() : null) || 
        "Yurtiçi Kargo";

      // Deterministic SVG Barcode Pattern generation to avoid print dithering into solid black block
      let barcodeData = o.trackingNo || "";
      if (!barcodeData && o.summary && o.summary.startsWith("[")) {
        const carrierMatch = o.summary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
        if (carrierMatch && carrierMatch[2]) {
          barcodeData = carrierMatch[2].trim();
        }
      }
      if (!barcodeData) {
        barcodeData = o.orderNumber || o.id.slice(-8).toUpperCase();
      }

      // Tarih / Saat formatlama (TR DD.MM.YYYY tarihlerini bozmadan koru)
      const formatOrderDate = (dateStr?: string) => {
        if (!dateStr) return new Date().toLocaleDateString("tr-TR");
        const trimmed = String(dateStr).trim();
        // Zaten TR formatında ise (örn. "04.12.2026 15:47") new Date()'e sokma (US MM.DD olarak ters çevirir!)
        const trMatch = trimmed.match(/^(\d{2}\.\d{2}\.\d{4})(?:[\s,-]+(\d{2}:\d{2}))?/);
        if (trMatch) {
          return trMatch[2] ? `${trMatch[1]} - ${trMatch[2]}` : trMatch[1];
        }
        try {
          const d = new Date(trimmed);
          if (isNaN(d.getTime())) return trimmed;
          return `${d.toLocaleDateString("tr-TR")} - ${d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`;
        } catch {
          return trimmed;
        }
      };

      // Sipariş Tipi (Gerçek kanaldan)
      let orderTypeLabel = "Standart Perakende";
      if (o.type === "B2B") {
        orderTypeLabel = "B2B Kurumsal Bayi";
      } else if (o.summary && o.summary.startsWith("[")) {
        const pMatch = o.summary.match(/^\[([^\]|]+)/);
        if (pMatch && pMatch[1]) {
          orderTypeLabel = `${pMatch[1].trim()} Siparişi`;
        }
      }
      let x = 10;
      const svgRects: string[] = [];
      const numString = barcodeData.replace(/[^0-9]/g, "");
      const seed = numString ? (parseInt(numString.slice(-4)) || 1234) : 1234;
      
      for (let i = 0; i < 55; i++) {
        const w = ((i + seed) % 3 === 0) ? 3 : (((i + seed) % 5 === 0) ? 1 : 2);
        const gap = ((i + seed) % 2 === 0) ? 2 : 1;
        svgRects.push(`<rect x="${x}" y="5" width="${w}" height="50" fill="#000" />`);
        x += w + gap;
      }
      const svgWidth = x + 10;
      const barcodeSvg = `
        <svg width="100%" height="100%" viewBox="0 0 ${svgWidth} 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="#fff" />
          ${svgRects.join("")}
        </svg>
      `;

      // Simulated QR Code mozaic patterns (Monochrome)
      const qrBlocks = Array.from({ length: 6 }).map((_, r) => {
        const cols = Array.from({ length: 6 }).map((_, c) => {
          const isBlack = (r + c) % 2 === 0 || (r === 0 && c === 0) || (r === 5 && c === 5) || (r === 0 && c === 5) || (r === 5 && c === 0);
          return `<div style="width: 4px; height: 4px; background: ${isBlack ? '#000' : '#fff'};"></div>`;
        }).join("");
        return `<div style="display: flex;">${cols}</div>`;
      }).join("");

      return `
        <div class="label-sheet">
        <div class="label-card">
          
          <!-- 1. ÜST BÖLÜM (LOGO & FİRMA BİLGİLERİ) -->
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 2mm; min-height: 15mm; box-sizing: border-box; gap: 3mm;">
            <div style="display: flex; align-items: center; gap: 3mm; flex: 1; min-width: 0;">
              <img src="${fullLogoUrl}" alt="PEKEFE" style="height: 13mm; max-width: 30mm; object-fit: contain;" onerror="this.style.display='none'" />
              <div style="min-width: 0;">
                <h1 style="margin: 0; font-size: 12.5px; font-weight: 900; letter-spacing: -0.2px; line-height: 1.15; color: #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${companyName.toUpperCase()}</h1>
                <div style="font-size: 8px; font-weight: 600; color: #111; line-height: 1.3; margin-top: 0.6mm;">
                  ${companyAddress}<br />
                  Tel: ${companyPhone} · www.pekefe.com
                </div>
              </div>
            </div>
          </div>

          <!-- 2. SİPARİŞ BİLGİLERİ KUTUSU -->
          <div style="border: 1.5px solid #000; padding: 2mm; margin-top: 2mm; box-sizing: border-box;">
            <table style="width: 100%; font-size: 8.5px; border-collapse: collapse; font-weight: bold;">
              <tr>
                <td style="width: 28%; padding-bottom: 0.8mm;">Sipariş No:</td>
                <td style="font-size: 11px; font-weight: 900; padding-bottom: 0.8mm;">#${o.orderNumber}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 0.8mm;">Tarih / Saat:</td>
                <td style="padding-bottom: 0.8mm;">${formatOrderDate(o.date)}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 0.8mm;">Ödeme Türü:</td>
                <td style="padding-bottom: 0.8mm;">${o.method || 'Banka Havalesi'}</td>
              </tr>
              <tr>
                <td>Lojistik:</td>
                <td>${orderCarrier} | Paket: 1/${logistics.koli}</td>
              </tr>
            </table>
          </div>

          <!-- 3. ALICI / TESLİMAT ADRESİ -->
          <div style="margin-top: 2mm; display: flex; flex-direction: column; justify-content: flex-start;">
            <p style="font-size: 7.5px; font-weight: 900; margin: 0 0 1mm 0; border-bottom: 1px solid #000; padding-bottom: 0.4mm; letter-spacing: 0.5px;">ALICI / TESLİMAT ADRESİ</p>
            <h3 style="margin: 0 0 1mm 0; font-size: 12px; font-weight: 900; text-transform: uppercase;">${o.client}</h3>
            <p style="margin: 0; font-size: 9.5px; line-height: 1.3; font-weight: 700; word-break: break-word;">${clientAddress}</p>
            <p style="margin: 1.5mm 0 0 0; font-size: 11px; font-weight: 900;">TEL: ${clientPhone}</p>
          </div>

          <!-- 4. HASSAS GIDA & ÖNCELİKLİ SEVKİYAT KARGO UYARI BANDI -->
          <div style="border: 2px solid #000; margin-top: 2mm; box-sizing: border-box; text-align: center;">
            <div style="background: #000; color: #fff; padding: 1.3mm 1.5mm; font-size: 9.4px; font-weight: 900; letter-spacing: 0.2px; line-height: 1.15; white-space: nowrap;">
              ▲ DİKKAT: HASSAS GIDA &amp; CAM AMBALAJ — KIRILIR ▲
            </div>
            <div style="background: #fff; color: #000; padding: 1mm 1.5mm; font-size: 8.2px; font-weight: 900; letter-spacing: 0.15px; line-height: 1.3;">
              ÖNCELİKLİ SEVKİYAT · BEKLETMEYİNİZ<br />ÜSTÜNE AĞIR YÜK KOYMAYINIZ · DİK TAŞIYINIZ
            </div>
          </div>

          <!-- 5. B2B & SEKTÖREL BİLGİLER VE ÖNCELİK ROZETLERİ -->
          <div style="border-top: 1.5px dashed #000; padding-top: 1.5mm; margin-top: 1.5mm; display: flex; justify-content: space-between; align-items: flex-end; box-sizing: border-box;">
            <div style="font-size: 7.5px; font-weight: 800; line-height: 1.35;">
              ${o.type === "B2B" ? `
                <div>Cari Kodu: ${(clientAcc as any)?.code || clientAcc?.id || (o.taxId ? `VKN: ${o.taxId}` : `#CR-${o.client.slice(0, 3).toUpperCase()}`)}</div>
                <div>Vade / Koşul: ${clientAcc?.vadeGun ? `${clientAcc.vadeGun} Gün Vade` : (o.method || "Cari Hesap")}</div>
                <div>Lojistik: ${logistics.koli} Koli | Net: ${logistics.netWeight} kg | Brüt: ${logistics.weight} kg | ${logistics.desi} Desi</div>
                <div style="margin-top: 0.5mm; font-weight: 900;">Depo Durumu: ${o.status || 'Hazırlanıyor'} (${logistics.totalPieces} Adet Ürün)</div>
              ` : `
                <div>Sipariş Tipi: ${orderTypeLabel}</div>
                <div>Lojistik: ${logistics.koli} Koli | Net: ${logistics.netWeight} kg | Brüt: ${logistics.weight} kg | ${logistics.desi} Desi</div>
                <div style="margin-top: 0.5mm; font-weight: 900;">Depo Durumu: ${o.status || 'Hazırlanıyor'} (${logistics.totalPieces} Adet Ürün)</div>
              `}
            </div>
            
            <div style="display: flex; gap: 1mm;">
              <span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900;">${o.status === "Yeni" || o.status === "Hazırlanıyor" ? "ACİL" : "SEVK"}</span>
              ${o.type === "B2B" ? `
                <span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900; background: #000; color: #fff;">TOPTAN</span>
              ` : `
                <span style="border: 1.5px solid #000; padding: 0.5mm 1.5mm; font-size: 8px; font-weight: 900;">B2C</span>
              `}
            </div>
          </div>

          <!-- 6. BARKOD VE QR KOD ALANI -->
          <div style="border-top: 2px solid #000; padding-top: 1.5mm; margin-top: 1.5mm; display: flex; justify-content: space-between; align-items: center; height: ${isCompactItems ? "18mm" : "22mm"}; box-sizing: border-box;">
            <!-- Barkod sol -->
            <div style="flex-grow: 1; display: flex; flex-direction: column; justify-content: space-between; height: 100%;">
              <div style="display: flex; height: ${isCompactItems ? "11mm" : "13mm"}; align-items: stretch; width: 92%;">
                ${barcodeSvg}
              </div>
              <p style="margin: 0.4mm 0 0 0; font-size: ${isCompactItems ? "10px" : "11px"}; font-weight: 900; letter-spacing: 2px; text-align: left;">*${barcodeData}*</p>
            </div>

            <!-- Gelişmiş QR Kod sağ -->
            <div style="width: ${isCompactItems ? "12mm" : "14mm"}; height: ${isCompactItems ? "12mm" : "14mm"}; border: 2px solid #000; padding: 0.8mm; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; align-items: center; flex-shrink: 0;">
              <div style="display: flex; flex-direction: column; gap: 0px;">
                ${qrBlocks}
              </div>
            </div>
          </div>

          <!-- 7. SİPARİŞ İÇERİĞİ (ÜRÜN LİSTESİ - EN ALT BÖLÜM) -->
          <div style="border: 1.5px solid #000; margin-top: 1.5mm; padding: ${isCompactItems ? "1.3mm 1.8mm" : "1.8mm 2mm"}; box-sizing: border-box;">
            <div style="font-size: 7.2px; font-weight: 900; letter-spacing: 0.4px; border-bottom: 1px solid #000; padding-bottom: 0.6mm; margin-bottom: 0.6mm; display: flex; justify-content: space-between;">
              <span>SİPARİŞ İÇERİĞİ (ÜRÜN LİSTESİ)</span>
              <span>MİKTAR</span>
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 7.5px; line-height: 1.2;">
              ${itemsHtml}
            </table>
          </div>

          <!-- 8. OPERASYON BİLGİLERİ (ALT BİLGİ) -->
          <div style="border-top: 1px solid #cbd5e1; padding-top: 0.8mm; margin-top: 1.2mm; font-size: 6.2px; font-weight: 700; display: flex; justify-content: space-between; color: #64748b;">
            <span>Oluşturan: Sistem Admin</span>
            <span>Yazdırma: ${new Date().toLocaleString("tr-TR")}</span>
          </div>

        </div>
        </div>
      `;
    }).join("");

    printWindow.document.write(`
      <html lang="tr">
        <head>
          <meta charset="UTF-8" />
          <title>Sevkiyat Adres Etiketleri — PEKEFE</title>
          <style id="dynamic-page-style">
            @page { size: 100mm 150mm; margin: 2mm; }
          </style>
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: 0;
              background: #f1f5f9;
              font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .print-toolbar {
              position: sticky;
              top: 0;
              z-index: 100;
              background: #0f172a;
              color: #fff;
              padding: 12px 20px;
              display: flex;
              flex-wrap: wrap;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              box-shadow: 0 4px 16px rgba(0,0,0,0.2);
            }
            .toolbar-group {
              display: flex;
              align-items: center;
              gap: 8px;
              flex-wrap: wrap;
            }
            .toolbar-title {
              font-size: 13px;
              font-weight: 800;
              letter-spacing: 0.3px;
              color: #f8fafc;
            }
            .size-btn {
              background: #1e293b;
              color: #cbd5e1;
              border: 1px solid #334155;
              padding: 6px 12px;
              border-radius: 8px;
              font-size: 12px;
              font-weight: 700;
              cursor: pointer;
              transition: all 0.15s;
            }
            .size-btn:hover { background: #334155; color: #fff; }
            .size-btn.active {
              background: #f97316;
              color: #fff;
              border-color: #f97316;
            }
            .print-btn {
              background: #10b981;
              color: #fff;
              border: none;
              padding: 8px 18px;
              border-radius: 8px;
              font-size: 13px;
              font-weight: 800;
              cursor: pointer;
            }
            .print-btn:hover { background: #059669; }
            .preview-stage {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 20px;
              padding: 24px 16px 40px;
            }
            .label-sheet {
              background: #fff;
              box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
              display: flex;
              align-items: stretch;
              justify-content: center;
              transition: all 0.2s ease;
            }
            .label-card {
              width: 96mm;
              min-height: 146mm;
              height: auto;
              padding: 3.2mm;
              background: #fff;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              border: 2px solid #000;
              color: #000;
              position: relative;
              box-sizing: border-box;
              transform-origin: top left;
            }
            .label-card:not(:last-child) {
              page-break-after: always;
              break-after: page;
            }
            /* Seçilen kağıt boyutuna göre ideal kenar boşluğu ve ölçekleme */
            body[data-paper="thermal"] .label-sheet { width: 100mm; min-height: 150mm; height: auto; padding: 2mm; }
            body[data-paper="thermal"] .label-card { width: 96mm; min-height: 146mm; height: auto; zoom: 1; }

            body[data-paper="a6"] .label-sheet { width: 105mm; min-height: 148mm; height: auto; padding: 3mm; }
            body[data-paper="a6"] .label-card { width: 99mm; min-height: 142mm; height: auto; zoom: 1; }

            body[data-paper="a5"] .label-sheet { width: 148mm; min-height: 210mm; height: auto; padding: 7mm; }
            body[data-paper="a5"] .label-card { width: 96mm; min-height: 140mm; height: auto; zoom: 1.38; }

            body[data-paper="a4"] .label-sheet { width: 210mm; min-height: 297mm; height: auto; padding: 10mm; }
            body[data-paper="a4"] .label-card { width: 96mm; min-height: 140mm; height: auto; zoom: 1.96; }

            @media print {
              body { background: #fff !important; }
              .print-toolbar { display: none !important; }
              .preview-stage { padding: 0 !important; gap: 0 !important; display: block !important; }
              .label-sheet {
                box-shadow: none !important;
                width: auto !important;
                height: auto !important;
                padding: 0 !important;
                margin: 0 auto !important;
                display: flex !important;
                justify-content: center !important;
              }
              .label-sheet:not(:last-child) {
                page-break-after: always;
                break-after: page;
              }
              .label-card {
                page-break-after: auto !important;
                break-after: auto !important;
                border-color: #000 !important;
              }
            }
          </style>
        </head>
        <body data-paper="thermal">
          <div class="print-toolbar">
            <div class="toolbar-group">
              <span class="toolbar-title">🖨️ Kağıt Boyutu:</span>
              <button type="button" class="size-btn active" onclick="setPaper('thermal', this)">100×150 mm (Termal)</button>
              <button type="button" class="size-btn" onclick="setPaper('a6', this)">A6 (105×148 mm)</button>
              <button type="button" class="size-btn" onclick="setPaper('a5', this)">A5 (148×210 mm)</button>
              <button type="button" class="size-btn" onclick="setPaper('a4', this)">A4 (210×297 mm)</button>
            </div>
            <div class="toolbar-group">
              <button type="button" class="print-btn" onclick="window.print()">🖨️ Yazdır</button>
            </div>
          </div>
          <div class="preview-stage">
            ${labelsHtml}
          </div>
          <script>
            const PAGE_RULES = {
              thermal: '@page { size: 100mm 150mm; margin: 2mm; }',
              a6: '@page { size: A6 portrait; margin: 3mm; }',
              a5: '@page { size: A5 portrait; margin: 7mm; }',
              a4: '@page { size: A4 portrait; margin: 10mm; }'
            };
            function setPaper(mode, btn) {
              document.body.setAttribute('data-paper', mode);
              const styleEl = document.getElementById('dynamic-page-style');
              if (styleEl && PAGE_RULES[mode]) styleEl.textContent = PAGE_RULES[mode];
              document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
              if (btn) btn.classList.add('active');
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Bulk Picking List
  const handleBulkPrintPickLists = () => {
    const selectedOrders = orders.filter(o => selectedRows.has(o.id));
    const consolidatedMap: Record<string, { name: string; measure: string; quantity: number; orders: string[] }> = {};
    
    selectedOrders.forEach(o => {
      const items = parseOrderSummary(o.summary, o.amount, o.items, o.shippingFee, o.cargoCompany)
        .filter(it => !it.isShipping);
      items.forEach(item => {
        const measure = item.measure || "Standart Paket";
        const key = `${item.name}|||${measure}`;
        if (consolidatedMap[key]) {
          consolidatedMap[key].quantity += item.quantity;
          if (!consolidatedMap[key].orders.includes(o.orderNumber)) {
            consolidatedMap[key].orders.push(o.orderNumber);
          }
        } else {
          consolidatedMap[key] = {
            name: item.name,
            measure,
            quantity: item.quantity,
            orders: [o.orderNumber]
          };
        }
      });
    });

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const rawCompanyName = cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    const companyName = /^pekefe/i.test(rawCompanyName) ? rawCompanyName : `PEKEFE · ${rawCompanyName}`;
    const companyAddress = cmsSettings?.contactAddress || "Çamlıca Mah. No: 00, İspir / ERZURUM";
    const companyPhone = cmsSettings?.contactPhone || cmsSettings?.companyGsm || "0534 270 91 40";
    const companyTaxNo = cmsSettings?.companyTaxNo || "3250088534";
    const logoUrl = cmsSettings?.logoUrl || "/logo.png";
    const fullLogoUrl = typeof window !== "undefined" ? window.location.origin + logoUrl : logoUrl;

    const rowsHtml = Object.values(consolidatedMap).map((data) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; font-weight: bold; color: #1e293b; font-size: 13px;">${data.name}</td>
        <td style="padding: 12px; text-align: center; font-weight: 700; color: #475569; font-size: 12px;">${data.measure}</td>
        <td style="padding: 12px; text-align: center; font-weight: 900; font-size: 16px; color: ${primaryColor};">${data.quantity} Adet</td>
        <td style="padding: 12px; color: #64748b; font-size: 11px;">${data.orders.join(", ")}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Toplu Çeki Listesi - ${companyName}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 32px; background: #fff; color: #334155; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th { background: #f8fafc; padding: 12px; font-size: 11px; font-weight: 800; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; text-align: left; }
            .badge { background: ${primaryColor}; color: white; padding: 6px 14px; font-size: 13px; font-weight: 800; border-radius: 6px; display: inline-block; }
          </style>
        </head>
        <body onload="window.print()">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid ${primaryColor}; padding-bottom: 16px;">
            <div style="display: flex; align-items: center; gap: 16px;">
              <img src="${fullLogoUrl}" alt="PEKEFE" style="height: 48px; object-fit: contain;" onerror="this.style.display='none'" />
              <div>
                <h1 style="margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -0.5px; color: #1e293b;">${companyName}</h1>
                <p style="margin: 3px 0 0 0; color: #64748b; font-size: 12px; font-weight: 600;">Depo Sevkiyat & Toplu Çeki Listesi (Warehouse Picking List)</p>
                <p style="margin: 2px 0 0 0; color: #94a3b8; font-size: 10px;">${companyAddress} · Tel: ${companyPhone}${companyTaxNo ? ` · VKN: ${companyTaxNo}` : ""}</p>
              </div>
            </div>
            <div style="text-align: right;">
              <span class="badge">${selectedOrders.length} Sipariş Birleştirildi</span>
              <p style="margin: 6px 0 0 0; font-size: 11px; color: #64748b; font-weight: 600;">Oluşturulma: ${new Date().toLocaleString("tr-TR")}</p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Ürün Adı</th>
                <th style="text-align: center;">Ölçü / Gramaj</th>
                <th style="text-align: center;">Miktar</th>
                <th>İlgili Sipariş Numaraları</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Helper to replace Turkish characters with English ones to prevent PDF encoding issues in default Helvetica font
  const trToEng = (str: string): string => {
    if (!str) return "";
    return str
      .replace(/ı/g, "i")
      .replace(/ş/g, "s")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/İ/g, "I")
      .replace(/Ş/g, "S")
      .replace(/Ğ/g, "G")
      .replace(/Ü/g, "U")
      .replace(/Ö/g, "O")
      .replace(/Ç/g, "C");
  };

  // Export filtered and sorted orders to Excel
  const handleExportExcel = (mode: "selected" | "all") => {
    try {
      const targetOrders = mode === "selected" 
        ? filteredAndSortedOrders.filter(o => selectedRows.has(o.id))
        : filteredAndSortedOrders;

      if (targetOrders.length === 0) {
        toast.error("Aktarılacak sipariş bulunamadı. Lütfen önce sipariş seçtiğinizden emin olun.");
        return;
      }

      const exportData = targetOrders.map((o) => ({
        "Sipariş No": o.orderNumber,
        "Tarih": o.date,
        "Müşteri / Cari": o.client,
        "Müşteri Tipi": o.type === "B2B" ? "B2B Bayi" : "B2C Perakende",
        "Sipariş Özeti": o.summary,
        "Lojistik & Kargo": `${o.cargoCompany || ""} / ${o.trackingNo || ""}`,
        "Tutar": o.amount,
        "Ödeme Tipi": o.method,
        "Durum": o.status,
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Siparişler");

      const fileSuffix = mode === "selected" ? "Secilenler" : "Tumunu";
      XLSX.writeFile(workbook, `Siparis_Listesi_${fileSuffix}_${new Date().toISOString().split("T")[0]}.xlsx`);
      toast.success("Excel listesi başarıyla indirildi.");
      setIsExcelDropdownOpen(false);
    } catch (error) {
      console.error("Excel export error:", error);
      toast.error("Excel dışa aktarma sırasında hata oluştu.");
    }
  };

  // Export filtered and sorted orders to PDF
  const handleExportPdf = (mode: "selected" | "all") => {
    try {
      const targetOrders = mode === "selected" 
        ? filteredAndSortedOrders.filter(o => selectedRows.has(o.id))
        : filteredAndSortedOrders;

      if (targetOrders.length === 0) {
        toast.error("Aktarılacak sipariş bulunamadı. Lütfen önce sipariş seçtiğinizden emin olun.");
        return;
      }

      const doc = new jsPDF();
      
      // Page header
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(16);
      doc.text("PEKEFE GERÇEK HASAT - SIPARIS LISTESI", 14, 15);
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Rapor Tarihi: ${new Date().toLocaleString("tr-TR")}`, 14, 22);
      doc.text(`Toplam Siparis Sayisi: ${targetOrders.length}`, 14, 27);
      
      // Table configuration
      const headers = [["Siparis No", "Tarih", "Musteri / Cari", "Tutar", "Durum"]];
      const rows = targetOrders.map((o) => [
        `#${trToEng(o.orderNumber)}`,
        trToEng(o.date),
        trToEng(o.client),
        `TL ${o.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`,
        trToEng(o.status)
      ]);
      
      autoTable(doc, {
        startY: 32,
        head: headers,
        body: rows,
        theme: "striped",
        headStyles: { fillColor: [180, 83, 9] }, // Brand primary color (#b45309)
        styles: { font: "Helvetica", fontSize: 9 },
      });
      
      const fileSuffix = mode === "selected" ? "Secilenler" : "Tumunu";
      doc.save(`Siparis_Listesi_${fileSuffix}_${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("PDF listesi başarıyla indirildi.");
      setIsPdfDropdownOpen(false);
    } catch (error) {
      console.error("PDF export error:", error);
      toast.error("PDF dışa aktarma sırasında hata oluştu.");
    }
  };

  // Single PDF print receipt handler
  const handlePrintSingleReceipt = (order: Order) => {
    const clientAcc = findClientAccount(order.client);
    const orderShipping = Math.max(0, Number((order as any).shippingFee || 0));
    const receiptItems = parseOrderSummary(
      order.summary,
      order.amount,
      (order as any).items,
      orderShipping,
      (order as any).cargoCompany
    );
    const fmtTry = (v: number) => Number(v || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const { subtotal, vat1, vat20, vatOther, totalVat, grandTotal } = calculateTaxBreakdown(receiptItems, order.amount);

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazdırılma penceresi engellendi.");
      return;
    }

    const companyName = cmsSettings?.companyName || "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    const logoUrl = cmsSettings?.logoUrl || "/logo.png";
    const fullLogoUrl = window.location.origin + logoUrl;

    const itemsRowsHtml = receiptItems.map((item, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9; background-color: ${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
        <td style="padding: 12px 10px; font-weight: 700; font-size: 12px; color: #1e293b;">${item.name}</td>
        <td style="padding: 12px 10px; text-align: center; font-size: 11px; color: #475569; font-weight: 700;">${item.measure || "Standart Paket"}</td>
        <td style="padding: 12px 10px; text-align: center; font-size: 12px; color: #475569; font-weight: 600;">${item.quantity} Adet</td>
        <td style="padding: 12px 10px; text-align: center; font-size: 11px; color: #64748b; font-weight: 600;">%${item.taxRate ?? 1}</td>
        <td style="padding: 12px 10px; text-align: right; font-size: 12px; color: #475569; font-weight: 600;">₺${fmtTry(item.price)}</td>
        <td style="padding: 12px 10px; text-align: right; font-size: 12px; font-weight: 800; color: #1e293b;">₺${fmtTry(item.price * item.quantity)}</td>
      </tr>
    `).join("");

    const clientAddress = order.address || clientAcc?.address || "Adres bilgisi girilmemiştir.";
    const clientPhone = order.phone || clientAcc?.phone || "Belirtilmedi";
    const clientEmail = order.email || clientAcc?.email || "Belirtilmedi";

    printWindow.document.write(`
      <html>
        <head>
          <title>Sipariş Makbuzu - #${order.orderNumber}</title>
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 40px; background: #f8fafc; color: #334155; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .card { padding: 45px; border: 1px solid #e2e8f0; border-radius: 24px; margin: 0 auto; max-width: 800px; background: #fff; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.04); }
            .badge { background: ${primaryColor}1a; color: ${primaryColor}; padding: 6px 12px; font-size: 10px; font-weight: 800; border-radius: 8px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid ${primaryColor}26; display: inline-block; }
            .section-title { font-family: 'Outfit', sans-serif; font-size: 10px; font-weight: 900; text-transform: uppercase; tracking: 1px; color: #94a3b8; border-bottom: 1px dashed #e2e8f0; padding-bottom: 6px; margin-bottom: 12px; }
            @media print {
              body { background: #fff; padding: 0; }
              .card { border: none !important; box-shadow: none !important; padding: 0 !important; }
            }
          </style>
        </head>
        <body onload="window.print()">
          <div class="card">
            
            <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid ${primaryColor}; padding-bottom: 25px; margin-bottom: 25px;">
              <div style="display: flex; align-items: center; gap: 15px;">
                <img src="${fullLogoUrl}" alt="Logo" style="max-height: 55px; max-width: 180px; object-fit: contain;" onError="this.style.display='none'" />
                <div>
                  <h2 style="margin: 0; font-family: 'Outfit', sans-serif; font-size: 18px; font-weight: 900; color: #1e293b; text-transform: uppercase; letter-spacing: -0.5px;">${companyName.toUpperCase()}</h2>
                  <p style="margin: 4px 0 0 0; font-size: 11px; color: #64748b; font-weight: 500; max-width: 320px; line-height: 1.5;">${cmsSettings?.contactAddress || "Çamlıca Mah. No:00 İspir / Erzurum"}</p>
                </div>
              </div>
              <div style="text-align: right;">
                <span class="badge">${order.type} SİPARİŞ</span>
                <p style="margin: 8px 0 0 0; font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 18px; color: #1e293b; letter-spacing: -0.5px;">#${order.orderNumber}</p>
                <p style="margin: 3px 0 0 0; font-size: 10px; color: #94a3b8; font-weight: 600;">Makbuz Tarihi: ${new Date().toLocaleDateString("tr-TR")}</p>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
              <div>
                <div class="section-title">Alıcı Bilgileri</div>
                <div style="font-size: 12px; line-height: 1.6; color: #1e293b;">
                  <p style="margin: 0; font-weight: 800; font-size: 13px;">${order.client}</p>
                  <p style="margin: 4px 0 0 0; color: #475569; font-weight: 500; max-width: 320px;">${clientAddress}</p>
                  <p style="margin: 4px 0 0 0; color: #475569; font-weight: 500;"><b>Tel:</b> ${clientPhone} | <b>E-Posta:</b> ${clientEmail}</p>
                </div>
              </div>
              <div style="border-left: 1px solid #f1f5f9; padding-left: 30px;">
                <div class="section-title">Ödeme & Sevkiyat</div>
                <div style="font-size: 12px; line-height: 1.6; color: #1e293b;">
                  <p style="margin: 0; font-weight: 500;"><b>Sipariş Tarihi:</b> <span style="font-weight: 700;">${order.date}</span></p>
                  <p style="margin: 4px 0 0 0; font-weight: 500;"><b>Ödeme Yöntemi:</b> <span style="font-weight: 700;">${order.method}</span></p>
                </div>
              </div>
            </div>

            <div class="section-title" style="margin-bottom: 5px;">Sipariş Kalemleri</div>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
              <thead>
                <tr style="border-bottom: 2px solid #e2e8f0; text-align: left; font-size: 9px; font-weight: 900; color: #94a3b8; text-transform: uppercase;">
                  <th style="padding-bottom: 10px; width: 38%;">Açıklama</th>
                  <th style="padding-bottom: 10px; text-align: center; width: 14%;">Ölçü / Birim</th>
                  <th style="padding-bottom: 10px; text-align: center; width: 12%;">Miktar</th>
                  <th style="padding-bottom: 10px; text-align: center; width: 8%;">KDV</th>
                  <th style="padding-bottom: 10px; text-align: right; width: 14%;">Birim Fiyat</th>
                  <th style="padding-bottom: 10px; text-align: right; width: 14%;">Toplam</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRowsHtml}
              </tbody>
            </table>

            <div style="margin-top: 35px; display: flex; justify-content: flex-end;">
              <div style="width: 280px; font-size: 12px; border-top: 2px solid #e2e8f0; padding-top: 15px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                  <span>Ara Toplam (KDV Hariç):</span>
                  <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(subtotal)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                  <span>KDV (%1 — Gıda):</span>
                  <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(vat1 + vatOther)}</span>
                </div>
                ${vat20 > 0 ? `
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #64748b;">
                  <span>KDV (%20 — Kargo):</span>
                  <span style="color: #1e293b; font-weight: 700;">₺${fmtTry(vat20)}</span>
                </div>` : ""}
                <div style="display: flex; justify-content: space-between; font-weight: 900; font-size: 15px; color: ${primaryColor}; margin-top: 12px; border-top: 1px dashed #e2e8f0; padding-top: 12px;">
                  <span>Genel Toplam:</span>
                  <span>₺${fmtTry(grandTotal)}</span>
                </div>
              </div>
            </div>

            <div style="margin-top: 60px; border-top: 1px solid #f1f5f9; padding-top: 20px; text-align: center; font-size: 11px; color: #94a3b8; line-height: 1.6;">
              <p style="margin: 0; color: #475569; font-weight: 800;">Bizi tercih ettiğiniz için teşekkür ederiz!</p>
              <p style="margin: 4px 0 0 0;">PEKEFE Geleneksel & Doğal Lezzetler Destek Hattı: info@pekefe.com</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Status badge style mapping
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Yeni": 
      case "Yeni Sipariş":
        return "bg-purple-50 text-purple-700 border-purple-100";
      case "Ödeme Bekliyor":
      case "Ödeme Bekleniyor":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "Ödeme Onaylandı":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "Hazırlanıyor": 
        return "bg-orange-50 text-orange-600 border-orange-100";
      case "Paketlendi":
        return "bg-blue-50 text-blue-700 border-blue-100";
      case "Kargo Etiketi Oluşturuldu":
        return "bg-teal-50 text-teal-700 border-teal-100";
      case "Kargolandı":
      case "Kargoya Verildi":
        return "bg-indigo-50 text-indigo-700 border-indigo-100";
      case "Teslim Edildi":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "İade Talebi":
        return "bg-rose-50 text-rose-700 border-rose-100 animate-pulse";
      case "İade Tamamlandı":
        return "bg-rose-100 text-rose-800 border-rose-200";
      case "İptal Edildi":
        return "bg-slate-100 text-slate-600 border-slate-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-100";
    }
  };

  // Apply Saved Filter
  const applySavedFilter = (filter: SavedFilter) => {
    setSearchTerm(filter.searchTerm);
    setStatusFilter(filter.statusFilter);
    setClientTypeFilter(filter.clientType);
    setPaymentFilter(filter.paymentMethod);
    toast.success(`"${filter.name}" filtresi başarıyla uygulandı.`);
  };

  // Create new Saved Filter
  const saveCurrentFilter = () => {
    if (!newFilterName.trim()) {
      toast.error("Lütfen bir filtre adı girin.");
      return;
    }
    const newFilter: SavedFilter = {
      name: newFilterName,
      searchTerm,
      statusFilter,
      clientType: clientTypeFilter,
      paymentMethod: paymentFilter
    };
    setSavedFilters([...savedFilters, newFilter]);
    setNewFilterName("");
    toast.success("Filtre başarıyla kaydedildi.");
  };

  // Simulated AI responses
  const handleAiCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userMsg = { role: "user", content: aiInput };
    setAiMessages(prev => [...prev, userMsg]);
    setAiInput("");

    let reply = "Bu konuda veri havuzunu analiz ediyorum. Lütfen sorunuzu sipariş hacmi, en aktif bayiler veya lojistik performans özelinde daraltın.";
    const query = aiInput.toLowerCase();

    if (query.includes("satış") || query.includes("neden düştü")) {
      reply = "Son 7 günlük sipariş havuzu analiz ediliyor. Güncel sipariş hacmi ve ortalama sepet tutarı (AOV) için canlı sipariş özet kartlarını inceleyebilirsiniz.";
    } else if (query.includes("risk") || query.includes("riskli")) {
      reply = "Cari hesap risk limitleri ve vadesi geçen faturalar için Muhasebe → Cari Hesaplar ekranındaki risk durumu filtresini kontrol edebilirsiniz.";
    } else if (query.includes("pekmez") || query.includes("pestil") || query.includes("en çok satılan")) {
      reply = "En çok tercih edilen ürünler arasında İspir Dut Gün Pekmezi, Cevizli Dut Pestili ve Coğrafi İşaretli İspir Şeker Fasulyesi öne çıkmaktadır.";
    } else if (query.includes("iade")) {
      reply = "İade ve iptal oranlarını Raporlama Merkezi üzerinden dönemsel olarak inceleyebilirsiniz.";
    }

    setTimeout(() => {
      setAiMessages(prev => [...prev, { role: "assistant", content: reply }]);
    }, 800);
  };

  return (
    <div className="flex-grow flex flex-col bg-[#F5F7FA] min-h-screen text-slate-800 font-sans pb-16">
      
      {/* Dynamic Font Styling */}
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        body {
          font-family: 'Inter', sans-serif;
        }
      `}} />

      {/* Main Container */}
      <div className="p-6 space-y-6">
        
        {/* Header Block */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Inbox className="w-6 h-6 text-orange-500" /> {pageTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-1">Shopify Admin & Odoo ERP Esintili Operasyon Havuzu</p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* View switcher */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button 
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                <List className="w-3.5 h-3.5" /> Liste
              </button>
              <button 
                onClick={() => setViewMode("kanban")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === "kanban" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                <KanbanSquare className="w-3.5 h-3.5" /> Kanban
              </button>
            </div>

            {/* Refresh */}
            <button 
              onClick={() => { refreshOrders(); toast.success("Sipariş listesi güncellendi."); }}
              className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition shadow-sm cursor-pointer"
              title="Yenile"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 1. PREMIUM KPI METRICS GRID */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          
          {/* Toplam Ciro */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bugün / Toplam Hacim</span>
              <div className="p-1.5 bg-orange-50 text-orange-500 rounded-lg"><Award className="w-4 h-4" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">₺{metrics.totalVolume.toLocaleString("tr-TR")}</p>
              {metrics.totalVolume > 0 ? (
                <p className="text-[9px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
                  <span>↑ Aktif Net Ciro</span> <span className="text-slate-400">{metrics.cancelledCount > 0 ? `(${metrics.cancelledCount} iptal hariç)` : "operasyonel"}</span>
                </p>
              ) : (
                <p className="text-[9px] text-rose-500 font-bold mt-1 flex items-center gap-1">
                  <span>{metrics.cancelledCount > 0 ? `${metrics.cancelledCount} İptal Hariç (₺0)` : "İşlem hacmi yok"}</span>
                </p>
              )}
            </div>
            {/* Sparkline simulation */}
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-orange-500/10">
              <div className="h-full bg-orange-500 transition-all duration-500" style={{ width: metrics.totalVolume > 0 ? "68%" : "0%" }} />
            </div>
          </div>

          {/* Toplam Sipariş */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sipariş Sayısı</span>
              <div className="p-1.5 bg-blue-50 text-blue-500 rounded-lg"><ShoppingCart className="w-4 h-4" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">{metrics.totalCount} Adet</p>
              <p className="text-[9px] font-bold mt-1">
                {metrics.cancelledCount > 0 ? (
                  <span className="text-rose-500">{metrics.cancelledCount} İptal Sipariş Harici</span>
                ) : (
                  <span className="text-slate-400">Havuzda aktif sipariş</span>
                )}
              </p>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-blue-500/10">
              <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: metrics.totalCount > 0 ? "55%" : "0%" }} />
            </div>
          </div>

          {/* Hazırlanan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hazırlanan</span>
              <div className="p-1.5 bg-amber-50 text-amber-500 rounded-lg"><Clock className="w-4 h-4 animate-spin-slow" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">{metrics.processing} Sipariş</p>
              <p className="text-[9px] text-amber-600 font-bold mt-1">MRP / Sevkiyat bandında</p>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-amber-500/10">
              <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: metrics.processing > 0 ? "40%" : "0%" }} />
            </div>
          </div>

          {/* Kargolanan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kargoda</span>
              <div className="p-1.5 bg-indigo-50 text-indigo-500 rounded-lg"><Truck className="w-4 h-4" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">{metrics.shipped} Gönderi</p>
              <p className="text-[9px] text-indigo-600 font-bold mt-1">Yolda / Dağıtımda</p>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-indigo-500/10">
              <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: metrics.shipped > 0 ? "80%" : "0%" }} />
            </div>
          </div>

          {/* Ortalama Sepet */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ortalama Sepet</span>
              <div className="p-1.5 bg-purple-50 text-purple-500 rounded-lg"><BadgePercent className="w-4 h-4" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">₺{metrics.avgBasket.toLocaleString("tr-TR")}</p>
              <p className="text-[9px] font-bold mt-1">
                {metrics.totalCount > 0 ? (
                  <span className="text-purple-600">AOV operasyonel hacim</span>
                ) : (
                  <span className="text-slate-400">Aktif sipariş bulunmuyor</span>
                )}
              </p>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-purple-500/10">
              <div className="h-full bg-purple-500 transition-all duration-500" style={{ width: metrics.avgBasket > 0 ? "62%" : "0%" }} />
            </div>
          </div>

          {/* Aktif Bayiler */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-28">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aktif Bayi (B2B)</span>
              <div className="p-1.5 bg-emerald-50 text-emerald-500 rounded-lg"><UserCheck className="w-4 h-4" /></div>
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-800">{metrics.activeDealers} Cari</p>
              <p className="text-[9px] text-emerald-600 font-bold mt-1">
                {metrics.activeDealers > 0 ? "Son 30 gün aktif sipariş veren" : "Aktif sipariş veren cari yok"}
              </p>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-emerald-500/10">
              <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: metrics.activeDealers > 0 ? "45%" : "0%" }} />
            </div>
          </div>

        </div>

        {/* 2. ADVANCED EXPANDABLE FILTERS PANEL */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div 
            onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            className="px-5 py-4 flex justify-between items-center bg-slate-50/50 border-b border-slate-100 cursor-pointer select-none"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-orange-500" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Gelişmiş Arama & Filtreleme</span>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isFilterPanelOpen ? "rotate-180" : ""}`} />
          </div>

          {isFilterPanelOpen && (
            <div className="p-5 border-b border-slate-100 space-y-4 animate-in fade-in duration-200">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {/* Search Term */}
                <div className="space-y-1.5 col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Arama</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="No, müşteri, ürün..." 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-orange-400 outline-none"
                    />
                  </div>
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Durumu</label>
                  <select 
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tüm Durumlar</option>
                    <option value="Aktif">Aktif Siparişler (İptal/İade Hariç)</option>
                    <option value="Yeni">Yeni Sipariş</option>
                    <option value="Ödeme Bekliyor">Ödeme Bekliyor</option>
                    <option value="Ödeme Bekleniyor">Ödeme Bekleniyor</option>
                    <option value="Ödeme Onaylandı">Ödeme Onaylandı</option>
                    <option value="Hazırlanıyor">Hazırlanıyor</option>
                    <option value="Paketlendi">Paketlendi</option>
                    <option value="Kargolandı">Kargolandı</option>
                    <option value="Kargoya Verildi">Kargoya Verildi</option>
                    <option value="Teslim Edildi">Teslim Edildi</option>
                    <option value="İptal Edildi">İptal Edildi</option>
                    <option value="İade Talebi">İade Talebi</option>

                  </select>
                </div>

                {/* Client Type */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Müşteri Tipi</label>
                  <select 
                    value={clientTypeFilter}
                    onChange={e => setClientTypeFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tüm Cihaz / Tipler</option>
                    <option value="B2B">B2B Bayi</option>
                    <option value="B2C">B2C Perakende</option>
                  </select>
                </div>

                {/* Payment Method */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Ödeme Tipi</label>
                  <select 
                    value={paymentFilter}
                    onChange={e => setPaymentFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tümü</option>
                    <option value="Havale">Banka Havalesi</option>
                    <option value="Kredi Kartı">Kredi Kartı</option>
                    <option value="Cari">Cari Hesap Vade</option>
                  </select>
                </div>

                {/* Reset Filters Button */}
                <div className="flex items-end justify-end">
                  <button 
                    onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("Tümü");
                      setClientTypeFilter("Tümü");
                      setPaymentFilter("Tümü");
                      toast.success("Tüm filtreler sıfırlandı.");
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
                  </button>
                </div>
              </div>

              {/* Saved Filters Management */}
              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Kayıtlı Filtreler:</span>
                  {savedFilters.map((f, i) => (
                    <button 
                      key={i} 
                      onClick={() => applySavedFilter(f)}
                      className="px-2.5 py-1 bg-orange-50 border border-orange-100 hover:bg-orange-100 text-orange-600 hover:text-orange-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      {f.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    placeholder="Mevcut filtreyi kaydet..." 
                    value={newFilterName}
                    onChange={e => setNewFilterName(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-orange-400"
                  />
                  <button 
                    onClick={saveCurrentFilter}
                    className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. CORE CONTENT AREA */}
        {viewMode === "list" ? (
          /* LIST GÖRÜNÜMÜ */
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            
            {/* Quick Status Tabs Bar */}
            <div className="px-5 py-2.5 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Hızlı Filtre:</span>
              <button
                type="button"
                onClick={() => { setStatusFilter("Tümü"); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === "Tümü"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>Tümü</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "Tümü" ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-500"}`}>
                  {metrics.allCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setStatusFilter("Aktif"); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === "Aktif"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
              >
                <span>Aktif Siparişler</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "Aktif" ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-600 font-extrabold"}`}>
                  {metrics.totalCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setStatusFilter("Hazırlanıyor"); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === "Hazırlanıyor"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                }`}
              >
                <span>Hazırlanan</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "Hazırlanıyor" ? "bg-amber-700 text-white" : "bg-amber-50 text-amber-600 font-extrabold"}`}>
                  {metrics.processing}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setStatusFilter("Kargolandı"); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === "Kargolandı"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                <span>Kargoda</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "Kargolandı" ? "bg-indigo-700 text-white" : "bg-indigo-50 text-indigo-600 font-extrabold"}`}>
                  {metrics.shipped}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setStatusFilter("İptal Edildi"); setCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === "İptal Edildi"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                }`}
              >
                <span>İptal Edilenler</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "İptal Edildi" ? "bg-rose-700 text-white" : "bg-rose-100 text-rose-700 font-extrabold"}`}>
                  {metrics.cancelledCount}
                </span>
              </button>

              {metrics.returnsCount > 0 && (
                <button
                  type="button"
                  onClick={() => { setStatusFilter("İade"); setCurrentPage(1); }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    statusFilter === "İade"
                      ? "bg-pink-600 text-white shadow-xs"
                      : "bg-white border border-slate-200 text-pink-600 hover:bg-pink-50"
                  }`}
                >
                  <span>İadeler</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilter === "İade" ? "bg-pink-700 text-white" : "bg-pink-100 text-pink-700 font-extrabold"}`}>
                    {metrics.returnsCount}
                  </span>
                </button>
              )}
            </div>

            {/* Table Action Bar */}
            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <span className="text-xs text-slate-500 font-bold">{filteredAndSortedOrders.length} sipariş listeleniyor</span>
              
              <div className="flex items-center gap-2">
                {/* Excel Export Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      setIsExcelDropdownOpen(!isExcelDropdownOpen);
                      setIsPdfDropdownOpen(false);
                      setIsColumnDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-sm animate-in fade-in duration-200"
                  >
                    <FileDown className="w-3.5 h-3.5 text-emerald-600" /> Excel İndir <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  {isExcelDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 w-52 z-40 animate-in fade-in slide-in-from-top-1.5">
                      <button
                        onClick={() => {
                          handleExportExcel("selected");
                          setIsExcelDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                        Seçilenleri Excel'e Aktar
                      </button>
                      <button
                        onClick={() => {
                          handleExportExcel("all");
                          setIsExcelDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition"
                      >
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        Tümünü Excel'e Aktar
                      </button>
                    </div>
                  )}
                </div>

                {/* PDF Export Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      setIsPdfDropdownOpen(!isPdfDropdownOpen);
                      setIsExcelDropdownOpen(false);
                      setIsColumnDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-sm animate-in fade-in duration-200"
                  >
                    <FileDown className="w-3.5 h-3.5 text-rose-600" /> PDF İndir <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  {isPdfDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 w-52 z-40 animate-in fade-in slide-in-from-top-1.5">
                      <button
                        onClick={() => {
                          handleExportPdf("selected");
                          setIsPdfDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                        Seçilenleri PDF'e Aktar
                      </button>
                      <button
                        onClick={() => {
                          handleExportPdf("all");
                          setIsPdfDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition"
                      >
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        Tümünü PDF'e Aktar
                      </button>
                    </div>
                  )}
                </div>

                {/* Columns Selector Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      setIsColumnDropdownOpen(!isColumnDropdownOpen);
                      setIsExcelDropdownOpen(false);
                      setIsPdfDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-sm"
                  >
                    <Columns className="w-3.5 h-3.5" /> Sütunlar <ChevronDown className="w-3 h-3" />
                  </button>
                {isColumnDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-2 w-48 z-40 animate-in fade-in slide-in-from-top-1.5">
                    {Object.entries(visibleColumns).map(([key, val]) => (
                      <label key={key} className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-55/30 cursor-pointer select-none text-xs font-semibold text-slate-700">
                        <input 
                          type="checkbox" 
                          checked={val} 
                          onChange={() => setVisibleColumns(prev => ({ ...prev, [key]: !val }))}
                          className="rounded text-orange-500 focus:ring-0 cursor-pointer"
                        />
                        <span>
                          {key === "orderNumber" && "Sipariş No / Tarih"}
                          {key === "client" && "Müşteri / Cari"}
                          {key === "summary" && "Sipariş Özet"}
                          {key === "logistic" && "Lojistik / Kargo"}
                          {key === "amount" && "Tutar"}
                          {key === "status" && "Durum"}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-slate-100">
              {paginatedOrders.length > 0 ? (
                paginatedOrders.map((order) => {
                  const isSelected = selectedRows.has(order.id);
                  const clientAcc = findClientAccount(order.client);
                  const cariCode = (order as any).cariKod || (clientAcc as any)?.cariKod;
                  const formattedDate = (() => {
                    if (!order.date) return "—";
                    if (typeof order.date === "string" && /^\d{2}\.\d{2}\.\d{4}/.test(order.date)) return order.date;
                    try {
                      const d = new Date(order.date);
                      return isNaN(d.getTime())
                        ? String(order.date)
                        : d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
                    } catch {
                      return String(order.date);
                    }
                  })();

                  return (
                    <div
                      key={`mob-${order.id}`}
                      className={`p-3.5 space-y-2.5 transition-colors ${isSelected ? "bg-orange-500/5" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(order.id)}
                            className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-500 focus:ring-0 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm whitespace-nowrap">#{order.orderNumber}</p>
                            <p className="text-[11px] text-slate-400 font-semibold">{formattedDate}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadge(order.status)}`}>
                          {order.status}
                        </span>
                      </div>

                      <div className="pl-6 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-slate-800 text-xs">{order.client}</p>
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-slate-100 text-slate-600 border border-slate-200">
                            {order.type === "B2B" ? "B2B Bayi" : "B2C Perakende"}
                          </span>
                          {cariCode && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-50 text-amber-700 border border-amber-200 font-mono font-bold">
                              {cariCode}
                            </span>
                          )}
                        </div>
                        {order.summary && (
                          <p className="text-[11px] text-slate-500 line-clamp-2">{order.summary}</p>
                        )}
                      </div>

                      <div className="pl-6 flex items-center justify-between gap-2 pt-1">
                        <span className="font-black text-slate-900 text-sm">
                          ₺{Number(order.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setActiveDrawerTab("general");
                            }}
                            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Detay
                          </button>
                          {(order.status === "Ödeme Bekliyor" || order.status === "Ödeme Bekleniyor") && (
                            <button
                              onClick={() => handleConfirmPaymentAndCollection(order.id, "Ödeme Onaylandı")}
                              disabled={isActionPending}
                              className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 inline-flex items-center justify-center"
                              title="Ödemeyi Onayla & Tahsilat İşle"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          {order.status !== "İptal Edildi" && (
                            <button
                              onClick={() => handleOpenCancelModal(order.id, order.orderNumber)}
                              className="p-1.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 inline-flex items-center justify-center"
                              title="Siparişi İptal Et"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">Sipariş bulunamadı.</div>
              )}
            </div>

            {/* High-Performance Datagrid Table (Tablet & Desktop) */}
            <div className="hidden md:block overflow-x-auto w-full">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/20">
                    <th className="p-4 w-12 text-center select-none">
                      <input 
                        type="checkbox"
                        checked={paginatedOrders.length > 0 && paginatedOrders.every(o => selectedRows.has(o.id))}
                        onChange={() => toggleSelectAll(paginatedOrders)}
                        className="w-4 h-4 rounded border-slate-200 text-orange-500 focus:ring-0 cursor-pointer"
                      />
                    </th>
                    {visibleColumns.orderNumber && (
                      <th className="p-4 cursor-pointer hover:text-slate-700 select-none" onClick={() => handleSort("orderNumber")}>
                        <div className="flex items-center gap-1">
                          <span>Sipariş No / Tarih</span> <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    )}
                    {visibleColumns.client && (
                      <th className="p-4 cursor-pointer hover:text-slate-700 select-none" onClick={() => handleSort("client")}>
                        <div className="flex items-center gap-1">
                          <span>Müşteri & Cari</span> <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    )}
                    {visibleColumns.summary && <th className="p-4">Sipariş Özeti</th>}
                    {visibleColumns.logistic && <th className="p-4">Lojistik & Kargo</th>}
                    {visibleColumns.amount && (
                      <th className="p-4 cursor-pointer hover:text-slate-700 select-none" onClick={() => handleSort("amount")}>
                        <div className="flex items-center gap-1">
                          <span>Tutar</span> <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    )}
                    {visibleColumns.status && (
                      <th className="p-4 cursor-pointer hover:text-slate-700 select-none" onClick={() => handleSort("status")}>
                        <div className="flex items-center gap-1">
                          <span>Durum</span> <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    )}
                    <th className="p-4 text-center">Aksiyon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOrders.length > 0 ? (
                    paginatedOrders.map(order => {
                      const isSelected = selectedRows.has(order.id);
                      const clientAcc = findClientAccount(order.client);

                      let tierBadge = "B2C Perakende";
                      let tierColor = "bg-slate-100 text-slate-600 border-slate-200";
                      if (order.type === "B2B") {
                        const group = clientAcc?.dealerGroup || "Standart";
                        tierBadge = `B2B - ${group} Bayi`;
                        if (group === "Gold") {
                          tierColor = "bg-orange-50 text-orange-600 border-orange-100 font-bold";
                        } else if (group === "Silver") {
                          tierColor = "bg-purple-50 text-purple-600 border-purple-100 font-bold";
                        } else {
                          tierColor = "bg-blue-50 text-blue-600 border-blue-100";
                        }
                      }

                      return (
                        <tr 
                          key={order.id} 
                          className={`hover:bg-slate-50/50 transition-colors ${isSelected ? "bg-orange-500/5 hover:bg-orange-500/10" : ""}`}
                        >
                          <td className="p-4 w-12 text-center select-none">
                            <input 
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectRow(order.id)}
                              className="w-4 h-4 rounded border-slate-200 text-orange-500 focus:ring-0 cursor-pointer"
                            />
                          </td>
                          {visibleColumns.orderNumber && (
                            <td className="p-4">
                              <p className="font-bold text-slate-900 text-sm">#{order.orderNumber}</p>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                {(() => {
                                  if (!order.date) return "—";
                                  // If it looks like a Turkish formatted date (DD.MM.YYYY), display as-is
                                  if (typeof order.date === "string" && /^\d{2}\.\d{2}\.\d{4}/.test(order.date)) {
                                    return order.date;
                                  }
                                  try {
                                    const d = new Date(order.date);
                                    if (isNaN(d.getTime())) return String(order.date);
                                    return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
                                  } catch {
                                    return String(order.date);
                                  }
                                })()}
                              </p>
                            </td>
                          )}
                          {visibleColumns.client && (
                            <td className="p-4">
                              <p className="font-bold text-slate-800 text-sm">{order.client}</p>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] border inline-block ${tierColor}`}>
                                  {tierBadge}
                                </span>
                                {((order as any).cariKod || (clientAcc as any)?.cariKod) && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-50 text-orange-700 border border-orange-200 inline-block">
                                    {(order as any).cariKod || (clientAcc as any)?.cariKod}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.summary && (
                            <td className="p-4 text-xs font-semibold text-slate-600 max-w-[240px] truncate" title={order.summary}>
                              {order.summary}
                            </td>
                          )}
                          {visibleColumns.logistic && (
                            <td className="p-4">
                              <div className="flex flex-col text-[10px] text-slate-500 font-semibold space-y-0.5">
                                <span className="flex items-center gap-1 text-slate-700">
                                  <Truck className="w-3 h-3 text-slate-400" /> {order.cargoCompany || (order.summary && order.summary.startsWith("[") ? order.summary.match(/^\[([^\]|]+)/)?.[1]?.trim() : null) || "Belirtilmedi"}
                                </span>
                                {(() => {
                                  const logDetails = calculateLogisticDetails(order.summary);
                                  return <span>{logDetails.koli} Koli · {logDetails.desi} Desi · {logDetails.weight} kg</span>;
                                })()}
                              </div>
                            </td>
                          )}
                          {visibleColumns.amount && (
                            <td className="p-4 font-bold text-slate-900 text-sm">
                              ₺{order.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(order.status)}`}>
                                {order.status}
                              </span>
                            </td>
                          )}
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setActiveDrawerTab("general");
                                }}
                                className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 hover:border-slate-300 transition text-slate-600 cursor-pointer shadow-xs inline-flex items-center justify-center"
                                title="Sipariş Detayı"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {(order.status === "Ödeme Bekliyor" || order.status === "Ödeme Bekleniyor") && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleConfirmPaymentAndCollection(order.id, "Ödeme Onaylandı");
                                  }}
                                  disabled={isActionPending}
                                  className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 text-emerald-700 transition cursor-pointer shadow-xs inline-flex items-center justify-center"
                                  title="Ödemeyi Onayla & Tahsilat İşle"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {order.status !== "İptal Edildi" ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenCancelModal(order.id, order.orderNumber);
                                  }}
                                  className="p-1.5 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 text-rose-600 transition cursor-pointer shadow-xs inline-flex items-center justify-center"
                                  title="Siparişi İptal Et"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="p-1.5 text-slate-300 inline-flex items-center justify-center" title="Sipariş Zaten İptal Edildi">
                                  <Ban className="w-3.5 h-3.5 opacity-40" />
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-sm font-semibold text-slate-400">
                        Arama kriterlerine uygun sipariş bulunmamaktadır.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Premium Pagination Footer */}
            <div className="px-5 py-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
              <span className="text-xs text-slate-500 font-semibold">
                Sayfa {currentPage} / {totalPages || 1} · Toplam {filteredAndSortedOrders.length} kayıt
              </span>
              <div className="flex gap-1">
                <button 
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        ) : (
          /* KANBAN GÖRÜNÜMÜ */
          <div className="flex overflow-x-auto gap-4 pb-4 select-none">
            {["Yeni", "Hazırlanıyor", "Kargolandı", "Teslim Edildi", "İptal Edildi"].map(colName => {
              const colOrders = filteredAndSortedOrders.filter(o => o.status === colName);
              return (
                <div key={colName} className="flex-1 min-w-[280px] bg-slate-100 border border-slate-200 rounded-2xl p-4 flex flex-col space-y-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">{colName}</span>
                    <span className="px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full text-[10px] font-bold">
                      {colOrders.length}
                    </span>
                  </div>
                  
                  <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-1">
                    {colOrders.map(o => (
                      <div 
                        key={o.id} 
                        onClick={() => setSelectedOrder(o)}
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-orange-300 transition-colors cursor-pointer space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold text-slate-900">#{o.orderNumber}</span>
                          <span className="text-[10px] text-slate-400 font-semibold">{o.date}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-1">{o.client}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-2">{o.summary}</p>
                        <div className="flex justify-between items-center border-t border-slate-100 pt-2.5">
                          <span className="text-xs font-bold text-slate-900">₺{o.amount.toLocaleString("tr-TR")}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${getStatusBadge(o.status)}`}>
                            {o.status}
                          </span>
                        </div>
                      </div>
                    ))}

                    {colOrders.length === 0 && (
                      <div className="py-8 text-center text-xs text-slate-400 font-semibold border-2 border-dashed border-slate-200 rounded-xl">
                        Sipariş bulunmuyor
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* 4. FLOATING BULK ACTIONS ACTION BAR */}
      {selectedRows.size > 0 && (
        <div className="fixed bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100vw-1rem)] sm:w-auto max-w-[calc(100vw-1rem)] bg-slate-900 text-white rounded-2xl shadow-2xl flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start px-3.5 sm:px-6 py-3 sm:py-3.5 z-50 gap-2.5 sm:gap-4 animate-in slide-in-from-bottom-5 duration-300 border border-slate-800">
          <div className="flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-100 whitespace-nowrap">{selectedRows.size} Sipariş Seçildi</span>
          </div>

          <button
            onClick={() => setSelectedRows(new Set())}
            className="sm:hidden p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition cursor-pointer shrink-0"
            aria-label="Seçimi Temizle"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="hidden sm:block h-5 w-px bg-slate-800" />

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 w-full sm:w-auto">
            <button 
              onClick={handleBulkGenerateInvoices}
              disabled={isGenerating}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" /> Fatura Yazdır
            </button>
            <button 
              onClick={handleBulkPrintKargoLabels}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5" /> Kargo Etiketi Al
            </button>
            <button 
              onClick={handleBulkPrintPickLists}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" /> Çeki Listesi Al
            </button>
            <button 
              onClick={handleOpenBulkCancelModal}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/60 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5" /> Seçilenleri İptal Et
            </button>
          </div>

          <button 
            onClick={() => setSelectedRows(new Set())}
            className="hidden sm:inline-flex p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5. SLIDE-OVER SHEET/DRAWER (SİPARİŞ DETAY) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-300 border-l border-slate-100">
            
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getStatusBadge(selectedOrder.status)}`}>
                    {selectedOrder.status}
                  </span>
                  <span className="text-xs font-semibold text-slate-400"># {selectedOrder.orderNumber}</span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-base mt-1">{selectedOrder.client}</h3>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-500 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Links */}
            <div className="px-6 border-b border-slate-100 flex gap-4 text-xs font-bold bg-white z-10">
              {[
                { id: "general", label: "Genel" },
                { id: "items", label: "Ürünler" },
                { id: "client", label: "Müşteri & Cari" },
                { id: "logistic", label: "Lojistik" },
                { id: "timeline", label: "Tarihçe" }
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveDrawerTab(t.id as any)}
                  className={`py-3 border-b-2 transition-all cursor-pointer ${activeDrawerTab === t.id ? "border-orange-500 text-slate-900" : "border-transparent text-slate-400 hover:text-slate-600"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Drawer Body Content */}
            <div className="flex-grow overflow-y-auto p-6 space-y-6">
              
              {/* TAB: GENERAL */}
              {activeDrawerTab === "general" && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  
                  {/* Summary Block */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Özeti</p>
                    <p className="text-xs text-slate-700 font-semibold leading-relaxed">{selectedOrder.summary}</p>
                    <div className="h-px bg-slate-200/50" />
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Ödeme Şekli</span>
                        <span className="font-bold text-slate-900 bg-white px-2.5 py-1 border border-slate-200 rounded-lg shadow-2xs">
                          {selectedOrder.method || "Kredi Kartı"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Kargo Gönderimi</span>
                        <span className="font-semibold text-slate-800">
                          {selectedOrder.cargoCompany || "Belirtilmedi"}
                        </span>
                      </div>
                      {(() => {
                        const genItems = parseOrderSummary(selectedOrder.summary, selectedOrder.amount, selectedOrder.items, selectedOrder.shippingFee, selectedOrder.cargoCompany);
                        const shipItem = genItems.find(it => it.isShipping);
                        const shipGross = shipItem ? Math.round(shipItem.price * shipItem.quantity * (1 + (shipItem.taxRate ?? 20) / 100) * 100) / 100 : 0;
                        const prodGross = Math.round((selectedOrder.amount - shipGross) * 100) / 100;
                        return (
                          <>
                            <div className="flex justify-between items-center text-slate-600">
                              <span>Ürünler Toplamı</span>
                              <span className="font-semibold text-slate-800">₺{prodGross.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between items-center text-slate-600">
                              <span>Kargo Ücreti</span>
                              <span className={`font-semibold ${shipGross > 0 ? "text-slate-800" : "text-emerald-600"}`}>
                                {shipGross > 0 ? `₺${shipGross.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}` : "Ücretsiz Kargo"}
                              </span>
                            </div>
                          </>
                        );
                      })()}
                      <div className="flex justify-between items-center pt-2 border-t border-slate-200/60">
                        <span className="font-bold text-slate-600">Genel Toplam</span>
                        <span className="font-extrabold text-orange-600 text-base">₺{selectedOrder.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Actions */}
                  <div className="space-y-3 bg-white p-4 border border-slate-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Durum Yönetimi</p>
                      {selectedOrder.status === "İptal Edildi" && (
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 flex items-center gap-1">
                          <Ban className="w-3 h-3" /> Sipariş İptal Edilmiştir
                        </span>
                      )}
                    </div>
                    {(selectedOrder.status === "Ödeme Bekliyor" || selectedOrder.status === "Ödeme Bekleniyor") && (
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-emerald-900">Havale / EFT Ödeme Onayı</p>
                          <p className="text-[10px] text-emerald-700 font-medium">Ödeme hesabınıza ulaştıysa onaylayıp cari tahsilatını işleyin.</p>
                        </div>
                        <button
                          type="button"
                          disabled={isActionPending}
                          onClick={() => handleConfirmPaymentAndCollection(selectedOrder.id, "Ödeme Onaylandı")}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Ödemeyi Onayla &amp; Tahsilat İşle
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {["Yeni", "Ödeme Onaylandı", "Hazırlanıyor", "Kargolandı", "Teslim Edildi"].map(st => (
                        <button
                          key={st}
                          disabled={isActionPending || selectedOrder.status === st}
                          onClick={() => handleUpdateStatus(selectedOrder.id, st as any)}
                          className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition cursor-pointer ${selectedOrder.status === st ? "bg-orange-500 text-white border-orange-500" : "bg-white border-slate-200 hover:bg-slate-50 text-slate-600"}`}
                        >
                          {st === "Kargolandı" ? "Kargoya Ver" : st}
                        </button>
                      ))}

                      {/* İptal Butonu */}
                      <button
                        disabled={isActionPending || selectedOrder.status === "İptal Edildi"}
                        onClick={() => handleOpenCancelModal(selectedOrder.id, selectedOrder.orderNumber)}
                        className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                          selectedOrder.status === "İptal Edildi"
                            ? "bg-rose-600 text-white border-rose-600 cursor-not-allowed opacity-90 shadow-xs"
                            : "bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-700"
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        {selectedOrder.status === "İptal Edildi" ? "İptal Edildi" : "Siparişi İptal Et"}
                      </button>
                    </div>
                  </div>

                  {/* Print Document Single Receipt */}
                  <div className="p-4 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Sipariş PDF Makbuzu</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Müşteri için yazdırılabilir fiş</p>
                    </div>
                    <button 
                      onClick={() => handlePrintSingleReceipt(selectedOrder)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Printer className="w-3.5 h-3.5" /> Yazdır
                    </button>
                  </div>

                  {/* Order Fulfillment & Invoicing Widget */}
                  <OrderFulfillmentWidget order={selectedOrder} onComplete={refreshOrders} />

                </div>
              )}

              {/* TAB: ITEMS */}
              {activeDrawerTab === "items" && (() => {
                const drawerItems = parseOrderSummary(
                  selectedOrder.summary,
                  selectedOrder.amount,
                  selectedOrder.items,
                  selectedOrder.shippingFee,
                  selectedOrder.cargoCompany
                );
                const { subtotal: subtotalNet, vat1: foodVat, vat20: shipVat } = calculateTaxBreakdown(drawerItems, selectedOrder.amount);
                return (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Kalemleri &amp; KDV Dökümü</p>
                  
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                    {drawerItems.map((item, idx) => {
                      const rate = item.taxRate ?? (item.isShipping ? 20 : 1);
                      const unitGross = Math.round(item.price * (1 + rate / 100) * 100) / 100;
                      const lineGross = Math.round(unitGross * item.quantity * 100) / 100;
                      return (
                      <div key={idx} className={`p-4 flex justify-between items-center gap-3 text-xs ${item.isShipping ? "bg-slate-50/80" : ""}`}>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {item.measure && (
                              <span className="px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-semibold">
                                {item.measure}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500 font-medium">Miktar: {item.quantity} Adet</span>
                            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold">
                              KDV %{rate}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-slate-900">₺{lineGross.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</p>
                          <p className="text-[9px] text-slate-400 mt-0.5">
                            ₺{unitGross.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} / adet (KDV Dahil)
                          </p>
                          <p className="text-[9px] text-slate-400">
                            Net: ₺{item.price.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>
                      );
                    })}
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Ara Toplam (KDV Hariç)</span>
                      <span className="font-semibold">₺{subtotalNet.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>KDV (%1 — Gıda)</span>
                      <span className="font-semibold">₺{foodVat.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                    </div>
                    {shipVat > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>KDV (%20 — Kargo)</span>
                        <span className="font-semibold">₺{shipVat.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-sm text-orange-600">
                      <span>Genel Toplam</span>
                      <span>₺{selectedOrder.amount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* TAB: CLIENT */}
              {activeDrawerTab === "client" && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  
                  {/* B2B Cari Details Card */}
                  <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cari Finans Analizi (B2B)</p>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-600">
                      <div>
                        <p className="text-[10px] text-slate-400">Cari Bakiye</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">₺18.500</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Risk Limiti</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">₺150.000</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Kullanılan Risk</p>
                        <p className="text-sm font-bold text-orange-600 mt-1">%12.3</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Vade Koşulu</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">30 Gün Cari</p>
                      </div>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="space-y-4">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Müşteri Kartı</p>
                    
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white text-xs">
                      <div className="p-4 flex items-center gap-3">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-700">{selectedOrder.email || "info@pekefe.com"}</span>
                      </div>
                      <div className="p-4 flex items-center gap-3">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-700">{selectedOrder.phone || "+90 (555) 123 4567"}</span>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB: LOGISTIC */}
              {activeDrawerTab === "logistic" && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  
                  {/* geleneksel lezzetler Lojistik */}
                  <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">geleneksel lezzetler Lojistik Paket Detayları</p>
                    
                    <div className="grid grid-cols-3 gap-3 text-center text-xs font-bold">
                      {(() => {
                        const logDetails = calculateLogisticDetails(selectedOrder.summary);
                        return (
                          <>
                            <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl">
                              <p className="text-[9px] text-slate-400 uppercase">Koli Sayısı</p>
                              <p className="text-base text-slate-800 mt-1">{logDetails.koli} Koli</p>
                            </div>
                            <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl">
                              <p className="text-[9px] text-slate-400 uppercase">Ağırlık</p>
                              <p className="text-base text-slate-800 mt-1">{logDetails.weight} kg</p>
                            </div>
                            <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl">
                              <p className="text-[9px] text-slate-400 uppercase">Desi</p>
                              <p className="text-base text-slate-800 mt-1">{logDetails.desi} Desi</p>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Kargo Info */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Kargo Firması</p>
                    
                    <div className="flex items-center gap-2 text-slate-800 font-bold">
                      <Truck className="w-4 h-4 text-orange-500" />
                      <span>{selectedOrder.cargoCompany || "Henüz Belirlenmedi"}</span>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB: TIMELINE */}
              {activeDrawerTab === "timeline" && (
                <div className="p-4 border border-slate-200 rounded-xl bg-white animate-in fade-in duration-200">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-5">Sipariş İşlem Tarihçesi</p>
                  
                  <div className="relative border-l border-slate-200 pl-5 ml-2.5 space-y-6">
                    {/* Step 3 */}
                    <div className="relative">
                      <div className="absolute -left-[27px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center border-2 border-white"><Check className="w-2.5 h-2.5" /></div>
                      <p className="text-xs font-bold text-slate-800">Sipariş Onaylandı & MRP Sürecine Alındı</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{selectedOrder.date} 10:14</p>
                    </div>
                    {/* Step 2 */}
                    <div className="relative">
                      <div className="absolute -left-[27px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center border-2 border-white"><Check className="w-2.5 h-2.5" /></div>
                      <p className="text-xs font-bold text-slate-800">Ödeme Doğrulandı ({selectedOrder.method || "Kredi Kartı / Havale"})</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{selectedOrder.date} 09:50</p>
                    </div>
                    {/* Step 1 */}
                    <div className="relative">
                      <div className="absolute -left-[27px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center border-2 border-white"><Check className="w-2.5 h-2.5" /></div>
                      <p className="text-xs font-bold text-slate-800">Sipariş Alındı</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{selectedOrder.date} 09:42</p>
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>
      )}

      {/* 6. FLOATING YÜZEN AI OPERASYON ASİSTANI */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        {isAiOpen && (
          <div className="mb-3 w-80 sm:w-96 h-[420px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider">PEKEFE AI Lojistik Asistanı</span>
              </div>
              <button 
                onClick={() => setIsAiOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Conversation Messages */}
            <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {aiMessages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`p-3 rounded-xl text-xs max-w-[85%] leading-relaxed ${msg.role === "assistant" ? "bg-white border border-slate-200 text-slate-700" : "bg-orange-500 text-white ml-auto"}`}
                >
                  {msg.content}
                </div>
              ))}
            </div>

            {/* Preset Action commands */}
            <div className="px-3 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
              {[
                "Bugün neden satış düştü?",
                "En riskli bayileri göster.",
                "En çok satılan İspir ürünü?"
              ].map(cmd => (
                <button 
                  key={cmd}
                  onClick={() => {
                    setAiInput(cmd);
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-orange-50 hover:text-orange-600 rounded-lg text-[10px] font-bold text-slate-600 border border-slate-200/50 cursor-pointer transition"
                >
                  {cmd}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleAiCommand} className="p-3 border-t border-slate-150 bg-white flex gap-2">
              <input 
                type="text" 
                placeholder="Lojistik veya cari risk sorunuz..." 
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                className="flex-grow px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-orange-400 font-semibold"
              />
              <button 
                type="submit"
                className="p-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition cursor-pointer flex items-center justify-center"
              >
                <SendHorizontal className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        <button 
          onClick={() => setIsAiOpen(!isAiOpen)}
          className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors shadow-2xl cursor-pointer"
          title="Pekefe Lojistik AI Asistanı"
        >
          <MessageSquare className="w-5 h-5" />
        </button>
      </div>

      {/* 7. SİPARİŞ İPTAL ONAY MODALI */}
      {cancelModal.isOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => {
            if (!isActionPending) {
              setCancelModal({ isOpen: false, orderId: null, orderNumber: null, isBulk: false, reason: "" });
            }
          }}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Ban className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {cancelModal.isBulk ? "Toplu Sipariş İptali" : "Siparişi İptal Et"}
                </h3>
                <p className="text-xs text-slate-500">
                  {cancelModal.isBulk ? (
                    <strong className="text-slate-800">{cancelModal.orderNumber}</strong>
                  ) : (
                    <>
                      <strong className="text-slate-800">#{cancelModal.orderNumber}</strong> numaralı sipariş
                    </>
                  )}{" "}
                  iptal edilecek ve durumu <em>"İptal Edildi"</em> olarak güncellenecektir.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                İptal Sebebi <span className="text-slate-400 font-normal">(İsteğe Bağlı)</span>
              </label>
              <textarea
                value={cancelModal.reason}
                onChange={(e) => setCancelModal(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Örn: Müşteri talebi, stok yetersizliği, hatalı ödeme..."
                rows={3}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-rose-400 font-medium transition"
              />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              ⚠️ İptal edilen sipariş için müşteriye otomatik e-posta bildirimi gönderilecek ve ilgili cari hesap hareketleri ters kayıtla dengelenecektir.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isActionPending}
                onClick={() => setCancelModal({ isOpen: false, orderId: null, orderNumber: null, isBulk: false, reason: "" })}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isActionPending}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isActionPending ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>İşleniyor...</span>
                  </>
                ) : (
                  <>
                    <Ban className="w-3.5 h-3.5" />
                    <span>{cancelModal.isBulk ? "Seçilenleri İptal Et" : "İptali Onayla"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ── PREMIUM ORDER FULFILLMENT & INVOICING WIDGET ──
function OrderFulfillmentWidget({ order, onComplete }: { order: any; onComplete: () => void }) {
  const [together, setTogether] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [quantities, setQuantities] = useState<Record<string, { ship: number; invoice: number }>>({});
  const [waybills, setWaybills] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  useEffect(() => {
    if (!order?.id) return;
    setLoading(true);
    getFulfillmentDetailsAction(order.id).then(res => {
      if (res.success && res.items) {
        setItems(res.items);
        setWaybills(res.waybills || []);
        setInvoices(res.invoices || []);
        
        const initial: Record<string, { ship: number; invoice: number }> = {};
        res.items.forEach((item: any) => {
          initial[item.productName] = {
            ship: item.orderedQty - item.shippedQty,
            invoice: item.orderedQty - item.invoicedQty,
          };
        });
        setQuantities(initial);
      }
      setLoading(false);
    });
  }, [order?.id]);

  const handleQtyChange = (name: string, field: "ship" | "invoice", value: number, max: number) => {
    const cleanVal = Math.max(0, Math.min(max, value));
    setQuantities(prev => ({
      ...prev,
      [name]: {
        ...prev[name],
        [field]: cleanVal,
      }
    }));
  };

  const handleFulfill = async () => {
    setSaving(true);
    const payloadItems = items.map(item => ({
      productName: item.productName,
      price: item.price,
      orderedQty: item.orderedQty,
      shipQty: quantities[item.productName]?.ship ?? 0,
      invoiceQty: quantities[item.productName]?.invoice ?? 0
    }));

    const res = await createInvoiceAndWaybillAction(order.id, together, payloadItems);
    setSaving(false);
    if (res.success) {
      toast.success("Belgeler başarıyla oluşturuldu.");
      onComplete();
    } else {
      const errMsg = "error" in res ? String(res.error) : "Belgeler oluşturulamadı.";
      toast.error(errMsg);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6 bg-slate-950/80 border border-slate-800 rounded-2xl">
        <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mr-2" />
        <span className="text-xs font-bold text-slate-400">Sevkiyat Bilgileri Yükleniyor...</span>
      </div>
    );
  }

  const isFullyFulfilled = items.length > 0 && items.every(i => i.shippedQty === i.orderedQty && i.invoicedQty === i.orderedQty);

  return (
    <div className="w-full rounded-2xl bg-[#0f172a] border border-slate-700/60 text-slate-100 shadow-2xl p-5 overflow-hidden relative">
      <div className="absolute -top-12 -right-12 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl" />
      
      <div className="flex justify-between items-center gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] uppercase font-black tracking-widest text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded flex items-center gap-1">
              Akıllı Sevkiyat
            </span>
          </div>
          <h4 className="text-sm font-black mt-1 text-white uppercase tracking-wider">Sevkiyat ve Faturalandırma</h4>
        </div>

        {!isFullyFulfilled && (
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <span className="text-xs font-bold text-slate-300 pl-1.5">Birlikte Oluştur</span>
            <button
              type="button"
              onClick={() => setTogether(!together)}
              className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 relative outline-none ${
                together ? "bg-orange-500" : "bg-slate-800"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform duration-200 ${
                  together ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        )}
      </div>

      <div className="my-4">
        {isFullyFulfilled ? (
          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4 text-center">
            <p className="text-sm font-bold text-emerald-400">
              ✓ Bu siparişe ait tüm ürünlerin sevkiyatı ve faturalandırması tamamlanmıştır.
            </p>
          </div>
        ) : together ? (
          <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-200">
              Kalan tüm ürünler için otomatik olarak <strong>1 adet Sevk İrsaliyesi</strong> ve <strong>1 adet e-Fatura</strong> eşzamanlı olarak oluşturulacaktır.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-2 px-1">Ürün</th>
                  <th className="py-2 px-1 text-center">Sipariş</th>
                  <th className="py-2 px-1 text-center">Sevk</th>
                  <th className="py-2 px-1 text-center">Fatura</th>
                  <th className="py-2 px-1 text-right w-20">Yeni Sevk</th>
                  <th className="py-2 px-1 text-right w-20">Yeni Fat.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm">
                {items.map(item => {
                  const remShip = item.orderedQty - item.shippedQty;
                  const remInv = item.orderedQty - item.invoicedQty;
                  return (
                    <tr key={item.productName} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 px-1 font-bold text-slate-200 truncate max-w-[140px]">{item.productName}</td>
                      <td className="py-2.5 px-1 text-center text-slate-300 font-bold">{item.orderedQty}</td>
                      <td className="py-2.5 px-1 text-center">
                        <span className={`px-2 py-0.5 rounded font-bold text-xs ${remShip > 0 ? "bg-orange-500/15 text-orange-400" : "bg-slate-800 text-slate-500"}`}>
                          {item.shippedQty}/{item.orderedQty}
                        </span>
                      </td>
                      <td className="py-2.5 px-1 text-center">
                        <span className={`px-2 py-0.5 rounded font-bold text-xs ${remInv > 0 ? "bg-blue-500/15 text-blue-400" : "bg-slate-800 text-slate-500"}`}>
                          {item.invoicedQty}/{item.orderedQty}
                        </span>
                      </td>
                      <td className="py-2.5 px-1 text-right">
                        <input
                          type="number"
                          value={quantities[item.productName]?.ship ?? 0}
                          onChange={e => handleQtyChange(item.productName, "ship", parseInt(e.target.value) || 0, remShip)}
                          className="w-16 bg-slate-800 border border-slate-700 rounded py-1 px-1.5 text-right text-white font-bold text-sm outline-none focus:border-orange-500"
                        />
                      </td>
                      <td className="py-2.5 px-1 text-right">
                        <input
                          type="number"
                          value={quantities[item.productName]?.invoice ?? 0}
                          onChange={e => handleQtyChange(item.productName, "invoice", parseInt(e.target.value) || 0, remInv)}
                          className="w-16 bg-slate-800 border border-slate-700 rounded py-1 px-1.5 text-right text-white font-bold text-sm outline-none focus:border-blue-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(waybills.length > 0 || invoices.length > 0) && (
        <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-black text-slate-300 uppercase tracking-wider">Oluşturulan Belgeler</p>
            <span className="text-[10px] text-slate-400 font-semibold italic">Belgeleri incelemek ve yazdırmak için yanlarındaki butonları kullanabilirsiniz.</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {waybills.map(w => (
              <div key={w.id} className="bg-slate-800/60 p-3 border border-slate-700 rounded-xl flex items-center justify-between hover:bg-slate-800 transition-colors">
                <span className="font-mono text-slate-200 font-black text-sm">{w.despatchNo}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] bg-orange-500/15 text-orange-400 px-2 py-1 rounded font-black">İRSALİYE</span>
                  {/* PDF Print */}
                  <button
                    type="button"
                    onClick={() => window.open(`/api/despatch/${w.id}/pdf`, "_blank")}
                    className="p-1.5 text-slate-400 hover:text-orange-400 hover:bg-slate-700 rounded transition cursor-pointer"
                    title="İrsaliye PDF Görüntüle / Yazdır"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  {/* XML Download */}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch(`/api/despatch/${w.id}/xml`);
                        if (!res.ok) throw new Error("XML oluşturulamadı");
                        const xml = await res.text();
                        const blob = new Blob([xml], { type: "application/xml" });
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${w.despatchNo}_GIB_UBL.xml`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        toast.success("e-İrsaliye XML indirildi.");
                      } catch (e: any) {
                        toast.error("XML indirme hatası: " + e.message);
                      }
                    }}
                    className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded transition cursor-pointer"
                    title="e-İrsaliye GİB XML İndir"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {invoices.map(inv => {
              const formattedNo = `FAT-${inv.date ? inv.date.substring(0, 10).replace(/-/g, '') : new Date().toISOString().substring(0,10).replace(/-/g,'')}`;
              return (
                <div key={inv.id} className="bg-slate-800/60 p-3 border border-slate-700 rounded-xl flex items-center justify-between hover:bg-slate-800 transition-colors">
                  <div className="flex flex-col">
                    <span className="font-mono text-slate-200 font-black text-sm">{formattedNo}</span>
                    <span className="text-xs text-slate-400 font-semibold mt-0.5">Tutar: ₺{inv.totalAmount?.toLocaleString("tr-TR") || 0}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] bg-blue-500/15 text-blue-400 px-2 py-1 rounded font-black">FATURA</span>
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
        <div className="flex justify-between items-center pt-3 border-t border-slate-800 mt-4">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-bold">
            <span>Yasal süre: İrsaliyeden sonra 7 gündür.</span>
          </div>
          
          <button
            type="button"
            onClick={handleFulfill}
            disabled={saving}
            className="px-5 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-slate-950 font-black rounded-lg text-sm flex items-center gap-1.5 shadow-lg transition active:scale-95 cursor-pointer"
          >
            {saving ? (
              <div className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>Belgeleri Oluştur</span>
          </button>
        </div>
      )}
    </div>
  );
}
