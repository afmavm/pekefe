// Extracted types for Admin Current Accounts (Cari) module

export interface Address {
  id: string;
  title: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  city: string;
  district: string;
  fullAddress: string;
  type: "billing" | "shipping" | "both";
  country?: string;
  town?: string;
  neighborhood?: string;
  postalCode?: string;
  phone2?: string;
  mobile?: string;
  mobile2?: string;
  email?: string;
  email2?: string;
  contactPerson?: string;
}

export interface CurrentAccount {
  id: string;
  cariKod: string;
  name: string;
  type: string;
  cariTipi: string;
  ad: string | null;
  soyad: string | null;
  tckn: string | null;
  dogumTarihi: string | null;
  taxNo: string | null;
  taxId: string | null;
  taxOffice: string | null;
  mersisNo: string | null;
  yetkiliKisi: string | null;
  webSitesi: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  balance: number;
  currency: string;
  openingBalance: number;
  isActive: boolean;
  discountRate: number | null;
  creditLimit: number | null;
  riskLimit: number | null;
  vadeGun: number | null;
  dealerGroup: string;
  priceGroup: string;
  priceFormula: string | null;
  kaynakPlatform: string;
  eFaturaDurumu: boolean;
  blokeDurumu: boolean;
  adresler: Address[];
  entegrasyonHaritalama: Record<string, string>;
  dosyalar: Array<{ name: string; url: string; date: string }>;
  auditLogs: Array<{ id: string; field: string; oldValue: string; newValue: string; updatedBy: string; date: string }>;
  createdAt: string;
  transactions?: any[];
  invoices?: any[];
  orders?: any[];
  bankalar?: any;
  kvkk?: any;
  yetkililer?: any;
  tanimlar?: any;
}
