# PEKEFE BRAND CHANGELOG — MARKA ANAYASASI DEĞİŞİKLİK GÜNLÜĞÜ

## [1.1.0] — 2026-12-04 (PHASE 2 — BRAND BRAIN)
### Eklenenler
- Resmî Brand Brain dokümantasyon seti oluşturuldu:
  - `docs/brand/PEKEFE_BRAND_DNA.md`
  - `docs/brand/SOCIAL_MEDIA_BRAND_BOOK.md`
  - `docs/brand/CONTENT_WRITING_RULES.md`
  - `docs/brand/PRODUCT_TRUTH_DATABASE.md`
  - `docs/brand/VISUAL_DESIGN_RULES.md`
  - `docs/brand/PLATFORM_GUIDELINES.md`
  - `docs/brand/AI_CONTENT_GUARDRAILS.md`
  - `docs/brand/BRAND_CHANGELOG.md`
  - `.agent/rules/pekefe-brand-rules.md`
- Modüler runtime bilgi erişim katmanı (`src/lib/brand-brain.ts`) oluşturuldu:
  - Tüm dokümanları her istekte körü körüne yüklemek yerine kategori/platform/amaç bazlı seçici bilgi getirme (selective retrieval) mimarisi kuruldu.
  - Dosya değişikliklerini (`mtime`) otomatik algılayan dinamik önbellekleme eklendi.

### Temel Kural Değişiklikleri
- Ana marka renk paleti **Kestane Kahvesi (`#493326`), Güneş Kehribarı (`#C58B32`), Keten Kremi (`#F2EBDD`), Koyu Antrasit (`#292A28`), Toprak (`#B69A76`)** olarak standardize edildi.
- Tüm sosyal medya görsel ve metinlerinde **sıfır fiyat (`TL`/`₺` yasağı)** kuralı kesinleştirildi.
- Doğrulanmamış Brix/HMF/besin değeri rakamları `NEEDS_VERIFICATION` kapsamına alındı; sağlık/şifa iddiaları kesin yasak listesine işlendi.
- Yayın öncesi **zorunlu yönetici onayı (`APPROVED`)** kuralı anayasaya eklendi.
