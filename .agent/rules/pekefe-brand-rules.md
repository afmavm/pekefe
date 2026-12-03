# PEKEFE BRAND RULES — AGENT & AI EXECUTION CONSTITUTION
**Scope:** Tüm AI ajanları, kod geliştiriciler, içerik üreticileri ve görsel otomasyon motorları için bağlayıcı kurallardır.

## 1. Marka Kimliği & Konumlandırma
- Marka: **PEKEFE Geleneksel Ürünler** (`https://www.pekefe.com`, İspir / Erzurum, 2014).
- Ton: Bilge, samimi, vakur, doğal, kültürel, premium ve güven veren.
- Ana slogan havuzu (opsiyonel): `"İspir'den Gelen Gelenek."` / `"Bir Coğrafyanın Hikâyesi. Bir Geleneğin Mirası. Bir Lezzetin Yolculuğu."`
- PEKEFE indirim mağazası veya pazaryeri satıcısı değildir.

## 2. Görsel Kimlik (Visual Brand Book)
- Ana Palet: Kestane Kahvesi `#493326`, Güneş Kehribarı `#C58B32`, Keten Kremi `#F2EBDD`, Koyu Antrasit `#292A28`, Toprak `#B69A76`.
- Tipografi: Başlık `Playfair Display` / `Cormorant Garamond`, Gövde `Inter` / `Manrope` (Türkçe karakter desteği zorunlu).
- Mevcut PEKEFE logosu korunur; oranı veya rengi bozulmaz.
- Gerçek ürün fotoğrafları önceliklidir; AI sahneleri ürünün fiziksel görünümünü değiştiremez ve belgesel kanıtı gibi sunulamaz.

## 3. Kesin Yasaklar (Hard Guardrails)
- **ASLA** sosyal medya gönderilerinde veya görsellerinde fiyat (`TL`, `₺`) yazma.
- **ASLA** kanıtsız sağlık/hastalık/tedavi iddiası (`şifa`, `kansızlık`, `anemi`, `ülser`, `tedavi eder`, `iyileştirir`) kullanma.
- **ASLA** pekmez için doğrulanmamış `odun ateşi`, `meşe odunu`, `bakır kazan`, `dumanlı ocak`, `arı körüğü`, `vakumlu düşük ısı` ifadeleri/sahneleri üretme.
- **ASLA** ölçüm kaynağı doğrulanmamış Brix, HMF veya besin değeri rakamı uydurma (`UNKNOWN` / `NEEDS_VERIFICATION` alanları atlanır).
- **ASLA** Horis (İspir Peynir Helvası) için `"tatlı"` veya `"resmî coğrafi işaretli"` deme (Horis hafif tuzlu, lif lif uzayan kahvaltılıktır).
- **ASLA** Coğrafi İşaret tescilini doğrulanmamış ürünlere ekleme (yalnızca İspir Şeker Fasulyesi doğrulanmıştır).
- **ASLA** canlı mağazada bulunmayan `"dut sirkesi"` ürününü aktif katalogda pazarlama.
- **ASLA** bir ürünün üretim yöntemini başka bir ürüne aktarma (ürün seçimi daima `Product ID` üzerinden yapılır).

## 4. Yayınlama & Onay Kuralı
- Hiçbir AI içeriği yönetici onayı (`APPROVED`) olmadan canlı sosyal medya hesaplarına otomatik yayınlanamaz.
- Gerçek API bağlantısı olmayan platformlarda sahte bağlantı veya sahte başarı durumu gösterilemez.
- Referans dokümanlar: `docs/brand/` altındaki 8 marka anayasası dosyası ve `src/lib/brand-brain.ts`.
