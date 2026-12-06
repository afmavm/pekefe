import { prisma } from "@/lib/prisma";

export interface CorporateKnowledge {
  brandIdentity: string;
  productDetail: string;
  businessRules: string;
}

export const PEKEFE_CORPORATE_KB: CorporateKnowledge = {
  brandIdentity: `PEKEFE Geleneksel & Doğal Lezzetler, Erzurum İspir'in 2000m+ rakımlı yüksek vadilerindeki asırlık beyaz dut ağaçlarından ve zengin yayla florasından beslenen, emekli öğretmen İlhan Efe tarafından TKDK desteğiyle kurulan Avrupa Birliği ve Bakanlık onaylı modern tesisinde üretim yapan Türk gıda markasıdır.
İletişim: WhatsApp ve canlı destek hattımız üzerinden hafta içi 09:00–18:00 saatleri arasında kesintisiz hizmet verilmektedir.
Kuruluş Felsefesi: "Dut şırasını ateşte yakmadan, güneş ışığında ve doğal sıcaklıkta sabırla yoğunlaştırarak" geleneksel Dut Gün Pekmezi üretimi ve sıfır atık döngüsü ile posaların hayvan yemine dönüştürülmesi.`,

  productDetail: `[ÜRÜN DETAYI — GELENEKSEL İSPİR DUT GÜN PEKMEZİ]
• İçerik: %100 Saf İspir Beyaz Dut Şırası. İlave şeker, glikoz şurubu, koruyucu ve katkı maddesi içermez.
• Üretim Yöntemi: Hasavan (dokuma bez) ile toprağa değmeden toplanan beyaz dutların şırası, yüksek sıcaklıklarda uzun süre kaynatılmadan İspir güneşinin doğal sıcaklığında sabırla yoğunlaştırılır (Gün Pekmezi).
• Kalite Standardı: Pekmez şırasının yüksek sıcaklıklarda kaynatılmaması ve güneşin doğal sıcaklığından yararlanılarak yoğunlaştırılması esastır. HMF, ısıl işlem süresi ve depolama koşullarına bağlı olarak laboratuvar analizleriyle ölçülen bir kalite parametresidir; gün pekmezi boğazı yakmayan yumuşak bir içime sahiptir.

[ÜRÜN DETAYI — İSPİR HAM ÇİÇEK BALI]
• İçerik: 2200m+ Kaçkar ve İspir yaylalarının çiçek nektarından elde edilmiş %100 saf süzme ham bal. Yüksek ısıl işlem görmemiş, pastörize edilmemiş.

[ÜRÜN DETAYI — İSPİR CEVİZLİ KÖME & YAPRAK PESTİL]
• Malzeme: Yerli İspir cevizi (%40), saf dut şırası herlesi, süt ve doğal buğday nişastası. PEKEFE İspir dut pestili çeşitlerinin tamamı tatlılığını yalnızca İspir beyaz dutunun kendi doğal şırasından (sarma ve muska çeşitlerinde ek olarak doğal çiçek balından) alır; rafine şeker veya mısır şurubu içermez.
• Kurutma: Keten bezler üzerinde İspir'in nemsiz dağ güneşi altında doğal yöntemlerle kurutulur.
• Saklama & Kullanım: Serin, kuru ve güneş görmeyen kapta 4–6 ay, buzdolabında 8–12 ay tazeliğini korur (ceviz/fındıklı çeşitler için ilk 4 ay önerilir). Sertleşen pestil hafif nemli temiz bir mutfak bezine sarılıp kapalı kapta 1–2 saat bekletilerek veya 10–15 saniye su buharına tutularak yumuşatılabilir. Yapışan yaprak pestiller buzdolabında 10–15 dakika bekletildiğinde kolayca ayrılır. Kömenin ortasındaki pamuk ip uçtan hafifçe çekilerek tek parça halinde çıkarılır ve verev dilimlenir.
• Doğal Şekerlenme: Pestil ve köme yüzeyindeki ince pudramsı beyaz tabaka küf değil, doğal meyve şekerinin yüzeye çıkmasıdır (kokusuzdur ve güvenle tüketilebilir; küf ise tüylü ve keskin ekşi kokuludur).

[ÜRÜN DETAYI — İSPİR KURU KAYMAK]
• Özellik: Geleneksel İspir Kuru Kaymak tamamen tuzsuz ve sade yayla sütü lezzetindedir; dut gün pekmezi ve bal ile kusursuz uyum sağlar.
• Tereyağından Farkı: Tereyağı kremanın yayıklanmasıyla elde edilen saf süt yağıdır; İspir Kuru Kaymak ise sütün kaymak tabakasının yayıklanmadan kurutulmasıyla üretilir, bu nedenle süt proteinlerini ve taze kaymak lezzetini bünyesinde barındırır.
• Kargo Dayanıklılığı: Suyunun büyük bölümü doğal olarak çektirildiği için taze kaymağa göre çok daha dayanıklıdır; PEKEFE'nin ısı yalıtımlı ve korumalı kargo süreciyle tazeliğini koruyarak ulaşır.

[ÜRÜN DETAYI — İSPİR DUT KURUSU]
• Özellik: Kükürtsüz ve katkısız kurutulan dutların yüzeyinde zamanla görülen hafif beyaz pudramsı görünüm küf değil, meyvenin kendi doğal şekerinin kristalleşmesidir.
• Tüketim: Temiz kurutma alanlarında el değmeden hijyenik koşullarda kurutulup paketlenir; doğrudan paketten tüketilebilir. Yıkanmak istenirse çıtırlığını kaybetmemesi için yalnızca tüketilecek kadarının soğuk sudan geçirilip hemen yenmesi önerilir.

[ÜRÜN DETAYI — İSPİR DAĞ REYHANI (KURU MOR REYHAN)]
• Yeşil Fesleğen Farkı: Aynı botanik aileden (Ocimum basilicum) gelseler de İspir Dağ Reyhanı yüksek rakım adaptasyonu sayesinde çok daha yüksek mor yaprak pigmentine, keskin karanfil-nane alt tonlu aromaya ve şerbet yapımına uygun yoğun özlü yapıya sahiptir.
• Şerbet & Gün Pekmezi Uyumu: Açık kehribar rengindeki İspir Dut Gün Pekmezi ölçülü kullanıldığında reyhan şerbetinin yakut kırmızısı tonunu bozmaz; derin ve meyvemsi bir aroma dengesi kazandırır.

[ÜRÜN DETAYI — GELENEKSEL İSPİR PEYNİR HELVASI (HORİS / HORES)]
• Karakteri: Klasik tatlı helvalardan farklı olarak TATLI DEĞİLDİR; hafif tuzlu, yoğun süt ve peynir aromalı, hafif ısıtıldığında lif lif uzayan geleneksel İspir kahvaltılığıdır. ("Her helva tatlı değildir!")
• Geleneksel İçerik: Civil peyniri, süt kaymağı, un ve tuz.
• Doku & Tüketim: Süt kaymağı ve unun kavrulup tel tel ayrılmış civil peynirle buluşturulmasıyla hazırlanır. Kahvaltıda sıcak ekmek veya kete eşliğinde hafifçe ısıtılarak servis edilmesi önerilir; ısıtıldığında lifli dokusu belirginleşir.
• Alerjen Bilgisi: Süt ve gluten (buğday) içerir. Kesin içerik ve saklama bilgisi için ürün etiketi kontrol edilmelidir.
• Coğrafi İşaret Notu: Erzurum Peynir Helvası (Tescil No: 806) mahreç işaretli bir yöresel lezzettir; ancak PEKEFE Horis ürünü için üretim tescil doğrulaması yapılmadan otomatik "resmî coğrafi işaretli" ifadesi kullanılmaz.

[TÜKETİM VE SAKLAMA TAVSİYESİ]
• Muhafaza: Gün pekmezi ve ham balı doğrudan güneş ışığı görmeyen, serin (15–20 °C) bir kilerde veya mutfak dolabında cam kavanozunda ağzı kapalı olarak saklayınız.
• Kaşık Önerisi: Bal ve pekmezlerin lezzetini korumak için ahşap veya seramik kaşık ile tüketilmesi önerilir.`,

  businessRules: `[TİCARİ KURALLAR VE LOJİSTİK]
• Gönderim Merkezi: Tüm siparişler aracı depo kullanılmadan doğrudan Erzurum'un İspir ilçesindeki kendi üretim ve paketleme tesisimizden gönderilir.
• Kargo Politikası: Hafta içi saat 15:00'e kadar verilen siparişler aynı gün darbe korumalı ambalajlarla kargoya teslim edilir. Teslimat süresi 1-3 iş günüdür.
• Anlaşmalı Kargolar: Yurtiçi Kargo ve Sürat Kargo.
• Kargo Ücreti: Belirlenen ücretsiz kargo limitinin üzerindeki siparişlerde kargo ücretsizdir; Alıcı Ödemeli seçilen gönderimlerde kargo bedeli teslimat anında kuryeye ödenir.
• İade Politikası: Mesafeli Sözleşmeler Yönetmeliği Md. 15/ç gereği çabuk bozulabilen veya ambalajı/koruma bandı açılmış gıda ürünlerinde keyfi cayma hakkı kullanılamaz. Ancak kargo sırasında hasar gören veya teslim edildikten sonra üründe herhangi bir kusur tespit edilen gıda ürünleri 6502 sayılı Kanun kapsamında ücretsiz iade alınır veya değiştirilir.
• Ödeme Yöntemleri: PayTR 3D Secure güvencesiyle kredi/banka kartı (BDDK yönetmeliği gereği gıda ürünlerinde bireysel kartlara taksit yapılmamaktadır; yalnızca tek çekim) ve indirimli Banka Havalesi/EFT. Ürün bedeli için kapıda ödeme seçeneği yoktur.

[B2B VE TOPTAN BAYİLİK]
• Başvuru: Şarküteri, yöresel gıda mağazası ve kurumsal hediyelik alımları için B2B Portal başvuru formu.
• İskonto: Onaylı bayilere özel kademeli indirim oranları ve özel toptan fiyat listesi.`
};

/**
 * Smart context-aware AI assistant reply router for PEKEFE İspir Yöresel Ürünler
 */
export async function queryAiAssistant(message: string, role: string, userEmail?: string): Promise<string> {
  const lowerMsg = message.toLowerCase();

  // 0. Horis / Peynir Helvası Soruları
  if (
    lowerMsg.includes("horis") ||
    lowerMsg.includes("hores") ||
    lowerMsg.includes("peynir helva")
  ) {
    return "PEKEFE Geleneksel İspir Peynir Helvası (Horis), klasik tatlı helvalardan farklı olarak TATLI DEĞİL, hafif tuzlu ve yoğun süt-peynir aromalı geleneksel bir İspir kahvaltılığıdır. Geleneksel tarifinde civil peyniri, süt kaymağı, un ve tuz bulunur (süt ve gluten alerjeni içerir). Tüketmeden önce hafifçe ısıttığınızda civil peynirinin lif lif uzayan dokusu ortaya çıkar; sıcak ekmek veya kete ile kahvaltıda harika olur.";
  }

  // 0.1. HMF ve Gün Pekmezi Soruları
  if (lowerMsg.includes("hmf") || lowerMsg.includes("boğaz") || lowerMsg.includes("yanık")) {
    return "HMF yüksekliğinin kesin ölçümü laboratuvar analizleriyle yapılsa da duyusal olarak yüksek ısıya maruz kalmış pekmezlerde yanık şeker kokusu, aşırı koyu renk ve yutkunurken boğazda belirgin bir yanma hissi oluşur. İspir Dut Gün Pekmezi ise boğazı yakmayan yumuşak bir içime sahiptir. HMF değerinin depolamada yükselmemesi için pekmezinizi güneş görmeyen, serin (15–20 °C) bir kilerde veya mutfak dolabında cam kavanozunda ağzı kapalı saklamanız önerilir.";
  }

  // 0.2. İspir Kuru Kaymak Soruları
  if (lowerMsg.includes("kuru kaymak") || lowerMsg.includes("kaymak")) {
    if (lowerMsg.includes("tereyağ")) {
      return "Tereyağı kremanın yayıklanmasıyla elde edilen saf süt yağıdır. İspir Kuru Kaymak ise sütün kaymak tabakasının yayıklanmadan kurutulmasıyla üretilir; bu nedenle süt proteinlerini ve taze kaymak lezzetini bünyesinde barındırır.";
    }
    if (lowerMsg.includes("kargo") || lowerMsg.includes("bozul")) {
      return "İspir Kuru Kaymak, üretim aşamasında suyunun büyük bölümü doğal olarak çektirildiği için taze kaymağa kıyasla çok daha dayanıklıdır. PEKEFE'nin ısı yalıtımlı ve korumalı kargo süreciyle Türkiye'nin her noktasına tazeliğini koruyarak ulaşır.";
    }
    return "Geleneksel İspir Kuru Kaymak tamamen tuzsuz ve sade yayla sütü lezzetindedir; bu özelliği sayesinde hem dut gün pekmezi hem de bal ile kusursuz uyum sağlar. Tereyağından farklı olarak kaymak tabakası yayıklanmadan kurutulur ve PEKEFE'nin ısı yalıtımlı korumalı kargosuyla güvenle teslim edilir.";
  }

  // 0.3. İspir Dağ Reyhanı / Mor Reyhan Soruları
  if (lowerMsg.includes("reyhan") || lowerMsg.includes("fesleğen") || lowerMsg.includes("şerbet")) {
    if (lowerMsg.includes("pekmez") || lowerMsg.includes("renk") || lowerMsg.includes("rengini")) {
      return "Açık kehribar rengindeki İspir Dut Gün Pekmezi ölçülü kullanıldığında reyhan şerbetinin yakut kırmızısı tonunu bozmaz; aksine rafine şekerin tekdüze tatlılığı yerine derin ve meyvemsi bir aroma dengesi kazandırır.";
    }
    return "Mor reyhan ile yeşil fesleğen aynı botanik aileden (Ocimum basilicum) gelse de İspir Dağ Reyhanı yüksek rakım adaptasyonu sayesinde çok daha yüksek mor yaprak pigmentine, daha keskin karanfil-nane alt tonlu aromaya ve şerbet yapımına uygun yoğun özlü yapıya sahiptir.";
  }

  // 0.4. Dut Kurusu Soruları
  if (lowerMsg.includes("dut kurusu") || lowerMsg.includes("kuru dut")) {
    if (lowerMsg.includes("yıka")) {
      return "PEKEFE İspir dut kuruları temiz kurutma alanlarında el değmeden hijyenik koşullarda kurutulup paketlenir; doğrudan paketten tüketilebilir. Yıkamak isterseniz çıtırlığını kaybetmemesi için yalnızca yiyeceğiniz kadarını soğuk sudan geçirip hemen tüketmeniz önerilir.";
    }
    return "Kükürtsüz ve katkısız kurutulan İspir dut kurularının yüzeyinde zamanla görülen hafif beyaz pudramsı görünüm küf değil, meyvenin kendi doğal şekerinin yüzeye çıkmasıdır (kristalleşme) ve ürünün doğallığının göstergesidir. Doğrudan paketten güvenle tüketilebilir.";
  }

  // 0.5. Dut Pestili & Cevizli Köme Soruları
  if (lowerMsg.includes("pestil") || lowerMsg.includes("köme") || lowerMsg.includes("kome")) {
    if (lowerMsg.includes("sertleş") || lowerMsg.includes("yumuşat")) {
      return "Hava alarak kuruyup sertleşen dut pestilini hafif nemli (ıslak olmayan) temiz bir mutfak bezine sarıp kapalı bir kapta 1–2 saat bekletebilirsiniz. Alternatif olarak kaynayan suyun buharına 10–15 saniye tutmak pestilin yeniden esnek bir dokuya kavuşmasını sağlar.";
    }
    if (lowerMsg.includes("yapış") || lowerMsg.includes("ayrıl")) {
      return "Doğal pestil koruyucu kimyasal içermediği için oda sıcaklığında katmanlar birbirine hafifçe tutunabilir. Paketi buzdolabında 10–15 dakika beklettikten sonra yaprakları birbirinden kolayca ve yırtılmadan ayırabilirsiniz.";
    }
    if (lowerMsg.includes("ip")) {
      return "Cevizli dut kömesi dilimlenmeden önce uç kısmındaki pamuk ipten tutularak hafifçe çekildiğinde ip tek parça halinde kolayca çıkar. İpi çıkardıktan sonra keskin bir bıçakla verev (çapraz) dilimleyerek servis edebilirsiniz.";
    }
    if (lowerMsg.includes("beyaz") || lowerMsg.includes("küf") || lowerMsg.includes("pudra")) {
      return "Hayır, her beyaz tabaka küf değildir. Zamanla veya sıcaklık değişimlerinde dutun yapısındaki doğal meyve şekeri yüzeye çıkabilir ve ince, pudramsı bir tabaka (doğal şekerlenme) oluşturabilir. Şekerlenme kokusuzdur ve ürünün katkısız/doğal olduğunun göstergesidir; küf ise tüylü bir görünüme ve keskin ekşi/küflü bir kokuya sahiptir.";
    }
    if (lowerMsg.includes("dayan") || lowerMsg.includes("raf ömrü") || lowerMsg.includes("süre") || lowerMsg.includes("sakla")) {
      return "Serin, kuru ve güneş görmeyen bir ortamda hava almayan kapta saklanan dut pestili ortalama 4 ila 6 ay, buzdolabında ise 8 ila 12 ay boyunca tazeliğini korur. Ceviz ve fındık içeren çeşitlerin kuruyemiş tazeliği açısından ilk 4 ay içinde tüketilmesi en iyi lezzet deneyimini sunar.";
    }
    if (lowerMsg.includes("şeker") || lowerMsg.includes("glikoz")) {
      return "Hayır. PEKEFE İspir dut pestili çeşitlerinin tamamı tatlılığını yalnızca İspir beyaz dutunun kendi doğal şırasından (sarma ve muska çeşitlerinde ek olarak doğal çiçek balından) alır; rafine şeker veya mısır şurubu içermez.";
    }
  }

  // 0.6. Nereden gönderiliyor Sorusu
  if (lowerMsg.includes("nereden gönder") || lowerMsg.includes("hangi şehirden") || lowerMsg.includes("nereden çık")) {
    return "Tüm siparişleriniz herhangi bir aracı depo kullanılmadan, doğrudan Erzurum'un İspir ilçesindeki kendi üretim ve paketleme tesisimizden kargoya teslim edilir.";
  }

  // 1. Pekmez & Şeker Katkısı Soruları
  if (
    lowerMsg.includes("şeker") ||
    lowerMsg.includes("katkı") ||
    lowerMsg.includes("glikoz") ||
    lowerMsg.includes("doğal mı") ||
    lowerMsg.includes("saf mı")
  ) {
    return "Hayır, ürünlerimizin hiçbirinde ilave şeker veya glikoz kullanılmaz. İspir dut gün pekmezi, pestil, köme ve kuru meyve çeşitlerimizin tamamı tatlılığını yalnızca İspir güneşinde olgunlaşan meyvelerin kendi doğal şekerinden alır.";
  }

  // 2. Saklama Koşulları Soruları
  if (
    lowerMsg.includes("sakla") ||
    lowerMsg.includes("bozulur mu") ||
    lowerMsg.includes("dolap") ||
    lowerMsg.includes("buzdolabı")
  ) {
    return "HMF değerinin depolama sürecinde yükselmemesi için gün pekmezinizi güneş ışığı görmeyen, serin (15–20 °C) bir kilerde veya mutfak dolabında, cam kavanozunda ağzı kapalı olarak saklamanız önerilir. Dut pestili ise hava almayan kapta serin ve kuru ortamda 4–6 ay, buzdolabında 8–12 ay tazeliğini korur.";
  }

  // 3. Kargo & Teslimat Soruları
  if (
    lowerMsg.includes("kargo") ||
    lowerMsg.includes("nerede") ||
    lowerMsg.includes("takip") ||
    lowerMsg.includes("ne zaman gelir") ||
    lowerMsg.includes("teslimat") ||
    lowerMsg.includes("zarar") ||
    lowerMsg.includes("kırıl")
  ) {
    if (userEmail) {
      try {
        const account = await prisma.currentAccount.findFirst({ where: { email: userEmail } });
        if (account) {
          const lastOrder = await prisma.order.findFirst({
            where: { currentAccountId: account.id, isDeleted: false },
            orderBy: { date: "desc" }
          });
          if (lastOrder) {
            const orderNo = `ORD-${new Date(lastOrder.date).getFullYear()}-${lastOrder.id.slice(-6).toUpperCase()}`;
            return `Son siparişiniz (${orderNo}) hazırlanmakta/kargodadır. Tüm siparişler doğrudan Erzurum İspir'deki tesisimizden, hafta içi 15:00'e kadar aynı gün darbe korumalı ambalajlarla kargoya teslim edilmektedir.`;
          }
        }
      } catch {}
    }
    return "Tüm siparişleriniz aracı depo olmadan doğrudan Erzurum'un İspir ilçesindeki kendi tesisimizden gönderilir. Hafta içi saat 15:00'e kadar verilen tüm siparişler, cam kavanozlar ve hassas kuru gıdalar için tasarlanan yüksek mukavemetli darbe korumalı ambalajlarla aynı gün kargoya verilir. 5.000 TL üzeri kargo ücretsizdir.";
  }

  // 4. Bayilik / Toptan Alım Soruları
  if (
    lowerMsg.includes("toptan") ||
    lowerMsg.includes("bayi") ||
    lowerMsg.includes("iskonto") ||
    lowerMsg.includes("bayilik")
  ) {
    return "PEKEFE yöresel gıda ürünlerimiz için şarküteri, yöresel market ve kurumsal hediyelik toptan alımlarda özel B2B bayi iskontoları sunmaktayız. B2B portalımız üzerinden başvuru yapabilir veya müşteri hizmetlerimizle iletişime geçebilirsiniz.";
  }

  // Default fallback answer
  return `${PEKEFE_CORPORATE_KB.brandIdentity} İspir ham dut pekmezi, ham bal, cevizli köme ve pestil çeşitlerimiz hakkında detaylı bilgi almak veya sipariş vermek için ürünlerimizi inceleyebilirsiniz.`;
}
