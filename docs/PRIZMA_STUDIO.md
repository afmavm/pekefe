# Prizma — PEKEFE Terracotta Editorial Studio Tasarım ve Entegrasyon Sistemi

Bu doküman, Google Stitch ile üretilen **Prizma — Terracotta Editorial Studio** (`stitch_premium_sosyal_medya_ajans.zip`) paketinin `pekefe-app` (`/admin/social-media`) içerisine entegre edilen tasarım tokenlarını ve modül eşlemesini özetler.

## 1. Renk ve Yüzey Hiyerarşisi (Terracotta Editorial)
- **Zemin (`surface`):** `#FFF8F6` (Sıcak Alabaster)
- **Kart Yüzeyi (`surface-container-lowest`):** `#FFFFFF` (`0 8px 24px -4px rgba(36, 25, 22, 0.06)` yumuşak ortam gölgesi)
- **İkincil Yüzey (`surface-container-low`):** `#FFF1ED`
- **Ana Vurgu (`primary`):** `#973311` (Derin Terracotta) · Hover `#B84A27`
- **Bilgi / Ton Vurgusu (`tertiary`):** `#005C7A`
- **Metin (`on-surface` / `on-surface-variant`):** `#241916` / `#57423C`
- **Başarı / Uyarı:** `#166534` / `#B45309`

## 2. Tipografi ve Soft Pill Şekil Dili
- **Display / Headline:** `Plus Jakarta Sans` (yüksek okunabilirlik, tam Türkçe karakter desteği)
- **Gövde / Etiket:** `Inter` / `Manrope`
- **Metrik & Karakter Sayaçları:** `JetBrains Mono` + `tabular-nums` (`248 / 280`)
- **Köşeler:** Birincil aksiyonlar ve platform seçiciler `rounded-full` (Soft Pill), kartlar `16px` (`rounded-2xl`), iç medya çerçeveleri `12px` (`rounded-xl`).

## 3. Projeye Dahil Edilen Modüller (`/admin/social-media`)
- `src/modules/social-studio/PrizmaQuickGrid.tsx` — Çok Kanallı 4-Platform Önizleme Izgarası (Instagram, X Flood, Facebook, YouTube Shorts + JSON/TXT Dışa Aktarma)
- `src/modules/social-studio/PrizmaCampaignKitTab.tsx` — Canlı PEKEFE Ürün Kataloğuna Bağlı Kampanya Seti (Instagram Carousel, X Lansman, Facebook Dönüşüm, YouTube Shorts + İndirilebilir Kampanya Paketi)
- `src/modules/social-studio/PrizmaAiHubTab.tsx` — Aktif Yapay Zeka Model Yönlendirmesi (`Gemini 2.5 Pro`, `Gemini 2.5 Flash`, `Imagen 3 / FLUX.1`), Marka Sesi / Kaçınılan İfadeler / Hashtag Yönetimi ve Sezonluk Kampanya JSON Dışa Aktarıcı

## 4. Marka Anayasası & Güvenirlik Kuralları
- Her ürün fiyatı, gramajı, görseli ve URL'si doğrudan PEKEFE canlı veritabanından (`/api/admin/social-media`) okunur; statik örnek fiyat/URL kullanılmaz.
- Üretim anlatımında **İspir güneşte doğal yoğunlaştırma**, **keten hasavan hasadı**, **%0 ilave şeker** ve ürün gerçekliği korunur; yalnızca tescilli **İspir Şeker Fasulyesi** için Coğrafi İşaret vurgusu yapılır.
