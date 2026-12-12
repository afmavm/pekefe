// Extracted types & pure helpers for Admin Stock Form

export function generateSlug(text: string): string {
  if (!text) return "";
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export interface Variant {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  size: string;
  color: string;
  stock: number;
  price: number;
  b2bPrice?: number;
  vatRate?: number;
  vatIncluded?: boolean;
}

export interface MediaItem {
  id: string;
  url: string;
  type: "image" | "video";
  name: string;
}

export interface Marketplace {
  id: string;
  name: string;
  syncEnabled: boolean;
  apiConnected: boolean;
  apiKey?: string;
  apiSecret?: string;
  logoColor: string;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  location: string;
  stockCount: number;
  price?: number;
  reserved?: number;
  minStock?: number;
  criticalLimit?: number;
  branchId?: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  warehouses?: any[];
}

export interface XmlFeed {
  id: string;
  name: string;
  priceSource: string;
  markupPercent: number;
  active: boolean;
}

export const toLocalDateTimeString = (dateInput: string | Date | null | undefined): string => {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().substring(0, 16);
};
