"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Search,
  Eye,
  Truck,
  CheckCircle2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
  Filter,
  RotateCcw,
  Columns,
  KanbanSquare,
  List,
  FileDown,
  Ban,
  Inbox,
  FileText,
  X,
  Trash2,
} from "lucide-react";
import { useFinance, CurrentAccount } from "@/context/FinanceContext";
import { useOrders, Order } from "@/context/OrderContext";
import { toast } from "sonner";

import {
  updateOrderStatusAction,
  bulkUpdateOrderStatusAction,
  bulkGenerateInvoicesAction,
} from "../server/orderActions";
import {
  getSavedOrderViewsAction,
  saveOrderViewsAction,
  type SavedOrderView,
} from "../server/erpOrderActions";
import {
  ORDER_STATUS_OPTIONS,
  escapeHtml,
  extractCarrierAndChannel,
  parseOrderDateSafe,
} from "../utils/orderHelpers";
import {
  calculateLogisticDetailsClient,
  getStatusBadgeStyle,
  isCancelledStatus,
  isReturnedStatus,
} from "../utils/orderParsers";
import {
  buildSafeOrderReceiptCardHtml,
  exportOrdersToExcel,
  exportOrdersToPdf,
  openCargoLabelsPrintWindow,
  openPickListsPrintWindow,
} from "../utils/orderPrintService";
import { OrderMetricsGrid, type OrderMetricsData } from "./OrderMetricsGrid";
import { OrderKanbanBoard } from "./OrderKanbanBoard";
import { OrderDetailDrawer } from "./OrderDetailDrawer";
import { OrderEditModal } from "./OrderEditModal";
import { OrderRmaModal } from "./OrderRmaModal";
import { OrderAiCopilot } from "./OrderAiCopilot";

const DEFAULT_SAVED_VIEWS: SavedOrderView[] = [
  {
    id: "preset-pending-transfer",
    name: "Bekleyen Havaleler",
    filterStatus: "Yeni",
    filterType: "Tümü",
    filterPayment: "Havale",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "preset-prep-b2b",
    name: "Hazırlanan B2B Siparişler",
    filterStatus: "Hazırlanıyor",
    filterType: "B2B",
    filterPayment: "Tümü",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export default function OrderCommandCenter() {
  const { type } = useParams();
  const { orders, refreshOrders } = useOrders();
  const { accounts } = useFinance();

  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  // Search & Filters (Lazy init avoids setState in useEffect)
  const [searchTerm, setSearchTerm] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("search")?.trim() || ""
      : ""
  );
  const [statusFilter, setStatusFilter] = useState("Tümü");
  const [clientTypeFilter, setClientTypeFilter] = useState("Tümü");
  const [paymentFilter, setPaymentFilter] = useState("Tümü");
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [mountNow] = useState(() => Date.now());

  // Persistent Saved Views
  const [savedViews, setSavedViews] = useState<SavedOrderView[]>(DEFAULT_SAVED_VIEWS);
  const [newFilterName, setNewFilterName] = useState("");

  // Pagination & Sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(15);
  const [sortField, setSortField] = useState<keyof Order>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [visibleColumns, setVisibleColumns] = useState({
    orderNumber: true,
    client: true,
    summary: true,
    logistic: true,
    amount: true,
    status: true,
  });
  const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
  const [isExcelDropdownOpen, setIsExcelDropdownOpen] = useState(false);
  const [isPdfDropdownOpen, setIsPdfDropdownOpen] = useState(false);

  // Selection & Drawer State (ID tabanlı tutulduğu için refreshOrders sonrası bayatlamaz)
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [dismissedAutoOpen, setDismissedAutoOpen] = useState(false);

  const selectedOrder = useMemo(() => {
    if (selectedOrderId) {
      return orders.find((o) => o.id === selectedOrderId) || null;
    }
    if (!dismissedAutoOpen && typeof window !== "undefined" && orders.length > 0) {
      const q = new URLSearchParams(window.location.search).get("search")?.trim();
      if (q) {
        const cleanQ = q.replace(/^#/, "").toUpperCase();
        return (
          orders.find(
            (o) =>
              String(o.id || "").replace(/^#/, "").toUpperCase() === cleanQ ||
              String(o.orderNumber || "").replace(/^#/, "").toUpperCase() === cleanQ
          ) || null
        );
      }
    }
    return null;
  }, [orders, selectedOrderId, dismissedAutoOpen]);

  // Sub-modals
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [rmaOrder, setRmaOrder] = useState<Order | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);
  const [confirmingPaymentId, setConfirmingPaymentId] = useState<string | null>(null);
  const [bulkNextStatus, setBulkNextStatus] = useState<string>("Hazırlanıyor");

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

  const [cmsSettings, setCmsSettings] = useState<any>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) setCmsSettings(data);
      })
      .catch(() => {});

    getSavedOrderViewsAction()
      .then((res) => {
        if (res.success && Array.isArray(res.views) && res.views.length > 0) {
          setSavedViews(res.views);
        }
      })
      .catch(() => {});
  }, []);

  const isB2B = Array.isArray(type) ? type[0] === "b2b" : type === "b2b";
  const isAll = Array.isArray(type) ? !type[0] || type[0] === "all" : !type || type === "all";
  const pageTitle = isAll
    ? "Tüm Siparişler"
    : isB2B
      ? "B2B Bayi Siparişleri"
      : "B2C Perakende Satışlar";

  // Refresh on mount
  useEffect(() => {
    refreshOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const findClientAccount = (clientName: string, clientEmail?: string): CurrentAccount | undefined => {
    const normEmail = String(clientEmail || "").trim().toLowerCase();
    const normName = String(clientName || "").trim().toLowerCase();
    if (normEmail && normEmail !== "belirtilmedi" && normEmail !== "info@pekefe.com") {
      const byEmail = accounts.find((a) => a.email?.trim().toLowerCase() === normEmail);
      if (byEmail) return byEmail;
    }
    return accounts.find(
      (a) =>
        (normName && a.name.trim().toLowerCase() === normName) ||
        (normName && a.email?.trim().toLowerCase() === normName)
    );
  };

  // Gerçek zamanlı KPI & 30 günlük aktif B2B bayi hesabı
  const metrics = useMemo<OrderMetricsData>(() => {
    const relevant = orders.filter((o) => (isAll ? true : isB2B ? o.type === "B2B" : o.type === "B2C"));
    const activeOrders = relevant.filter((o) => !isCancelledStatus(o.status) && !isReturnedStatus(o.status));
    const totalVolume = activeOrders.reduce((sum, o) => sum + (Number(o.amount || (o as any).total) || 0), 0);
    const totalCount = activeOrders.length;
    const cancelledCount = relevant.filter((o) => isCancelledStatus(o.status)).length;
    const returnsCount = relevant.filter((o) => isReturnedStatus(o.status)).length;
    const avgBasket = totalCount > 0 ? Math.round(totalVolume / totalCount) : 0;

    const thirtyDaysAgo = mountNow - 30 * 24 * 60 * 60 * 1000;
    const activeDealersSet = new Set(
      activeOrders
        .filter((o) => {
          if (o.type !== "B2B") return false;
          const d = parseOrderDateSafe((o as any).createdAt || o.date);
          return d ? d.getTime() >= thirtyDaysAgo : true;
        })
        .map((o) => o.client)
    );

    return {
      totalVolume,
      totalCount,
      allCount: relevant.length,
      cancelledCount,
      returnsCount,
      processing: activeOrders.filter((o) => /hazırlanıyor|paketlendi|faturalandı/i.test(o.status)).length,
      shipped: activeOrders.filter((o) => /kargoland|kargoya/i.test(o.status)).length,
      pendingTransfers: activeOrders.filter(
        (o) =>
          (/yeni|ödeme beklen|ödeme bekliyor/i.test(o.status) &&
            o.method?.toLowerCase().includes("havale"))
      ).length,
      avgBasket,
      activeDealers: activeDealersSet.size,
      b2bCount: activeOrders.filter((o) => o.type === "B2B").length,
      b2cCount: activeOrders.filter((o) => o.type !== "B2B").length,
    };
  }, [orders, isAll, isB2B, mountNow]);

  // Filtering & Sorting
  const filteredAndSortedOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matches = orders.filter((order) => {
      const matchesType = isAll ? true : isB2B ? order.type === "B2B" : order.type === "B2C";
      const matchSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.client.toLowerCase().includes(q) ||
        order.summary.toLowerCase().includes(q) ||
        (order.trackingNo && order.trackingNo.toLowerCase().includes(q));

      let matchStatus = true;
      if (statusFilter === "Tümü") matchStatus = true;
      else if (statusFilter === "Aktif")
        matchStatus = !isCancelledStatus(order.status) && !isReturnedStatus(order.status);
      else if (statusFilter === "İptal Edildi" || statusFilter === "İptal")
        matchStatus = isCancelledStatus(order.status);
      else if (statusFilter === "İade" || statusFilter === "İade Talebi" || statusFilter === "İade Tamamlandı")
        matchStatus = isReturnedStatus(order.status);
      else matchStatus = order.status === statusFilter;

      const matchClientType = clientTypeFilter === "Tümü" || order.type === clientTypeFilter;
      const matchPayment =
        paymentFilter === "Tümü" ||
        Boolean(order.method?.toLowerCase().includes(paymentFilter.toLowerCase()));

      return matchesType && matchSearch && matchStatus && matchClientType && matchPayment;
    });

    const parseOrderTimestamp = (o: any): number => {
      if (o?.createdAt) {
        const t = new Date(o.createdAt).getTime();
        if (!isNaN(t)) return t;
      }
      const d = parseOrderDateSafe(o?.date);
      return d ? d.getTime() : 0;
    };

    return [...matches].sort((a, b) => {
      if (sortField === "date") {
        const timeA = parseOrderTimestamp(a);
        const timeB = parseOrderTimestamp(b);
        return sortDirection === "asc" ? timeA - timeB : timeB - timeA;
      }
      let valA: any = a[sortField] ?? "";
      let valB: any = b[sortField] ?? "";
      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();
      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [orders, isAll, isB2B, searchTerm, statusFilter, clientTypeFilter, paymentFilter, sortField, sortDirection]);

  const totalPages = Math.ceil(filteredAndSortedOrders.length / rowsPerPage);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredAndSortedOrders.slice(start, start + rowsPerPage);
  }, [filteredAndSortedOrders, safePage, rowsPerPage]);

  const toggleSelectRow = (id: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (visibleOrders: Order[]) => {
    const allSelected = visibleOrders.length > 0 && visibleOrders.every((o) => selectedRows.has(o.id));
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (allSelected) visibleOrders.forEach((o) => next.delete(o.id));
      else visibleOrders.forEach((o) => next.add(o.id));
      return next;
    });
  };

  const handleSort = (field: keyof Order) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    setIsActionPending(true);
    const result = await updateOrderStatusAction(orderId, status);
    setIsActionPending(false);

    if (result.success) {
      toast.success(`Sipariş durumu "${status}" olarak güncellendi.`);
      await refreshOrders();
    } else {
      toast.error(result.error || "Güncelleme sırasında bir hata oluştu.");
    }
  };

  const handleBulkUpdateStatus = async () => {
    if (selectedRows.size === 0) return;
    const ids = Array.from(selectedRows);
    setIsActionPending(true);
    const res = await bulkUpdateOrderStatusAction(ids, bulkNextStatus);
    setIsActionPending(false);
    if (res.success) {
      toast.success(`${ids.length} sipariş "${bulkNextStatus}" olarak güncellendi.`);
      setSelectedRows(new Set());
      await refreshOrders();
    } else {
      toast.error(res.error || "Toplu durum güncellemesi başarısız.");
    }
  };

  const handleConfirmPaymentAndCollection = async (
    orderId: string,
    nextStatus: Order["status"] = "Ödeme Onaylandı"
  ) => {
    setIsActionPending(true);
    setConfirmingPaymentId(orderId);
    try {
      const res = await fetch("/api/orders/confirm-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, nextStatus }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Ödeme onaylandı ve tahsilat işlendi.");
        await refreshOrders();
      } else {
        toast.error(result.error || "Ödeme onayı işlenemedi.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Ödeme onayı sırasında hata oluştu.");
    } finally {
      setIsActionPending(false);
      setConfirmingPaymentId(null);
    }
  };

  const handleConfirmCancel = async () => {
    setIsActionPending(true);
    try {
      if (cancelModal.isBulk) {
        const ids = Array.from(selectedRows);
        const orderItems = ids.map((id) => {
          const found = orders.find((o) => o.id === id);
          return { id, orderNumber: found?.orderNumber || id };
        });
        const res = await fetch("/api/orders/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderItems, orderIds: ids, reason: cancelModal.reason }),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          toast.success(`${result.succeededCount ?? ids.length} sipariş iptal edildi.`);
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
          toast.success("Sipariş iptal edildi, stok/cari güncellendi.");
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

  // Print & Export helpers
  const getSelectedTargetOrders = () =>
    filteredAndSortedOrders.filter(
      (o) => selectedRows.has(o.id) || (o.orderNumber && selectedRows.has(o.orderNumber))
    );

  const handleBulkGenerateInvoices = async () => {
    const selectedOrders = getSelectedTargetOrders();
    if (selectedOrders.length === 0) {
      toast.error("Lütfen faturalandırmak için görünen listeden sipariş seçiniz.");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazıcı penceresi engellendi.");
      return;
    }

    const companyEmail = cmsSettings?.contactEmail || "info@pekefe.com";
    const invoicesHtml = selectedOrders
      .map((order) =>
        buildSafeOrderReceiptCardHtml(order, {
          dateLabel: "Tarih",
          footerHeading: "PEKEFE · Geleneksel ve Doğal Lezzetleri Tercih Ettiğiniz İçin Teşekkür Ederiz!",
          footerSubline: `Müşteri Destek & Sipariş Takibi: ${companyEmail} · www.pekefe.com`,
          cmsSettings,
          clientAcc: findClientAccount(order.client, order.email),
        })
      )
      .join("");

    printWindow.document.write(`
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Toplu Sipariş Faturaları - PEKEFE</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 20px; background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; }
            .card:last-child { page-break-after: auto !important; break-after: auto !important; }
            @media print { body { background: #fff; padding: 0; } .card { border: none !important; box-shadow: none !important; margin: 0 !important; padding: 0 !important; max-width: 100% !important; } }
          </style>
          <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
        </head>
        <body>${invoicesHtml}</body>
      </html>
    `);
    printWindow.document.close();

    bulkGenerateInvoicesAction(selectedOrders.map((o) => o.id))
      .then((res) => {
        if (res?.success) refreshOrders();
      })
      .catch(() => {});

    toast.success(`${selectedOrders.length} adet fatura hazırlandı ve yazdırılıyor.`);
    setSelectedRows(new Set());
  };

  const handlePrintSingleReceipt = (order: Order) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Yazdırma penceresi engellendi.");
      return;
    }
    const companyEmail = cmsSettings?.contactEmail || "info@pekefe.com";
    const cardHtml = buildSafeOrderReceiptCardHtml(order, {
      dateLabel: "Makbuz Tarihi",
      footerHeading: "Bizi tercih ettiğiniz için teşekkür ederiz!",
      footerSubline: `PEKEFE Geleneksel & Doğal Lezzetler Destek Hattı: ${companyEmail} · www.pekefe.com`,
      cmsSettings,
      clientAcc: findClientAccount(order.client, order.email),
    });

    printWindow.document.write(`
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Sipariş Makbuzu - #${escapeHtml(order.orderNumber || order.id)}</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 20px; background: #f8fafc; margin: 0; }
            @media print { body { background: #fff; padding: 0; } .card { border: none !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; max-width: 100% !important; } }
          </style>
        </head>
        <body onload="window.print()">${cardHtml}</body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleBulkPrintKargoLabels = (singleOrder?: Order) => {
    const targetOrders = singleOrder ? [singleOrder] : getSelectedTargetOrders();
    if (targetOrders.length === 0) {
      toast.error("Etiket yazdırmak için sipariş seçiniz.");
      return;
    }
    const ok = openCargoLabelsPrintWindow({
      selectedOrders: targetOrders,
      cmsSettings,
      findClientAccount,
    });
    if (!ok) toast.error("Yazıcı penceresi engellendi.");
  };

  const handleBulkPrintPickLists = () => {
    const targetOrders = getSelectedTargetOrders();
    if (targetOrders.length === 0) {
      toast.error("Çeki listesi için sipariş seçiniz.");
      return;
    }
    const ok = openPickListsPrintWindow({ selectedOrders: targetOrders, cmsSettings });
    if (!ok) toast.error("Yazıcı penceresi engellendi.");
  };

  const handleExportExcel = (mode: "selected" | "all") => {
    const targetOrders = mode === "selected" ? getSelectedTargetOrders() : filteredAndSortedOrders;
    if (targetOrders.length === 0) {
      toast.error("Aktarılacak sipariş bulunamadı.");
      return;
    }
    exportOrdersToExcel(targetOrders, mode);
    toast.success("Excel listesi indirildi.");
    setIsExcelDropdownOpen(false);
  };

  const handleExportPdf = (mode: "selected" | "all") => {
    const targetOrders = mode === "selected" ? getSelectedTargetOrders() : filteredAndSortedOrders;
    if (targetOrders.length === 0) {
      toast.error("Aktarılacak sipariş bulunamadı.");
      return;
    }
    exportOrdersToPdf(targetOrders, mode);
    toast.success("PDF listesi indirildi.");
    setIsPdfDropdownOpen(false);
  };

  // Persistent Saved Views handlers
  const applySavedView = (view: SavedOrderView) => {
    setSearchTerm(view.searchQuery || "");
    setStatusFilter(view.filterStatus || "Tümü");
    setClientTypeFilter(view.filterType || "Tümü");
    setPaymentFilter(view.filterPayment || "Tümü");
    setCurrentPage(1);
    toast.success(`"${view.name}" görünümü uygulandı.`);
  };

  const handleSaveCurrentView = async () => {
    if (!newFilterName.trim()) {
      toast.error("Lütfen bir görünüm adı girin.");
      return;
    }
    const newView: SavedOrderView = {
      id: `view-${Date.now()}`,
      name: newFilterName.trim(),
      filterStatus: statusFilter,
      filterType: clientTypeFilter,
      filterPayment: paymentFilter,
      searchQuery: searchTerm,
      createdAt: new Date().toISOString(),
    };
    const nextViews = [...savedViews, newView];
    setSavedViews(nextViews);
    setNewFilterName("");
    const res = await saveOrderViewsAction(nextViews);
    if (res.success) toast.success("Görünüm kalıcı olarak kaydedildi.");
    else toast.error(res.error || "Görünüm sunucuya kaydedilemedi.");
  };

  const handleDeleteSavedView = async (id: string) => {
    const nextViews = savedViews.filter((v) => v.id !== id);
    setSavedViews(nextViews);
    await saveOrderViewsAction(nextViews);
    toast.success("Kayıtlı görünüm silindi.");
  };

  const activeColSpan = Object.values(visibleColumns).filter(Boolean).length + 2;

  return (
    <div className="flex-grow flex flex-col bg-[#F5F7FA] min-h-screen text-slate-800 font-sans pb-24">
      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Inbox className="w-6 h-6 text-orange-500" /> {pageTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              PEKEFE ERP Sipariş, Stok Rezervasyonu, Lot/SKT, Kargo &amp; RMA Komuta Merkezi
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <List className="w-3.5 h-3.5" /> Liste
              </button>
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "kanban" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <KanbanSquare className="w-3.5 h-3.5" /> Kanban
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                refreshOrders();
                toast.success("Sipariş listesi güncellendi.");
              }}
              className="p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition shadow-sm cursor-pointer"
              title="Yenile"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 1. KPI Metrics */}
        <OrderMetricsGrid metrics={metrics} />

        {/* 2. Expandable Filters */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div
            onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            className="px-5 py-4 flex justify-between items-center bg-slate-50/50 border-b border-slate-100 cursor-pointer select-none"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-orange-500" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Gelişmiş Arama, Filtreleme &amp; Kalıcı Görünümler
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${isFilterPanelOpen ? "rotate-180" : ""}`}
            />
          </div>

          {isFilterPanelOpen && (
            <div className="p-5 border-b border-slate-100 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Arama</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="No, müşteri, ürün, takip kodu..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-orange-400 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Sipariş Durumu</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tüm Durumlar</option>
                    <option value="Aktif">Aktif Siparişler (İptal/İade Hariç)</option>
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Müşteri Tipi</label>
                  <select
                    value={clientTypeFilter}
                    onChange={(e) => {
                      setClientTypeFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tüm Müşteri Tipleri</option>
                    <option value="B2B">B2B Bayi</option>
                    <option value="B2C">B2C Perakende</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Ödeme Tipi</label>
                  <select
                    value={paymentFilter}
                    onChange={(e) => {
                      setPaymentFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    <option value="Tümü">Tümü</option>
                    <option value="Havale">Banka Havalesi</option>
                    <option value="Kredi Kartı">Kredi Kartı</option>
                    <option value="Cari">Cari Hesap Vade</option>
                  </select>
                </div>

                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("Tümü");
                      setClientTypeFilter("Tümü");
                      setPaymentFilter("Tümü");
                      setCurrentPage(1);
                      toast.success("Tüm filtreler sıfırlandı.");
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Kayıtlı Görünümler:</span>
                  {savedViews.map((v) => (
                    <div key={v.id} className="inline-flex items-center bg-orange-50 border border-orange-100 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => applySavedView(v)}
                        className="px-2.5 py-1 text-orange-700 hover:bg-orange-100 text-xs font-semibold transition cursor-pointer"
                      >
                        {v.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedView(v.id)}
                        className="px-1.5 py-1 text-orange-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Görünümü Sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Görünüm adı..."
                    value={newFilterName}
                    onChange={(e) => setNewFilterName(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-orange-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrentView}
                    className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. CORE CONTENT */}
        {viewMode === "list" ? (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            {/* Quick Status Tabs */}
            <div className="px-5 py-2.5 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Hızlı Filtre:</span>
              {[
                { key: "Tümü", label: "Tümü", count: metrics.allCount, activeCls: "bg-slate-900 text-white" },
                { key: "Aktif", label: "Aktif Siparişler", count: metrics.totalCount, activeCls: "bg-emerald-600 text-white" },
                { key: "Hazırlanıyor", label: "Hazırlanan", count: metrics.processing, activeCls: "bg-amber-600 text-white" },
                { key: "Kargolandı", label: "Kargoda", count: metrics.shipped, activeCls: "bg-indigo-600 text-white" },
                { key: "İptal Edildi", label: "İptal Edilenler", count: metrics.cancelledCount, activeCls: "bg-rose-600 text-white" },
                ...(metrics.returnsCount > 0
                  ? [{ key: "İade", label: "İadeler / RMA", count: metrics.returnsCount, activeCls: "bg-purple-600 text-white" }]
                  : []),
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    statusFilter === tab.key
                      ? `${tab.activeCls} shadow-xs`
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/10 font-extrabold">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Table Action Bar */}
            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex flex-wrap justify-between items-center gap-2">
              <span className="text-xs text-slate-500 font-bold">{filteredAndSortedOrders.length} sipariş listeleniyor</span>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExcelDropdownOpen(!isExcelDropdownOpen);
                      setIsPdfDropdownOpen(false);
                      setIsColumnDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-sm"
                  >
                    <FileDown className="w-3.5 h-3.5 text-emerald-600" /> Excel İndir <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  {isExcelDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 w-52 z-40">
                      <button
                        type="button"
                        onClick={() => handleExportExcel("selected")}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> Seçilenleri Aktar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportExcel("all")}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700"
                      >
                        <Layers className="w-3.5 h-3.5 text-slate-400" /> Tümünü Aktar
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPdfDropdownOpen(!isPdfDropdownOpen);
                      setIsExcelDropdownOpen(false);
                      setIsColumnDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-sm"
                  >
                    <FileDown className="w-3.5 h-3.5 text-rose-600" /> PDF İndir <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  {isPdfDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 w-52 z-40">
                      <button
                        type="button"
                        onClick={() => handleExportPdf("selected")}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> Seçilenleri Aktar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPdf("all")}
                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700"
                      >
                        <Layers className="w-3.5 h-3.5 text-slate-400" /> Tümünü Aktar
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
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
                    <div className="absolute right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-2 w-48 z-40">
                      {Object.entries(visibleColumns).map(([key, val]) => (
                        <label
                          key={key}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 cursor-pointer select-none text-xs font-semibold text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={val}
                            onChange={() =>
                              setVisibleColumns((prev) => ({
                                ...prev,
                                [key]: !val,
                              }))
                            }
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
                  const badge = getStatusBadgeStyle(order.status);
                  const { carrier } = extractCarrierAndChannel(
                    order.summary,
                    order.cargoCompany,
                    order.trackingNo,
                    order.type
                  );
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
                            className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-500 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm whitespace-nowrap">#{order.orderNumber}</p>
                            <p className="text-[11px] text-slate-400 font-semibold">{order.date || "—"}</p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {order.status}
                        </span>
                      </div>

                      <div className="pl-6 space-y-1">
                        <p className="font-bold text-slate-800 text-xs">{order.client}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-2">{order.summary}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{carrier}</p>
                      </div>

                      <div className="pl-6 flex items-center justify-between gap-2 pt-1">
                        <span className="font-black text-slate-900 text-sm">
                          ₺{Number(order.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Detay
                          </button>
                          {(order.status === "Ödeme Bekliyor" || order.status === "Ödeme Bekleniyor") && (
                            <button
                              type="button"
                              onClick={() => handleConfirmPaymentAndCollection(order.id, "Ödeme Onaylandı")}
                              disabled={isActionPending}
                              className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 cursor-pointer"
                              title="Ödemeyi Onayla"
                            >
                              <CheckCircle2 className="w-4 h-4" />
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

            {/* Desktop Datagrid */}
            <div className="hidden md:block overflow-x-auto w-full">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/20">
                    <th className="p-4 w-12 text-center select-none">
                      <input
                        type="checkbox"
                        checked={paginatedOrders.length > 0 && paginatedOrders.every((o) => selectedRows.has(o.id))}
                        onChange={() => toggleSelectAll(paginatedOrders)}
                        className="w-4 h-4 rounded border-slate-200 text-orange-500 cursor-pointer"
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
                          <span>Müşteri &amp; Cari</span> <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    )}
                    {visibleColumns.summary && <th className="p-4">Sipariş Özeti</th>}
                    {visibleColumns.logistic && <th className="p-4">Lojistik &amp; Kargo</th>}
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
                    paginatedOrders.map((order) => {
                      const isSelected = selectedRows.has(order.id);
                      const clientAcc = findClientAccount(order.client, order.email);
                      const badge = getStatusBadgeStyle(order.status);
                      const { carrier, trackingNo } = extractCarrierAndChannel(
                        order.summary,
                        order.cargoCompany,
                        order.trackingNo,
                        order.type
                      );
                      const logDetails = calculateLogisticDetailsClient(order.summary, undefined, order.items);

                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-slate-50/50 transition-colors ${isSelected ? "bg-orange-500/5" : ""}`}
                        >
                          <td className="p-4 w-12 text-center select-none">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectRow(order.id)}
                              className="w-4 h-4 rounded border-slate-200 text-orange-500 cursor-pointer"
                            />
                          </td>
                          {visibleColumns.orderNumber && (
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.id)}
                                className="font-bold text-slate-900 text-sm hover:text-orange-600 cursor-pointer text-left"
                              >
                                #{order.orderNumber}
                              </button>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{order.date || "—"}</p>
                            </td>
                          )}
                          {visibleColumns.client && (
                            <td className="p-4">
                              <p className="font-bold text-slate-800 text-sm">{order.client}</p>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] border ${
                                    order.type === "B2B"
                                      ? "bg-blue-50 text-blue-600 border-blue-100"
                                      : "bg-slate-100 text-slate-600 border-slate-200"
                                  }`}
                                >
                                  {order.type === "B2B"
                                    ? `B2B - ${clientAcc?.dealerGroup || "Standart"} Bayi`
                                    : "B2C Perakende"}
                                </span>
                                {((order as any).cariKod || (clientAcc as any)?.cariKod) && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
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
                                  <Truck className="w-3 h-3 text-slate-400" /> {carrier}
                                  {trackingNo ? ` (${trackingNo})` : ""}
                                </span>
                                <span>
                                  {logDetails.koli} Koli · {logDetails.desi} Desi · {logDetails.weight} kg
                                </span>
                              </div>
                            </td>
                          )}
                          {visibleColumns.amount && (
                            <td className="p-4 font-bold text-slate-900 text-sm">
                              ₺{Number(order.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="p-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                {order.status}
                              </span>
                            </td>
                          )}
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.id)}
                                className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
                                title="Sipariş Detayı"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {(order.status === "Ödeme Bekliyor" || order.status === "Ödeme Bekleniyor") && (
                                <button
                                  type="button"
                                  onClick={() => handleConfirmPaymentAndCollection(order.id, "Ödeme Onaylandı")}
                                  disabled={isActionPending}
                                  className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                                  title="Ödemeyi Onayla"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {!isCancelledStatus(order.status) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCancelModal({
                                      isOpen: true,
                                      orderId: order.id,
                                      orderNumber: order.orderNumber,
                                      isBulk: false,
                                      reason: "",
                                    })
                                  }
                                  className="p-1.5 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  title="Siparişi İptal Et"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={activeColSpan} className="p-12 text-center text-sm font-semibold text-slate-400">
                        Arama kriterlerine uygun sipariş bulunmamaktadır.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-5 py-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
              <span className="text-xs text-slate-500 font-semibold">
                Sayfa {safePage} / {totalPages || 1} · Toplam {filteredAndSortedOrders.length} kayıt
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <OrderKanbanBoard
            orders={filteredAndSortedOrders}
            onSelectOrder={(o) => setSelectedOrderId(o.id)}
            onStatusDrop={handleUpdateStatus}
          />
        )}
      </div>

      {/* 4. Floating Bulk Bar */}
      {selectedRows.size > 0 && (
        <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100vw-1rem)] sm:w-auto max-w-[calc(100vw-1rem)] bg-slate-900 text-white rounded-2xl shadow-2xl flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start px-3.5 sm:px-5 py-3 z-50 gap-2.5 sm:gap-3 border border-slate-800">
          <div className="flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-orange-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-100 whitespace-nowrap">{selectedRows.size} Seçili</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={bulkNextStatus}
              onChange={(e) => setBulkNextStatus(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-100 text-[11px] font-bold rounded-xl px-2 py-1.5"
            >
              {ORDER_STATUS_OPTIONS.filter((s) => !/iptal/i.test(s)).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isActionPending}
              onClick={handleBulkUpdateStatus}
              className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-[11px] font-bold cursor-pointer"
            >
              Durum Uygula
            </button>

            <button
              type="button"
              onClick={handleBulkGenerateInvoices}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> Fatura
            </button>
            <button
              type="button"
              onClick={() => handleBulkPrintKargoLabels()}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" /> Etiket
            </button>
            <button
              type="button"
              onClick={handleBulkPrintPickLists}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" /> Çeki Listesi
            </button>
            <button
              type="button"
              onClick={() =>
                setCancelModal({
                  isOpen: true,
                  orderId: null,
                  orderNumber: `${selectedRows.size} Adet Seçili Sipariş`,
                  isBulk: true,
                  reason: "",
                })
              }
              className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/60 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" /> İptal
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedRows(new Set())}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl cursor-pointer shrink-0"
            aria-label="Seçimi Temizle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5. ERP Order Detail Drawer */}
      {selectedOrder && (
        <OrderDetailDrawer
          key={selectedOrder.id}
          order={selectedOrder}
          clientAcc={findClientAccount(selectedOrder.client, selectedOrder.email)}
          onClose={() => {
            setSelectedOrderId(null);
            setDismissedAutoOpen(true);
          }}
          onUpdateStatus={handleUpdateStatus}
          onConfirmPayment={(o) => handleConfirmPaymentAndCollection(o.id, "Ödeme Onaylandı")}
          confirmingPaymentId={confirmingPaymentId}
          onPrintReceipt={handlePrintSingleReceipt}
          onPrintKargoLabel={(o) => handleBulkPrintKargoLabels(o)}
          onOpenCancelModal={(o) =>
            setCancelModal({
              isOpen: true,
              orderId: o.id,
              orderNumber: o.orderNumber,
              isBulk: false,
              reason: "",
            })
          }
          onOpenEditModal={(o) => setEditingOrder(o)}
          onOpenRmaModal={(o) => setRmaOrder(o)}
          onRefreshOrders={refreshOrders}
        />
      )}

      {/* 6. Edit & RMA Modals */}
      {editingOrder && (
        <OrderEditModal
          key={editingOrder.id}
          order={editingOrder}
          isOpen
          onClose={() => setEditingOrder(null)}
          onSaved={refreshOrders}
        />
      )}
      {rmaOrder && (
        <OrderRmaModal
          key={rmaOrder.id}
          order={rmaOrder}
          isOpen
          onClose={() => setRmaOrder(null)}
          onProcessed={refreshOrders}
        />
      )}

      {/* 7. Live ERP AI Copilot */}
      <OrderAiCopilot metrics={metrics} hasBulkSelection={selectedRows.size > 0} />

      {/* 8. Cancellation Confirmation Modal */}
      {cancelModal.isOpen && (
        <div
          className="fixed inset-0 z-[140] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!isActionPending) {
              setCancelModal({ isOpen: false, orderId: null, orderNumber: null, isBulk: false, reason: "" });
            }
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5"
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
                  <strong className="text-slate-800">
                    {cancelModal.isBulk ? cancelModal.orderNumber : `#${cancelModal.orderNumber}`}
                  </strong>{" "}
                  iptal edilecek ve durumu &quot;İptal Edildi&quot; olarak güncellenecektir.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                İptal Sebebi <span className="text-slate-400 font-normal">(İsteğe Bağlı)</span>
              </label>
              <textarea
                value={cancelModal.reason}
                onChange={(e) => setCancelModal((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="Örn: Müşteri talebi, stok yetersizliği, hatalı ödeme..."
                rows={3}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-rose-400 font-medium"
              />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              İptal edilen sipariş için stok/cari/sadakat puanı geri alınır ve müşteriye e-posta gönderilir.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isActionPending}
                onClick={() =>
                  setCancelModal({ isOpen: false, orderId: null, orderNumber: null, isBulk: false, reason: "" })
                }
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isActionPending}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {isActionPending ? "İptal Ediliyor..." : "İptali Onayla"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
