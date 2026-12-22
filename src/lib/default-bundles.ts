export interface DefaultBundleDef {
  id: string;
  eyebrow: string;
  title: string;
  badge: string;
  discountPct: number;
  matchers: Array<{
    label: string;
    test: (productNameLower: string) => boolean;
  }>;
}

export const DEFAULT_BUNDLE_DEFINITIONS: DefaultBundleDef[] = [
  {
    id: "bundle-kahvalti",
    eyebrow: "Sabahların en özel ritüeli",
    title: "İspir Kahvaltı Sofrası",
    badge: "En Çok Tercih Edilen",
    discountPct: 10,
    matchers: [
      { label: "İspir Dut Gün Pekmezi", test: (n: string) => n.includes("dut pekmezi") && !n.includes("karadut") },
      { label: "İspir Kuru Kaymak", test: (n: string) => n.includes("kuru kaymak") },
      { label: "İspir Peynir Helvası (Horis)", test: (n: string) => n.includes("horis") },
      { label: "İspir Yayla Tereyağı", test: (n: string) => n.includes("yayla tereya") },
    ],
  },
  {
    id: "bundle-kis-enerji",
    eyebrow: "Katkısız & ilave şekersiz",
    title: "İspir Kış & İkram Paketi",
    badge: "Kış Favorisi",
    discountPct: 10,
    matchers: [
      { label: "İspir Dut Gün Pekmezi", test: (n: string) => n.includes("dut pekmezi") && !n.includes("karadut") },
      { label: "Tek Çekim Cevizli Köme", test: (n: string) => n.includes("tek çekim") && n.includes("köme") },
      { label: "Sade Dut Pestili", test: (n: string) => n.includes("sade dut pestili") },
      { label: "İspir Ceviz İçi", test: (n: string) => n.includes("ceviz içi") },
    ],
  },
  {
    id: "bundle-peynir",
    eyebrow: "Yayla sütünden olgunlaşmış",
    title: "Erzurum Peynir Seçkisi",
    badge: "Yöresel Seçki",
    discountPct: 10,
    matchers: [
      { label: "Geleneksel Civil Peynir", test: (n: string) => n.includes("civil peynir") && !n.includes("göğermiş") },
      { label: "Göğermiş Peynir", test: (n: string) => n.includes("göğermiş") },
      { label: "Geleneksel Eski Kaşar", test: (n: string) => n.includes("eski kaşar") },
      { label: "İspir Köy (Yayık) Tereyağı", test: (n: string) => n.includes("köy") && n.includes("tereya") },
    ],
  },
  {
    id: "bundle-kiler",
    eyebrow: "Çoruh Vadisi'nden mutfağınıza",
    title: "İspir Yöresel Kiler Paketi",
    badge: "Yayla Kiler Seçkisi",
    discountPct: 10,
    matchers: [
      { label: "Coğrafi İşaretli İspir Fasulyesi", test: (n: string) => n.includes("fasulye") },
      { label: "İspir Dağ Reyhanı", test: (n: string) => n.includes("reyhan") },
      { label: "İspir Tatlı Aşma (Kayısı)", test: (n: string) => n.includes("tatlı aşma") },
      { label: "İspir Dut Kurusu", test: (n: string) => n.includes("dut kurusu") && !n.includes("karadut") },
    ],
  },
];
