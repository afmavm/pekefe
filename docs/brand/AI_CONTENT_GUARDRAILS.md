# PEKEFE AI CONTENT GUARDRAILS — YAPAY ZEKÂ DENETİM VE YASAKLAR ANAYASASI
**Sürüm:** 1.1  
**Yürütme Politikası:** Tüm AI metin ve görsel çıktıları yayın öncesinde bu kurallara göre otomatik denetlenir. İhlal tespit edilirse içerik düzeltilir veya üretim/yayın durdurulur.

---

## 1. Kesin Yasaklı İddialar ve İfadeler (Hard Block)
1. **Sağlık ve Hastalık Tedavisi İddiaları (Türk Gıda Kodeksi & Sağlık Beyanı Mevzuatı):**
   - Yasak kelimeler/kalıplar: `"şifa"`, `"şifalı"`, `"tedavi eder"`, `"iyileştirir"`, `"kansızlığa iyi gelir"`, `"anemi tedavisi"`, `"ülsere iyi gelir"`, `"bağışıklığı garanti güçlendirir"`, `"hastalık önler"`, `"mucize"`, `"ilaç gibi"`.
2. **Gerçek Dışı Üretim Yöntemleri:**
   - Yasak kelimeler/kalıplar: `"odun ateşi"`, `"meşe odunu"`, `"bakır kazan"`, `"kazanda kaynatılan pekmez"`, `"dumanlı ocak"`, `"arı körüğü"`, `"vakumlu düşük ısı"`.
3. **Fiyat ve Pazaryeri İndirim Dili:**
   - Yasak unsurlar: Sosyal medya gönderi/görsellerinde `TL`, `₺`, rakamsal fiyat, `"en ucuz"`, `"şok fiyat"`, `"kaçırma"`, `"son fırsat"`, `"büyük indirim"` gibi sahte aciliyet/pazaryeri ifadeleri.
4. **Doğrulanmamış Teknik / Sertifika Beyanları:**
   - Ölçüm kaynağı doğrulanmamış **Brix** veya **HMF** rakamları uydurulamaz.
   - Doğrulanmamış **besin değeri tablosu** uydurulamaz.
   - **Coğrafi İşaret** iddiası yalnızca doğrulanmış üründe (**İspir Şeker Fasulyesi**) kullanılabilir; Horis veya diğer ürünler için otomatik "resmî coğrafi işaretli" etiketi basılamaz.
   - Resmî belgesi doğrulanmamış `"organik sertifikalı"` beyanı yapılamaz (`"%100 doğal / katkısız"` yalnızca doğrulanmış ürünler için kullanılır).
5. **Katalog Dışı veya Karıştırılmış Ürün Bilgisi:**
   - Canlı mağazada yer almayan ürünler (örn. `"dut sirkesi"`) aktif ürün gibi pazarlanamaz.
   - Bir ürünün üretim yöntemi başka bir ürüne aktarılamaz (örn. Horis'e "tatlı" veya "dut şırası" demek; Dağ Reyhanı'na "güneşte yoğunlaştırıldı" demek **kesin yasaktır**).
6. **Sahte Sosyal Kanıt & Telif:**
   - Gerçek olmayan müşteri yorumları, sahte üretici/usta hikâyeleri ve telif hakkı ihlali oluşturan görsel/metinler üretilemez.

---

## 2. Belirsizlik Durumunda Davranış (Fail-Safe Kuralı)
- Ürün bilgi kartında bir alan `UNKNOWN` veya `NEEDS_VERIFICATION` ise AI o alanı **asla tahmin etmez ve doldurmaz**; ilgili iddia içerikten çıkarılır.
- Kritik bir çelişki (örn. Horis metninde "tatlı", pekmezde "odun ateşi", gönderide fiyat veya sağlık beyanı) tespit edildiğinde guardrail motoru:
  - **BLOCK / REVISION_REQUIRED** bayrağı üretir,
  - Hangi kuralın ihlal edildiğini yöneticiye açıkça raporlar,
  - İçeriğin `APPROVED` veya `PUBLISHED` durumuna geçmesini engeller.

---

## 3. Yayın Öncesi Zorunlu Yönetici Onayı
- Hiçbir AI içeriği yönetici onayı (`APPROVED`) olmadan otomatik olarak canlı sosyal medya hesaplarında yayınlanamaz.
- Yeni ürün eklendiğinde sistem yalnızca **taslak / inceleme bekleyen (`AI_GENERATED` / `IN_REVIEW`)** paket oluşturur; canlı yayın için açık yönetici onayı bekler.
