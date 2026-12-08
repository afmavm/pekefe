import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireAdmin } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

const dataFilePath = path.join(process.cwd(), "src", "data", "hero_slides.json");

const DEFAULT_INITIAL_SLIDES = [
  {
    id: "slide-user-1",
    tag: "Hasavan İle Asırlık Beyaz Dut Hasadı",
    title: "Bereketli Topraklarda,",
    highlightTitle: "Baba Ve Oğulun Mirası.",
    subtitle: "İspir’in güneşle dolup taşan kadim dut bahçelerinde, dört kişilik hasavan bezleriyle toprağa değmeden dalından toplanan %100 saf beyaz dut bereketi.",
    image: "/uploads/ispir-dut-bahcesi-hasat.webp",
    active: true,
    objectPositionX: 50,
    objectPositionY: 50,
    imageScale: 1.0,
    primaryCta: { text: "Hasat Hikayemizi İncele", href: "/hikayemiz" },
    secondaryCta: { text: "Tüm Koleksiyon", href: "/kategoriler" }
  },
  {
    id: "slide-user-2",
    tag: "2000m Rakımda Saf Beyaz Dut Seçimi",
    title: "Dalından Dalına Özenle,",
    highlightTitle: "Saf Dutun En Doğal Hali.",
    subtitle: "İspir yaylalarının nemsiz temiz dağ havasında olgunlaşan bal kıvamındaki saf beyaz dutlar, ezilmeden ve zedelenmeden el örgüsü sepetlere tek tek toplanır.",
    image: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    active: true,
    objectPositionX: 50,
    objectPositionY: 20,
    imageScale: 1.0,
    primaryCta: { text: "Dut Gün Pekmezini İncele", href: "/urun/pekefe-ispir-dut-pekmezi-gun-pekmezi-katkisiz-ilave-sekersiz" },
    secondaryCta: { text: "Doğal Üretim Süreci", href: "/tesisimiz" }
  },
  {
    id: "slide-user-3",
    tag: "Güneşin Doğal Sıcaklığıyla Yoğunlaşan Gün Pekmezi",
    title: "Şırayı Ateşte Yakmadan,",
    highlightTitle: "Güneşin Doğal Sıcaklığıyla.",
    subtitle: "İlhan Efe zanaatkar yaklaşımıyla; dut şırası yüksek sıcaklıkta uzun süre kaynatılmadan İspir güneşi altında sabırla yoğunlaştırılır. %100 saf, katkısız ve ilave şekersiz lezzet.",
    image: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    active: true,
    objectPositionX: 50,
    objectPositionY: 50,
    imageScale: 1.0,
    primaryCta: { text: "Geleneksel Gün Pekmezi", href: "/urun/pekefe-ispir-dut-pekmezi-gun-pekmezi-katkisiz-ilave-sekersiz" },
    secondaryCta: { text: "Üretim Tesisimiz", href: "/tesisimiz" }
  },
  {
    id: "slide-user-14",
    tag: "Güneşte Keten Bezlerde Doğal Kurutma",
    title: "İpeksi Dokusuyla Güneşte",
    highlightTitle: "Olgunlaşan Pestil.",
    subtitle: "Keten sergilere milimetrik hassasiyetle dökülen saf dut herlesi, İspir’in nemsiz dağ rüzgârları ve bol güneşi altında ilave şekersiz eşsiz aromasına kavuşur.",
    image: "/ispir-pestil-kurutma-gercek.png",
    active: true,
    objectPositionX: 50,
    objectPositionY: 50,
    imageScale: 1.0,
    primaryCta: { text: "Sade Dut Pestili İncele", href: "/urun/pekefe-ispir-sade-dut-pestili-ilave-sekersiz-katkisiz" },
    secondaryCta: { text: "Tüm Pestil Çeşitleri", href: "/pestil-cesitleri" }
  },
  {
    id: "slide-user-15",
    tag: "Yerli İspir Cevizi ile Harmanlanmış",
    title: "Asil Tatların Zarafet Dolu",
    highlightTitle: "Zengin Uyumu.",
    subtitle: "İpe dizilmiş yerli İspir cevizlerinin %100 saf dut şırası herlesine daldırılıp dağ güneşinde kurutulmasıyla hazırlanan geleneksel İspir Cevizli Dut Kömesi.",
    image: "/ispir-kome-gercek-hasat.jpg",
    active: true,
    objectPositionX: 50,
    objectPositionY: 50,
    imageScale: 1.0,
    primaryCta: { text: "Cevizli Köme İncele", href: "/urun/pekefe-ispir-cift-cekim-dut-komesi-cevizli-ilave-sekersiz-katkisiz" },
    secondaryCta: { text: "Tek Çekim Köme", href: "/urun/pekefe-ispir-tek-cekim-dut-komesi-cevizli-katkisiz-ilave-sekersiz" }
  }
];

export async function GET() {
  try {
    if (fs.existsSync(dataFilePath)) {
      const content = fs.readFileSync(dataFilePath, "utf-8");
      const slides = JSON.parse(content);
      if (Array.isArray(slides) && slides.length > 0) {
        return NextResponse.json(slides);
      }
    }
  } catch (error) {
    console.error("GET hero-slides error:", error);
  }

  try {
    const dir = path.dirname(dataFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(dataFilePath, JSON.stringify(DEFAULT_INITIAL_SLIDES, null, 2), "utf-8");
  } catch (e) {}

  return NextResponse.json(DEFAULT_INITIAL_SLIDES);
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const slides = await request.json();
    if (Array.isArray(slides)) {
      const dir = path.dirname(dataFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(dataFilePath, JSON.stringify(slides, null, 2), "utf-8");
      return NextResponse.json({ success: true, slides });
    }
    return NextResponse.json({ error: "Geçersiz slayt verisi" }, { status: 400 });
  } catch (error: any) {
    console.error("POST hero-slides error:", error);
    return NextResponse.json({ error: "Slaytlar kaydedilemedi" }, { status: 500 });
  }
}
