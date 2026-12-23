import "./globals.css";
import JsonLd from "@/components/seo/JsonLd";
import AnalyticsScripts from "@/components/seo/AnalyticsScripts";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { VisitorTracker } from "@/components/analytics/VisitorTracker";

const playfair = { variable: "font-playfair" };
const manrope = { variable: "font-manrope" };

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#6b1d2f",
};

export const metadata = {
  metadataBase: new URL("https://www.pekefe.com"),
  applicationName: "PEKEFE",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PEKEFE",
  },
  title: {
    default: "PEKEFE | Doğanın En Saf Hali — İspir Yöresel Ürünler",
    template: "%s | PEKEFE",
  },
  description: "2014'ten bu yana Erzurum İspir yaylalarından sofranıza uzanan; yüksek ateşte kaynatılmadan güneşin doğal sıcaklığıyla yoğunlaştırılan %100 doğal İspir dut gün pekmezi, yaprak dut pestili, cevizli köme, Horis (peynir helvası), kuru kaymak ve Coğrafi İşaretli İspir fasulyesi.",
  keywords: [
    "İspir Dut Pekmezi",
    "İspir Gün Pekmezi",
    "Pekefe",
    "İspir Kömesi",
    "Cevizli Sucuk",
    "Yaprak Dut Pestili",
    "İspir Peynir Helvası Horis",
    "İspir Kuru Kaymak",
    "Coğrafi İşaretli İspir Fasulyesi",
    "Erzurum İspir Yöresel Ürünler",
    "Katkısız Dut Pekmezi",
  ],
  authors: [{ name: "PEKEFE İspir Yöresel Ürünler" }],
  creator: "PEKEFE İspir Yöresel Ürünler",
  publisher: "PEKEFE İspir Yöresel Ürünler",
  verification: {
    google: "QTYkkg0-x4Z8s5nuv0Qg3T0ePXA35ZhKuLp0ryCXS2s",
    other: {
      "content-language": "tr",
      ...(process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : {}),
    },
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon-32x32.png",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "PEKEFE | Geleneksel İspir Dut Gün Pekmezi, Pestil & Cevizli Köme",
    description: "İspir yaylalarından geleneksel yöntemlerle, güneşin doğal sıcaklığında yoğunlaştırılarak hazırlanan %100 saf dut pekmezi, yaprak pestil ve cevizli köme koleksiyonu.",
    url: "https://www.pekefe.com",
    siteName: "PEKEFE İspir Yöresel Ürünler",
    images: [
      {
        url: "https://www.pekefe.com/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "PEKEFE İspir Geleneksel Lezzetleri",
      },
    ],
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PEKEFE | Geleneksel İspir Dut Gün Pekmezi, Pestil & Köme",
    description: "%100 Katkısız, İspir yaylalarından güneş altında doğal olarak yoğunlaştırılan geleneksel dut pekmezi, pestil ve cevizli köme.",
    images: ["https://www.pekefe.com/og-image.jpg"],
    creator: "@pekefe",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "PEKEFE İspir Yöresel Ürünler",
  alternateName: "Pekefe",
  url: "https://www.pekefe.com",
  logo: "https://www.pekefe.com/logo.png",
  description: "2014'ten bu yana Erzurum İspir yaylalarında güneşin doğal sıcaklığıyla geleneksel dut gün pekmezi, yaprak dut pestili, cevizli İspir kömesi, Horis, kuru kaymak ve yöresel ürünler üreten Erzurum İspir merkezli gıda firması.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Çamlıca Mahallesi",
    addressLocality: "İspir",
    addressRegion: "Erzurum",
    postalCode: "25900",
    addressCountry: "TR",
  },
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+90-537-440-85-70",
    contactType: "customer service",
    availableLanguage: ["Turkish"],
    email: "info@pekefe.com",
  },
  sameAs: [
    "https://www.instagram.com/pekefe.ispir",
    "https://www.facebook.com/profile.php?id=61596982989457",
    "https://www.youtube.com/@pekefeispir",
  ],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "PEKEFE İspir Yöresel Ürünler",
  url: "https://www.pekefe.com",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://www.pekefe.com/kategoriler?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};


export default function RootLayout({ children }) {
  return (
    <html
      lang="tr"
      className={`${playfair.variable} ${manrope.variable} h-full antialiased`}
    >
      <head>
        <meta name="google-site-verification" content="QTYkkg0-x4Z8s5nuv0Qg3T0ePXA35ZhKuLp0ryCXS2s" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="icon" href="/icon-512.png" type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href="/apple-icon.png" sizes="512x512" />
        <JsonLd data={organizationSchema} />
        <JsonLd data={websiteSchema} />
      </head>
      <body className="min-h-full flex flex-col bg-surface font-body-md text-on-surface overflow-x-hidden">
        <AuthProvider>
          {children}
          <PwaRegister />
          <VisitorTracker />
          <AnalyticsScripts />
        </AuthProvider>
      </body>
    </html>
  );
}
