# PEKEFE VISUAL DESIGN RULES — GÖRSEL TASARIM VE ÜRETİM GERÇEKLİĞİ KURALLARI
**Sürüm:** 1.1  
**Bağlı Dokümanlar:** `SOCIAL_MEDIA_BRAND_BOOK.md`, `PRODUCT_TRUTH_DATABASE.md`, `AI_CONTENT_GUARDRAILS.md`

---

## 1. Visual Truth — Üretim Gerçekliği (Zorunlu Kurallar)
1. **Gerçek Üretim Sürecine Sadakat:**
   - **İspir Dut Gün Pekmezi:** Yüksek ateşte kaynatılmadan güneşin doğal sıcaklığında yoğunlaştırılma süreci doğru anlatılır ve görselleştirilir.
   - **Güneşte Kurutma:** Yalnızca gerçekten güneşte kurutulan ürünlerde (dut gün pekmezi, pestil, köme, aşma, dut kurusu vb.) kullanılır; dağ reyhanı gibi gölgede kurutulan veya Horis gibi pişirilen ürünlere aktarılmaz.
   - **Yasak Sahneler:** Pekmez üretimi için doğrulanmamış **odun ateşi**, **meşe odunu**, **bakır kazan kaynatma** ve **duman** sahneleri kesinlikle oluşturulmaz.
2. **Gerçek Fotoğraf vs. AI Temsili Görsel Ayrımı:**
   - Gerçek ürün ve üretim fotoğrafları her zaman birincil önceliktir.
   - AI tarafından üretilen arka planlar veya temsili sahneler **belgesel kanıtı gibi sunulmaz**; sistem metadata'sında `AI_REPRESENTATIVE` / `REAL_PHOTO` ayrımı tutulur.
3. **Fiziksel Ürün Doğruluğu:**
   - Gerçek ürünün şekli, rengi, dokusu, etiketi ve ambalajı AI tarafından değiştirilemez.
   - Üründe bulunmayan bir bileşen (örn. sade pestilde ceviz, tuzlu Horis'te şerbet/tatlı sosu) görselleştirilemez.
   - Üretim yöntemi doğrulanmamış (`UNKNOWN` / `NEEDS_VERIFICATION`) bir ürün için genel üretim sahnesi üretilmez; kullanıcı doğrulaması istenir.

---

## 2. 16 Profesyonel Tasarım Şablonu Kataloğu
Tüm şablonlar düzenlenebilir (logo konumu, kanca başlığı, alt metin, ürün görseli, renk paleti) olarak yapılandırılır:

| # | Şablon Adı | Kod | Birincil Kullanım |
| :- | :--- | :--- | :--- |
| 1 | Premium Product Post | `premium-product-post` | Ana ürün vitrini (4:5 / 1:1) |
| 2 | Product Carousel | `product-carousel` | Çok slaytlı ürün hikâyesi & fark anlatımı (4:5) |
| 3 | Brand Story | `brand-story` | PEKEFE 2014 kuruluş & felsefe anlatımı |
| 4 | Ispir Heritage | `ispir-heritage` | İspir & Çoruh Vadisi coğrafi miras kartı |
| 5 | Traditional Production | `traditional-production` | Doğrulanmış üretim aşaması anlatımı |
| 6 | Artisan Portrait | `artisan-portrait` | Ustalık, emek ve gerçek üretici portresi |
| 7 | Educational Infographic | `educational-infographic` | Brix, HMF, saklama, ürün farkı infografiği |
| 8 | Customer Testimonial | `customer-testimonial` | Yalnızca doğrulanmış gerçek müşteri yorumu |
| 9 | Product Launch | `product-launch` | Yeni ürün / ilk hasat lansman kartı |
| 10 | Seasonal Campaign | `seasonal-campaign` | Sezonluk / özel gün premium seçki (fiyatsız) |
| 11 | Instagram Story | `instagram-story` | 9:16 dikey 3 aşamalı kanca–kanıt–aksiyon akışı |
| 12 | Reels Cover | `reels-cover` | 9:16 Reels kapak (4:5 güvenli merkez alanlı) |
| 13 | YouTube Thumbnail | `youtube-thumbnail` | 16:9 sade kapak (maks. 3–4 kelime, sıfır clickbait) |
| 14 | YouTube Documentary Cover | `youtube-documentary-cover` | 16:9 sinematik belgesel / üretim hikâyesi kapağı |
| 15 | Pinterest Pin | `pinterest-pin` | 2:3 (1000×1500) tarif, ürün ve gastronomi pini |
| 16 | Corporate Announcement | `corporate-announcement` | LinkedIn / kurumsal duyuru & iş ortaklığı kartı |

---

## 3. Görsel Kompozisyon & Güvenli Alan Kuralları
- **Fiyat Yasağı:** Hiçbir şablonda fiyat kutusu, indirim rozeti veya `TL`/`₺` ifadesi yer almaz.
- **Güvenli Alan (Safe Zone):** Story/Reels/Shorts (9:16) tasarımlarında üst `250px` ve alt `320px` platform arayüzü için temiz bırakılır.
- **YouTube Thumbnail Kuralı:** En fazla **3–4 kelime**, abartılı şok yüz ifadeleri ve clickbait ok/çember grafikleri kesinlikle yasaktır.
- **Türkçe Tipografi Kontrolü:** Render öncesi tüm başlıklarda Türkçe karakter bütünlüğü ve satır kırılımı doğrulanır.
