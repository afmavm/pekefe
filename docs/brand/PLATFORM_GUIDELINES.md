# PEKEFE PLATFORM GUIDELINES — PLATFORM ZEKA VE YAYIN KILAVUZU
**Sürüm:** 1.1  
**Temel İlke:** Aynı açıklama tüm platformlara kopyalanmaz. Her platformun kullanıcı davranışı, ölçüsü, metin uzunluğu ve API gerçekliği ayrı yönetilir.

---

## 1. Platform Matrisi ve Format Standartları

| Platform | Hedef Rol | Format & Ölçüler | İletişim Dili | API / Yayın Gerçekliği |
| :--- | :--- | :--- | :--- | :--- |
| **Instagram** | Ana görsel vitrin & marka algısı | Feed `1080×1350` (4:5), Kare `1080×1080` (1:1), Carousel `1080×1350`, Story `1080×1920` (9:16), Reels & Kapak `1080×1920` | Güçlü 1–2 cümle kanca, akıcı hikâye, 5–10 seçkin hashtag, kaydetme/yorum odaklı CTA | **Aktif API** (Meta Graph API v21 — Post & Story; Carousel/Reels genişletilebilir) |
| **Facebook** | Topluluk, hikâye & aile sofrası sohbeti | Yatay Gönderi `1200×630`, Kare `1080×1080`, Story `1080×1920`, Reels | Instagram'dan kopyalanmaz; daha sıcak, sohbet başlatıcı soru içeren hikâye anlatımı | **Aktif API** (Meta Graph API v21 — Page Token dönüşümlü foto/gönderi) |
| **YouTube (`@pekefeispir`)** | Belgesel, üretim hikâyesi & SEO arşivi | Uzun Video `1920×1080` (16:9), Shorts `1080×1920` (9:16), Thumbnail `1280×720` | Thumbnail'de **maks. 3–4 kelime**, sıfır clickbait/yapay yüz. Açıklamada SEO giriş, özet, ürün linkleri, timestamps, PEKEFE künyesi | **Doğrudan API Yok** (İçerik/senaryo/kapak üretimi + opsiyonel Webhook) |
| **TikTok** | Kısa üretim hikâyesi, doku & ASMR | Dikey Video `1080×1920` (9:16) | İlk 2 saniyede görsel/işitsel doku kancası, kısa bilgilendirici anlatım | **Doğrudan API Yok** (Senaryo & kapak üretimi) |
| **X (Twitter)** | Kısa metin, bilgilendirici flood & duyuru | Metin (≤280 karakter) / Flood (3–5 tweet) + `1200×675` görsel | Metin odaklı, bilge, özlü, bilgi değeri yüksek mikro anlatım | **Doğrudan API Yok** (İçerik & flood üretimi) |
| **Threads** | Samimi, sohbet odaklı marka iletişimi | Kısa metin + opsiyonel 4:5 görsel | Doğal, kısa, sohbet başlatan sıcak dil; hashtag spam'i yok | **Doğrudan API Yok** (İçerik üretimi) |
| **Pinterest** | Uzun ömürlü arama & gastronomi ilhamı | Dikey Pin `1000×1500` (2:3) | Tarif, servis fikri, yöresel gastronomi ve SEO başlık/açıklama odaklı | **Doğrudan API Yok** (Pin görseli + SEO metni üretimi) |
| **LinkedIn** | Kurumsal marka hikâyesi & B2B güven | Kurumsal Kart `1200×627` / `1080×1080` | Kurumsal, vakur; üretim yaklaşımı, kalite kültürü, iş ortaklıkları, marka gelişimi | **Doğrudan API Yok** (Kurumsal içerik üretimi) |
| **WhatsApp Business** | Doğrudan müşteri iletişimi & katalog | Kare Kart `1080×1080` + kısa mesaj | Net, saygılı, spam'den uzak ürün bilgilendirme ve duyuru | **Aktif API** (Meta Cloud API / Twilio + `wa.me` paylaşım) |
| **Google Business Profile** | Yerel arama & işletme güncelliği | Yatay `1200×900` (4:3) + 150–300 kelime özet | Yerel SEO anahtar kelimeleri (`Erzurum İspir yöresel ürünler` vb.) + `LEARN_MORE` / `ORDER` CTA | **Doğrudan API Yok** (Metin/görsel + opsiyonel Webhook) |

---

## 2. Şeffaflık ve Dürüstlük Kuralı
- Doğrudan API bağlantısı bulunmayan platformlar arayüzde **asla "Bağlı" veya "Otomatik Yayınlandı"** gibi gösterilmez; açıkça `"İçerik Hazır (Manuel Yayın / Webhook)"` olarak işaretlenir.
- Otomatik yayın yalnızca yönetici onayı (`APPROVED`) tamamlanmış içerikler için ve aktif API yetkisi bulunan kanallarda tetiklenir.
