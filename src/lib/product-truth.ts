import fs from 'fs';
import path from 'path';
import { prisma, withTimeout } from '@/lib/prisma';
import { getPublishedProductsServer } from '@/lib/category-server';

/**
 * PEKEFE PRODUCT TRUTH DATABASE (Bölüm 5)
 *
 * Her aktif ürün için Product ID'ye sıkı sıkıya bağlı, 20 alanlı doğrulanmış ürün bilgi kartı.
 * - Bilinmeyen / analiz belgesi olmayan alanlar ASLA uydurulmaz; UNKNOWN veya NEEDS_VERIFICATION işaretlenir.
 * - Bir ürünün üretim yöntemi başka ürüne aktarılmaz.
 * - Seçilen ürünün adı, görseli ve açıklaması her zaman aynı Product kaynağından gelir.
 */

export type VerificationStatus = 'VERIFIED' | 'PARTIAL' | 'NEEDS_VERIFICATION';

export type ProductTruthGroup =
  | 'dut-gun-pekmezi'
  | 'dut-pekmezi'
  | 'karadut-pekmezi'
  | 'sade-dut-pestili'
  | 'cevizli-dut-pestili'
  | 'dut-komesi'
  | 'tek-cekim-dut-komesi'
  | 'dut-kurusu'
  | 'ispir-seker-fasulyesi'
  | 'ispir-cevizi'
  | 'ispir-kuru-kaymak'
  | 'ispir-horis'
  | 'ispir-asma'
  | 'ispir-dag-reyhani'
  | 'ispir-ham-bal'
  | 'other';

export interface ProductTruthRecord {
  // 20 Zorunlu Alan (Master Prompt Bölüm 5)
  productId: string;               // 1. Product ID
  productName: string;             // 2. Ürün adı (Canlı Product kaynağından)
  shortDescription: string;        // 3. Kısa açıklama
  longDescription: string;         // 4. Uzun açıklama
  ingredients: string;             // 5. İçindekiler
  rawMaterial: string;             // 6. Hammadde
  productionMethod: string;        // 7. Üretim yöntemi
  productionSteps: string[];       // 8. Üretim aşamaları
  geographicalOrigin: string;      // 9. Coğrafi köken
  technicalSpecs: string[];        // 10. Teknik özellikler
  brixValue: string;               // 11a. Brix ölçüm değeri (yoksa NEEDS_VERIFICATION / UNKNOWN)
  brixSource: string;              // 11b. Brix ölçüm kaynağı
  hmfValue: string;                // 12a. HMF ölçüm değeri (yoksa NEEDS_VERIFICATION / UNKNOWN)
  hmfSource: string;               // 12b. HMF analiz kaynağı
  nutritionFacts: string;          // 13. Besin değerleri
  storageConditions: string;       // 14. Saklama koşulları
  servingSuggestions: string[];    // 15. Tüketim önerileri
  productImages: string[];         // 16. Ürün görselleri (Canlı Product kaynağından)
  productionPhotos: string[];      // 17. Gerçek üretim fotoğrafları (AI değil)
  verifiedBrandStory: string;      // 18. Doğrulanmış marka hikâyesi
  allowedClaims: string[];         // 19. Kullanılabilecek pazarlama ifadeleri
  forbiddenClaims: string[];       // 20. Kullanılması yasak ifadeler

  // Meta & Doğrulama Takibi
  productSlug: string;
  productCategory: string;
  productGroup: ProductTruthGroup;
  verificationStatus: VerificationStatus;
  needsVerificationFields: string[];
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  updatedAt?: string;
}

type GroupBlueprint = Omit<
  ProductTruthRecord,
  | 'productId'
  | 'productName'
  | 'productSlug'
  | 'productCategory'
  | 'shortDescription'
  | 'longDescription'
  | 'productImages'
  | 'verificationStatus'
  | 'needsVerificationFields'
>;

const LOCAL_TRUTH_PATH = path.join(process.cwd(), 'data', 'product_truth_db.json');
let _ensuredTruthTable = false;

const COMMON_FORBIDDEN = [
  'şifa / şifalı / hastalık tedavisi iddiaları',
  'fiyat / TL / ₺ / pazaryeri indirim dili',
  'doğrulanmamış Brix veya HMF rakamı',
  'doğrulanmamış besin değeri tablosu',
  'sahte organik sertifika beyanı',
];

const GROUP_BLUEPRINTS: Record<ProductTruthGroup, GroupBlueprint> = {
  'dut-gun-pekmezi': {
    productGroup: 'dut-gun-pekmezi',
    ingredients: '%100 İspir beyaz dut şırası (ilave şeker, glikoz şurubu ve koruyucu içermez)',
    rawMaterial: 'Erzurum İspir beyaz dutu',
    productionMethod:
      'Yüksek ateşte kaynatılmadan, İspir güneşinin doğal sıcaklığında sabırla yoğunlaştırma (Gün Pekmezi yöntemi).',
    productionSteps: [
      'Mevsiminde İspir dut ağaçlarından beyaz dutların özenle toplanması',
      'Dutların şırasının çıkarılması ve süzülmesi',
      'Yüksek ateşte kaynatılmadan, İspir güneşinin doğal sıcaklığında tepsilerde sabırla yoğunlaştırılması',
      'Hijyenik koşullarda cam kavanozlara dolum ve kalite kontrolü',
    ],
    geographicalOrigin: 'İspir / Erzurum (Çoruh Vadisi)',
    technicalSpecs: ['İlave şekersiz', 'Glikoz şurubu içermez', 'Güneşte doğal yoğunlaştırma'],
    brixValue: 'NEEDS_VERIFICATION',
    brixSource: 'UNKNOWN',
    hmfValue: 'NEEDS_VERIFICATION',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve doğrudan güneş ışığı almayan ortamda (oda sıcaklığında) muhafaza ediniz.',
    servingSuggestions: [
      'Kahvaltıda sade veya tahin ile karıştırılarak',
      'Yoğurt ve yulaf kaselerinde doğal tatlandırıcı olarak',
      'Ahşap veya seramik kaşıkla servis edilmesi önerilir',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "PEKEFE, 2014'ten bu yana Erzurum İspir'in yüksek vadilerindeki beyaz dutların şırasını ateşte yakmadan, İspir güneşinin doğal sıcaklığında sabırla yoğunlaştırarak geleneksel Dut Gün Pekmezi kültürünü yaşatmaktadır.",
    allowedClaims: [
      'Güneşin doğal sıcaklığında yoğunlaştırılmış İspir Dut Gün Pekmezi',
      'İlave şeker ve glikoz şurubu içermez',
      'Katkısız ve koruyucusuz geleneksel üretim',
    ],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'odun ateşi / meşe odunu / bakır kazan / dumanlı ocak',
      'vakumlu düşük ısı',
      'resmî coğrafi işaretli',
      'kansızlığa / anemiye / ülsere iyi gelir',
    ],
  },

  'dut-pekmezi': {
    productGroup: 'dut-pekmezi',
    ingredients: 'İspir dut şırası (ilave şekersiz, katkısız — kesin etiket doğrulaması: NEEDS_VERIFICATION)',
    rawMaterial: 'Erzurum İspir dutu',
    productionMethod: 'NEEDS_VERIFICATION',
    productionSteps: ['NEEDS_VERIFICATION'],
    geographicalOrigin: 'İspir / Erzurum (Çoruh Vadisi)',
    technicalSpecs: ['İlave şekersiz', 'Katkısız geleneksel dut pekmezi'],
    brixValue: 'NEEDS_VERIFICATION',
    brixSource: 'UNKNOWN',
    hmfValue: 'NEEDS_VERIFICATION',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve güneş ışığından uzak ortamda muhafaza ediniz.',
    servingSuggestions: ['Kahvaltıda sade veya tahin eşliğinde tüketilebilir'],
    productionPhotos: [],
    verifiedBrandStory:
      "2014'ten beri İspir'in geleneksel dut işleme kültürüyle hazırlanan katkısız PEKEFE dut pekmezi.",
    allowedClaims: ['İspir dutundan geleneksel üretim', 'İlave şekersiz ve katkısız'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'odun ateşi / bakır kazan (doğrulanmadan kullanılamaz)',
      'resmî coğrafi işaretli',
    ],
  },

  'karadut-pekmezi': {
    productGroup: 'karadut-pekmezi',
    ingredients: 'Karadut şırası (ilave şekersiz — kesin içerik oranı: NEEDS_VERIFICATION)',
    rawMaterial: 'İspir karadutu',
    productionMethod: 'NEEDS_VERIFICATION',
    productionSteps: ['NEEDS_VERIFICATION'],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['İlave şekersiz', 'Yoğun karadut aroması'],
    brixValue: 'NEEDS_VERIFICATION',
    brixSource: 'UNKNOWN',
    hmfValue: 'NEEDS_VERIFICATION',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve ışık almayan yerde saklayınız.',
    servingSuggestions: [
      'Kahvaltıda sade veya yoğurt üzerinde',
      'Soğuk su/soda ile ferahlatıcı karadut içeceği hazırlığında',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir yöresinin yoğun aromalı karadutlarından katkı maddesi eklenmeden hazırlanan PEKEFE Karadut Pekmezi.",
    allowedClaims: ['Yoğun doğal karadut aroması', 'İlave şekersiz ve katkısız'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'ağız yarası / aft tedavisi iddiası',
      'odun ateşi / bakır kazan',
      'beyaz dut gün pekmezi üretim yöntemini otomatik aktarma',
    ],
  },

  'sade-dut-pestili': {
    productGroup: 'sade-dut-pestili',
    ingredients: 'İspir dut şırası, süt, doğal buğday unu/nişastası (Alerjen: süt, gluten — etiket doğrulaması: NEEDS_VERIFICATION)',
    rawMaterial: 'İspir beyaz dut şırası',
    productionMethod: 'Dut şırası herlesinin bezler üzerine ince serilerek doğal koşullarda kurutulması.',
    productionSteps: [
      'İspir dut şırasının geleneksel herle kıvamına getirilmesi',
      'Herlenin dokuma bezler üzerine ince yaprak halinde serilmesi',
      'İspir havasında doğal kurutma ve bezden ayırma',
      'Hijyenik paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['İnce yaprak doku', 'Glikoz şurubu içermez', 'Alerjen: Süt ve gluten içerir'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve hava almayan ambalajda muhafaza ediniz.',
    servingSuggestions: [
      'Çay ve Türk kahvesi yanında doğal atıştırmalık olarak',
      'İçine ceviz veya fındık sararak geleneksel sunumla',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir'in asırlık dut pestili geleneğini ince yaprak dokusu ve doğal dut aromasıyla sofralara taşıyan PEKEFE Sade Dut Pestili.",
    allowedClaims: ['Geleneksel İspir yaprak dut pestili', 'Glikoz şurubu ve koruyucu içermez'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'sade pestilde ceviz veya fındık görselleştirmek',
      'glütensiz iddiası',
      'resmî coğrafi işaretli',
    ],
  },

  'cevizli-dut-pestili': {
    productGroup: 'cevizli-dut-pestili',
    ingredients:
      'İspir dut pestili ve seçilmiş iç harç (ceviz / fındık / hindistan cevizi varyantına göre — Alerjen: süt, gluten, sert kabuklu yemişler; kesin oran: NEEDS_VERIFICATION)',
    rawMaterial: 'İspir dut şırası ve yerli ceviz içi (varyanta göre)',
    productionMethod: 'Doğal kurutulmuş İspir dut pestilinin geleneksel iç harçla sarma veya muska formunda katlanması.',
    productionSteps: [
      'Geleneksel İspir yaprak dut pestilinin hazırlanması',
      'Ürüne özgü taze iç harcın (ceviz / fındık / hindistan cevizi) yerleştirilmesi',
      'Sarma veya muska formunda özenle şekillendirme ve paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Geleneksel sarma/muska formu', 'Glikoz şurubu içermez', 'Alerjen: Süt, gluten, ceviz/kuruyemiş'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru, doğrudan güneş görmeyen yerde kapalı ambalajda saklayınız.',
    servingSuggestions: [
      'Kahve ve çay ikramlarında geleneksel yöresel tatlı alternatifi olarak',
      'Özel günlerde misafir ve hediyelik sunumlarında',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir dut pestilinin ince dokusunu yerli ceviz ve yöresel harçlarla buluşturan el emeği PEKEFE pestil çeşitleri.",
    allowedClaims: ['El emeği sarma/muska İspir dut pestili', 'Glikoz şurubu içermez'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'varyant içeriğini karıştırmak (örn. Hindistan cevizli üründe sadece ceviz göstermek)',
      'glütensiz iddiası',
      'resmî coğrafi işaretli',
    ],
  },

  'dut-komesi': {
    productGroup: 'dut-komesi',
    ingredients: 'İpe dizili yerli ceviz içi, İspir dut şırası herlesi (Alerjen: ceviz, süt, gluten — kesin oran: NEEDS_VERIFICATION)',
    rawMaterial: 'İspir dut şırası ve yerli ceviz içi',
    productionMethod: 'İpe dizilmiş cevizlerin dut şırası herlesine katmanlı olarak batırılıp doğal koşullarda kurutulması.',
    productionSteps: [
      'Yerli ceviz içlerinin ipe özenle dizilmesi',
      'Dut şırası herlesine geleneksel usulle batırma (katman oluşturma)',
      'Askıda doğal kurutma ve dinlendirme',
      'Hijyenik kesim ve paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Geleneksel ipe dizili cevizli köme', 'Glikoz şurubu içermez'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve hava almayan kapta/ambalajda muhafaza ediniz.',
    servingSuggestions: ['Dilimlenerek çay veya kahve yanında servis edilir'],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir'de kuşaklardır ipe dizilen cevizlerin saf dut herlesiyle buluştuğu geleneksel PEKEFE İspir Dut Kömesi.",
    allowedClaims: ['Geleneksel İspir cevizli dut kömesi', 'Glikoz şurubu ve koruyucu içermez'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'Tek Çekim köme ile katman yapısını karıştırmak', 'resmî coğrafi işaretli'],
  },

  'tek-cekim-dut-komesi': {
    productGroup: 'tek-cekim-dut-komesi',
    ingredients: 'İpe dizili bol yerli ceviz içi, ince katman İspir dut şırası herlesi (Alerjen: ceviz, süt, gluten — kesin oran: NEEDS_VERIFICATION)',
    rawMaterial: 'Yerli ceviz içi ve İspir dut şırası',
    productionMethod: 'İpe dizilmiş cevizlerin dut herlesine tek kat (tek çekim) batırılarak cevizin ön planda tutulduğu ince kaplamalı doğal kurutma.',
    productionSteps: [
      'Seçilmiş ceviz içlerinin ipe dizilmesi',
      'Dut herlesine yalnızca tek kat (tek çekim) batırılması',
      'Doğal ortamda kurutma ve paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Tek çekim ince kaplama', 'Ceviz oranı ön planda', 'Glikoz şurubu içermez'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve kapalı ambalajda saklayınız.',
    servingSuggestions: ['Yoğun ceviz tadı sevenler için çay ve kahve eşliğinde'],
    productionPhotos: [],
    verifiedBrandStory:
      "Cevizin lezzetini incecik tek kat dut herlesiyle dengeleyen ustalık işi PEKEFE Tek Çekim Dut Kömesi.",
    allowedClaims: ['Tek çekim ince dut kaplaması', 'Ceviz tadını ön plana çıkaran geleneksel köme'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'kalın çok katlı köme gibi tarif etmek', 'resmî coğrafi işaretli'],
  },

  'dut-kurusu': {
    productGroup: 'dut-kurusu',
    ingredients: '%100 İspir beyaz veya kara dut kurusu (kükürtsüz, ilave şekersiz)',
    rawMaterial: 'İspir dutu (beyaz veya kara dut)',
    productionMethod: 'Mevsiminde toplanan olgun İspir dutlarının doğal güneş altında kurutulması.',
    productionSteps: [
      'Olgun İspir dutlarının toplanması',
      'Kükürt veya koruyucu kullanmadan İspir güneşinde doğal kurutma',
      'Eleme, temizleme ve paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Kükürtsüz', 'İlave şekersiz', 'Güneşte doğal kurutma'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve nemsiz ortamda ağzı kapalı saklayınız.',
    servingSuggestions: ['Sade doğal atıştırmalık olarak', 'Yulaf, yoğurt veya bitki çayı eşliğinde'],
    productionPhotos: [],
    verifiedBrandStory:
      "Çoruh Vadisi'nin güneşli yaz günlerinde mevsiminde toplanıp doğal olarak kurutulan PEKEFE İspir Dut Kurusu.",
    allowedClaims: ['Kükürtsüz ve ilave şekersiz doğal kurutma', 'İspir yöresi doğal dut kurusu'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'resmî coğrafi işaretli'],
  },

  'ispir-seker-fasulyesi': {
    productGroup: 'ispir-seker-fasulyesi',
    ingredients: '%100 Hakiki İspir Şeker Fasulyesi (katkısız kuru bakliyat)',
    rawMaterial: 'İspir şeker fasulyesi (yerel tohum)',
    productionMethod: "İspir'in yüksek rakımlı verimli tarlalarında doğal yetiştirme, hasat, kurutma ve özenli eleme.",
    productionSteps: [
      "İspir'in yüksek rakımlı tarlalarında ekim ve doğal sulama",
      'Mevsiminde hasat ve harmanlama',
      'İnce kabuklu sağlıklı tanelerin elenmesi ve paketlenmesi',
    ],
    geographicalOrigin: 'İspir / Erzurum (Resmî Coğrafi İşaretli)',
    technicalSpecs: ['Resmî Coğrafi İşaretli', 'İnce kabuklu', 'Pişerken kabuk atmayan yapı', 'Kolay pişer'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru, nemsiz ve doğrudan güneş ışığı almayan ortamda bez torba veya kavanozda saklayınız.',
    servingSuggestions: [
      'Bir gece önceden ıslatılarak geleneksel kuru fasulye yemeğinde',
      'Kısık ateşte ağır pişirilerek pilav ve turşu eşliğinde',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "Erzurum İspir'in yüksek rakımı ve toprağının armağanı olan Coğrafi İşaretli İspir Şeker Fasulyesi, ince kabuğu ve pişerken dağılmayan dokusuyla Anadolu mutfağının en seçkin bakliyatlarındandır.",
    allowedClaims: [
      'Coğrafi İşaretli hakiki İspir Şeker Fasulyesi',
      'İnce kabuklu, pişerken kabuk atmayan ve kolay pişen yapı',
      'Yeni mahsul özenle elenmiş taneler',
    ],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'dut şırası / güneşte yoğunlaştırma / tatlı ifadeleri',
    ],
  },

  'ispir-cevizi': {
    productGroup: 'ispir-cevizi',
    ingredients: '%100 Yerli İspir Cevizi (ince kabuklu veya iç ceviz)',
    rawMaterial: 'İspir cevizi',
    productionMethod: 'Mevsiminde hasat edilen yerli İspir cevizlerinin doğal kurutulması ve ayıklanması.',
    productionSteps: [
      'Mevsiminde İspir ceviz ağaçlarından hasat',
      'Yeşil kabuktan ayırma ve gölge/havalı ortamda doğal kurutma',
      'Kalite seçimi ve paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Yerli İspir cevizi', 'Doğal yağlı ve dolgun iç yapı'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve nemsiz ortamda muhafaza ediniz (iç ceviz için buzdolabı önerilir).',
    servingSuggestions: ['Kahvaltılarda, tatlı/hamur işlerinde veya sade atıştırmalık olarak'],
    productionPhotos: [],
    verifiedBrandStory:
      "Çoruh Vadisi'nin serin yayla ikliminde yetişen dolgun ve aromatik yerli İspir cevizi.",
    allowedClaims: ['Yerli İspir cevizi', 'Dolgun ve doğal aromalı iç yapı'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'beyin hastalıklarını önler', 'resmî coğrafi işaretli'],
  },

  'ispir-kuru-kaymak': {
    productGroup: 'ispir-kuru-kaymak',
    ingredients: 'Yayla sütü kaymağı (Alerjen: süt — kesin etiket doğrulaması: NEEDS_VERIFICATION)',
    rawMaterial: 'Erzurum İspir yayla sütü',
    productionMethod: 'Yayla sütünden geleneksel yöntemle elde edilen kaymağın kurutulması.',
    productionSteps: [
      'İspir yayla sütlerinden geleneksel yöntemle kaymak elde edilmesi',
      'Geleneksel usulle kurutma ve dinlendirme',
      'Özenli soğuk/korumalı ambalajlama',
    ],
    geographicalOrigin: 'İspir / Erzurum yaylaları',
    technicalSpecs: ['Yayla sütü kaymağı', 'Katkısız geleneksel kurutma', 'Alerjen: Süt içerir'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin ortamda / buzdolabında muhafaza ediniz (kesin raf ömrü etiketten kontrol edilmelidir).',
    servingSuggestions: [
      'Kahvaltıda bal veya dut gün pekmezi eşliğinde',
      'Sıcak ekmek veya yöresel kete ile',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir yaylalarının zengin florasından beslenen sütlerden geleneksel ustalıkla hazırlanan PEKEFE İspir Kuru Kaymak.",
    allowedClaims: ['İspir yayla sütünden geleneksel kuru kaymak', 'Katkısız ve yoğun süt aroması'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'dut şırası / güneşte pekmez yoğunlaştırma',
      'resmî coğrafi işaretli',
    ],
  },

  'ispir-horis': {
    productGroup: 'ispir-horis',
    ingredients: 'Civil peyniri, süt kaymağı, un ve tuz (Alerjen: süt ve gluten — kesin etiket doğrulaması: NEEDS_VERIFICATION)',
    rawMaterial: 'Civil peyniri ve süt kaymağı',
    productionMethod:
      'Süt kaymağı ve unun özenle kavrulmasının ardından tel tel ayrılmış civil peynirinin eklenerek geleneksel lifli kıvamda pişirilmesi.',
    productionSteps: [
      'Süt kaymağı ve unun kısık ateşte özenle kavrulması',
      'Tel tel ayrılmış civil peynirinin karışıma eklenmesi',
      'Hafif tuzlu, lif lif uzayan karakteristik kıvama ulaştırılması',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: [
      'TATLI DEĞİLDİR — hafif tuzlu kahvaltılık',
      'Hafif ısıtıldığında lif lif uzayan doku',
      'Alerjen: Süt ve gluten (buğday) içerir',
    ],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Buzdolabında (+4°C) muhafaza ediniz; kesin son tüketim tarihi için ürün etiketini kontrol ediniz.',
    servingSuggestions: [
      'Tüketmeden önce tavada hafifçe ısıtarak lif lif uzayan dokusuyla sıcak servis ediniz',
      'Kahvaltıda sıcak ekmek, kete ve yöresel kahvaltılıklar eşliğinde',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "Her helva tatlı değildir. İspir mutfak kültürünün unutulmaya yüz tutmuş özel mirası Horis (İspir Peynir Helvası), civil peyniri ve süt kaymağının birleşimiyle kahvaltı sofralarına eşsiz bir tuzlu lezzet katar.",
    allowedClaims: [
      'Her helva tatlı değildir — hafif tuzlu geleneksel İspir kahvaltılığı',
      'Hafif ısıtıldığında lif lif uzayan civil peynirli eşsiz kıvam',
      'İspir mutfak kültürünün özel yöresel mirası',
    ],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'tatlı / tatlısı / şerbetli / çay yanı tatlısı',
      'resmî coğrafi işaretli (PEKEFE ürünü için tescil doğrulaması yapılmadan kullanılamaz)',
      'dut şırası / güneşte kurutma',
    ],
  },

  'ispir-asma': {
    productGroup: 'ispir-asma',
    ingredients: '%100 İspir yöresi kuru meyve — Ekşi veya Tatlı Aşma (kükürtsüz, ilave şekersiz)',
    rawMaterial: 'İspir yöresi meyvesi (kesin tür ayrımı: NEEDS_VERIFICATION)',
    productionMethod: 'Mevsiminde toplanan meyvelerin kükürt kullanmadan İspir güneşinde doğal olarak kurutulması.',
    productionSteps: [
      'Mevsiminde meyvelerin toplanması ve ayıklanması',
      'Kükürtsüz ve ilave şekersiz şekilde İspir güneşinde doğal kurutma',
      'Temizleme ve hijyenik paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Kükürtsüz', 'İlave şekersiz', 'Güneşte doğal kurutma'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Serin, kuru ve kapalı ambalajda saklayınız.',
    servingSuggestions: [
      'Geleneksel hoşaf ve komposto yapımında',
      'Doğal kuru meyve atıştırmalığı olarak veya yöresel yemeklerde',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir'in yaz güneşinde kükürt kullanmadan kurutulan geleneksel Ekşi ve Tatlı Aşma çeşitleri, Anadolu mutfağının doğal meyve mirasını yaşatır.",
    allowedClaims: ['Kükürtsüz ve ilave şekersiz güneş kurusu', 'Geleneksel İspir aşması'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'zayıflatır', 'resmî coğrafi işaretli'],
  },

  'ispir-dag-reyhani': {
    productGroup: 'ispir-dag-reyhani',
    ingredients: '%100 Doğal İspir Dağ Reyhanı (mor reyhan)',
    rawMaterial: 'İspir yüksek rakım dağ reyhanı',
    productionMethod: 'Uçucu doğal aromasının ve renginin korunması için gölgede doğal kurutma.',
    productionSteps: [
      'Yüksek rakımlı İspir bahçe/yaylalarından mevsiminde hasat',
      'Güneşin yakıcı etkisinden uzak, gölgede doğal kurutma',
      'Taze aromayı koruyan özenli paketleme',
    ],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['Gölgede doğal kurutma', 'Yoğun uçucu aroma', 'Katkısız'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Işık almayan, serin ve kuru ortamda ağzı kapalı cam kavanozda saklayınız.',
    servingSuggestions: [
      'Geleneksel reyhan şerbeti ve bitki çayı hazırlığında',
      'Çorba, yemek ve salatalarda doğal yöresel baharat olarak',
    ],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir'in yüksek rakımlı temiz havasında yetişip gölgede kurutularak doğal kokusunu koruyan PEKEFE Dağ Reyhanı.",
    allowedClaims: ['Gölgede doğal kurutulmuş İspir Dağ Reyhanı', 'Yoğun doğal aroma ve katkısız paketleme'],
    forbiddenClaims: [
      ...COMMON_FORBIDDEN,
      'güneşte kurutuldu / güneşte yoğunlaştırıldı',
      'tatlı / dut şırası',
      'resmî coğrafi işaretli',
    ],
  },

  'ispir-ham-bal': {
    productGroup: 'ispir-ham-bal',
    ingredients: '%100 Saf Yayla Çiçek Balı (kesin polen/analiz bilgisi: NEEDS_VERIFICATION)',
    rawMaterial: 'Erzurum İspir yüksek yayla florası nektarı',
    productionMethod: 'NEEDS_VERIFICATION',
    productionSteps: ['NEEDS_VERIFICATION'],
    geographicalOrigin: 'İspir / Erzurum yaylaları',
    technicalSpecs: ['Katkısız yayla balı (analiz raporu: NEEDS_VERIFICATION)'],
    brixValue: 'NEEDS_VERIFICATION',
    brixSource: 'UNKNOWN',
    hmfValue: 'NEEDS_VERIFICATION',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'Oda sıcaklığında (18–24°C), doğrudan güneş ışığından uzak saklayınız. 1 yaşından küçük bebeklere bal verilmemelidir.',
    servingSuggestions: ['Kahvaltıda sade, kuru kaymak veya tereyağı eşliğinde; ahşap kaşıkla servis ediniz'],
    productionPhotos: [],
    verifiedBrandStory:
      "İspir'in yüksek yayla florasından sofralara ulaşan PEKEFE yöresel bal seçkisi.",
    allowedClaims: ['Erzurum İspir yayla balı', 'Doğal ve katkısız'],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'arı körüğü', 'resmî coğrafi işaretli'],
  },

  other: {
    productGroup: 'other',
    ingredients: 'NEEDS_VERIFICATION',
    rawMaterial: 'NEEDS_VERIFICATION',
    productionMethod: 'NEEDS_VERIFICATION',
    productionSteps: ['NEEDS_VERIFICATION'],
    geographicalOrigin: 'İspir / Erzurum',
    technicalSpecs: ['NEEDS_VERIFICATION'],
    brixValue: 'UNKNOWN',
    brixSource: 'UNKNOWN',
    hmfValue: 'UNKNOWN',
    hmfSource: 'UNKNOWN',
    nutritionFacts: 'NEEDS_VERIFICATION',
    storageConditions: 'NEEDS_VERIFICATION',
    servingSuggestions: ['NEEDS_VERIFICATION'],
    productionPhotos: [],
    verifiedBrandStory:
      "PEKEFE Geleneksel Ürünler, 2014'ten bu yana İspir ve Çoruh Vadisi'nin seçkin yöresel ürünlerini özenle sofralarınıza ulaştırır.",
    allowedClaims: ["İspir'den gelen geleneksel PEKEFE kalitesi"],
    forbiddenClaims: [...COMMON_FORBIDDEN, 'odun ateşi / bakır kazan', 'resmî coğrafi işaretli'],
  },
};

export function classifyProductGroup(name: string, category = ''): ProductTruthGroup {
  const probe = `${name} ${category}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir\s*helva)/i.test(probe)) return 'ispir-horis';
  if (/fasulye/i.test(probe)) return 'ispir-seker-fasulyesi';
  if (/kuru\s*kaymak|kaymak/i.test(probe)) return 'ispir-kuru-kaymak';
  if (/reyhan/i.test(probe)) return 'ispir-dag-reyhani';
  if (/aşma|asma/i.test(probe)) return 'ispir-asma';
  if (/\bbal\b|çiçek\s*bal|petek\s*bal/i.test(probe)) return 'ispir-ham-bal';
  if (/tek\s*çekim|tek\s*cekim/i.test(probe) && /(köme|kome|sucuk)/i.test(probe)) return 'tek-cekim-dut-komesi';
  if (/(köme|kome|cevizli\s*sucuk)/i.test(probe)) return 'dut-komesi';
  if (/pestil/i.test(probe)) {
    return /(ceviz|fındık|findik|sarma|muska|hindistan|fıstık|fistik)/i.test(probe)
      ? 'cevizli-dut-pestili'
      : 'sade-dut-pestili';
  }
  if (/dut\s*kurusu|kuru\s*dut|beyaz\s*dut\s*kuru|kara\s*dut\s*kuru/i.test(probe)) return 'dut-kurusu';
  if (/ceviz/i.test(probe)) return 'ispir-cevizi';
  if (/karadut/i.test(probe) && /pekmez/i.test(probe)) return 'karadut-pekmezi';
  if (/(gün\s*pekmez|gun\s*pekmez)/i.test(probe)) return 'dut-gun-pekmezi';
  if (/pekmez/i.test(probe)) return 'dut-pekmezi';
  return 'other';
}

function stripHtml(str = ''): string {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectProductImages(product: any): string[] {
  const list: string[] = [];
  if (product?.image && typeof product.image === 'string') list.push(product.image);
  if (Array.isArray(product?.images)) {
    for (const img of product.images) {
      if (typeof img === 'string' && img.trim() && !list.includes(img.trim())) {
        list.push(img.trim());
      }
    }
  }
  return list;
}

function computeVerificationAudit(card: Omit<ProductTruthRecord, 'verificationStatus' | 'needsVerificationFields'>): {
  verificationStatus: VerificationStatus;
  needsVerificationFields: string[];
} {
  const needs: string[] = [];
  const checkStr = (field: string, val: string) => {
    const v = String(val || '').trim();
    if (!v || /NEEDS_VERIFICATION/i.test(v)) needs.push(field);
  };
  const checkArr = (field: string, arr: string[]) => {
    if (!Array.isArray(arr) || arr.length === 0 || arr.some((x) => /NEEDS_VERIFICATION/i.test(String(x)))) {
      needs.push(field);
    }
  };

  checkStr('ingredients', card.ingredients);
  checkStr('rawMaterial', card.rawMaterial);
  checkStr('productionMethod', card.productionMethod);
  checkArr('productionSteps', card.productionSteps);
  checkStr('brixValue', card.brixValue);
  checkStr('hmfValue', card.hmfValue);
  checkStr('nutritionFacts', card.nutritionFacts);
  checkStr('storageConditions', card.storageConditions);
  checkArr('servingSuggestions', card.servingSuggestions);

  const criticalMissing = ['ingredients', 'productionMethod'].some((k) => needs.includes(k));
  const verificationStatus: VerificationStatus =
    needs.length === 0 ? 'VERIFIED' : criticalMissing ? 'NEEDS_VERIFICATION' : 'PARTIAL';

  return { verificationStatus, needsVerificationFields: needs };
}

function readLocalTruthStore(): Record<string, Partial<ProductTruthRecord>> {
  try {
    if (fs.existsSync(LOCAL_TRUTH_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_TRUTH_PATH, 'utf-8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function writeLocalTruthStore(map: Record<string, Partial<ProductTruthRecord>>): void {
  try {
    const dir = path.dirname(LOCAL_TRUTH_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_TRUTH_PATH, JSON.stringify(map, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[PRODUCT TRUTH] Local write warning:', err);
  }
}

/**
 * Canlı MySQL (InnoDB) veritabanında product_truth_cards tablosu yoksa geriye dönük uyumlu
 * ve yıkıcı olmayan şekilde otomatik oluşturur.
 */
export async function ensureProductTruthTable(): Promise<void> {
  if (_ensuredTruthTable) return;
  try {
    await withTimeout(
      prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS \`product_truth_cards\` (
          \`id\` VARCHAR(191) NOT NULL,
          \`product_id\` VARCHAR(191) NOT NULL,
          \`product_group\` VARCHAR(191) NOT NULL DEFAULT 'other',
          \`short_description\` TEXT NULL,
          \`long_description\` LONGTEXT NULL,
          \`ingredients\` TEXT NOT NULL,
          \`raw_material\` TEXT NOT NULL,
          \`production_method\` TEXT NOT NULL,
          \`production_steps\` JSON NOT NULL,
          \`geographical_origin\` VARCHAR(191) NOT NULL DEFAULT 'İspir / Erzurum',
          \`technical_specs\` JSON NOT NULL,
          \`brix_value\` VARCHAR(191) NOT NULL DEFAULT 'NEEDS_VERIFICATION',
          \`brix_source\` VARCHAR(191) NOT NULL DEFAULT 'UNKNOWN',
          \`hmf_value\` VARCHAR(191) NOT NULL DEFAULT 'NEEDS_VERIFICATION',
          \`hmf_source\` VARCHAR(191) NOT NULL DEFAULT 'UNKNOWN',
          \`nutrition_facts\` TEXT NOT NULL,
          \`storage_conditions\` TEXT NOT NULL,
          \`serving_suggestions\` JSON NOT NULL,
          \`production_photos\` JSON NOT NULL,
          \`verified_brand_story\` LONGTEXT NOT NULL,
          \`allowed_claims\` JSON NOT NULL,
          \`forbidden_claims\` JSON NOT NULL,
          \`verification_status\` VARCHAR(64) NOT NULL DEFAULT 'PARTIAL',
          \`verified_by\` VARCHAR(191) NULL,
          \`verified_at\` DATETIME(3) NULL,
          \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`product_truth_cards_product_id_key\` (\`product_id\`),
          KEY \`product_truth_cards_product_group_idx\` (\`product_group\`),
          KEY \`product_truth_cards_verification_status_idx\` (\`verification_status\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `),
      2500,
      null
    );
    _ensuredTruthTable = true;
  } catch (err) {
    console.warn('[PRODUCT TRUTH] Table ensure skipped (fallback active):', err);
  }
}

async function loadAllDbTruthOverrides(): Promise<Map<string, any>> {
  const map = new Map<string, any>();
  try {
    await ensureProductTruthTable();
    const rows: any = await withTimeout(
      prisma.$queryRawUnsafe(`SELECT * FROM \`product_truth_cards\``),
      2000,
      null
    );
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (r?.product_id) map.set(String(r.product_id), r);
      }
    }
  } catch {}
  return map;
}

function parseJsonArray(val: any, fallback: string[]): string[] {
  if (Array.isArray(val)) return val.map((x) => String(x));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x));
    } catch {}
  }
  return fallback;
}

function mergeProductWithTruth(product: any, dbRow?: any, localOverride?: Partial<ProductTruthRecord>): ProductTruthRecord {
  const productId = String(product.id);
  const productName = String(product.name || '');
  const productSlug = String(product.slug || product.id);
  const productCategory = String(product.category || 'İspir Yöresel Ürünler');
  const group: ProductTruthGroup =
    (dbRow?.product_group as ProductTruthGroup) ||
    (localOverride?.productGroup as ProductTruthGroup) ||
    classifyProductGroup(productName, productCategory);

  const bp = GROUP_BLUEPRINTS[group] || GROUP_BLUEPRINTS.other;
  const cleanShort = stripHtml(product.shortDesc || product.seoDesc || product.desc || '').slice(0, 260);
  const cleanLong = stripHtml(product.desc || product.shortDesc || '');

  const base: Omit<ProductTruthRecord, 'verificationStatus' | 'needsVerificationFields'> = {
    productId,
    productName,
    productSlug,
    productCategory,
    productGroup: group,
    shortDescription: dbRow?.short_description || localOverride?.shortDescription || cleanShort || `${productName} — Erzurum İspir geleneksel yöresel ürünü.`,
    longDescription: dbRow?.long_description || localOverride?.longDescription || cleanLong || cleanShort || 'NEEDS_VERIFICATION',
    ingredients: dbRow?.ingredients || localOverride?.ingredients || bp.ingredients,
    rawMaterial: dbRow?.raw_material || localOverride?.rawMaterial || bp.rawMaterial,
    productionMethod: dbRow?.production_method || localOverride?.productionMethod || bp.productionMethod,
    productionSteps: dbRow ? parseJsonArray(dbRow.production_steps, bp.productionSteps) : localOverride?.productionSteps || bp.productionSteps,
    geographicalOrigin: dbRow?.geographical_origin || localOverride?.geographicalOrigin || bp.geographicalOrigin,
    technicalSpecs: dbRow ? parseJsonArray(dbRow.technical_specs, bp.technicalSpecs) : localOverride?.technicalSpecs || bp.technicalSpecs,
    brixValue: dbRow?.brix_value || localOverride?.brixValue || bp.brixValue,
    brixSource: dbRow?.brix_source || localOverride?.brixSource || bp.brixSource,
    hmfValue: dbRow?.hmf_value || localOverride?.hmfValue || bp.hmfValue,
    hmfSource: dbRow?.hmf_source || localOverride?.hmfSource || bp.hmfSource,
    nutritionFacts: dbRow?.nutrition_facts || localOverride?.nutritionFacts || bp.nutritionFacts,
    storageConditions: dbRow?.storage_conditions || localOverride?.storageConditions || bp.storageConditions,
    servingSuggestions: dbRow
      ? parseJsonArray(dbRow.serving_suggestions, bp.servingSuggestions)
      : localOverride?.servingSuggestions || bp.servingSuggestions,
    productImages: collectProductImages(product), // HER ZAMAN canlı Product kaynağından gelir (ürün karışmaz)
    productionPhotos: dbRow
      ? parseJsonArray(dbRow.production_photos, bp.productionPhotos)
      : localOverride?.productionPhotos || bp.productionPhotos,
    verifiedBrandStory: dbRow?.verified_brand_story || localOverride?.verifiedBrandStory || bp.verifiedBrandStory,
    allowedClaims: dbRow ? parseJsonArray(dbRow.allowed_claims, bp.allowedClaims) : localOverride?.allowedClaims || bp.allowedClaims,
    forbiddenClaims: dbRow ? parseJsonArray(dbRow.forbidden_claims, bp.forbiddenClaims) : localOverride?.forbiddenClaims || bp.forbiddenClaims,
    verifiedBy: dbRow?.verified_by || localOverride?.verifiedBy || null,
    verifiedAt: dbRow?.verified_at ? new Date(dbRow.verified_at).toISOString() : localOverride?.verifiedAt || null,
    updatedAt: dbRow?.updated_at ? new Date(dbRow.updated_at).toISOString() : localOverride?.updatedAt,
  };

  const audit = computeVerificationAudit(base);
  return {
    ...base,
    verificationStatus: audit.verificationStatus,
    needsVerificationFields: audit.needsVerificationFields,
  };
}

/**
 * Veritabanındaki tüm aktif ürünler için bağımsız 20 alanlı Product Truth kartlarını döndürür.
 */
export async function listAllProductTruthCards(): Promise<ProductTruthRecord[]> {
  const [products, dbOverrides] = await Promise.all([
    getPublishedProductsServer().catch(() => []),
    loadAllDbTruthOverrides(),
  ]);
  const localStore = readLocalTruthStore();

  return (products || []).map((p: any) => {
    const id = String(p.id);
    return mergeProductWithTruth(p, dbOverrides.get(id), localStore[id]);
  });
}

/**
 * Seçilen tek bir Product ID için doğrulanmış Ürün Bilgi Kartını döndürür.
 * Ürün değiştirildiğinde eski ürünün hiçbir verisi yeni ürüne taşınmaz.
 */
export async function getProductTruthById(productId: string): Promise<ProductTruthRecord | null> {
  const products = await getPublishedProductsServer().catch(() => []);
  const target = (products || []).find(
    (p: any) => String(p.id) === String(productId) || String(p.slug) === String(productId)
  );
  if (!target) return null;

  const dbOverrides = await loadAllDbTruthOverrides();
  const localStore = readLocalTruthStore();
  const id = String(target.id);
  return mergeProductWithTruth(target, dbOverrides.get(id), localStore[id]);
}

/**
 * Yönetici tarafından doğrulanan veya güncellenen Product Truth alanlarını MySQL (InnoDB) + yerel yedeğe kaydeder.
 */
export async function upsertProductTruthCard(
  productId: string,
  patch: Partial<ProductTruthRecord>,
  actorEmail?: string | null
): Promise<ProductTruthRecord | null> {
  const existing = await getProductTruthById(productId);
  if (!existing) return null;

  const nextBase: Omit<ProductTruthRecord, 'verificationStatus' | 'needsVerificationFields'> = {
    ...existing,
    ...patch,
    // Product ID, Ad ve Ürün Görselleri her zaman ana Product kaydına bağlı kalır
    productId: existing.productId,
    productName: existing.productName,
    productSlug: existing.productSlug,
    productCategory: existing.productCategory,
    productImages: existing.productImages,
    verifiedBy: actorEmail || existing.verifiedBy || 'admin',
    verifiedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const audit = computeVerificationAudit(nextBase);
  const finalCard: ProductTruthRecord = {
    ...nextBase,
    verificationStatus: audit.verificationStatus,
    needsVerificationFields: audit.needsVerificationFields,
  };

  // 1. Yerel JSON yedeğe yaz
  const localStore = readLocalTruthStore();
  localStore[finalCard.productId] = finalCard;
  writeLocalTruthStore(localStore);

  // 2. MySQL InnoDB product_truth_cards tablosuna güvenli UPSERT
  try {
    await ensureProductTruthTable();
    const id = `ptc_${finalCard.productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)}`;
    await withTimeout(
      prisma.$executeRawUnsafe(
        `INSERT INTO \`product_truth_cards\` (
          \`id\`, \`product_id\`, \`product_group\`, \`short_description\`, \`long_description\`,
          \`ingredients\`, \`raw_material\`, \`production_method\`, \`production_steps\`,
          \`geographical_origin\`, \`technical_specs\`, \`brix_value\`, \`brix_source\`,
          \`hmf_value\`, \`hmf_source\`, \`nutrition_facts\`, \`storage_conditions\`,
          \`serving_suggestions\`, \`production_photos\`, \`verified_brand_story\`,
          \`allowed_claims\`, \`forbidden_claims\`, \`verification_status\`, \`verified_by\`, \`verified_at\`
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(3))
        ON DUPLICATE KEY UPDATE
          \`product_group\` = VALUES(\`product_group\`),
          \`short_description\` = VALUES(\`short_description\`),
          \`long_description\` = VALUES(\`long_description\`),
          \`ingredients\` = VALUES(\`ingredients\`),
          \`raw_material\` = VALUES(\`raw_material\`),
          \`production_method\` = VALUES(\`production_method\`),
          \`production_steps\` = VALUES(\`production_steps\`),
          \`geographical_origin\` = VALUES(\`geographical_origin\`),
          \`technical_specs\` = VALUES(\`technical_specs\`),
          \`brix_value\` = VALUES(\`brix_value\`),
          \`brix_source\` = VALUES(\`brix_source\`),
          \`hmf_value\` = VALUES(\`hmf_value\`),
          \`hmf_source\` = VALUES(\`hmf_source\`),
          \`nutrition_facts\` = VALUES(\`nutrition_facts\`),
          \`storage_conditions\` = VALUES(\`storage_conditions\`),
          \`serving_suggestions\` = VALUES(\`serving_suggestions\`),
          \`production_photos\` = VALUES(\`production_photos\`),
          \`verified_brand_story\` = VALUES(\`verified_brand_story\`),
          \`allowed_claims\` = VALUES(\`allowed_claims\`),
          \`forbidden_claims\` = VALUES(\`forbidden_claims\`),
          \`verification_status\` = VALUES(\`verification_status\`),
          \`verified_by\` = VALUES(\`verified_by\`),
          \`verified_at\` = NOW(3)`,
        id,
        finalCard.productId,
        finalCard.productGroup,
        finalCard.shortDescription,
        finalCard.longDescription,
        finalCard.ingredients,
        finalCard.rawMaterial,
        finalCard.productionMethod,
        JSON.stringify(finalCard.productionSteps),
        finalCard.geographicalOrigin,
        JSON.stringify(finalCard.technicalSpecs),
        finalCard.brixValue,
        finalCard.brixSource,
        finalCard.hmfValue,
        finalCard.hmfSource,
        finalCard.nutritionFacts,
        finalCard.storageConditions,
        JSON.stringify(finalCard.servingSuggestions),
        JSON.stringify(finalCard.productionPhotos),
        finalCard.verifiedBrandStory,
        JSON.stringify(finalCard.allowedClaims),
        JSON.stringify(finalCard.forbiddenClaims),
        finalCard.verificationStatus,
        finalCard.verifiedBy || 'admin'
      ),
      2500,
      null
    );
  } catch (err) {
    console.warn('[PRODUCT TRUTH] MySQL upsert warning (local backup saved):', err);
  }

  return finalCard;
}

/**
 * AI içerik ve görsel motoru için YALNIZCA doğrulanmış alanları içeren kompakt Product Truth bloğu üretir.
 * UNKNOWN / NEEDS_VERIFICATION alanları açıkça "UYDURMA / ATLA" olarak işaretler.
 */
export function buildProductTruthPromptBlock(card: ProductTruthRecord): string {
  const safeVal = (v: string) => (/^(UNKNOWN|NEEDS_VERIFICATION)$/i.test(String(v || '').trim()) ? 'DOĞRULANMADI (ASLA UYDURMA, METNE YAZMA)' : v);
  return [
    `[DOĞRULANMIŞ ÜRÜN BİLGİ KARTI — PRODUCT ID: ${card.productId}]`,
    `Ürün Adı: ${card.productName}`,
    `Ürün Grubu: ${card.productGroup}`,
    `Coğrafi Köken: ${card.geographicalOrigin}`,
    `Hammadde: ${safeVal(card.rawMaterial)}`,
    `İçindekiler: ${safeVal(card.ingredients)}`,
    `Üretim Yöntemi: ${safeVal(card.productionMethod)}`,
    `Teknik Özellikler: ${card.technicalSpecs.join(' · ')}`,
    `Brix: ${safeVal(card.brixValue)}${card.brixSource !== 'UNKNOWN' ? ` (Kaynak: ${card.brixSource})` : ''}`,
    `HMF: ${safeVal(card.hmfValue)}${card.hmfSource !== 'UNKNOWN' ? ` (Kaynak: ${card.hmfSource})` : ''}`,
    `Besin Değerleri: ${safeVal(card.nutritionFacts)}`,
    `Saklama Koşulları: ${safeVal(card.storageConditions)}`,
    `Tüketim Önerileri: ${card.servingSuggestions.filter((s) => !/NEEDS_VERIFICATION/i.test(s)).join(' | ') || 'DOĞRULANMADI'}`,
    `Doğrulanmış Hikâye: ${card.verifiedBrandStory}`,
    `KULLANILABİLECEK İFADELER: ${card.allowedClaims.join(' | ')}`,
    `KESİN YASAKLI İFADELER (BU ÜRÜN İÇİN ASLA KULLANMA): ${card.forbiddenClaims.join(' | ')}`,
  ].join('\n');
}
