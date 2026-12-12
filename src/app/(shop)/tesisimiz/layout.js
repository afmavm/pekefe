// Tesisimiz sayfası için SEO metadata
export const metadata = {
  title: 'Tesisimiz',
  description: "Erzurum İspir'deki hijyenik ve izlenebilir yöresel gıda üretim ve paketleme tesisimizi keşfedin. Güneşte doğal olarak yoğunlaşan dut gün pekmezi ve katkısız İspir lezzetleri.",
  keywords: ['pekefe tesis', 'erzurum ispir üretim', 'gün pekmezi üretim', 'gıda güvenliği', 'ispir yöresel ürünler'],
  openGraph: {
    title: 'Tesisimiz | PEKEFE',
    description: "Erzurum İspir'deki hijyenik ve izlenebilir yöresel gıda üretim ve paketleme tesisimizi keşfedin.",
    url: 'https://www.pekefe.com/tesisimiz',
  },
  alternates: { canonical: 'https://www.pekefe.com/tesisimiz' },
};

export default function TesisimizLayout({ children }) {
  return children;
}
