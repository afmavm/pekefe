// Giriş sayfası — noindex, statik önbelleksiz canlı HTML
export const dynamic = "force-dynamic";

export const metadata = {
  title: 'Giriş Yap | Pekefe',
  description: "Pekefe hesabınıza giriş yapın.",
  robots: { index: false, follow: false },
};

export default function GirisLayout({ children }) {
  return children;
}
