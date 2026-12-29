"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  X, Plus, Trash2, Search, Printer, Download, RefreshCw,
  CheckCircle2, ChevronDown, Layers, SlidersHorizontal,
  Send, ArrowLeft, PanelLeftClose, PanelLeftOpen, ListChecks,
  Eye, FileCode, Truck, Combine,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import type { CurrentAccount } from "@/modules/current-accounts/types";
import { ErpLeftSidebar, type ErpBranchOption } from "./ErpLeftSidebar";
import { ErpMultiProductPickerModal } from "./ErpMultiProductPickerModal";
import { ErpGibPreviewModal } from "./ErpGibPreviewModal";
import {
  type ErpDirection,
  type ErpLineItem,
  type ErpCatalogProduct,
  type ErpReferenceEntry,
  type ErpAddressFields,
  type ErpDispatchFields,
  type ErpEInvoiceFields,
  type ErpCargoFields,
  type ErpCommFields,
  type ErpServicePreset,
  SATIS_BELGE_TIPLERI,
  ALIS_BELGE_TIPLERI,
  KDV_RATES,
  UNIT_OPTIONS,
  CURRENCIES,
  calcLineAmounts,
  calcDocumentSummary,
  buildReconciledDocumentLines,
  generateDocumentNo,
  buildEmptyLineItem,
  productToLineItem,
  defaultAddressFromAccount,
  matchServicePresets,
  buildServiceLineItem,
  round2,
  round4,
} from "./erpDocumentTypes";

export interface ErpDocumentWorkspaceProps {
  open: boolean;
  onClose: () => void;
  initialDirection: ErpDirection;
  initialBelgeTipi: string;
  initialAccount?: CurrentAccount | null;
  accounts?: CurrentAccount[];
  onSaved?: (result: {
    invoiceId?: string | null;
    newBalance?: number;
    belgeNo?: string | null;
    accountId: string;
  }) => void;
}

export function ErpDocumentWorkspace({
  open,
  onClose,
  initialDirection,
  initialBelgeTipi,
  initialAccount = null,
  accounts: externalAccounts,
  onSaved,
}: ErpDocumentWorkspaceProps) {
  const [direction, setDirection] = useState<ErpDirection>(initialDirection);
  const [belgeTipi, setBelgeTipi] = useState<string>(initialBelgeTipi);
  const [selectedAccount, setSelectedAccount] = useState<CurrentAccount | null>(initialAccount);
  const [accounts, setAccounts] = useState<CurrentAccount[]>(externalAccounts || []);
  const [products, setProducts] = useState<ErpCatalogProduct[]>([]);
  const [branches, setBranches] = useState<ErpBranchOption[]>([]);
  const [izibizSeries, setIzibizSeries] = useState<string[]>(["PEF", "PEA", "IRS"]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Layout / Toolbar
  const [showSidebar, setShowSidebar] = useState(true);
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showMultiPicker, setShowMultiPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  // Product Quick Search Bar
  const [stockQuery, setStockQuery] = useState("");
  const [stockDropdownOpen, setStockDropdownOpen] = useState(false);
  const [rowSearchQuery, setRowSearchQuery] = useState("");
  const stockSearchRef = useRef<HTMLDivElement>(null);
  const typeMenuRef = useRef<HTMLDivElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  // Document Genel State
  const today = new Date().toISOString().slice(0, 10);
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [docNo, setDocNo] = useState("");
  const [muhasebeDurumu, setMuhasebeDurumu] = useState<"GENEL" | "TASLAK" | "ETKISIZ">("GENEL");
  const [branchId, setBranchId] = useState("default-branch");
  const [warehouseId, setWarehouseId] = useState("1");
  const [cariIsi, setCariIsi] = useState("");
  const [plasiyer, setPlasiyer] = useState("");
  const [proje, setProje] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const [specialCode1, setSpecialCode1] = useState("");
  const [specialCode2, setSpecialCode2] = useState("");
  const [extraExpense, setExtraExpense] = useState(0);
  const [extraCostAmount, setExtraCostAmount] = useState(0);
  const [extraCostRate, setExtraCostRate] = useState(0);
  const [etkisiz, setEtkisiz] = useState(false);
  const [updateStock, setUpdateStock] = useState(true);
  const [priceGroup, setPriceGroup] = useState<"SALE" | "LIST" | "COST">("SALE");
  const [despatchRefs, setDespatchRefs] = useState<ErpReferenceEntry[]>([]);
  const [orderRefs, setOrderRefs] = useState<ErpReferenceEntry[]>([]);

  // Diğer: Adres & Sevk
  const [billingAddr, setBillingAddr] = useState<ErpAddressFields>(() =>
    defaultAddressFromAccount(initialAccount)
  );
  const [shippingAddr, setShippingAddr] = useState<ErpAddressFields>(() =>
    defaultAddressFromAccount(initialAccount)
  );
  const [dispatchInfo, setDispatchInfo] = useState<ErpDispatchFields>({
    date: today,
    carrierTitle: "",
    carrierVkn: "",
    driverFirstName: "",
    driverLastName: "",
    driverTc: "",
    plate: "",
    trailerPlate: "",
    cargoCompany: "",
    campaignCode: "",
  });

  // E-Fatura
  const [eInvoice, setEInvoice] = useState<ErpEInvoiceFields>({
    scenario: initialAccount?.eFaturaDurumu ? "TEMELFATURA" : "EARSIVFATURA",
    invoiceType: "SATIS",
    seriesPrefix: initialAccount?.eFaturaDurumu ? "PEF" : "PEA",
    invoiceNo: "",
    sendToIzibiz: false,
    paymentDate: today,
    paymentMethod: "ACIK_HESAP",
    paymentAgent: "",
    carrierName: "Sürat Kargo A.Ş.",
    carrierVkn: "",
    sendDate: today,
    website: "https://www.pekefe.com",
  });

  // Kargo & İletişim & Ödeme
  const [cargo, setCargo] = useState<ErpCargoFields>({
    company: "Sürat Kargo",
    deliveryType: "Standart Teslimat",
    packageSize: "Paket",
    pickupType: "Adresten Alım",
    payerType: "Gönderici Ödemeli",
    desi: "1",
    kg: "1",
    cashOnDelivery: false,
    sendCargo: false,
  });

  const [comm, setComm] = useState<ErpCommFields>({
    smsPhone: initialAccount?.phone || "",
    smsText: "",
    sendSms: false,
    autoSms: false,
    emailAddress: initialAccount?.email || "",
    emailText: "",
    sendEArchiveMail: true,
    sendNormalMail: false,
  });

  const [paymentMethod, setPaymentMethod] = useState("Açık Hesap");

  // Line Items & Currencies
  const [items, setItems] = useState<ErpLineItem[]>([]);
  const [currency, setCurrency] = useState("TRY");
  const [exchangeRate, setExchangeRate] = useState(1);
  const [loadingRate, setLoadingRate] = useState(false);
  const [generalDiscountRate, setGeneralDiscountRate] = useState(0);
  const [generalDiscountNet, setGeneralDiscountNet] = useState(0);

  const allDocTypes = useMemo(
    () => (direction === "SATIS" ? SATIS_BELGE_TIPLERI : ALIS_BELGE_TIPLERI),
    [direction]
  );

  const currentDocMeta = useMemo(
    () =>
      allDocTypes.find((t) => t.value === belgeTipi) ||
      SATIS_BELGE_TIPLERI.find((t) => t.value === belgeTipi) ||
      ALIS_BELGE_TIPLERI.find((t) => t.value === belgeTipi) ||
      allDocTypes[0],
    [allDocTypes, belgeTipi]
  );

  const shouldDefaultUpdateStock = (docName: string) =>
    ["Satış Fatura", "Alış Fatura", "İrsaliye", "Sac İrsaliye", "Alış İademiz", "Satıştan İade"].includes(docName);

  const applyDocTypeSelection = (
    nextDir: ErpDirection,
    opt: { value: string; prefix: string; supportsEInvoice: boolean }
  ) => {
    setDirection(nextDir);
    setBelgeTipi(opt.value);
    setDocNo(generateDocumentNo(opt.prefix));
    setUpdateStock(shouldDefaultUpdateStock(opt.value));
    if (items.length === 0) {
      setPriceGroup(nextDir === "ALIS" ? "COST" : "SALE");
    }
    setEInvoice((p) => ({
      ...p,
      scenario:
        opt.value === "İrsaliye"
          ? "TEMELIRSALIYE"
          : selectedAccount?.eFaturaDurumu
          ? "TEMELFATURA"
          : "EARSIVFATURA",
      invoiceType: opt.value.includes("İade") ? "IADE" : opt.value === "İrsaliye" ? "SEVK" : "SATIS",
      sendToIzibiz: nextDir === "SATIS" && opt.supportsEInvoice ? p.sendToIzibiz : false,
    }));
    setShowTypeMenu(false);
  };

  // Workspace açıldığında state'i sıfırla & kataloğu yükle
  useEffect(() => {
    if (!open) return;

    const nowDate = new Date().toISOString().slice(0, 10);
    setDirection(initialDirection);
    setBelgeTipi(initialBelgeTipi);
    setSelectedAccount(initialAccount);
    if (externalAccounts) setAccounts(externalAccounts);

    const list = initialDirection === "SATIS" ? SATIS_BELGE_TIPLERI : ALIS_BELGE_TIPLERI;
    const matched = list.find((t) => t.value === initialBelgeTipi);
    setDocNo(generateDocumentNo(matched?.prefix || (initialDirection === "SATIS" ? "SAT" : "ALI")));
    setIssueDate(nowDate);
    setDueDate(nowDate);
    setMuhasebeDurumu("GENEL");
    setEtkisiz(false);
    setUpdateStock(shouldDefaultUpdateStock(initialBelgeTipi));
    setPriceGroup(initialDirection === "ALIS" ? "COST" : "SALE");
    setInternalNote("");
    setInvoiceDescription("");
    setSpecialCode1("");
    setSpecialCode2("");
    setExtraExpense(0);
    setExtraCostAmount(0);
    setExtraCostRate(0);
    setDespatchRefs([]);
    setOrderRefs([]);
    setGeneralDiscountRate(0);
    setGeneralDiscountNet(0);
    const initCurr = initialAccount?.currency || "TRY";
    setCurrency(initCurr);
    setExchangeRate(1);
    if (initCurr !== "TRY") {
      handleFetchRate(initCurr);
    }
    setItems([]);
    setStockQuery("");
    setRowSearchQuery("");

    const addr = defaultAddressFromAccount(initialAccount);
    setBillingAddr(addr);
    setShippingAddr(addr);
    setComm({
      smsPhone: initialAccount?.phone || "",
      smsText: "",
      sendSms: false,
      autoSms: false,
      emailAddress: initialAccount?.email || "",
      emailText: "",
      sendEArchiveMail: true,
      sendNormalMail: false,
    });
    setEInvoice((p) => ({
      ...p,
      scenario:
        initialBelgeTipi === "İrsaliye"
          ? "TEMELIRSALIYE"
          : initialAccount?.eFaturaDurumu
          ? "TEMELFATURA"
          : "EARSIVFATURA",
      invoiceType: initialBelgeTipi.includes("İade") ? "IADE" : initialBelgeTipi === "İrsaliye" ? "SEVK" : "SATIS",
      sendToIzibiz: false,
      paymentDate: nowDate,
      sendDate: nowDate,
    }));
  }, [open, initialDirection, initialBelgeTipi, initialAccount, externalAccounts]);

  // Katalog, Şube, Cari & İzibiz seri verilerini yükle
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingCatalog(true);

    Promise.all([
      fetch("/api/products").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("/api/branches").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      !externalAccounts
        ? fetch("/api/accounting/current-accounts").then((r) => (r.ok ? r.json() : [])).catch(() => [])
        : Promise.resolve(externalAccounts),
      fetch("/api/integrations/izibiz").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([prodRes, branchRes, accRes, iziRes]) => {
        if (!active) return;
        const pArr = Array.isArray(prodRes) ? prodRes : prodRes?.products || [];
        setProducts(
          pArr.map((p: any) => ({
            id: p.id,
            name: p.name,
            sku: p.sku || "",
            barcode: p.barcode || p.attributes?.barcode || "",
            category: p.category || "",
            stock: Number(p.stock ?? p.stock_quantity ?? 0),
            price: Number(p.price ?? 0),
            sale_price: Number(p.sale_price ?? p.price ?? 0),
            list_price: Number(p.list_price ?? p.price ?? 0),
            cost: Number(p.cost ?? 0),
            unit: p.unit || p.attributes?.unit || "Adet",
            vatRate: p.vatRate,
            image: p.image || null,
            attributes: p.attributes || {},
          }))
        );

        const bArr = Array.isArray(branchRes) ? branchRes : [];
        if (bArr.length > 0) {
          setBranches(bArr);
          setBranchId(bArr[0].id);
          if (bArr[0].warehouses?.[0]) setWarehouseId(bArr[0].warehouses[0].id);
        }

        if (!externalAccounts && Array.isArray(accRes)) {
          setAccounts(accRes);
        }

        const izCfg = iziRes?.settings || iziRes;
        if (izCfg) {
          const seriesPool = Array.from(
            new Set(
              [
                izCfg.efaturaPrefix,
                izCfg.earsivInternetPrefix,
                izCfg.earsivPrefix,
                izCfg.edespatchPrefix || izCfg.despatchPrefix,
                "PEF",
                "PEA",
                "IRS",
              ]
                .filter(Boolean)
                .map((s: any) => String(s).toUpperCase())
            )
          );
          if (seriesPool.length > 0) setIzibizSeries(seriesPool);
          const preferredPrefix =
            initialBelgeTipi === "İrsaliye"
              ? izCfg.edespatchPrefix || izCfg.despatchPrefix || "IRS"
              : initialAccount?.eFaturaDurumu
              ? izCfg.efaturaPrefix || "PEF"
              : izCfg.earsivInternetPrefix || izCfg.earsivPrefix || "PEA";
          if (preferredPrefix) {
            setEInvoice((p) => ({
              ...p,
              seriesPrefix: String(preferredPrefix).toUpperCase(),
            }));
          }
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, [open, externalAccounts]);

  // Outside click / Escape for dropdowns
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (stockSearchRef.current && !stockSearchRef.current.contains(t)) {
        setStockDropdownOpen(false);
      }
      if (typeMenuRef.current && !typeMenuRef.current.contains(t)) {
        setShowTypeMenu(false);
      }
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(t)) {
        setShowActionsMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStockDropdownOpen(false);
        setShowTypeMenu(false);
        setShowActionsMenu(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // TCMB kur çek
  const handleFetchRate = useCallback(async (curr: string): Promise<number> => {
    if (curr === "TRY") {
      setExchangeRate(1);
      return 1;
    }
    setLoadingRate(true);
    try {
      const r = await fetch(`/api/exchange-rate?currency=${curr}`);
      const d = await r.json();
      const val = Number(d?.[curr] || d?.rate || 1);
      if (val > 0) {
        setExchangeRate(val);
        toast.success(`TCMB ${curr} kuru güncellendi: ${val.toFixed(4)} ₺`);
        return val;
      }
    } catch {
      toast.error("Kur alınamadı, manuel girebilirsiniz.");
    } finally {
      setLoadingRate(false);
    }
    return exchangeRate;
  }, [exchangeRate]);

  const handleCurrencyChange = async (nextCurrency: string) => {
    const prevRate = Math.max(0.0001, Number(exchangeRate || 1));
    setCurrency(nextCurrency);
    const nextRate = nextCurrency === "TRY" ? 1 : await handleFetchRate(nextCurrency);
    if (nextCurrency === "TRY") setExchangeRate(1);

    const ratio = prevRate / Math.max(0.0001, nextRate);
    setItems((prev) =>
      prev.map((it) => {
        const convertedNet = round4(it.unitPriceNet * ratio);
        return {
          ...it,
          currency: nextCurrency,
          unitPriceNet: convertedNet,
          unitPriceVatIncluded: round2(convertedNet * (1 + it.vatRate / 100)),
        };
      })
    );
  };

  const handleSelectAccountById = (accId: string) => {
    const found = accounts.find((a) => a.id === accId) || null;
    setSelectedAccount(found);
    if (found) {
      const addr = defaultAddressFromAccount(found);
      setBillingAddr(addr);
      setShippingAddr(addr);
      setComm((p) => ({
        ...p,
        smsPhone: found.phone || "",
        emailAddress: found.email || "",
      }));
      setEInvoice((p) => ({
        ...p,
        scenario: found.eFaturaDurumu ? "TEMELFATURA" : "EARSIVFATURA",
        seriesPrefix: found.eFaturaDurumu ? "PEF" : "PEA",
      }));
    }
  };

  // GİB Ön İzleme Modal
  const [gibPreviewOpen, setGibPreviewOpen] = useState(false);
  const [gibPreviewLoading, setGibPreviewLoading] = useState(false);
  const [gibPdfLoading, setGibPdfLoading] = useState(false);
  const [gibPreviewTab, setGibPreviewTab] = useState<"preview" | "xml">("preview");
  const [gibPreviewData, setGibPreviewData] = useState<{
    source: "izibiz" | "local" | "ubl" | null;
    documentKind?: "EFATURA" | "EARSIV";
    docNo?: string;
    uuid?: string;
    html?: string;
    xml?: string;
  }>({ source: null });

  // Arama eşleşen hizmet/masraf kalemleri (KARGO vb.)
  const matchingServicePresets = useMemo(() => matchServicePresets(stockQuery), [stockQuery]);

  // Arama eşleşen katalog ürünleri
  const matchingCatalogProducts = useMemo(() => {
    const q = stockQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return products.slice(0, 14);
    return products
      .filter(
        (p) =>
          p.name.toLocaleLowerCase("tr-TR").includes(q) ||
          (p.sku && p.sku.toLocaleLowerCase("tr-TR").includes(q)) ||
          (p.barcode && p.barcode.toLocaleLowerCase("tr-TR").includes(q)) ||
          (p.category && p.category.toLocaleLowerCase("tr-TR").includes(q))
      )
      .slice(0, 20);
  }, [products, stockQuery]);

  // Hizmet / Kargo kalemi ekle (Tip: H/M)
  const addServicePreset = (preset: ErpServicePreset) => {
    const row = buildServiceLineItem(preset.name, {
      sku: "",
      barcode: preset.barcode,
      vatRate: preset.vatRate,
      unit: preset.unit,
      currency,
    });
    setItems((prev) => [...prev, row]);
    setStockQuery("");
    setStockDropdownOpen(false);
    toast.success(`${preset.name} (H/M) fatura satırına eklendi`, { duration: 1800 });
  };

  const addCustomServiceByName = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    const isShipping = /kargo|nakliye|sevkiyat|teslimat|hizmet/i.test(clean);
    const row = buildServiceLineItem(
      isShipping && /^kargo$/i.test(clean) ? "Kargo Hizmet Bedeli" : clean,
      {
        barcode: /^kargo$/i.test(clean) ? "1712314999548" : "",
        vatRate: isShipping ? 20 : 1,
        unit: "Adet",
        currency,
      }
    );
    setItems((prev) => [...prev, row]);
    setStockQuery("");
    setStockDropdownOpen(false);
    toast.success(`${row.name} (H/M) hizmet kalemi olarak eklendi`);
  };

  // Satırları birleştir (aynı SKU/isim + aynı fiyat + aynı KDV olanları toplar)
  const handleMergeDuplicateRows = () => {
    if (items.length < 2) {
      toast.info("Birleştirilecek birden fazla satır yok.");
      return;
    }
    const mergedMap = new Map<string, ErpLineItem>();
    for (const r of items) {
      const key = `${r.tip}|${r.sku || r.name.toLowerCase()}|${r.unit}|${r.unitPriceNet}|${r.vatRate}|${r.discountRate}`;
      const existing = mergedMap.get(key);
      if (existing) {
        existing.quantity = round4(existing.quantity + r.quantity);
      } else {
        mergedMap.set(key, { ...r });
      }
    }
    const next = Array.from(mergedMap.values());
    const diff = items.length - next.length;
    setItems(next);
    if (diff > 0) toast.success(`${diff} adet benzer satır birleştirildi.`);
    else toast.info("Birleştirilecek aynı özellikli satır bulunamadı.");
  };

  // Kataloğu yenile & satır fiyatlarını tazele
  const handleRefreshCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const r = await fetch("/api/products");
      const prodRes = r.ok ? await r.json() : [];
      const pArr = Array.isArray(prodRes) ? prodRes : prodRes?.products || [];
      setProducts(
        pArr.map((p: any) => ({
          id: p.id,
          name: p.name,
          sku: p.sku || "",
          barcode: p.barcode || p.attributes?.barcode || "",
          category: p.category || "",
          stock: Number(p.stock ?? p.stock_quantity ?? 0),
          price: Number(p.price ?? 0),
          sale_price: Number(p.sale_price ?? p.price ?? 0),
          list_price: Number(p.list_price ?? p.price ?? 0),
          cost: Number(p.cost ?? 0),
          unit: p.unit || p.attributes?.unit || "Adet",
          vatRate: p.vatRate,
          image: p.image || null,
          attributes: p.attributes || {},
        }))
      );
      toast.success("Stok kataloğu yenilendi.");
    } catch {
      toast.error("Katalog yenilenemedi.");
    } finally {
      setLoadingCatalog(false);
    }
  };

  // GİB'e göndermeden önce E-Fatura / E-Arşiv önizleme (HTML veya XML)
  const handlePreviewGib = async (format: "html" | "pdf" | "xml") => {
    const validRows = items.filter((it) => it.name.trim().length > 0 && Number(it.quantity) > 0);
    if (validRows.length === 0) {
      toast.error("GİB önizleme için en az 1 ürün veya hizmet satırı ekleyin.");
      return;
    }

    if (format === "pdf") {
      setGibPdfLoading(true);
    } else {
      setGibPreviewTab(format === "xml" ? "xml" : "preview");
      setGibPreviewOpen(true);
      setGibPreviewLoading(true);
    }

    try {
      const effectiveBillingAddr = billingAddr.useCustom
        ? billingAddr
        : defaultAddressFromAccount(selectedAccount);
      const reconciledPreviewItems = buildReconciledDocumentLines({
        items: validRows,
        generalDiscountAmount: summary.generalDiscountAmount,
        netAfterLineDiscount: summary.netAfterLineDiscount,
        extraCostAmount: summary.extraCostAmount,
        currency,
      });

      const res = await fetch("/api/integrations/izibiz/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          belgeTipi,
          docNo,
          issueDate,
          currency,
          account: selectedAccount,
          billingAddr: effectiveBillingAddr,
          eInvoice,
          orderRefs,
          despatchRefs,
          invoiceDescription,
          items: reconciledPreviewItems,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error || "GİB önizlemesi hazırlanamadı.");
        if (format !== "pdf") setGibPreviewOpen(false);
        return;
      }

      if (format === "pdf") {
        if (data.pdfBase64) {
          const byteChars = atob(data.pdfBase64);
          const bytes = new Uint8Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
          const blob = new Blob([bytes], { type: "application/pdf" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${data.docNo || docNo || "efatura-onizleme"}.pdf`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Ön izleme PDF indirildi.");
        } else {
          toast.info("İzibiz PDF önizleme şu an yanıt vermedi; Yazdır düğmesiyle PDF olarak kaydedebilirsiniz.");
        }
        return;
      }

      setGibPreviewData({
        source: data.source || "local",
        documentKind: data.documentKind,
        docNo: data.docNo,
        uuid: data.uuid,
        html: data.html,
        xml: data.xml,
      });
    } catch (err: any) {
      toast.error(err?.message || "Ön izleme bağlantısı başarısız.");
      if (format !== "pdf") setGibPreviewOpen(false);
    } finally {
      setGibPreviewLoading(false);
      setGibPdfLoading(false);
    }
  };

  // Kargo Gönderim Etiketi Yazdır
  const handlePrintCargoLabel = () => {
    const win = window.open("", "_blank", "width=560,height=640");
    if (!win) {
      toast.error("Tarayıcı açılır pencereyi engelledi.");
      return;
    }
    const esc = (s: string) =>
      String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    win.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Kargo Etiketi - ${esc(docNo)}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}.box{border:2px solid #0f172a;padding:18px;border-radius:8px}.row{margin-bottom:10px;padding-bottom:8px;border-bottom:1px dashed #cbd5e1}</style>
      </head><body><div class="box">
        <div class="row"><b>GÖNDERİCİ:</b> PEKEFE İspir Yöresel Ürünler · Çamlıca Mah. İspir / Erzurum</div>
        <div class="row"><b>KARGO FİRMASI:</b> ${esc(cargo.company)} (${esc(cargo.payerType)}) · ${esc(cargo.packageSize)} · ${esc(cargo.desi)} Desi / ${esc(cargo.kg)} Kg</div>
        <div class="row"><b>ALICI:</b> ${esc(shippingAddr.title || selectedAccount?.name || "-")}<br/>
          <b>Tel:</b> ${esc(shippingAddr.mobile || selectedAccount?.phone || "-")}<br/>
          <b>Adres:</b> ${esc(shippingAddr.address || selectedAccount?.address || "-")} (${esc(shippingAddr.district)} / ${esc(shippingAddr.city)})</div>
        <div><b>Belge No:</b> ${esc(docNo)} · <b>Kalem:</b> ${items.length} Satır · <b>Kapıda Ödeme:</b> ${cargo.cashOnDelivery ? "EVET" : "HAYIR"}</div>
      </div><script>window.onload=function(){window.print();}</script></body></html>`);
    win.document.close();
  };

  // Tablo içi satır filtresi
  const visibleItems = useMemo(() => {
    const q = rowSearchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return items;
    return items.filter(
      (it) =>
        it.name.toLocaleLowerCase("tr-TR").includes(q) ||
        it.sku.toLocaleLowerCase("tr-TR").includes(q) ||
        it.barcode.toLocaleLowerCase("tr-TR").includes(q) ||
        it.description.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [items, rowSearchQuery]);

  // Canlı özet hesaplama
  const summary = useMemo(
    () =>
      calcDocumentSummary({
        items,
        generalDiscountRate,
        generalDiscountNet,
        extraExpense,
        extraCostAmount,
        extraCostRate,
        exchangeRate,
      }),
    [items, generalDiscountRate, generalDiscountNet, extraExpense, extraCostAmount, extraCostRate, exchangeRate]
  );

  // Katalogdan satır ekle
  const addCatalogProduct = (product: ErpCatalogProduct, qty = 1) => {
    const row = productToLineItem(product, priceGroup, currency);
    row.quantity = qty;
    setItems((prev) => [...prev, row]);
    setStockQuery("");
    setStockDropdownOpen(false);
    toast.success(`${product.name} eklendi`, { duration: 1500 });
  };

  const addMultipleCatalogProducts = (list: Array<{ product: ErpCatalogProduct; quantity: number }>) => {
    const newRows = list.map(({ product, quantity }) => {
      const r = productToLineItem(product, priceGroup, currency);
      r.quantity = quantity;
      return r;
    });
    setItems((prev) => [...prev, ...newRows]);
    toast.success(`${newRows.length} ürün satırlara eklendi.`);
  };

  const addBlankRow = () => {
    setItems((prev) => [...prev, buildEmptyLineItem({ currency, vatRate: 1 })]);
  };

  const removeRow = (id: string) => {
    setItems((prev) => prev.filter((r) => r.id !== id));
  };

  // Satır güncelleme — KDV Hariç ↔ KDV Dahil çift yönlü hesaplama
  const updateRowField = (id: string, field: keyof ErpLineItem, value: any) => {
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, [field]: value };

        if (field === "unitPriceNet") {
          const net = Math.max(0, Number(value) || 0);
          next.unitPriceNet = net;
          next.unitPriceVatIncluded = round2(net * (1 + next.vatRate / 100));
        } else if (field === "unitPriceVatIncluded") {
          const vatInc = Math.max(0, Number(value) || 0);
          next.unitPriceVatIncluded = vatInc;
          next.unitPriceNet = round4(vatInc / (1 + next.vatRate / 100));
        } else if (field === "vatRate") {
          const rate = Math.max(0, Number(value) || 0);
          next.vatRate = rate;
          next.unitPriceVatIncluded = round2(next.unitPriceNet * (1 + rate / 100));
        }
        return next;
      })
    );
  };

  // Fiyat grubu değişince mevcut stok satırlarının fiyatlarını güncelle
  const handleChangePriceGroup = (newGroup: "SALE" | "LIST" | "COST") => {
    setPriceGroup(newGroup);
    if (items.length === 0) return;
    setItems((prev) =>
      prev.map((row) => {
        if (!row.productId) return row;
        const catalog = products.find((p) => p.id === row.productId);
        if (!catalog) return row;
        const converted = productToLineItem(catalog, newGroup, row.currency);
        return {
          ...row,
          unitPriceNet: converted.unitPriceNet,
          unitPriceVatIncluded: converted.unitPriceVatIncluded,
        };
      })
    );
    toast.info(`Satır fiyatları "${newGroup === "COST" ? "Maliyet" : newGroup === "LIST" ? "Liste" : "Satış"}" grubuna göre güncellendi.`);
  };

  // Toplu KDV uygula
  const applyBulkVatRate = (rate: number) => {
    setItems((prev) =>
      prev.map((row) => ({
        ...row,
        vatRate: rate,
        unitPriceVatIncluded: round2(row.unitPriceNet * (1 + rate / 100)),
      }))
    );
    toast.info(`Tüm satırlara %${rate} KDV uygulandı.`);
  };

  // CSV İndir
  const handleExportCsv = () => {
    if (items.length === 0) {
      toast.error("Dışa aktarılacak satır yok.");
      return;
    }
    const header = ["Sıra", "Tip", "Kod", "Barkod", "Ürün/Hizmet", "Miktar", "Birim", "Net Fiyat", "KDV %", "İskonto %", "Satır Net", "Satır KDV Dahil"];
    const rows = items.map((it, idx) => {
      const calc = calcLineAmounts(it);
      return [
        idx + 1,
        it.tip,
        it.sku,
        it.barcode,
        `"${(it.name || "").replace(/"/g, '""')}"`,
        it.quantity,
        it.unit,
        it.unitPriceNet.toFixed(2),
        it.vatRate,
        it.discountRate,
        calc.netTotal.toFixed(2),
        calc.totalWithVat.toFixed(2),
      ].join(";");
    });
    const csv = "\uFEFF" + [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docNo || "belge"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Yazdır / Hızlı Önizle
  const handlePrintPreview = () => {
    if (items.length === 0) {
      toast.error("Önizleme için en az 1 ürün satırı ekleyin.");
      return;
    }
    const esc = (s: string) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    const rowsHtml = items
      .map((it, i) => {
        const calc = calcLineAmounts(it);
        return `<tr>
          <td style="text-align:center">${i + 1}</td>
          <td><b>${esc(it.name)}</b>${it.description ? `<br/><small style="color:#666">${esc(it.description)}</small>` : ""}</td>
          <td style="text-align:right">${it.quantity} ${esc(it.unit)}</td>
          <td style="text-align:right">${it.unitPriceNet.toFixed(2)} ${esc(currency)}</td>
          <td style="text-align:center">%${it.vatRate}</td>
          <td style="text-align:right">${calc.vatAmt.toFixed(2)} ${esc(currency)}</td>
          <td style="text-align:right"><b>${calc.totalWithVat.toFixed(2)} ${esc(currency)}</b></td>
        </tr>`;
      })
      .join("");

    const win = window.open("", "_blank", "width=900,height=720");
    if (!win) {
      toast.error("Tarayıcı açılır pencereyi engelledi.");
      return;
    }
    win.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(belgeTipi)} - ${esc(docNo)}</title>
      <style>
        body{font-family:Arial,sans-serif;color:#1e293b;padding:28px;font-size:12px}
        .hdr{display:flex;justify-content:space-between;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px}
        .title{font-size:18px;font-weight:bold;color:#0f172a}
        table{width:100%;border-collapse:collapse;margin:14px 0}
        th,td{border:1px solid #cbd5e1;padding:7px 8px}
        th{background:#f1f5f9;font-size:11px;text-align:left}
        .tot{width:320px;margin-left:auto}
        .tot td{padding:5px 8px}
      </style></head><body>
      <div class="hdr">
        <div><div class="title">PEKEFE — ${esc(belgeTipi)}</div><div>Cari: <b>${esc(selectedAccount?.name || billingAddr.title || "-")}</b></div><div>VKN/TCKN: ${esc(billingAddr.taxNo || selectedAccount?.taxNo || selectedAccount?.tckn || "-")} · ${esc(billingAddr.taxOffice || "")}</div></div>
        <div style="text-align:right"><div><b>Evrak No:</b> ${esc(docNo)}</div><div><b>Tarih:</b> ${esc(issueDate)}</div><div><b>Vade:</b> ${esc(dueDate)}</div></div>
      </div>
      <table><thead><tr><th>#</th><th>Ürün / Hizmet</th><th style="text-align:right">Miktar</th><th style="text-align:right">Birim Fiyat (Net)</th><th style="text-align:center">KDV</th><th style="text-align:right">KDV Tutarı</th><th style="text-align:right">Toplam</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <table class="tot">
        <tr><td>Ara Toplam (Net)</td><td style="text-align:right">${summary.matrah.toFixed(2)} ${esc(currency)}</td></tr>
        ${summary.lineDiscountTotal + summary.generalDiscountAmount > 0 ? `<tr><td>Toplam İskonto</td><td style="text-align:right">-${(summary.lineDiscountTotal + summary.generalDiscountAmount).toFixed(2)} ${esc(currency)}</td></tr>` : ""}
        ${summary.extraCostAmount > 0 ? `<tr><td>Ek Masraf / Maliyet</td><td style="text-align:right">+${summary.extraCostAmount.toFixed(2)} ${esc(currency)}</td></tr>` : ""}
        <tr><td>Toplam KDV</td><td style="text-align:right">${summary.totalVat.toFixed(2)} ${esc(currency)}</td></tr>
        <tr style="background:#0f172a;color:#fff;font-weight:bold"><td>Ödenecek Tutar</td><td style="text-align:right">${summary.payableTotal.toFixed(2)} ${esc(currency)}</td></tr>
      </table>
      ${invoiceDescription ? `<p><b>Açıklama:</b> ${esc(invoiceDescription)}</p>` : ""}
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    win.document.close();
  };

  // Kaydet & Opsiyonel İzibiz Gönderimi
  const handleSave = async (forceTaslak?: boolean, forceSendIzibiz?: boolean) => {
    if (!selectedAccount?.id) {
      toast.error("Lütfen sol panelden veya üstten bir Cari Hesap seçin.");
      return;
    }
    const validRows = items.filter((it) => it.name.trim().length > 0 && Number(it.quantity) > 0);
    if (validRows.length === 0) {
      toast.error("Kaydetmek için en az 1 ürün/hizmet satırı ekleyin ve adını doldurun.");
      return;
    }
    if (summary.payableTotal <= 0) {
      toast.error("Toplam belge tutarı 0'dan büyük olmalıdır.");
      return;
    }

    const effectiveStatus = forceTaslak ? "TASLAK" : etkisiz ? "ETKISIZ" : muhasebeDurumu;
    const isNonFinancialDoc = !currentDocMeta.affectsBalanceByDefault;
    const isPhysicalStockDoc = shouldDefaultUpdateStock(belgeTipi);
    const shouldAffectBalance =
      !forceTaslak && !etkisiz && effectiveStatus === "GENEL" && !isNonFinancialDoc;
    const shouldMutateStock =
      Boolean(updateStock) && !forceTaslak && effectiveStatus === "GENEL" && isPhysicalStockDoc;

    const reconciledRows = buildReconciledDocumentLines({
      items: validRows,
      generalDiscountAmount: summary.generalDiscountAmount,
      netAfterLineDiscount: summary.netAfterLineDiscount,
      extraCostAmount: summary.extraCostAmount,
      currency,
    });

    setSaving(true);
    const toastId = toast.loading(`${belgeTipi} kaydediliyor (${validRows.length} kalem)...`);

    try {
      const payload = {
        action: direction === "ALIS" ? "alis" : "satis",
        belgeTipi,
        belgeNo: docNo,
        belgeTarihi: issueDate,
        dueDate,
        amount: summary.payableTry,
        taxAmount: round2(summary.totalVat * exchangeRate),
        doviz: currency,
        exchangeRate,
        paymentMethod,
        description: invoiceDescription,
        approveDocument: !forceTaslak && effectiveStatus === "GENEL",
        affectBalance: shouldAffectBalance,
        updateStock: shouldMutateStock,
        items: reconciledRows.map((it) => ({
          productId: it.productId,
          tip: it.tip,
          sku: it.sku,
          barcode: it.barcode,
          name: it.name,
          description: it.description,
          note: it.note,
          quantity: it.quantity,
          unit: it.unit,
          multiplier: it.multiplier,
          unitPriceNet: it.unitPriceNet,
          vatRate: it.vatRate,
          discountRate: it.discountRate,
        })),
        documentMeta: {
          muhasebeDurumu: effectiveStatus,
          branchId,
          warehouseId,
          cariIsi,
          plasiyer,
          proje,
          internalNote,
          specialCode1,
          specialCode2,
          extraExpense,
          extraCostAmount,
          extraCostRate,
          etkisiz,
          priceGroup,
          generalDiscountRate,
          generalDiscountNet,
          despatchRefs,
          orderRefs,
          billingAddr,
          shippingAddr,
          dispatchInfo,
          eInvoice,
          cargo,
          comm,
        },
      };

      const res = await fetch(`/api/accounting/current-accounts/${selectedAccount.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.dismiss(toastId);
        toast.error(data.error || "Belge kaydedilemedi.");
        return;
      }

      const sendToIzibizNow = Boolean(
        forceSendIzibiz || (eInvoice.sendToIzibiz && !forceTaslak && currentDocMeta.supportsEInvoice)
      );
      if (sendToIzibizNow && direction === "SATIS" && currentDocMeta.supportsEInvoice && data.invoiceId) {
        toast.loading("Belge kaydedildi, İzibiz e-Belge oluşturuluyor...", { id: toastId });
        const efRes = await fetch("/api/integrations/efatura", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invoiceId: data.invoiceId }),
        }).catch(() => null);
        const efData = efRes ? await efRes.json().catch(() => null) : null;
        if (efRes?.ok && efData?.success) {
          toast.success(efData.message || "Belge kaydedildi ve İzibiz'e iletildi.", { id: toastId });
        } else {
          toast.warning(
            `Belge cariye kaydedildi ancak İzibiz gönderimi tamamlanamadı: ${efData?.error || "Bağlantı hatası"}`,
            { id: toastId, duration: 6000 }
          );
        }
      } else {
        toast.success(data.message || `${belgeTipi} başarıyla kaydedildi.`, { id: toastId });
      }

      onSaved?.({
        invoiceId: data.invoiceId,
        newBalance: data.newBalance,
        belgeNo: data.belgeNo || docNo,
        accountId: selectedAccount.id,
      });
      onClose();
    } catch (err: any) {
      toast.dismiss(toastId);
      toast.error(err?.message || "Kayıt sırasında sunucu hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const isSatis = direction === "SATIS";

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-100 text-slate-900">
      {/* ═══ ÜST KOMUT ÇUBUĞU ═══ */}
      <header className="bg-slate-900 text-white px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            title="Kapat ve Geri Dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowSidebar((p) => !p)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            title={showSidebar ? "Sol Paneli Gizle" : "Sol Paneli Göster"}
          >
            {showSidebar ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          {/* Yön & Belge Türü Seçici */}
          <div ref={typeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setShowTypeMenu((p) => !p);
                setShowActionsMenu(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                isSatis
                  ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30"
              }`}
            >
              <span className="uppercase tracking-wide text-[10px] opacity-80">
                {isSatis ? "Satış" : "Alış"}
              </span>
              <span className="text-white font-extrabold">{belgeTipi}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showTypeMenu && (
              <div className="absolute left-0 top-full mt-1.5 z-50 w-72 bg-white text-slate-900 border border-slate-200 rounded-xl shadow-2xl p-2 grid grid-cols-1 gap-0.5 max-h-[75vh] overflow-y-auto">
                <div className="px-2 py-1 text-[10px] font-bold uppercase text-emerald-700">Satış Belgeleri</div>
                {SATIS_BELGE_TIPLERI.map((opt) => (
                  <button
                    key={`s-${opt.value}`}
                    type="button"
                    onClick={() => applyDocTypeSelection("SATIS", opt)}
                    className={`text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                      direction === "SATIS" && belgeTipi === opt.value
                        ? "bg-emerald-50 text-emerald-800 font-bold"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="text-[10px] text-slate-400">{opt.prefix}</span>
                  </button>
                ))}
                <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase text-amber-700 border-t border-slate-100 mt-1">
                  Alış Belgeleri
                </div>
                {ALIS_BELGE_TIPLERI.map((opt) => (
                  <button
                    key={`a-${opt.value}`}
                    type="button"
                    onClick={() => applyDocTypeSelection("ALIS", opt)}
                    className={`text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                      direction === "ALIS" && belgeTipi === opt.value
                        ? "bg-amber-50 text-amber-800 font-bold"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="text-[10px] text-slate-400">{opt.prefix}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cari Hesap Rozeti / Seçici */}
          <div className="flex items-center gap-2">
            {accounts.length > 0 ? (
              <select
                value={selectedAccount?.id || ""}
                onChange={(e) => handleSelectAccountById(e.target.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold max-w-[230px] sm:max-w-[280px] ${
                  selectedAccount
                    ? "bg-slate-800 border border-slate-700 text-white"
                    : "bg-slate-800 border border-amber-500/60 text-amber-200"
                }`}
                title="Cari hesap seçin veya değiştirin"
              >
                <option value="">⚠ Cari Hesap Seçiniz...</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatCurrency(Number(a.balance || 0))})
                  </option>
                ))}
              </select>
            ) : selectedAccount ? (
              <span className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold text-white truncate max-w-[220px]">
                {selectedAccount.name}
              </span>
            ) : null}
            {selectedAccount && (
              <span
                className={`px-2 py-1 rounded-lg text-[10.5px] font-bold hidden sm:inline-block ${
                  Number(selectedAccount.balance) > 0
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                Bakiye: {formatCurrency(Number(selectedAccount.balance || 0))}
              </span>
            )}
            {selectedAccount?.eFaturaDurumu && (
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-bold hidden md:inline">
                e-Fatura Mükellefi
              </span>
            )}
          </div>
        </div>

        {/* Sağ Aksiyon Butonları */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={gibPreviewLoading || !currentDocMeta.supportsEInvoice}
            onClick={() => handlePreviewGib("html")}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            title={
              currentDocMeta.supportsEInvoice
                ? "Faturayı GİB / İzibiz sistemine göndermeden önce ön izle"
                : `${belgeTipi} belgesi GİB e-Fatura / e-Arşiv kapsamı dışındadır; yazdırmak için 'Yazdır' butonunu kullanın.`
            }
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{gibPreviewLoading ? "Hazırlanıyor..." : belgeTipi === "İrsaliye" ? "İrsaliye Önizle" : "E-Fatura Önizle"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPreview}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Yazdır</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false, false)}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>

          <div ref={actionsMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setShowActionsMenu((p) => !p);
                setShowTypeMenu(false);
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              İşlemler
              <ChevronDown className="w-3 h-3" />
            </button>
            {showActionsMenu && (
              <div className="absolute right-0 top-full mt-1.5 z-50 w-64 bg-white text-slate-800 border border-slate-200 rounded-xl shadow-2xl py-1.5 text-xs font-semibold max-h-[80vh] overflow-y-auto">
                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Yazdır &amp; Şablonlar
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handlePrintPreview();
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" /> Fatura / İrsaliye Yazdır
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handlePrintCargoLabel();
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5 text-slate-500" /> Kargo Gönderim Etiketi Yazdır
                </button>

                <div className="my-1 border-t border-slate-100" />
                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  GİB &amp; Ön İzleme
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handlePreviewGib("html");
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-amber-50 text-amber-800 flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-600" /> E-Fatura Önizleme (GİB)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handlePreviewGib("xml");
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5 text-slate-500" /> UBL-TR XML İncele / İndir
                </button>

                <div className="my-1 border-t border-slate-100" />
                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Satır &amp; Fiyat Araçları
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    addCustomServiceByName("Kargo Hizmet Bedeli");
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-indigo-50 text-indigo-700 flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Hızlı Hizmet Ekle (Kargo Bedeli)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handleChangePriceGroup(priceGroup);
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Birim Fiyatları Güncelle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handleMergeDuplicateRows();
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Combine className="w-3.5 h-3.5 text-slate-500" /> Satırları Birleştir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handleFetchRate(currency);
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Kurları Güncelle (TCMB)
                </button>

                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handleSave(true, false);
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-slate-500" /> Taslak Olarak Kaydet
                </button>
                {isSatis && currentDocMeta.supportsEInvoice && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowActionsMenu(false);
                      handleSave(false, true);
                    }}
                    className="w-full text-left px-3.5 py-1.5 hover:bg-emerald-50 text-emerald-700 font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Kaydet &amp; İzibiz Resmi Belge Kes
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowActionsMenu(false);
                    handleExportCsv();
                  }}
                  className="w-full text-left px-3.5 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" /> Satırları CSV / Excel İndir
                </button>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowActionsMenu(false);
                      setItems([]);
                      toast.info("Tüm satırlar temizlendi.");
                    }}
                    className="w-full text-left px-3.5 py-1.5 hover:bg-rose-50 text-rose-600 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Tüm Satırları Temizle
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Workspace'i Kapat"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ═══ ANA GÖVDE: SOL PANEL + SAĞ ÇOKLU ÜRÜN GRIDİ ═══ */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {showSidebar && (
          <div className="w-full lg:w-[355px] shrink-0 h-[44vh] lg:h-full border-b lg:border-b-0 border-slate-200 overflow-hidden">
            <ErpLeftSidebar
              direction={direction}
              belgeTipi={belgeTipi}
              activeAccount={selectedAccount}
              accounts={accounts}
              onSelectAccount={handleSelectAccountById}
              branches={branches}
              issueDate={issueDate}
              setIssueDate={setIssueDate}
              dueDate={dueDate}
              setDueDate={setDueDate}
              docNo={docNo}
              setDocNo={setDocNo}
              onRegenerateDocNo={() => setDocNo(generateDocumentNo(currentDocMeta.prefix))}
              muhasebeDurumu={muhasebeDurumu}
              setMuhasebeDurumu={setMuhasebeDurumu}
              branchId={branchId}
              setBranchId={setBranchId}
              warehouseId={warehouseId}
              setWarehouseId={setWarehouseId}
              cariIsi={cariIsi}
              setCariIsi={setCariIsi}
              plasiyer={plasiyer}
              setPlasiyer={setPlasiyer}
              proje={proje}
              setProje={setProje}
              internalNote={internalNote}
              setInternalNote={setInternalNote}
              invoiceDescription={invoiceDescription}
              setInvoiceDescription={setInvoiceDescription}
              specialCode1={specialCode1}
              setSpecialCode1={setSpecialCode1}
              specialCode2={specialCode2}
              setSpecialCode2={setSpecialCode2}
              extraExpense={extraExpense}
              setExtraExpense={setExtraExpense}
              extraCostAmount={extraCostAmount}
              setExtraCostAmount={setExtraCostAmount}
              extraCostRate={extraCostRate}
              setExtraCostRate={setExtraCostRate}
              etkisiz={etkisiz}
              setEtkisiz={setEtkisiz}
              updateStock={updateStock}
              setUpdateStock={setUpdateStock}
              priceGroup={priceGroup}
              onChangePriceGroup={handleChangePriceGroup}
              despatchRefs={despatchRefs}
              setDespatchRefs={setDespatchRefs}
              orderRefs={orderRefs}
              setOrderRefs={setOrderRefs}
              billingAddr={billingAddr}
              setBillingAddr={setBillingAddr}
              shippingAddr={shippingAddr}
              setShippingAddr={setShippingAddr}
              dispatchInfo={dispatchInfo}
              setDispatchInfo={setDispatchInfo}
              eInvoice={eInvoice}
              setEInvoice={setEInvoice}
              izibizSeriesOptions={izibizSeries}
              onPreviewEInvoice={currentDocMeta.supportsEInvoice ? (fmt) => handlePreviewGib(fmt) : undefined}
              previewLoading={gibPreviewLoading}
              cargo={cargo}
              setCargo={setCargo}
              comm={comm}
              setComm={setComm}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
            />
          </div>
        )}

        {/* SAĞ ÇALIŞMA ALANI */}
        <main className="flex-1 min-w-0 flex flex-col bg-slate-50 overflow-hidden">
          {/* Üst Stok Arama & Satır Araç Çubuğu */}
          <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              {/* Canlı Stok Arama Autocomplete */}
              <div ref={stockSearchRef} className="relative flex-1 max-w-md min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stockQuery}
                  onFocus={() => setStockDropdownOpen(true)}
                  onChange={(e) => {
                    setStockQuery(e.target.value);
                    setStockDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const q = stockQuery.trim();
                      if (!q) return;
                      // KARGO / NAKLİYE / HİZMET aramasında öncelikle Hizmet Kalemi (H/M) ekle
                      if (matchingServicePresets.length > 0) {
                        addServicePreset(matchingServicePresets[0]);
                      } else if (matchingCatalogProducts.length > 0) {
                        addCatalogProduct(matchingCatalogProducts[0], 1);
                      } else {
                        addCustomServiceByName(q);
                      }
                    }
                  }}
                  placeholder={
                    loadingCatalog
                      ? "Ürün kataloğu yükleniyor..."
                      : `${products.length} Adet Stok veya "KARGO" / Hizmet İçinde Ara (Enter ile ekle)`
                  }
                  className="w-full pl-9 pr-3 py-1.5 bg-amber-50/70 border border-amber-200 rounded-lg text-xs font-semibold text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                />

                {stockDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-40 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {/* Hizmet / Masraf Eşleşmeleri (Örn: KARGO) */}
                    {matchingServicePresets.map((sp) => (
                      <button
                        key={sp.code}
                        type="button"
                        onClick={() => addServicePreset(sp)}
                        className="w-full text-left px-3 py-2 bg-indigo-50/60 hover:bg-indigo-100/80 flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-900 text-white font-mono text-[10px] font-extrabold shrink-0">
                            H/M
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-indigo-950 truncate">{sp.name}</div>
                            <div className="text-[10.5px] text-indigo-600 font-mono">
                              Hizmet / Masraf Kalemi · Barkod: {sp.barcode}
                            </div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold shrink-0">
                          %{sp.vatRate} KDV
                        </span>
                      </button>
                    ))}

                    {/* Katalog Stok Eşleşmeleri */}
                    {matchingCatalogProducts.map((p) => {
                      const previewRow = productToLineItem(p, priceGroup, currency);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addCatalogProduct(p, 1)}
                          className="w-full text-left px-3 py-2 hover:bg-emerald-50 flex items-center justify-between gap-2 transition cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                            <div className="text-[10.5px] text-slate-500 font-mono">
                              {p.sku}
                              {p.barcode ? ` · Barkod: ${p.barcode}` : ""}
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              p.stock > 5
                                ? "bg-emerald-100 text-emerald-800"
                                : p.stock > 0
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            Stok: {p.stock}
                          </span>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-extrabold text-slate-900">
                              {formatCurrency(previewRow.unitPriceVatIncluded)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Net: {previewRow.unitPriceNet.toFixed(2)} (%{previewRow.vatRate})
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {/* Serbest Hizmet Satırı Ekleme Seçeneği */}
                    {stockQuery.trim().length >= 2 && matchingServicePresets.length === 0 && (
                      <button
                        type="button"
                        onClick={() => addCustomServiceByName(stockQuery)}
                        className="w-full text-left px-3 py-2.5 bg-slate-50 hover:bg-indigo-50 flex items-center justify-between gap-2 text-xs font-bold text-indigo-800 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-900 text-white text-[10px] font-extrabold">
                            H/M
                          </span>
                          &quot;{stockQuery.trim()}&quot; hizmet / masraf kalemi olarak ekle
                        </span>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {matchingServicePresets.length === 0 && matchingCatalogProducts.length === 0 && stockQuery.trim().length < 2 && (
                      <div className="p-4 text-center text-xs text-slate-500">
                        Ürün, barkod veya hizmet adı (ör. &quot;KARGO&quot;) yazın.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleRefreshCatalog}
                title="Stok Kataloğunu Yenile"
                className="p-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-lg cursor-pointer transition shadow-2xs"
              >
                <RefreshCw className={`w-4 h-4 ${loadingCatalog ? "animate-spin" : ""}`} />
              </button>

              <button
                type="button"
                onClick={() => setShowMultiPicker(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition"
                title="Birden fazla ürünü işaretleyip tek seferde ekle"
              >
                <ListChecks className="w-3.5 h-3.5" />
                Çoklu Ürün Seç
              </button>

              <button
                type="button"
                onClick={addBlankRow}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition"
                title="Serbest ürün veya hizmet satırı ekle"
              >
                <Plus className="w-3.5 h-3.5" />
                Boş Satır
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== "") applyBulkVatRate(Number(e.target.value));
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700"
                title="Tüm satırlara toplu KDV uygula"
              >
                <option value="">Toplu KDV Seç...</option>
                {KDV_RATES.map((r) => (
                  <option key={r} value={r}>
                    Tümüne %{r} KDV
                  </option>
                ))}
              </select>

              <div className="relative hidden md:block">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rowSearchQuery}
                  onChange={(e) => setRowSearchQuery(e.target.value)}
                  placeholder="Satırlar içinde ara..."
                  className="pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 w-44 focus:outline-none focus:border-slate-400"
                />
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                title="Excel / CSV Dışa Aktar"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ═══ ÇOKLU SATIR TABLOSU ═══ */}
          {rowSearchQuery.trim().length > 0 && visibleItems.length < items.length && (
            <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between text-[11px] text-amber-900 font-semibold shrink-0">
              <span>
                &quot;{rowSearchQuery}&quot; araması aktif — {items.length} satırdan {visibleItems.length} tanesi görüntüleniyor ({items.length - visibleItems.length} satır gizli; genel toplam tüm satırları kapsar).
              </span>
              <button
                type="button"
                onClick={() => setRowSearchQuery("")}
                className="underline font-bold cursor-pointer"
              >
                Filtreyi Temizle
              </button>
            </div>
          )}
          <div className="flex-1 overflow-auto bg-white">
            <table className="w-full border-collapse text-xs min-w-[1220px]">
              <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                <tr>
                  <th className="w-9 px-2 py-2 text-center border-r border-slate-200">Sil</th>
                  <th className="w-10 px-2 py-2 text-center border-r border-slate-200">Sıra</th>
                  <th className="w-11 px-2 py-2 text-center border-r border-slate-200">Tip</th>
                  <th className="w-20 px-2 py-2 text-right border-r border-slate-200">Bakiye</th>
                  <th className="w-28 px-2 py-2 text-left border-r border-slate-200">Kod</th>
                  <th className="w-28 px-2 py-2 text-left border-r border-slate-200">Barkod</th>
                  <th className="min-w-[230px] px-2 py-2 text-left border-r border-slate-200">Ad (Ürün / Hizmet)</th>
                  <th className="w-36 px-2 py-2 text-left border-r border-slate-200">Açıklama / Not</th>
                  <th className="w-24 px-2 py-2 text-right border-r border-slate-200">Miktar</th>
                  <th className="w-20 px-2 py-2 text-right border-r border-slate-200">Çarpan</th>
                  <th className="w-24 px-2 py-2 text-left border-r border-slate-200">Birim</th>
                  <th className="w-28 px-2 py-2 text-right border-r border-slate-200">Fiyat (Net)</th>
                  <th className="w-28 px-2 py-2 text-right border-r border-slate-200">KDV&apos;li Fiyat</th>
                  <th className="w-20 px-2 py-2 text-center border-r border-slate-200">KDV %</th>
                  <th className="w-20 px-2 py-2 text-right border-r border-slate-200">İsk %</th>
                  <th className="w-28 px-2 py-2 text-right">Satır Toplam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="py-16 text-center text-slate-500">
                      <div className="max-w-md mx-auto space-y-2.5">
                        <div className="text-sm font-bold text-slate-700">
                          Henüz ürün veya hizmet satırı eklenmedi
                        </div>
                        <p className="text-xs text-slate-500">
                          Yukarıdaki <b>Stok Arama</b> kutusundan ürün seçebilir, <b>Çoklu Ürün Seç</b> ile aynı anda birden çok ürünü işaretleyip ekleyebilir veya <b>Boş Satır</b> açabilirsiniz.
                        </p>
                        <div className="flex items-center justify-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowMultiPicker(true)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <ListChecks className="w-4 h-4" /> Çoklu Ürün Seç
                          </button>
                          <button
                            type="button"
                            onClick={addBlankRow}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" /> Serbest Satır Ekle
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((row) => {
                    const lineCalc = calcLineAmounts(row);
                    const originalIndex = items.findIndex((x) => x.id === row.id);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-1.5 py-1.5 text-center border-r border-slate-100">
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            aria-label="Satırı Sil"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="px-2 py-1.5 text-center font-mono text-slate-500 border-r border-slate-100">
                          {originalIndex + 1}
                        </td>
                        <td className="px-1.5 py-1.5 text-center border-r border-slate-100">
                          <button
                            type="button"
                            onClick={() => updateRowField(row.id, "tip", row.tip === "S" ? "H" : "S")}
                            className={`px-1.5 h-6 rounded text-[10.5px] font-extrabold cursor-pointer ${
                              row.tip === "S"
                                ? "bg-slate-900 text-white"
                                : "bg-indigo-100 text-indigo-900 border border-indigo-200"
                            }`}
                            title={row.tip === "S" ? "Stoklu Ürün (tıkla değiştir)" : "Hizmet / Masraf Kalemi"}
                          >
                            {row.tip === "H" ? "H/M" : "S"}
                          </button>
                        </td>
                        <td className="px-1.5 py-1.5 text-right border-r border-slate-100">
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                              row.tip === "H"
                                ? "bg-slate-700 text-white"
                                : row.stockBalance > 5
                                ? "bg-emerald-500 text-white"
                                : row.stockBalance > 0
                                ? "bg-amber-500 text-white"
                                : "bg-rose-500 text-white"
                            }`}
                          >
                            {row.tip === "H" ? "H/M" : row.stockBalance}
                          </span>
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.sku}
                            onChange={(e) => updateRowField(row.id, "sku", e.target.value)}
                            placeholder="SKU"
                            className="w-full px-1.5 py-1 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white rounded font-mono text-[11px] outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.barcode}
                            onChange={(e) => updateRowField(row.id, "barcode", e.target.value)}
                            placeholder="Barkod"
                            className="w-full px-1.5 py-1 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white rounded font-mono text-[11px] outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateRowField(row.id, "name", e.target.value)}
                            placeholder="Ürün veya hizmet adı girin..."
                            className="w-full px-2 py-1 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white rounded font-semibold text-slate-900 outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="text"
                            value={row.description}
                            onChange={(e) => updateRowField(row.id, "description", e.target.value)}
                            placeholder="Açıklama / seri..."
                            className="w-full px-1.5 py-1 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white rounded text-[11px] text-slate-600 outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={row.quantity}
                            onChange={(e) => updateRowField(row.id, "quantity", Math.max(0, Number(e.target.value) || 0))}
                            className="w-full px-1.5 py-1 text-right font-bold bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={row.multiplier}
                            onChange={(e) => updateRowField(row.id, "multiplier", Math.max(0.0001, Number(e.target.value) || 1))}
                            className="w-full px-1.5 py-1 text-right font-semibold bg-white border border-slate-200 focus:border-emerald-500 rounded outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <select
                            value={row.unit}
                            onChange={(e) => updateRowField(row.id, "unit", e.target.value)}
                            className="w-full px-1 py-1 bg-white border border-slate-200 rounded text-[11px] font-semibold"
                          >
                            {UNIT_OPTIONS.map((u) => (
                              <option key={u.code} value={u.code}>
                                {u.code}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.unitPriceNet}
                            onChange={(e) => updateRowField(row.id, "unitPriceNet", e.target.value)}
                            className="w-full px-1.5 py-1 text-right font-semibold bg-white border border-slate-200 focus:border-emerald-500 rounded outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.unitPriceVatIncluded}
                            onChange={(e) => updateRowField(row.id, "unitPriceVatIncluded", e.target.value)}
                            className="w-full px-1.5 py-1 text-right font-bold text-emerald-900 bg-emerald-50/50 border border-emerald-200 focus:border-emerald-500 focus:bg-white rounded outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <select
                            value={row.vatRate}
                            onChange={(e) => updateRowField(row.id, "vatRate", Number(e.target.value))}
                            className="w-full px-1 py-1 bg-white border border-slate-200 rounded text-[11px] font-bold text-center"
                          >
                            {KDV_RATES.map((r) => (
                              <option key={r} value={r}>
                                %{r}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-1.5 py-1.5 border-r border-slate-100">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={row.discountRate}
                            onChange={(e) =>
                              updateRowField(row.id, "discountRate", Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                            }
                            className="w-full px-1.5 py-1 text-right bg-white border border-slate-200 focus:border-emerald-500 rounded outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {lineCalc.totalWithVat.toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          <span className="text-[10px] font-semibold text-slate-500">{currency}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* ═══ ALT ÖZET VE DÖVİZ / İSKONTO / KDV KIRILIM PANELİ ═══ */}
          <footer className="bg-slate-100 border-t border-slate-300 px-3 sm:px-5 py-3 shrink-0">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start text-xs">
              {/* Sol: Döviz & Genel İskonto */}
              <div className="md:col-span-4 bg-white border border-slate-200 rounded-xl p-2.5 grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Cari Dövizi</label>
                  <select
                    value={currency}
                    onChange={(e) => handleCurrencyChange(e.target.value)}
                    className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Döviz Kuru</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min="0.0001"
                      step="0.0001"
                      value={exchangeRate}
                      onChange={(e) => setExchangeRate(Math.max(0.0001, Number(e.target.value) || 1))}
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                    />
                    <button
                      type="button"
                      disabled={loadingRate || currency === "TRY"}
                      onClick={() => handleFetchRate(currency)}
                      title="TCMB Güncel Kur Çek"
                      className="px-2 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingRate ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Genel İskonto (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={generalDiscountRate}
                    onChange={(e) => {
                      setGeneralDiscountNet(0);
                      setGeneralDiscountRate(Math.min(100, Math.max(0, Number(e.target.value) || 0)));
                    }}
                    className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Sabit İskonto ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={generalDiscountNet}
                    onChange={(e) => {
                      setGeneralDiscountRate(0);
                      setGeneralDiscountNet(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>

              {/* Orta: Birim & KDV Kırılımı */}
              <div className="md:col-span-4 bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5 min-h-[92px]">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span className="font-bold text-slate-500">Kalem / Birimler:</span>
                  <span className="font-bold text-slate-800">
                    {items.length} Satır
                    {summary.unitBreakdown.length > 0 &&
                      ` · ${summary.unitBreakdown.map((u) => `${u.quantity} ${u.unit}`).join(", ")}`}
                  </span>
                </div>
                <div className="border-t border-slate-100 pt-1.5 space-y-1">
                  {summary.vatBreakdown.length === 0 ? (
                    <div className="text-[11px] text-slate-400">KDV kırılımı kalem eklendikçe görünür.</div>
                  ) : (
                    summary.vatBreakdown.map((vb) => (
                      <div key={vb.rate} className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-600">KDV (%{vb.rate})</span>
                        <span className="font-mono text-slate-800">
                          <b>{vb.vat.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</b>{" "}
                          <span className="text-slate-400">
                            (Matrah: {vb.matrah.toLocaleString("tr-TR", { minimumFractionDigits: 2 })})
                          </span>
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Sağ: Net Toplam, İskonto, KDV & Ödenecek Tutar */}
              <div className="md:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="divide-y divide-slate-100 text-[11.5px]">
                  <div className="flex justify-between px-3 py-1">
                    <span className="text-slate-500 font-semibold">Ara Toplam (Brüt)</span>
                    <span className="font-bold text-slate-800">
                      {summary.grossSubTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} {currency}
                    </span>
                  </div>
                  {(summary.lineDiscountTotal > 0 || summary.generalDiscountAmount > 0) && (
                    <div className="flex justify-between px-3 py-1 text-rose-700 bg-rose-50/40">
                      <span className="font-semibold">Toplam İskonto</span>
                      <span className="font-bold">
                        -{(summary.lineDiscountTotal + summary.generalDiscountAmount).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} {currency}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between px-3 py-1">
                    <span className="text-slate-500 font-semibold">Net Tutar (Matrah)</span>
                    <span className="font-bold text-slate-800">
                      {summary.matrah.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} {currency}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-1">
                    <span className="text-slate-500 font-semibold">Toplam KDV</span>
                    <span className="font-bold text-slate-800">
                      {summary.totalVat.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} {currency}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-3 py-2 bg-emerald-600 text-white">
                    <span className="font-extrabold text-xs">Ödenecek Tutar</span>
                    <div className="text-right">
                      <div className="font-black text-sm">
                        {summary.payableTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} {currency}
                      </div>
                      {currency !== "TRY" && (
                        <div className="text-[10px] opacity-90">
                          ≈ {formatCurrency(summary.payableTry)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* Çoklu Ürün Seçim Modalı */}
      <ErpMultiProductPickerModal
        open={showMultiPicker}
        onClose={() => setShowMultiPicker(false)}
        products={products}
        priceGroup={priceGroup}
        onAddMultiple={addMultipleCatalogProducts}
      />

      {/* GİB Ön İzleme Modalı */}
      <ErpGibPreviewModal
        open={gibPreviewOpen}
        onClose={() => setGibPreviewOpen(false)}
        loading={gibPreviewLoading}
        source={gibPreviewData.source}
        documentKind={gibPreviewData.documentKind}
        docNo={gibPreviewData.docNo}
        uuid={gibPreviewData.uuid}
        html={gibPreviewData.html}
        xml={gibPreviewData.xml}
        initialTab={gibPreviewTab}
        pdfLoading={gibPdfLoading}
        onDownloadPdf={() => handlePreviewGib("pdf")}
        canSendToIzibiz={isSatis && currentDocMeta.supportsEInvoice && Boolean(selectedAccount?.id)}
        onConfirmSaveAndSend={() => {
          setGibPreviewOpen(false);
          handleSave(false, true);
        }}
      />
    </div>
  );
}
