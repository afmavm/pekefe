"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { getSettings, fetchLiveSettings, DEFAULT_SETTINGS } from "@/utils/settingsStorage";

const faqData = [
  {
    category: "siparis",
    categoryTitle: "Sipariş & Teslimat",
    categoryIcon: "local_shipping",
    questions: [
      { 
        id: "siparis-0", 
        q: "PEKEFE ürünleri nereden gönderiliyor?", 
        a: "Tüm siparişleriniz herhangi bir aracı depo kullanılmadan, doğrudan Erzurum’un İspir ilçesindeki kendi üretim ve paketleme tesisimizden kargoya teslim edilir." 
      },
      { 
        id: "siparis-0b", 
        q: "Siparişlerim kargoda zarar görmeden nasıl paketlenip ulaşıyor?", 
        a: "Hafta içi saat 15:00’e kadar verilen tüm siparişler, cam pekmez ve bal kavanozları için hava kanallı zırhlı koruyucu ambalajlar (Airbed) ve darbe emici mukavvalarla; köme, pestil ve hassas kuru gıdalar ise nem geçirmeyen koruyucu ambalajlarda çift dalga kraft kolilerle aynı gün yola çıkarılır. Kargo esnasında oluşabilecek olası hasarlarda ürününüz koşulsuz olarak ücretsiz yenilenir." 
      },
      { 
        id: "siparis-1", 
        q: "Siparişim ne kadar sürede kargoya verilir?", 
        a: "Hafta içi saat 15:00'e kadar verilen siparişler aynı iş günü içinde özenle paketlenerek kargoya teslim edilir. Saat 15:00 sonrasında, hafta sonu ve resmi tatillerde verilen siparişler ise takip eden ilk iş gününde kargoya verilir." 
      },
      { 
        id: "siparis-2", 
        q: "Siparişim kaç günde elime ulaşır?", 
        a: "Türkiye genelinde anlaşmalı kargo firmalarımız ile teslimat süresi ortalama 1-3 iş günüdür. Doğu Anadolu ve kırsal bölgelere yapılan gönderimlerde süre kargo aktarma merkezlerinin dağıtım planına bağlı olarak 3-5 iş gününü bulabilmektedir." 
      },
      { 
        id: "siparis-3", 
        q: "Kargo ücreti ne kadar ve nasıl tahsil edilir?", 
        a: "Kargo ücreti seçtiğiniz kargo firması ve sepet tutarınıza göre ödeme ekranında şeffaf biçimde görüntülenir. Ücretsiz kargo limitinin üzerindeki siparişlerde kargo tamamen ücretsizdir. Alıcı Ödemeli seçilen gönderimlerde ise kargo bedeli sipariş tutarına eklenmez; teslimat anında kargo görevlisine doğrudan ödenir." 
      },
      { 
        id: "siparis-4", 
        q: "Hangi kargo firmaları ile çalışıyorsunuz?", 
        a: "Gönderimlerimizi öncelikli olarak Yurtiçi Kargo ve Sürat Kargo ile gerçekleştirmekteyiz. Siparişiniz kargoya verildiğinde takip numarası ve kargo firması bilgisi SMS ve e-posta yoluyla tarafınıza iletilir." 
      },
      { 
        id: "siparis-5", 
        q: "Siparişimi nasıl takip edebilirim?", 
        a: "Siparişiniz kargo firmasına teslim edildiğinde SMS ve e-posta ile kargo takip kodunuz paylaşılır. Ayrıca sitemize giriş yaparak 'Hesabım > Siparişlerim' sekmesinden kargonuzun güncel durumunu anlık olarak izleyebilirsiniz." 
      },
      { 
        id: "siparis-6", 
        q: "Kapıda ürün bedeli ödeme seçeneği var mı?", 
        a: "Ürün bedelleri için kapıda ödeme seçeneğimiz bulunmamaktadır. Alışverişinizi sipariş aşamasında 256-bit SSL korumalı altyapımız üzerinden kredi kartı, banka kartı veya indirimli Havale/EFT yöntemleriyle güvenle tamamlayabilirsiniz. Kargo bedeli ise seçili kargo firması ve ücretsiz kargo limitine göre sepet özetinde şeffaf biçimde görüntülenir; yalnızca Alıcı Ödemeli seçilen gönderimlerde teslimat anında kuryeye ödenir." 
      },
      { 
        id: "siparis-7", 
        q: "Teslimat adresimi sonradan değiştirebilir miyim?", 
        a: "Siparişiniz kargoya verilmeden önce müşteri hizmetlerimizle iletişime geçmeniz halinde teslimat adresinizi güncelleyebiliriz. Ürün kargoya çıktıktan sonra adres değişikliği için kargo firmasının müşteri hizmetleriyle görüşerek şubeden teslim veya yönlendirme talep edebilirsiniz." 
      }
    ]
  },
  {
    category: "urunler",
    categoryTitle: "Ürünler & Kalite",
    categoryIcon: "verified",
    questions: [
      { 
        id: "urun-1", 
        q: "Ürünleriniz doğal ve katkısız mı?", 
        a: "PEKEFE ürünlerinin tamamı katkısız ve doğaldır. Hiçbir sentetik katkı maddesi, koruyucu, renklendirici, kıvam arttırıcı veya glikoz şurubu içermez. T.C. Tarım ve Orman Bakanlığı kayıtlı tesisimizde, Türk Gıda Kodeksi ve gıda güvenliği standartlarına uygun olarak üretilmektedir." 
      },
      { 
        id: "urun-2", 
        q: "İspir Dut Gün Pekmezi nedir, geleneksel kaynatılmış pekmezden farkı nedir?", 
        a: "Pekmez şırasının yüksek sıcaklıklarda uzun süre kaynatılmaması ve güneşin doğal sıcaklığından yararlanılarak yoğunlaştırılması, PEKEFE'nin geleneksel üretim anlayışının temelini oluşturur. Bu sayede İspir beyaz dutunun kendine has aroması, açık kehribar rengi ve doğal besin değerleri korunarak sofranıza ulaşır." 
      },
      { 
        id: "urun-3", 
        q: "Pekmez üretiminde ısıl işlem ve HMF konusunda yaklaşımınız nedir?", 
        a: "HMF (Hidroksimetilfurfural), gıdalarda uygulanan ısıl işlem süresine, sıcaklığa ve depolama koşullarına bağlı olarak değişen ve laboratuvar analizleriyle ölçülen bir kalite parametresidir. Pekmez şırasının yüksek sıcaklıklarda uzun süre kaynatılmaması ve güneşin doğal sıcaklığından yararlanılarak yoğunlaştırılması, PEKEFE'nin geleneksel üretim anlayışının temelini oluşturur." 
      },
      { 
        id: "urun-4", 
        q: "Hangi ürününüz Coğrafi İşaret tesciline sahiptir?", 
        a: "PEKEFE koleksiyonunda yer alan İspir Şeker Fasulyesi, TÜRKPATENT tarafından Coğrafi İşaret ile tescillenmiş yöresel bir üründür. Bunun yanı sıra İspir Dut Gün Pekmezi, Cevizli Dut Kömesi, Dut Pestili, Kuru Kaymak ve İspir Peynir Helvası (Horis) gibi tüm lezzetlerimiz de İspir ve Çoruh Vadisi'nin geleneksel üretim yöntemlerine sadık kalınarak hazırlanır." 
      },
      { 
        id: "urun-5", 
        q: "İspir Kaçkar Ham Balı neden bu kadar değerlidir?", 
        a: "2200 metre ve üzeri rakımlı Kaçkar ve İspir yaylalarının el değmemiş dağ florasından (kekik, karaçalı, korunga ve yabani dağ çiçekleri) toplanan ham bal, hasat sonrasında yüksek ısıl işlem veya mikronize filtreleme uygulanmadan doğal yapısıyla kavanozlanır." 
      },
      { 
        id: "urun-6", 
        q: "Ürünlerin saklama koşulları ve raf ömrü nedir?", 
        a: "İspir Dut Gün Pekmezi ve ham bal; doğrudan güneş ışığı almayan, serin ve nemsiz bir kilerde veya mutfak dolabında (15–20 °C) cam kavanozunda ağzı kapalı olarak muhafaza edilmelidir. Dut pestili ve cevizli köme ise hava almayan kapta serin ve kuru ortamda ortalama 4–6 ay, buzdolabında 8–12 ay tazeliğini korur (ceviz ve fındıklı çeşitlerin kuruyemiş tazeliği için ilk 4 ay içinde tüketilmesi önerilir)." 
      },
      { 
        id: "urun-7", 
        q: "Ham balın kristalleşmesi (donması) bozulduğu anlamına mı gelir?", 
        a: "Kesinlikle hayır. Kristalleşme, ısıl işlem görmemiş ve enzim zenginliği korunmuş %100 doğal ham çiçek ballarının en somut kalite ve saflık göstergesidir. Balınızı pürüzsüz kıvama getirmek isterseniz kavanozu 40°C'yi geçmeyen ılık su dolu bir kapta (benmari usulü) bekleterek çözdürebilirsiniz. Enzimleri yok ettiği için mikrodalga kullanımı önerilmez." 
      },
      { 
        id: "urun-8", 
        q: "PEKEFE ürünlerinde ilave şeker veya glikoz kullanılıyor mu?", 
        a: "Hayır. İspir dut gün pekmezi, pestil, köme ve kuru meyve çeşitlerimizin tamamı tatlılığını yalnızca İspir güneşinde olgunlaşan meyvelerin kendi doğal şekerinden alır. Ürünlerimize sofra şekeri, mısır şurubu, glikoz şurubu, tatlandırıcı veya renklendirici hiçbir yapay madde eklenmez." 
      }
    ]
  },
  {
    category: "hmf-pekmez",
    categoryTitle: "HMF & Gün Pekmezi",
    categoryIcon: "wb_sunny",
    questions: [
      {
        id: "hmf-1",
        q: "HMF yüksekliği pekmezde nasıl anlaşılır?",
        a: "Kesin ölçüm laboratuvar analizleriyle yapılsa da duyusal olarak yüksek ısıya maruz kalmış pekmezlerde yanık şeker kokusu, aşırı koyu renk ve yutkunurken boğazda belirgin bir yanma hissi oluşur. Gün pekmezi ise boğazı yakmayan yumuşak bir içime sahiptir."
      },
      {
        id: "hmf-2",
        q: "Gün pekmezi evde nasıl saklanmalıdır?",
        a: "HMF değerinin depolama sürecinde yükselmemesi için pekmezinizi güneş ışığı görmeyen, serin (15–20 °C) bir kilerde veya mutfak dolabında, cam kavanozunda ağzı kapalı olarak saklamanız önerilir."
      }
    ]
  },
  {
    category: "pestil-kome",
    categoryTitle: "Dut Pestili & Cevizli Köme",
    categoryIcon: "bakery_dining",
    questions: [
      {
        id: "pestil-1",
        q: "Sertleşmiş dut pestili nasıl yumuşatılır?",
        a: "Hava alarak kuruyup sertleşen dut pestilini hafif nemli (ıslak olmayan) temiz bir mutfak bezine sarıp kapalı bir kapta 1–2 saat bekletebilirsiniz. Alternatif olarak kaynayan suyun buharına 10–15 saniye tutmak pestilin yeniden esnek bir dokuya kavuşmasını sağlar."
      },
      {
        id: "pestil-2",
        q: "Pestilin üzerindeki beyaz tabaka bozulma veya küf belirtisi midir?",
        a: "Hayır, her beyaz tabaka küf değildir. Zamanla veya sıcaklık değişimlerine bağlı olarak dutun yapısındaki doğal meyve şekeri yüzeye çıkabilir ve ince, pudramsı bir tabaka (doğal şekerlenme) oluşturabilir. Şekerlenme kokusuzdur ve ürünün tamamen doğal olduğunun göstergesidir; güvenle tüketilebilir. Küf ise tüylü bir görünüme ve keskin ekşi/küflü bir kokuya sahiptir."
      },
      {
        id: "pestil-3",
        q: "Dut pestili bozulmadan ne kadar süre dayanır?",
        a: "Serin, kuru ve güneş görmeyen bir ortamda hava almayan kapta saklanan dut pestili ortalama 4 ila 6 ay, buzdolabında ise 8 ila 12 ay boyunca tazeliğini korur. Ceviz ve fındık içeren çeşitlerin kuruyemiş tazeliği açısından ilk 4 ay içinde tüketilmesi en iyi lezzet deneyimini sunar."
      },
      {
        id: "pestil-4",
        q: "İspir dut pestilinde ilave şeker veya glikoz var mı?",
        a: "Hayır. PEKEFE İspir dut pestili çeşitlerinin tamamı tatlılığını yalnızca İspir beyaz dutunun kendi doğal şırasından (sarma ve muska çeşitlerinde ek olarak doğal çiçek balından) alır; rafine şeker veya mısır şurubu içermez."
      },
      {
        id: "pestil-5",
        q: "Yaprak pestil dilimleri birbirine yapışırsa nasıl ayrılır?",
        a: "Doğal pestil koruyucu kimyasal içermediği için oda sıcaklığında katmanlar birbirine hafifçe tutunabilir. Paketi buzdolabında 10–15 dakika beklettikten sonra yaprakları birbirinden kolayca ve yırtılmadan ayırabilirsiniz."
      },
      {
        id: "kome-1",
        q: "Cevizli dut kömesinin üzerindeki beyaz pudramsı görünüm küf müdür?",
        a: "Hayır. Katkısız olarak dağ güneşinde kurutulan kömenin yüzeyinde zamanla görülen hafif beyazlık küf değil, dut şırasındaki doğal meyve şekerinin kristalleşmesidir ve ürünün katkısız olduğunun en net göstergesidir."
      },
      {
        id: "kome-2",
        q: "Kömenin ortasındaki pamuk ip nasıl kolayca çıkarılır?",
        a: "Köme dilimlenmeden önce uç kısmındaki pamuk ipten tutularak hafifçe çekildiğinde ip tek parça halinde kolayca çıkar. İpi çıkardıktan sonra keskin bir bıçakla verev (çapraz) dilimleyerek servis edebilirsiniz."
      }
    ]
  },
  {
    category: "yoresel-ozel",
    categoryTitle: "Kuru Kaymak, Dut Kurusu & Dağ Reyhanı",
    categoryIcon: "eco",
    questions: [
      {
        id: "kaymak-1",
        q: "İspir Kuru Kaymak tuzlu mudur?",
        a: "Hayır. Geleneksel İspir Kuru Kaymak tamamen tuzsuz ve sade yayla sütü lezzetindedir; bu özelliği sayesinde hem dut gün pekmezi hem de bal ile kusursuz uyum sağlar."
      },
      {
        id: "kaymak-2",
        q: "İspir Kuru Kaymak kargoda bozulur mu?",
        a: "Üretim aşamasında suyunun büyük bölümü doğal olarak çektirildiği için taze kaymağa kıyasla çok daha dayanıklıdır. PEKEFE’nin ısı yalıtımlı ve korumalı kargo süreciyle Türkiye’nin her noktasına tazeliğini koruyarak ulaşır."
      },
      {
        id: "kaymak-3",
        q: "İspir Kuru Kaymak’ın tereyağından farkı nedir?",
        a: "Tereyağı kremanın yayıklanmasıyla elde edilen saf süt yağıdır. İspir Kuru Kaymak ise sütün kaymak tabakasının yayıklanmadan kurutulmasıyla üretilir; bu nedenle süt proteinlerini ve taze kaymak lezzetini bünyesinde barındırır."
      },
      {
        id: "dutkurusu-1",
        q: "Dut kurusunun üzerindeki beyaz pudramsı görünüm bozulma belirtisi midir?",
        a: "Hayır. Kükürtsüz ve katkısız kurutulan dutların yüzeyinde zamanla görülen hafif beyazlık küf değil, meyvenin kendi doğal şekerinin yüzeye çıkmasıdır (kristalleşme) ve ürünün doğallığının göstergesidir."
      },
      {
        id: "dutkurusu-2",
        q: "Dut kurusu tüketilmeden önce yıkanmalı mıdır?",
        a: "PEKEFE İspir dut kuruları temiz kurutma alanlarında el değmeden hijyenik koşullarda kurutulup paketlenir; doğrudan paketten tüketilebilir. Yıkamak isterseniz çıtırlığını kaybetmemesi için yalnızca yiyeceğiniz kadarını soğuk sudan geçirip hemen tüketmeniz önerilir."
      },
      {
        id: "reyhan-1",
        q: "Mor reyhan ile yeşil fesleğen aynı bitki midir?",
        a: "Her ikisi de aynı botanik aileden (Ocimum basilicum) gelse de İspir Dağ Reyhanı yüksek rakım adaptasyonu sayesinde çok daha yüksek mor yaprak pigmentine, daha keskin karanfil-nane alt tonlu aromaya ve şerbet yapımına uygun yoğun özlü yapıya sahiptir."
      },
      {
        id: "reyhan-2",
        q: "Dut gün pekmezi reyhan şerbetinin rengini bozar mı?",
        a: "Açık kehribar rengindeki İspir Dut Gün Pekmezi ölçülü kullanıldığında şerbetin yakut kırmızısı tonunu bozmaz; aksine rafine şekerin tekdüze tatlılığı yerine derin ve meyvemsi bir aroma dengesi kazandırır."
      }
    ]
  },
  {
    category: "odeme",
    categoryTitle: "Ödeme & Güvenlik",
    categoryIcon: "payment",
    questions: [
      { 
        id: "odeme-1", 
        q: "Hangi ödeme yöntemlerini kullanabilirim?", 
        a: "Sitemizde tüm Visa, Mastercard ve Troy özellikli kredi kartları ve banka kartları ile 3D Secure güvencesinde ödeme yapabilirsiniz. Ayrıca ek indirim avantajı sağlayan Banka Havalesi / EFT seçeneğiyle de siparişinizi oluşturabilirsiniz." 
      },
      { 
        id: "odeme-2", 
        q: "Havale / EFT ile ödemelerde ek indirim var mı?", 
        a: "Evet! Havale veya EFT yöntemiyle ödeme yapan müşterilerimize özel sepet indirimi uygulanmaktadır. Güncel indirim oranı ödeme ekranında ve kampanyalar sayfamızda belirtilmektedir. Ödemeniz onaylandıktan sonra siparişiniz hızla kargoya hazırlanır." 
      },
      { 
        id: "odeme-3", 
        q: "Kredi kartı bilgilerim güvende mi?", 
        a: "Ödeme altyapımız uluslararası PCI-DSS Level 1 güvenlik sertifikasına sahip PayTR sistemi üzerinden sağlanmaktadır. Kredi kartı bilgileriniz sunucularımızda asla saklanmaz; tüm veri akışı 256-bit SSL şifreleme ve bankaların 3D Secure güvenlik onay mekanizmasıyla gerçekleşir." 
      },
      { 
        id: "odeme-4", 
        q: "İndirim kuponunu nasıl kullanabilirim?", 
        a: "Sepet sayfasında yer alan 'İndirim Kodunuzu Giriniz' alanına sahip olduğunuz kupon kodunu yazıp 'Uygula' butonuna tıklayarak indiriminizi anında sepet toplamına yansıtabilirsiniz." 
      },
      { 
        id: "odeme-5", 
        q: "Kredi kartına taksit imkanı var mı?", 
        a: "Bankacılık Düzenleme ve Denetleme Kurumu (BDDK) Banka Kartları ve Kredi Kartları Hakkında Yönetmelik'in 26. maddesinin 7. fıkrası uyarınca; Türkiye'de gıda ve doğal besin ürünleri alışverişlerinde bireysel kredi kartlarına taksit yapılması yasal olarak yasaktır. Bu yasal zorunluluk gereği sitemizdeki tüm siparişlerde bireysel kredi kartları ile yalnızca tek çekim (peşin) ödeme yapılabilmektedir. Kurumsal (Ticari) şirket kartlarında ise bankanızın sunduğu ticari taksit imkanları geçerli olabilmektedir." 
      }
    ]
  },
  {
    category: "etbis",
    categoryTitle: "ETBİS & Resmi Kayıt",
    categoryIcon: "verified_user",
    questions: [
      {
        id: "etbis-1",
        q: "PEKEFE (www.pekefe.com) ETBİS'e kayıtlı mıdır?",
        a: "Evet. www.pekefe.com alan adı, 6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun kapsamında T.C. Ticaret Bakanlığı Elektronik Ticaret Bilgi Sistemi (ETBİS) nezdinde resmi olarak 'İLHAN EFE' işletmesi adına (kayıt tarihi: 26.12.2026, KEP: ilhan.efe.25@hs01.kep.tr) kayıtlıdır."
      },
      {
        id: "etbis-2",
        q: "Karekod olmadan ETBİS kayıt durumunu nasıl sorgulayabilirim?",
        a: "Karekod okutmanıza gerek kalmadan, bu sayfadaki 'ETBİS Resmi Doğrulama' panelinden veya tüm sayfaların alt kısmındaki (footer) kırmızı ETBİS rozetinden 'Sorgula' butonuna tek tıkla tıklayarak T.C. Ticaret Bakanlığı'nın resmi ETBİS platformu üzerinde sitemizin kayıt bilgilerini görüntüleyebilirsiniz."
      },
      {
        id: "etbis-3",
        q: "ETBİS kaydı tüketiciler açısından ne anlama gelir?",
        a: "ETBİS kaydı, e-ticaret hizmeti sunan işletmenin ticaret unvanı/işletme adı, kayıtlı alan adı, vergi/MERSİS bilgileri, KEP adresi ve kabul edilen ödeme yöntemlerinin T.C. Ticaret Bakanlığı'na resmen bildirilmiş ve kayıt altına alınmış olduğunu gösterir."
      }
    ]
  },
  {
    category: "iade",
    categoryTitle: "İade & Değişim",
    categoryIcon: "assignment_return",
    questions: [
      { 
        id: "iade-1", 
        q: "Gıda ürünlerinde iade koşulları nelerdir?", 
        a: "Mesafeli Sözleşmeler Yönetmeliği Madde 15/ç uyarınca çabuk bozulabilen veya tesliminden sonra ambalajı, emniyet bandı ya da koruyucu mührü açılmış gıda ürünlerinde sebepsiz (keyfi) cayma hakkı kullanılamaz. Ancak ambalajı açılmamış uygun ürünlerde 14 gün içinde iade talebi oluşturabilirsiniz; kargo sırasında hasar gören veya teslim sonrasında herhangi bir kusur tespit edilen gıda ürünleri ise 6502 sayılı Kanun kapsamında her koşulda iade alınır veya ücretsiz değiştirilir." 
      },
      { 
        id: "iade-2", 
        q: "Kargoda hasar gören veya kusurlu çıkan ürünler için ne yapmalıyım?", 
        a: "Teslimat anında dış pakette ezilme, kırılma veya akma fark ederseniz kargo görevlisine 'Hasar Tespit Tutanağı' tutturunuz. Paketi açtıktan sonra üretim/kalite kaynaklı bir kusur veya bozulma fark ederseniz, ürünün fotoğraflarını çekerek WhatsApp hattımıza veya info@pekefe.com adresimize iletmeniz yeterlidir; ürün ücretsiz olarak iade alınır veya derhal yenisi gönderilir." 
      },
      { 
        id: "iade-3", 
        q: "İade süreci ve ücret iadesi nasıl işliyor?", 
        a: "İade talebiniz onaylandıktan sonra tarafınıza iletilen kargo iade koduyla ürünü ücretsiz gönderebilirsiniz. Ürün depomuza ulaşıp kontrolleri tamamlandıktan sonra en geç 5 iş günü içerisinde ödemeniz kartınıza veya banka hesabınıza iade edilir." 
      },
      { 
        id: "iade-4", 
        q: "İade kargo ücretini kim karşılar?", 
        a: "Hasarlı, eksik veya hatalı gönderilen ürünlerde iade kargo ücreti tamamen firmamıza aittir. Keyfi cayma hakkı kapsamındaki iadelerde ise Mesafeli Satış Sözleşmesi gereğince kargo bedeli alıcı tarafından karşılanır." 
      }
    ]
  },
  {
    category: "kurumsal",
    categoryTitle: "Kurumsal & B2B",
    categoryIcon: "storefront",
    questions: [
      { 
        id: "b2b-1", 
        q: "Toptan veya kurumsal (B2B) sipariş verebilir miyim?", 
        a: "Evet! Restoranlar, yöresel ve seçkin marketler, oteller ve kurumsal firmalar için toptan koli ve palet bazında özel fiyat listelerimiz bulunmaktadır. Sitemizdeki B2B Bayi Portalı üzerinden başvuruda bulunabilir veya info@pekefe.com adresinden kurumsal fiyat teklifi talep edebilirsiniz." 
      },
      { 
        id: "b2b-2", 
        q: "Toptan siparişlerde minimum alım miktarı nedir?", 
        a: "Kurumsal B2B alımlarda minimum sipariş miktarı ürün çeşidine göre 1 koli (10-24 adet) olarak belirlenmiştir. Belirli ciro ve düzenli sipariş kotasını dolduran bayilerimize özel kademeli iskonto avantajları sunulmaktadır." 
      },
      { 
        id: "b2b-3", 
        q: "Fason üretim veya özel etiketleme (Private Label) yapıyor musunuz?", 
        a: "Belirli üretim hacmi gereksinimlerini karşılayan kurumsal iş ortaklarımız için modern tesisimizde fason dolum ve özel marka etiketleme hizmeti sunmaktayız. Detaylı bilgi için kurumsal ekibimizle iletişime geçebilirsiniz." 
      },
      { 
        id: "b2b-4", 
        q: "Yurt dışına ihracatınız bulunuyor mu?", 
        a: "Başta Avrupa ülkeleri olmak üzere uluslararası standartlarda gıda sertifikasyonu, menşei şahadetnamesi ve fitosaniter belgeleriyle kurumsal ihracat operasyonları yürütmekteyiz. İhracat talepleriniz için info@pekefe.com adresinden bilgi alabilirsiniz." 
      },
      { 
        id: "b2b-5", 
        q: "Kurumsal E-Fatura düzenleniyor mu?", 
        a: "Evet, tüm siparişleriniz için T.C. Gelir İdaresi Başkanlığı (GİB) mevzuatına uygun E-Fatura veya E-Arşiv fatura düzenlenmektedir. Kurumsal alımlarda fatura bilgilerinizi sipariş esnasında girmeniz yeterlidir." 
      }
    ]
  },
  {
    category: "hesap",
    categoryTitle: "Üyelik & Hesap",
    categoryIcon: "manage_accounts",
    questions: [
      { 
        id: "hesap-1", 
        q: "Alışveriş yapmak için üye olmak zorunda mıyım?", 
        a: "Sipariş takibinizin eksiksiz yapılabilmesi, adreslerinizin kaydedilmesi ve size özel indirim kuponlarından faydalanabilmeniz için ücretsiz üyelik oluşturmanız gerekmektedir. Üyelik işlemi yalnızca 1 dakikanızı alır." 
      },
      { 
        id: "hesap-2", 
        q: "Şifremi unuttum, hesabıma nasıl erişebilirim?", 
        a: "Giriş yap sayfasında bulunan 'Şifremi Unuttum' bağlantısına tıklayarak kayıtlı e-posta adresinizi giriniz. Birkaç dakika içerisinde şifre sıfırlama bağlantısı e-posta kutunuza ulaştırılacaktır." 
      },
      { 
        id: "hesap-3", 
        q: "Kişisel verilerim ve gizliliğim nasıl korunuyor?", 
        a: "Kişisel verileriniz 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında yüksek güvenlikli sunucularda saklanmaktadır. Verileriniz hiçbir şekilde üçüncü şahıslarla ticari amaçla paylaşılmaz." 
      }
    ]
  }
];

export default function SSS() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAccordionId, setActiveAccordionId] = useState("siparis-0");
  const [activeCategory, setActiveCategory] = useState("siparis");

  const faqJsonLd = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqData.flatMap((cat) =>
      cat.questions.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      }))
    ),
  }), []);

  useEffect(() => {
    setSettings(getSettings());
    fetchLiveSettings().then((live) => { if (live) setSettings(live); });
    const handler = () => setSettings(getSettings());
    window.addEventListener("pekefe_settings_changed", handler);
    return () => window.removeEventListener("pekefe_settings_changed", handler);
  }, []);

  const toggleAccordion = (id) => setActiveAccordionId(activeAccordionId === id ? null : id);

  const handleCategoryClick = (catId) => {
    setActiveCategory(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 130, behavior: "smooth" });
  };

  const filteredFaq = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return faqData;
    return faqData.map(cat => ({
      ...cat,
      questions: cat.questions.filter(item =>
        item.q.toLocaleLowerCase("tr-TR").includes(q) ||
        item.a.toLocaleLowerCase("tr-TR").includes(q)
      )
    })).filter(cat => cat.questions.length > 0);
  }, [searchQuery]);

  const totalQ = faqData.reduce((a, c) => a + c.questions.length, 0);
  const waNum = (settings.socialWhatsapp || settings.contactPhone || "905342709140").replace(/[^0-9]/g, "");
  const email = settings.contactEmail || settings.email || "info@pekefe.com";
  const phone = settings.contactPhone || settings.phone || "+90 534 270 91 40";

  return (
    <div className="bg-white dark:bg-slate-950 min-h-screen">
      <JsonLd data={faqJsonLd} />

      {/* HERO */}
      <section className="relative py-20 overflow-hidden bg-gradient-to-b from-amber-50 to-white dark:from-[#1a0807] dark:to-slate-950">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-amber-400/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-rose-400/10 rounded-full blur-[100px]" />
        </div>
        <div className="relative z-10 px-4 md:px-8 max-w-5xl mx-auto text-center">
          <span className="inline-block text-[#b45309] font-black text-xs uppercase tracking-widest mb-4 bg-amber-50 dark:bg-amber-900/30 px-4 py-1.5 rounded-full border border-amber-200 dark:border-amber-800">
            Sıkça Sorulan Sorular
          </span>
          <h1 className="text-4xl sm:text-5xl font-black text-[#360e17] dark:text-amber-50 mb-5 leading-tight">
            Size Nasıl Yardımcı Olabiliriz?
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Sipariş ve teslimat süreçleri, ürün kalitemiz, ödeme güvenliği ve kurumsal talepleriniz hakkında merak ettiğiniz tüm soruların yanıtları burada.
          </p>
          <div className="mt-10 max-w-2xl mx-auto relative group">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#b45309] transition-colors pointer-events-none">search</span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-12 pr-12 py-4 rounded-2xl focus:ring-2 focus:ring-[#b45309] focus:border-transparent outline-none shadow-lg text-sm font-medium placeholder-slate-400 transition-all"
              placeholder="HMF, pestil, köme, kuru kaymak, reyhan, kargo, iade... bir konu arayın"
              type="search"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            )}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {[
              { value: faqData.length, label: "Konu Başlığı", icon: "category" },
              { value: totalQ, label: "Soru ve Yanıt", icon: "quiz" },
              { value: "24/7", label: "Destek Hattı", icon: "headset_mic" },
              { value: "1-2", label: "İş Günü Yanıt", icon: "schedule_send" }
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-3 bg-white dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 rounded-2xl px-5 py-3 shadow-sm">
                <span className="material-symbols-outlined text-[#b45309] text-2xl">{s.icon}</span>
                <div className="text-left">
                  <div className="text-xl font-black text-[#360e17] dark:text-amber-100">{s.value}</div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* İÇERİK */}
      <section className="py-16">
        <div className="px-4 md:px-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-3 hidden lg:block">
            <div className="sticky top-28 bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 pb-3 border-b border-slate-100 dark:border-slate-700 mb-3">Konu Başlıkları</p>
              <div className="space-y-1">
                {faqData.map((cat) => (
                  <button key={cat.category} onClick={() => handleCategoryClick(cat.category)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-xs cursor-pointer transition-all text-left ${
                      activeCategory === cat.category
                        ? "bg-[#b45309] text-white shadow-md"
                        : "text-slate-600 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700"
                    }`}>
                    <span className="material-symbols-outlined text-lg flex-shrink-0">{cat.categoryIcon}</span>
                    <span className="leading-tight flex-1">{cat.categoryTitle}</span>
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${activeCategory === cat.category ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500"}`}>
                      {cat.questions.length}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 pb-1">Hızlı İletişim</p>
                <a
                  href={`https://wa.me/${waNum}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(
                        new CustomEvent("pekefe:open-whatsapp", { detail: { whatsappUrl: `https://wa.me/${waNum}` } })
                      );
                    }
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer">
                  <span className="material-symbols-outlined text-emerald-600 text-lg">chat</span>
                  <div>
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">WhatsApp</div>
                    <div className="text-[10px] text-emerald-600">Hızlı yanıt</div>
                  </div>
                </a>
                <a href={`mailto:${email}`}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 hover:bg-blue-100 transition-colors cursor-pointer">
                  <span className="material-symbols-outlined text-blue-600 text-lg">mail</span>
                  <div>
                    <div className="text-[11px] font-bold text-blue-800 dark:text-blue-300">E-Posta</div>
                    <div className="text-[10px] text-blue-600 truncate max-w-[130px]">{email}</div>
                  </div>
                </a>
                <a
                  href="https://etbis.ticaret.gov.tr/tr/SiteSorgulamaSonuc?siteId=7109353a-7874-415e-9cd8-dae91057fffb"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100/80 transition-colors cursor-pointer"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-[#B81414] shrink-0">
                    <path d="M12 2.8 19 5.8v5.7c0 4.8-3 8.4-7 9.7-4-1.3-7-4.9-7-9.7V5.8l7-3Z" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="m9.3 12.1 1.9 1.9 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#720B0B] dark:text-rose-200">ETBİS Kayıt</div>
                    <div className="text-[10px] text-[#B81414] dark:text-rose-300">Resmi Sorgula ↗</div>
                  </div>
                </a>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-9 space-y-14">
            {filteredFaq.length === 0 ? (
              <div className="text-center py-24 bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-700">
                <span className="material-symbols-outlined text-slate-300 text-6xl mb-4 block">search_off</span>
                <p className="text-lg font-bold text-slate-500 mb-2">Aradığınız konuya uygun soru bulunamadı.</p>
                <p className="text-sm text-slate-400 mb-6">Farklı bir kelime deneyebilir veya bize doğrudan yazabilirsiniz.</p>
                <button onClick={() => setSearchQuery("")}
                  className="px-6 py-2.5 bg-[#b45309] text-white text-sm font-bold rounded-xl hover:bg-amber-800 transition cursor-pointer">
                  Aramayı Temizle
                </button>
              </div>
            ) : filteredFaq.map((cat) => (
              <div key={cat.category} id={`cat-${cat.category}`} className="scroll-mt-32">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/40 dark:to-amber-800/30 flex items-center justify-center shadow-sm border border-amber-200 dark:border-amber-800 flex-shrink-0">
                    <span className="material-symbols-outlined text-[#b45309] text-xl">{cat.categoryIcon}</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-[#360e17] dark:text-amber-100">{cat.categoryTitle}</h2>
                    <p className="text-xs text-slate-500 font-medium">{cat.questions.length} soru ve yanıt</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {cat.questions.map((item) => {
                    const isOpen = activeAccordionId === item.id;
                    return (
                      <div key={item.id}
                        className={`rounded-2xl border transition-all duration-200 overflow-hidden ${isOpen ? "border-[#b45309]/30 bg-amber-50/60 dark:bg-amber-900/10 shadow-sm" : "border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-amber-200 dark:hover:border-amber-800"}`}>
                        <button
                          onClick={() => { toggleAccordion(item.id); setActiveCategory(cat.category); }}
                          className="w-full flex justify-between items-start gap-4 p-5 cursor-pointer text-left" aria-expanded={isOpen}>
                          <div className="flex items-start gap-3">
                            <span className={`material-symbols-outlined text-lg mt-0.5 flex-shrink-0 ${isOpen ? "text-[#b45309]" : "text-slate-400"}`}>
                              {isOpen ? "help" : "help_outline"}
                            </span>
                            <h3 className={`text-sm font-bold leading-snug ${isOpen ? "text-[#360e17] dark:text-amber-100" : "text-slate-700 dark:text-slate-200"}`}>{item.q}</h3>
                          </div>
                          <span className={`material-symbols-outlined transition-transform duration-300 flex-shrink-0 mt-0.5 ${isOpen ? "rotate-180 text-[#b45309]" : "text-slate-400"}`}>expand_more</span>
                        </button>
                        <div className={`transition-all duration-300 overflow-hidden ${isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"}`}>
                          <div className="px-5 pb-5 pl-[3.25rem]">
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {cat.category === "etbis" && (
                  <div
                    aria-label="ETBİS Resmi Kayıt Doğrulama Paneli"
                    className="mt-5 rounded-2xl bg-[#FAF6EE] dark:bg-zinc-900/75 border border-[#8B5E3C]/22 dark:border-amber-500/25 p-5 sm:p-6 shadow-xs flex flex-col gap-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 112 72"
                          fill="none"
                          className="w-16 h-10 shrink-0"
                        >
                          <defs>
                            <linearGradient id="sss-etbis-red-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#E51C1C" />
                              <stop offset="55%" stopColor="#B81414" />
                              <stop offset="100%" stopColor="#720B0B" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M27 17C35 8 49 4 70 4C91 4 102 10 102 18.5C102 27 90 33 69 33H27C16 33 8 34.5 3 36C7 29.5 14 25 27 25H69C77 25 82 22.5 82 18.5C82 14.5 76 12 66 12H45C36 12 31 14 27 17Z"
                            fill="url(#sss-etbis-red-grad)"
                          />
                          <path
                            d="M24 41H104C98 48 86 52.5 64 52.5C41 52.5 29 48 24 41Z"
                            fill="url(#sss-etbis-red-grad)"
                          />
                          <circle cx="51" cy="61.5" r="4.6" fill="url(#sss-etbis-red-grad)" />
                          <circle cx="67" cy="61.5" r="4.6" fill="url(#sss-etbis-red-grad)" />
                        </svg>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-[#360e17] dark:text-amber-100">
                              ETBİS Resmi Doğrulama
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                              ETBİS&apos;e Kayıtlıdır
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            <strong>www.pekefe.com</strong> · İşletme: <strong>İLHAN EFE</strong> · Kayıt Tarihi: <strong>26.12.2026</strong> · KEP: <span className="font-mono">ilhan.efe.25@hs01.kep.tr</span>
                          </p>
                        </div>
                      </div>

                      <a
                        href="https://etbis.ticaret.gov.tr/tr/SiteSorgulamaSonuc?siteId=7109353a-7874-415e-9cd8-dae91057fffb"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#D81B1B] via-[#A91212] to-[#720A0A] hover:from-[#BD1515] hover:to-[#560707] text-white text-xs font-bold tracking-wide shadow-xs transition-all shrink-0 cursor-pointer"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                          <circle cx="11" cy="11" r="7" />
                          <path d="m20 20-3.5-3.5" />
                        </svg>
                        <span>Resmi Profilden Sorgula</span>
                      </a>
                    </div>

                    <div className="pt-3 border-t border-[#8B5E3C]/15 dark:border-zinc-700/70 flex flex-wrap items-center gap-2.5 text-xs">
                      <a
                        href="https://etbis.ticaret.gov.tr/tr/SSS"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-semibold text-slate-700 dark:text-zinc-200 hover:border-[#b45309]/40 hover:text-[#b45309] transition-colors"
                      >
                        <span>ETBİS Resmi Sıkça Sorulan Sorular</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                      <a
                        href="https://etbis.ticaret.gov.tr/tr/SiteSorgulama?url=www.pekefe.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-semibold text-slate-700 dark:text-zinc-200 hover:border-[#b45309]/40 hover:text-[#b45309] transition-colors"
                      >
                        <span>ETBİS Kayıtlı Site Arama Ekranı</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div className="lg:hidden bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-5 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault();
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("pekefe:open-whatsapp", { detail: { whatsappUrl: `https://wa.me/${waNum}` } })
                    );
                  }
                }}
                className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex-1 justify-center cursor-pointer">
                <span className="material-symbols-outlined text-sm">chat</span>WhatsApp
              </a>
              <a href={`mailto:${email}`}
                className="flex items-center gap-2 bg-slate-800 dark:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex-1 justify-center">
                <span className="material-symbols-outlined text-sm">mail</span>E-Posta
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 md:px-8 max-w-7xl mx-auto mb-20">
        <div className="bg-gradient-to-br from-[#360e17] to-[#6b1d2f] rounded-[32px] p-10 md:p-16 relative overflow-hidden shadow-2xl">
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
            <div className="max-w-xl">
              <span className="text-amber-400 font-black text-xs uppercase tracking-widest block mb-3">Hâlâ Yardıma mı İhtiyacınız Var?</span>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4 leading-tight">Aklınızdaki Her Konuda Yanınızdayız</h2>
              <p className="text-amber-100/80 text-sm leading-relaxed">Ürün seçimi, sipariş takibi, kurumsal tedarik veya diğer tüm konularda müşteri hizmetleri ekibimiz size destek vermekten memnuniyet duyar.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault();
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("pekefe:open-whatsapp", { detail: { whatsappUrl: `https://wa.me/${waNum}` } })
                    );
                  }
                }}
                className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-7 py-4 rounded-2xl font-bold text-sm transition-all shadow-lg active:scale-95 cursor-pointer">
                <span className="material-symbols-outlined">chat</span>WhatsApp
              </a>
              <a href={`mailto:${email}`}
                className="inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 px-7 py-4 rounded-2xl font-bold text-sm transition-all shadow-lg active:scale-95">
                <span className="material-symbols-outlined">mail</span>E-Posta
              </a>
              <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-7 py-4 rounded-2xl font-bold text-sm transition-all active:scale-95">
                <span className="material-symbols-outlined">call</span>Ara
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ALT YÖNLENDİRME */}
      <section className="px-4 md:px-8 max-w-7xl mx-auto mb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            { icon: "storefront", title: "Ürünlerimizi İnceleyin", desc: "Doğal dut pekmezi, ham çiçek balı ve İspir yöresel lezzetleri", href: "/kategoriler", label: "Kategorilere Git" },
            { icon: "local_offer", title: "Kampanyalar ve Fırsatlar", desc: "Aktif indirim kodları ve avantajlı paket seçenekleri", href: "/kampanyalar", label: "Fırsatlara Bak" },
            { icon: "phone_in_talk", title: "İletişime Geçin", desc: "Adres, telefon ve canlı destek bilgilerimize ulaşın", href: "/iletisim", label: "Bize Ulaşın" }
          ].map((card, i) => (
            <Link key={i} href={card.href}
              className="group bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-6 hover:border-amber-200 dark:hover:border-amber-800 hover:shadow-lg transition-all">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-4 border border-amber-100 dark:border-amber-800">
                <span className="material-symbols-outlined text-[#b45309]">{card.icon}</span>
              </div>
              <h3 className="font-bold text-sm text-[#360e17] dark:text-amber-100 mb-1">{card.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">{card.desc}</p>
              <span className="text-xs font-bold text-[#b45309] flex items-center gap-1 group-hover:gap-2 transition-all">
                {card.label} <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
