/**
 * PEKEFE Premium SEO & Conversion Blog Library
 * - %100 PEKEFE Marka Anayasası uyumlu (asla "odun ateşi", "bakır kazan", "arı körüğü", "vakumlu düşük ısı" içermez)
 * - %100 doğrulanmış yerel PEKEFE kapak görselleri (public/ içinde mevcut)
 * - %100 çalışan canlı ürün + kategori satın alma linkleri (asla /products/ 404 linki içermez)
 * - H2/H3 SEO hiyerarşisi, Sıkça Sorulan Sorular (SSS) ve yüksek dönüşümlü PEKEFE CTA kutuları
 */

export interface LiveProductRef {
  id: string;
  name: string;
  slug: string;
  category?: string;
}

export interface PremiumBlogRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  image: string;
  metaDesc: string;
  content: string;
  isFeatured: boolean;
  isActive: boolean;
}

function findProductUrl(
  products: LiveProductRef[],
  patterns: RegExp[],
  fallbackCategoryUrl: string
): string {
  for (const rx of patterns) {
    const match = products.find((p) => {
      const hay = `${p.name || ''} ${p.slug || ''}`.toLocaleLowerCase('tr-TR');
      return rx.test(hay) && p.slug;
    });
    if (match?.slug) {
      return `/urun/${match.slug}`;
    }
  }
  return fallbackCategoryUrl;
}

function ctaBox(params: {
  eyebrow: string;
  title: string;
  desc: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}): string {
  const secondaryBtn =
    params.secondaryLabel && params.secondaryHref
      ? `<a href="${params.secondaryHref}" style="display:inline-block;background-color:#b45309;color:#ffffff;padding:12px 22px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;margin:6px;">${params.secondaryLabel}</a>`
      : '';

  return `<div style="background:linear-gradient(135deg,#fdf8f6 0%,#fffbeb 100%);border:1.5px solid #e7d5cc;padding:24px;border-radius:18px;margin:28px 0;text-align:center;">
  <p style="margin:0 0 6px 0;font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#b45309;">${params.eyebrow}</p>
  <h3 style="color:#6b1d2f;margin:0 0 10px 0;font-size:20px;line-height:1.3;">${params.title}</h3>
  <p style="color:#475569;font-size:14px;line-height:1.65;max-width:580px;margin:0 auto 16px auto;">${params.desc}</p>
  <div>
    <a href="${params.primaryHref}" style="display:inline-block;background-color:#6b1d2f;color:#ffffff;padding:12px 24px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;margin:6px;">${params.primaryLabel}</a>
    ${secondaryBtn}
  </div>
  <p style="margin:12px 0 0 0;font-size:12px;color:#64748b;">✓ %100 Katkısız Erzurum İspir Üretimi &nbsp;·&nbsp; ✓ 500 TL Üzeri Ücretsiz Kargo &nbsp;·&nbsp; ✓ 15:00&apos;e Kadar Aynı Gün Kargo</p>
</div>`;
}

export function buildPremiumBlogPosts(liveProducts: LiveProductRef[] = []): PremiumBlogRecord[] {
  const dutPekmezUrl = findProductUrl(
    liveProducts,
    [/dut gün pekmezi|dut gun pekmezi/, /dut pekmez/],
    '/pekmez-cesitleri/dut-pekmezi'
  );
  const karadutUrl = findProductUrl(
    liveProducts,
    [/karadut pekmez/, /karadut/],
    '/pekmez-cesitleri/karadut-pekmezi'
  );
  const balUrl = findProductUrl(
    liveProducts,
    [/karakovan/, /çiçek bal|cicek bal|yayla bal|ham bal/],
    '/yoresel-urunler'
  );
  const sadePestilUrl = findProductUrl(
    liveProducts,
    [/sade.*pestil/],
    '/pestil-cesitleri/sade-dut-pestili'
  );
  const cevizliPestilUrl = findProductUrl(
    liveProducts,
    [/cevizli.*pestil/],
    '/pestil-cesitleri/cevizli-dut-pestili'
  );
  const sarmaPestilUrl = findProductUrl(
    liveProducts,
    [/sarma.*pestil|muska.*pestil/],
    '/pestil-cesitleri/geleneksel-dut-pestili'
  );
  const komeUrl = findProductUrl(
    liveProducts,
    [/cevizli.*köme|cevizli.*kome|dut kömesi|dut komesi/],
    '/kome-cesitleri/cevizli-kome'
  );
  const tekCekimKomeUrl = findProductUrl(
    liveProducts,
    [/tek çekim|tek cekim/],
    '/kome-cesitleri'
  );
  const fasulyeUrl = findProductUrl(
    liveProducts,
    [/ispir.*fasulye|şeker fasulye|seker fasulye|fasulye/],
    '/yoresel-urunler'
  );
  const kuruKaymakUrl = findProductUrl(
    liveProducts,
    [/kuru kaymak|yayla.*kaymak/],
    '/yoresel-urunler/diger-ispir-lezzetleri'
  );
  const horisUrl = findProductUrl(
    liveProducts,
    [/horis|hores|peynir helva/],
    '/yoresel-urunler/diger-ispir-lezzetleri'
  );
  const sirkeUrl = findProductUrl(
    liveProducts,
    [/dut sirke|sirke/],
    '/yoresel-urunler'
  );

  return [
    // 1. Geleneksel İspir Dut Pekmezi Nasıl Üretilir?
    {
      id: 'blog-1',
      title: 'Geleneksel İspir Dut Gün Pekmezi Nasıl Üretilir? Sırları ve Farkı',
      slug: 'geleneksel-ispir-dut-pekmezi-nasil-uretilir',
      category: 'Üretim',
      image: '/ispir-dut-hasadi.png',
      metaDesc:
        'Erzurum İspir dut gün pekmezi nasıl üretilir? Yüksek ateşte yakılmadan güneşin doğal sıcaklığıyla yoğunlaştırılan katkısız pekmezin sırları.',
      isFeatured: true,
      isActive: true,
      content: `<h2>2000 Metre Rakımda Başlayan Saf İspir Dut Hasadı</h2>
<p>Erzurum&apos;un <strong>İspir vadisi</strong>, yüksek rakımı, berrak dağ havası ve yoğun yaz güneşiyle Türkiye&apos;nin en aromatik beyaz dutlarının yetiştiği nadide bir mikroklimadır. Her yaz Temmuz ve Ağustos aylarında tam olgunluğa ulaşan beyaz dutlar, toprağa değmeden dokuma hasavan bezlerine özenle toplanır.</p>
<p>Pekmezin gerçek kalitesi yalnızca meyvenin güzelliğinden değil, <strong>şıranın nasıl yoğunlaştırıldığından</strong> doğar. Market raflarında gördüğünüz, boğazda yanık ve acı bir his bırakan endüstriyel pekmezlerin aksine, PEKEFE İspir Dut Gün Pekmezi yüksek ateşte yakılmadan, <strong>İspir güneşinin doğal sıcaklığında</strong> sabırla kıvam alır.</p>

<h3>PEKEFE İspir Dut Gün Pekmezini Benzersiz Kılan 4 Adım</h3>
<ol>
  <li><strong>Saf Beyaz Dut Şırası:</strong> Olgunlaşmış dutlar hiçbir ilave şeker, glikoz şurubu veya katkı eklenmeden sıkılır; yalnızca dutun kendi öz şırası alınır.</li>
  <li><strong>Yüksek Ateş Yerine Güneşin Doğal Sıcaklığı:</strong> Şıra uzun süre yüksek ateşte kaynatılarak karamelize edilmez; İspir güneşinin altında kontrollü ve sabırlı biçimde yoğunlaştırılır.</li>
  <li><strong>Düşük HMF ve Yumuşak İçim:</strong> Aşırı ısıl işlem görmediği için boğazı yakmaz; berrak kehribar rengini, doğal meyve kokusunu ve besin karakterini korur.</li>
  <li><strong>Hijyenik Cam Kavanoz Mühürleme:</strong> Kıvamına ulaşan gün pekmezi, koruyucu kullanılmadan steril cam kavanozlara doldurulup vakumlu emniyet kapağıyla sofranıza hazırlanır.</li>
</ol>

${ctaBox({
  eyebrow: 'İSPİR GÜNEŞİYLE DOĞAL YOĞUNLAŞTIRMA',
  title: 'İlk Kaşıkta Farkı Hissedeceğiniz Hakiki İspir Dut Gün Pekmezi',
  desc: 'İlave şekersiz, glikozsuz ve düşük HMF analiz raporlu sınırlı sezon hasadı PEKEFE İspir Dut Pekmezi çeşitlerini doğrudan üreticisinden güvenle sipariş verin.',
  primaryLabel: 'İspir Dut Pekmezini İncele →',
  primaryHref: dutPekmezUrl,
  secondaryLabel: 'Tüm Pekmez Çeşitleri',
  secondaryHref: '/pekmez-cesitleri',
})}

<h3>Gerçek Dut Gün Pekmezi Evde Nasıl Anlaşılır?</h3>
<ul>
  <li><strong>Boğazda Yanma Yapmaz:</strong> Yutulduğunda acı yanık tat değil, taze beyaz dutun yumuşak ve ferah aroması kalır.</li>
  <li><strong>Kaşık Testi:</strong> Soğuk kaşıktan kopmadan, akıcı ama dolgun bir şerit halinde iner; su gibi dağılmaz, sakız gibi uzamaz.</li>
  <li><strong>Sade Etiket:</strong> İçindekiler satırında yalnızca <em>%100 Doğal İspir Beyaz Dut Şırası</em> bulunur.</li>
</ul>

<h3>Sıkça Sorulan Sorular</h3>
<p><strong>Dut gün pekmezi neden buzdolabına konmaz?</strong> Oda sıcaklığında (18–22°C), serin ve doğrudan güneş almayan bir dolapta saklamak ideal akışkanlığını korur. Soğukta kıvamı doğal olarak koyulaşabilir; oda ısısında tekrar akışkan hale gelir.</p>
<p><strong>Günde ne kadar tüketilmeli?</strong> Kahvaltıda sade olarak veya taş değirmen tahin eşliğinde günde 1–2 tatlı kaşığı tüketilmesi önerilir.</p>`,
    },

    // 2. Ham Çiçek Balı ve İşlenmiş Bal Arasındaki 5 Hayati Fark
    {
      id: 'blog-2',
      title: 'Ham Çiçek Balı ve İşlenmiş Bal Arasındaki 5 Hayati Fark',
      slug: 'ham-cicek-bali-ve-islenmis-bal-arasindaki-farklar',
      category: 'Sağlık',
      image: '/ispir-manzara-hero.png',
      metaDesc:
        'Ham çiçek balı ile işlenmiş bal arasındaki 5 temel fark nedir? Pastörize edilmemiş, polen zenginliğini koruyan yüksek rakım İspir yayla balı rehberi.',
      isFeatured: true,
      isActive: true,
      content: `<h2>Kovandan Sofraya: Ham Bal Neden Market Ballarından Farklıdır?</h2>
<p>Market raflarında aylarca kristalize olmadan cam gibi duran ballar ile 2200 metre rakımlı Kaçkar ve İspir yaylalarından elde edilen <strong>ham çiçek balı</strong> arasında büyük bir kalite farkı vardır. Ham bal; yüksek ısıl işlem (pastörizasyon) uygulanmadan ve mikron düzeyinde polen filtresinden geçirilmeden doğal haliyle kavanozlanan saf baldır.</p>

<h3>Hakiki Ham Çiçek Balını Ayıran 5 Kritik Özellik</h3>
<ol>
  <li><strong>Pastörize Edilmez (Yüksek Isı Görmez):</strong> Endüstriyel ballar raf ömrü boyunca sıvı kalsın diye 65–70°C üzerinde ısıtılır; bu işlem hassas enzimlerin yapısını bozar. Ham bal ise ısıl işlem görmeden doğal formunda saklanır.</li>
  <li><strong>Doğal Polen Zenginliği Korunur:</strong> Çiçek polenleri balın botanik kimliğini ve besin değerini taşır. Ham balda polenler filtre edilerek yok edilmez.</li>
  <li><strong>Doğal Kristalleşme Saflık Göstergesidir:</strong> Hakiki ham bal serin ortamda zamanla kremsi bir yapıya bürünerek kristalleşebilir. Bu bozulma değil, balın işlem görmediğinin doğal işaretidir.</li>
  <li><strong>Yüksek Rakım Endemik Yayla Florası:</strong> Tarım ilaçlarından uzak 2000m+ İspir yaylalarındaki kır çiçeklerinin zengin nektarı ham balda belirgin, çok katmanlı bir aroma bırakır.</li>
  <li><strong>Şeker Şurubu ve Katkı İçermez:</strong> Analiz raporlarıyla doğrulanan saf yayla balı, kahvaltılarda çocuklardan yetişkinlere kadar güvenle tüketilir.</li>
</ol>

${ctaBox({
  eyebrow: '2200M YÜKSEK RAKIM YAYLA FLORASI',
  title: 'Isıl İşlem Görmemiş Hakiki İspir Yayla Balıyla Tanışın',
  desc: 'Doğal polen dokusunu ve Kaçkar yaylalarının eşsiz çiçek aromasını koruyan katkısız PEKEFE yöresel ürünlerini şimdi keşfedin.',
  primaryLabel: 'Doğal Yayla Ürünlerini İncele →',
  primaryHref: balUrl,
  secondaryLabel: 'Tüm Yöresel Ürünler',
  secondaryHref: '/yoresel-urunler',
})}

<h3>Ham Bal Nasıl Saklanmalı ve Tüketilmelidir?</h3>
<p>Ham balı doğrudan güneş ışığından uzak, serin ve kuru bir dolapta (18–22°C) cam kavanoz kapağı sıkıca kapalı olarak muhafaza ediniz. Sıcak çayın veya kaynar sütün içine doğrudan eklemek yerine ılık içeceklerle veya kahvaltıda sade / tereyağı-kaymak eşliğinde tahta ya da seramik kaşıkla tüketmeniz aromasını en iyi şekilde korur.</p>`,
    },

    // 3. Erzurum İspir Pestil ve Köme Hazırlamanın Asırlık Sırları
    {
      id: 'blog-3',
      title: 'Erzurum İspir Pestil ve Köme Hazırlamanın Asırlık Sırları',
      slug: 'pestil-ve-kome-hazirlamanin-incelikleri',
      category: 'Tarifler',
      image: '/ispir-pestil-kome-kompozisyon.png',
      metaDesc:
        'Erzurum İspir dut pestili ve cevizli köme nasıl hazırlanır? Glikozsuz saf dut şırası ve yerli İspir ceviziyle güneşte kurutmanın incelikleri.',
      isFeatured: false,
      isActive: true,
      content: `<h2>İspir&apos;in Asırlık Enerji Mirası: Pestil ve Cevizli Köme</h2>
<p>Erzurum İspir&apos;de yaz sonu dut hasadı başladığında, yörenin en özel mutfak geleneklerinden biri canlanır: <strong>doğal dut pestili</strong> ve <strong>yerli cevizli köme</strong> üretimi. Rafine şekerli, glikoz şuruplu paketli atıştırmalıklara karşı Anadolu&apos;nun yüzyıllardır koruduğu en temiz, en doyurucu doğal lezzetlerdir.</p>

<h3>Hakiki İspir Pestil ve Kömesinin 4 Altın Kuralı</h3>
<ul>
  <li><strong>Sıfır Glikoz Şurubu ve İlave Şeker:</strong> Harç (<em>herle</em>), yalnızca %100 İspir beyaz dut şırası, süt ve doğal buğday unu ile hazırlanır; tatlandırıcı veya kıvam artırıcı kullanılmaz.</li>
  <li><strong>Yerli İspir Kelebek Cevizi:</strong> Köme yapımında ipe dizilen bütün yerli cevizler, yağ oranı yüksek ve yoğun aromalıdır; her dilimde diri dokusunu hissettirir.</li>
  <li><strong>Keten Bezlerde Güneşte Kurutma:</strong> Fırınlama veya kimyasal şoklama yapılmaz; incecik serilen pestiller ve şıraya batırılan kömeler İspir&apos;in nemsiz dağ rüzgarı ve güneşinde doğal olarak kurutulur.</li>
  <li><strong>Esnek, Ağızda Dağılan Doku:</strong> Doğru nem dengesinde toplanan pestil ve kömeler sertleşmez; kahve ve çay yanında kusursuz bir lokum kıvamı sunar.</li>
</ul>

${ctaBox({
  eyebrow: 'GLİKOZSUZ & GÜNEŞTE DOĞAL KURUTMA',
  title: 'Çay ve Kahve Yanına En Doğal İspir İkramlığı',
  desc: 'Yerli İspir cevizli köme, yaprak dut pestili, sarma ve muska tatlılarını taze üretim garantisiyle hemen sipariş edin.',
  primaryLabel: 'Pestil Çeşitlerini İncele →',
  primaryHref: '/pestil-cesitleri',
  secondaryLabel: 'Cevizli Köme Çeşitleri',
  secondaryHref: '/kome-cesitleri',
})}

<h3>Misafir Sofraları ve Ara Öğünler İçin Servis Önerileri</h3>
<p>Cevizli kömeyi verev (çapraz) dilimleyerek Türk kahvesinin yanında ikram edebilir; sade yaprak pestilin içine taze İspir cevizi veya yayla kaymağı sararak 1 dakikada rafine şekersiz gurme bir tatlı hazırlayabilirsiniz.</p>`,
    },

    // 4. Dut Pekmezinin 7 Temel Besin Değeri ve Günlük Tüketim Rehberi
    {
      id: 'blog-4',
      title: 'Dut Pekmezinin 7 Temel Besin Değeri ve Günlük Tüketim Rehberi',
      slug: 'dut-pekmezinin-sagliga-faydalari',
      category: 'Sağlık',
      image: '/pekefe-dut-pekmezi-kavanoz-tr.jpg',
      metaDesc:
        'Doğal İspir dut pekmezinin besin değerleri, demir-kalsiyum zenginliği ve günlük tüketim önerileri. Katkısız gün pekmezi rehberi.',
      isFeatured: false,
      isActive: true,
      content: `<h2>Neden Her Kahvaltı Sofrasında Hakiki Dut Pekmezi Olmalı?</h2>
<p>Geleneksel Anadolu beslenme kültürünün temel taşlarından biri olan <strong>İspir dut pekmezi</strong>, rafine şeker içermeyen doğal meyve şekeri ve yoğun mineral profiliyle günün her saatinde güvenle tercih edilen bir besindir. Özellikle yüksek ateşte yakılmadan <strong>güneşte yoğunlaştırılan gün pekmezi</strong>, dutun doğal karakterini en saf haliyle korur.</p>

<h3>PEKEFE İspir Dut Pekmezinin Öne Çıkan 7 Besinsel Özelliği</h3>
<ol>
  <li><strong>Doğal Demir Kaynağı:</strong> 100 gramında ortalama 9–10 mg organik demir içererek günlük demir alımına doğal katkı sunar.</li>
  <li><strong>Kalsiyum ve Magnezyum Zenginliği:</strong> Kemik ve diş yapısının korunması için önemli mineralleri doğal meyve özünde barındırır.</li>
  <li><strong>Temiz ve Hızlı Enerji:</strong> Sporcular, öğrenciler ve yoğun çalışanlar için rafine şekersiz, katkısız enerji desteği sağlar.</li>
  <li><strong>Potasyum ve Antioksidan İçerik:</strong> Olgun İspir beyaz ve karadutlarından gelen doğal bitkisel bileşenleri taşır.</li>
  <li><strong>Yumuşak İçimli Gün Pekmezi Konforu:</strong> Yüksek ateşte kavrulmadığı için mideyi ve boğazı yormayan hafif, ferah bir tada sahiptir.</li>
  <li><strong>Çocuklar İçin Güvenilir Tatlandırıcı:</strong> Yoğurt, yulaf lapası, pankek veya ev yapımı kurabiyelerde beyaz şeker yerine doğal alternatif olarak kullanılır.</li>
  <li><strong>Tahinle Mükemmel Besin Dengesi:</strong> Taş değirmen tahinle birleştiğinde sağlıklı yağlar, bitkisel protein ve doğal meyve şekerini tek kasede buluşturur.</li>
</ol>

${ctaBox({
  eyebrow: 'AKREDİTE LABORATUVAR ANALİZ RAPORLU',
  title: 'Aileniz İçin %100 Saf İspir Dut & Karadut Pekmezi',
  desc: 'Sıfır ilave şeker, sıfır glikoz şurubu ve güneşin doğal sıcaklığında kıvam alan PEKEFE pekmezlerini hemen deneyin.',
  primaryLabel: 'Dut Gün Pekmezi Sipariş Ver →',
  primaryHref: dutPekmezUrl,
  secondaryLabel: 'Karadut Pekmezini İncele',
  secondaryHref: karadutUrl,
})}

<h3>Günlük Tüketim Önerisi</h3>
<p>Sabah kahvaltılarında sade olarak 1–2 tatlı kaşığı tüketebilir, tahinle karıştırabilir veya ılık süt/yoğurt kaselerinize ekleyebilirsiniz. Besin ve aroma kalitesini korumak için temiz, kuru kaşık kullanmayı ve kavanozu serin, karanlık bir dolapta saklamayı unutmayın.</p>`,
    },

    // 5. 2200m Rakımlı Kaçkar ve İspir Yaylalarının Endemik Flora Zenginliği
    {
      id: 'blog-5',
      title: '2200m Rakımlı Kaçkar ve İspir Yaylalarının Endemik Flora Zenginliği',
      slug: 'ispir-yaylalarinin-2200m-rakimli-flora-zenginligi',
      category: 'Genel',
      image: '/ispir-manzara-hero.png',
      metaDesc:
        'Erzurum İspir ve Kaçkar dağlarının 2200m rakımlı yaylalarındaki endemik bitki florası, PEKEFE bal, pekmez, reyhan ve yayla ürünlerinin sırrı.',
      isFeatured: false,
      isActive: true,
      content: `<h2>Bir Ürünün Tadını Coğrafya Belirler: İspir Mikrokliması</h2>
<p>Erzurum&apos;un kuzeyinde, Çoruh Vadisi ile Kaçkar Dağları&apos;nın kucaklaştığı <strong>İspir</strong>; hem Doğu Anadolu&apos;nun serin yayla iklimini hem de vadideki bol güneşli verimli toprakları aynı anda barındıran eşsiz bir coğrafyadır.</p>
<p>Sanayi tesislerinden ve yoğun tarım kimyasallarından uzak 2000–2400 metre rakımlı bu yüksek yaylalarda yetişen yüzlerce endemik çiçek, PEKEFE&apos;nin yalnızca balına değil; yayla sütünden üretilen <strong>kuru kaymağına</strong>, <strong>mor dağ reyhanına</strong>, <strong>dut pekmezine</strong> ve <strong>İspir şeker fasulyesine</strong> de başka hiçbir yerde taklit edilemeyen bir aroma kazandırır.</p>

<h3>Yüksek Rakım Neden Daha Değerli Mahsul Üretir?</h3>
<ul>
  <li><strong>Gece-Gündüz Sıcaklık Farkı:</strong> Meyvelerde doğal şeker ve aroma bileşenlerinin daha yoğun birikmesini sağlar.</li>
  <li><strong>Nemsiz Dağ Havası:</strong> Dut, ekşi aşma (kayısı), pestil ve kömelerin kükürt veya koruyucu gerektirmeden güneş altında tertemiz kurumasına imkân tanır.</li>
  <li><strong>Zengin Endemik Bitki Örtüsü:</strong> Yayla meralarında doğal otlarla beslenen sürülerin sütü ve kır çiçeklerinden toplanan ham bal, yüksek besin yoğunluğuna ulaşır.</li>
</ul>

${ctaBox({
  eyebrow: 'ERZURUM İSPİR DOĞAL HASAT',
  title: 'İspir Yaylalarının Gerçek Lezzetlerini Sofranıza Taşıyın',
  desc: 'Dut gün pekmezinden coğrafi işaretli İspir fasulyesine, dağ reyhanından kuru kaymağa kadar tüm PEKEFE koleksiyonunu keşfedin.',
  primaryLabel: 'Tüm PEKEFE Ürünlerini Keşfet →',
  primaryHref: '/kategoriler',
  secondaryLabel: 'Doğal Yöresel Ürünler',
  secondaryHref: '/yoresel-urunler',
})}`,
    },

    // 6. İspir Kuru Fasulyesi Neden Dünyanın En Lezzetli Fasulyesidir?
    {
      id: 'blog-6',
      title: 'Coğrafi İşaretli İspir Fasulyesi Neden Özel? Püf Noktaları & Güveç Tarifi',
      slug: 'ispir-kuru-fasulyesi-neden-dunyanin-en-lezzetli-fasulyesidir',
      category: 'Tarifler',
      image: '/ispir-meyve-kurutma.jpg',
      metaDesc:
        'Coğrafi işaretli hakiki İspir şeker fasulyesi nasıl anlaşılır? Kabuk atmayan, çabuk pişen lokum kıvamında İspir kuru fasulye güveç tarifi.',
      isFeatured: true,
      isActive: true,
      content: `<h2>Türkiye&apos;nin Gururu: Coğrafi İşaretli İspir Şeker Fasulyesi</h2>
<p>Gastronomi dünyasında adı tek başına bir kalite standardı haline gelen <strong>İspir Şeker Fasulyesi</strong>, Erzurum İspir&apos;in Çoruh Vadisi çevresindeki kireçsiz, mineral zengini topraklarında yerli ata tohumlarıyla yetiştirilir. Sıradan kuru fasulyelerden farklı olarak <strong>incecik kabuklu, dolgun taneli ve pişerken asla kabuk atmayan</strong> eşsiz bir dokuya sahiptir.</p>

<h3>Hakiki İspir Fasulyesini Diğerlerinden Ayıran 4 Özellik</h3>
<ul>
  <li><strong>İnce Kabuk &amp; Kabuk Atmama:</strong> Piştiğinde dağılmaz, kabuğu tanesinden ayrılmaz ve ağızda kremsi bir tereyağı yumuşaklığı bırakır.</li>
  <li><strong>Kısa Pişme Süresi:</strong> Doğru ıslatma sonrası klasik fasulyelere kıyasla çok daha hızlı lokum kıvamına gelir.</li>
  <li><strong>Rahatsızlık Vermeyen Hafif Yapı:</strong> İnce zarlı doğal genetik yapısı sayesinde sindirimi diğer bakliyatlara göre çok daha rahattır.</li>
  <li><strong>El Seçimi Yeni Mahsul:</strong> PEKEFE İspir fasulyeleri mevsiminde hasat edilip doğal ortamda kurutulur ve tek tek elenerek paketlenir.</li>
</ul>

<h3>Lokum Kıvamında Geleneksel İspir Fasulyesi Güveç Tarifi</h3>
<ol>
  <li><strong>Islatma:</strong> 2 su bardağı PEKEFE İspir Fasulyesini bir gece önceden (8–10 saat) oda sıcaklığındaki bol içme suyunda bekletin.</li>
  <li><strong>Ön Haşlama:</strong> Suyunu süzüp taze suyla 10 dakika hafifçe kaynatın ve ilk köpüğünü alın.</li>
  <li><strong>Kavurma:</strong> Toprak güveçte veya kalın tabanlı tencerede yemeklik doğranmış soğanı tereyağında pembeleştirip 1 yemek kaşığı domates-biber salçası ekleyin.</li>
  <li><strong>Yavaş Pişirme:</strong> Fasulyeleri ve üzerini 2 parmak geçecek sıcak suyu ekleyip kısık ateşte yaklaşık 40–50 dakika ağır ağır pişirin; tuzu son 10 dakikada ilave edin.</li>
</ol>

${ctaBox({
  eyebrow: 'COĞRAFİ İŞARETLİ · YENİ MAHSUL',
  title: 'Gerçek İspir Şeker Fasulyesinin Tadına Bakın',
  desc: 'İnce kabuklu, kolay pişen, el seçimi taze sezon hakiki İspir Şeker Fasulyesi şimdi doğrudan İspir&apos;den kapınızda.',
  primaryLabel: 'İspir Fasulyesi Sipariş Ver →',
  primaryHref: fasulyeUrl,
  secondaryLabel: 'Tüm Yöresel Ürünler',
  secondaryHref: '/yoresel-urunler',
})}`,
    },

    // 7. Hakiki İspir Karakovan Balı Nedir? Mumu Doğal Yenebilir Mi?
    {
      id: 'blog-7',
      title: 'Hakiki İspir Karakovan Balı Nedir? Doğal Petek Mumu Yenir mi?',
      slug: 'ispir-karakovan-bali-nedir-mumu-yenir-mi',
      category: 'Sağlık',
      image: '/premium-pekefe-kavanoz-tr.png',
      metaDesc:
        'Hakiki İspir karakovan balı nasıl üretilir? Suni temel petek kullanılmadan arının kendi ördüğü doğal petek mumu yenir mi? Detaylı rehber.',
      isFeatured: false,
      isActive: true,
      content: `<h2>İnsan Eli Değmeden Doğan Şaheser: İspir Karakovan Balı</h2>
<p><strong>Karakovan balı</strong>, arıcılık kültürünün en zahmetli ve en nadide ürünüdür. Standart petek ballardan en büyük farkı; kovan içine fabrikasyon temel petek (hazır mum levha) <strong>kesinlikle yerleştirilmemesidir</strong>. Arılar peteğin tamamını sıfırdan kendi salgıladıkları doğal balmumuyla örer ve 2200 metre rakımlı İspir yaylalarının kır çiçeklerinden topladıkları nektarla doldururlar.</p>

<h3>Karakovan Balının Doğal Mumu Yenir mi?</h3>
<p>Evet! Hakiki karakovan balındaki petek son derece <strong>ince, çıtır ve tamamen arının kendi üretimi olan saf balmumudur</strong>. Çiğnendiğinde ağızda sakız gibi sertleşip topaklanmaz; balıyla birlikte çiğneyerek rahatlıkla tüketilebilir. Yapay temel petekli ballarda ise mum kalın, sert ve yutulması zor olur.</p>

<h3>Hakiki Karakovan Balını Ayırt Etmenin 3 İpucu</h3>
<ul>
  <li><strong>Düzensiz Doğal Hücre Yapısı:</strong> Arı peteği kendi ördüğü için kusursuz fabrika cetveli gibi değil, organik ve zarif kıvrımlı görünür.</li>
  <li><strong>Kağıt Gibi İnce Petek Duvarı:</strong> Çatal veya bıçakla kesildiğinde direnç göstermez, tereyağı gibi kolayca ayrılır.</li>
  <li><strong>Yoğun Yayla Çiçeği Aroması:</strong> Tek bir çiçek değil, yüksek rakım yaylalarının zengin florasının derin kokusunu taşır.</li>
</ul>

${ctaBox({
  eyebrow: 'DOĞAL & KATKISIZ İSPİR HASADI',
  title: 'Yüksek Rakım İspir Lezzetlerini Güvenle Keşfedin',
  desc: 'Katkısız, analiz raporlu ve doğrudan İspir&apos;den özenle paketlenen PEKEFE yöresel ürün koleksiyonuna göz atın.',
  primaryLabel: 'Yöresel Ürünleri İncele →',
  primaryHref: balUrl,
  secondaryLabel: 'Hediyelik Seçkiler',
  secondaryHref: '/hediyelik-lezzetler',
})}`,
    },

    // 8. Doğal Çam Kozalağı Pekmezi ve Şurubu Rehberi (Tıbbi iddia olmadan, yazım hatasız!)
    {
      id: 'blog-8',
      title: 'Doğal Çam Kozalağı Pekmezi ve Şurubu Nedir? Geleneksel Kullanım Rehberi',
      slug: 'cam-kozalagi-surubunun-akciger-ve-solunum-yollarina-faydalari',
      category: 'Sağlık',
      image: '/ispir-modern-tesis.png',
      metaDesc:
        'Doğal çam kozalağı şurubu ve pekmezi nedir, nasıl tüketilir? Mevsim geçişlerinde geleneksel Anadolu sofralarının aromatik doğal özleri.',
      isFeatured: false,
      isActive: true,
      content: `<h2>Anadolu&apos;nun Kadim Kış Geleneği: Doğal Bitki Özleri ve Pekmezler</h2>
<p>İlkbaharda yüksek rakımlı çam ormanlarından toplanan taze yeşil kozalaklar, Anadolu mutfak kültüründe yıllardır mevsim geçişlerinde tercih edilen aromatik bir geleneksel şurup ve pekmez olarak hazırlanır. Yoğun çam reçinesi kokusu ve ferahlatıcı tadıyla özellikle sonbahar ve kış aylarında sofralarda kendine yer bulur.</p>

<h3>Katkısız Doğal Pekmez ve Özleri Seçerken Nelere Dikkat Etmelisiniz?</h3>
<ul>
  <li><strong>Glikoz Şurubu ve Yapay Aroma İçermemeli:</strong> Gerçek geleneksel pekmez ve özler, sentetik tatlandırıcı veya renklendirici eklenmeden hazırlanır.</li>
  <li><strong>Kontrollü Isıl İşlem:</strong> Yüksek sıcaklıklarda uzun süre yakılmadan, hammaddenin doğal aromasını koruyacak şekilde işlenmelidir.</li>
  <li><strong>Cam Kavanoz ve Güvenilir Üretici:</strong> Şeffaf içerik bilgisine ve analiz standartlarına sahip, doğrudan yöresinden üretim yapan markalar tercih edilmelidir.</li>
</ul>

<h3>Mevsim Geçişlerinde İspir&apos;in Doğal Destekçileri</h3>
<p>Geleneksel kış sofralarınızı zenginleştirmek için yalnızca çam özleriyle değil; <strong>İspir Dut Gün Pekmezi</strong>, <strong>Karadut Pekmezi</strong> ve canlı sirke analı <strong>Doğal İspir Dut Sirkesi</strong> ile de doğal, katkısız bir günlük rutin oluşturabilirsiniz.</p>

${ctaBox({
  eyebrow: 'KATKISIZ & ANALİZ RAPORLU',
  title: 'Kış Sofralarınız İçin İspir&apos;in En Saf Doğal Pekmez ve Sirkeleri',
  desc: 'İlave şekersiz İspir Dut Gün Pekmezi, Karadut Pekmezi ve doğal fermantasyon Dut Sirkesini hemen keşfedin.',
  primaryLabel: 'Pekmez Çeşitlerini İncele →',
  primaryHref: '/pekmez-cesitleri',
  secondaryLabel: 'Doğal Dut Sirkesi',
  secondaryHref: sirkeUrl,
})}

<p style="font-size:12px;color:#64748b;"><em>Not: Bu yazı bilgilendirme ve geleneksel beslenme kültürü amaçlıdır; herhangi bir hastalığın teşhis veya tedavisi yerine geçmez.</em></p>`,
    },

    // 9. Erzurum Yayla Sütü Ürünleri: Kuru Kaymak, Horis ve Yöresel Peynir Rehberi
    {
      id: 'blog-9',
      title: 'Erzurum Yayla Sütü Ürünleri: Kuru Kaymak, Horis ve Yöresel Peynir Rehberi',
      slug: 'erzurum-gogermis-peyniri-ve-dogal-koy-tereyagi-rehberi',
      category: 'Üretim',
      image: '/kome-keci-peyniri.jpg',
      metaDesc:
        'Erzurum ve İspir kahvaltı kültürünün nadide lezzetleri: İspir Kuru Kaymak, tuzlu Peynir Helvası (Horis) ve yöresel yayla süt ürünleri rehberi.',
      isFeatured: false,
      isActive: true,
      content: `<h2>Erzurum ve İspir Kahvaltı Sofralarının Nadir Gastronomi Mirası</h2>
<p>Erzurum İspir&apos;in 2000 metre rakımlı serin yaylalarında doğal kır otlarıyla beslenen hayvanların saf sütü, Anadolu&apos;nun en karakteristik süt ürünlerine hayat verir. Göğermiş (yeşil) peynir ve sarı yayla tereyağının yanı sıra, bölge dışında bulunması son derece zor olan iki gerçek başyapıt vardır: <strong>İspir Kuru Kaymak</strong> ve <strong>Geleneksel İspir Peynir Helvası (Horis)</strong>.</p>

<h3>1. İspir Kuru Kaymak (Geleneksel Yayla Sütü Kaymağı)</h3>
<p>Saf yayla sütünün üzerinde oluşan doğal kaymak tabakalarının, hiçbir katkı veya bitkisel yağ eklenmeden temiz yayla havasında suyunu salarak kurutulmasıyla elde edilir. Yoğun süt aroması ve kıtır-kremsi eşsiz dokusuyla kahvaltılarda <strong>İspir Dut Pekmezi</strong> veya ham bal ile buluştuğunda unutulmaz bir lezzet sunar.</p>

<h3>2. Her Helva Tatlı Değildir: İspir Peynir Helvası (Horis / Hores)</h3>
<p>İlk kez duyanları şaşırtan, tadanların ise vazgeçemediği <strong>Horis</strong>; klasik tatlı helvalardan tamamen farklı olarak <strong>hafif tuzlu, yoğun süt ve peynir aromalı geleneksel bir kahvaltılıktır</strong>. Civil peyniri, süt kaymağı, un ve tuzun ustalıkla buluşmasıyla hazırlanır. Tüketmeden önce hafifçe ısıtıldığında civil peynirinin etkisiyle <strong>lif lif uzayan</strong> eşsiz kıvamı ortaya çıkar; sıcak ekmek veya kete ile kahvaltıda benzersizdir.</p>
<p style="font-size:13px;color:#64748b;"><em>Alerjen Notu: Geleneksel Horis tarifi süt ve gluten (buğday) içerir.</em></p>

${ctaBox({
  eyebrow: 'ERZURUM İSPİR KAHVALTI MİRASI',
  title: 'Klasik Kahvaltıların Dışına Çıkın: İspir Kuru Kaymak & Horis',
  desc: 'Bölge dışında bulması zor bu iki nadide Erzurum İspir kahvaltılığını taze üretim ve korumalı ambalajla doğrudan sofranıza getirin.',
  primaryLabel: 'İspir Kuru Kaymak İncele →',
  primaryHref: kuruKaymakUrl,
  secondaryLabel: 'İspir Horis (Peynir Helvası)',
  secondaryHref: horisUrl,
})}`,
    },

    // 10. PEKEFE İle Doğrudan Üreticiden Sofranıza Güvenli Şeffaf Kargo Süreci
    {
      id: 'blog-10',
      title: 'PEKEFE İle Doğrudan İspir’den Sofranıza Güvenli ve Korumalı Kargo Süreci',
      slug: 'pekefe-ile-dogrudan-ureticiden-sofraniza-guvenli-kargo',
      category: 'Haberler',
      image: '/ispir-paketleme-boutique.png',
      metaDesc:
        'PEKEFE kargo ve paketleme standartları: Cam kavanozlarda kırılma korumalı ambalaj, hafta içi 15:00 aynı gün kargo ve 500 TL üzeri ücretsiz teslimat.',
      isFeatured: false,
      isActive: true,
      content: `<h2>İspir&apos;den Türkiye&apos;nin Her Köşesine Sapasağlam Teslimat</h2>
<p>Online yöresel gıda alışverişinde müşterilerin en çok merak ettiği iki soru vardır: <em>"Cam kavanoz kırılmadan gelir mi?"</em> ve <em>"Ürün tazeliğini korur mu?"</em>. PEKEFE olarak 2014&apos;ten bu yana üretim kalitemiz kadar <strong>paketleme ve kargo güvenliğine</strong> de aynı hassasiyeti gösteriyoruz.</p>

<h3>PEKEFE 4 Aşamalı Güvenli Paketleme Standardı</h3>
<ol>
  <li><strong>Vakumlu Emniyet Kapağı &amp; Koruma Bandı:</strong> Tüm pekmez, sirke ve bal kavanozları ilk açılış garantili emniyet bandıyla mühürlenir.</li>
  <li><strong>Darbe Emici Çok Katmanlı Koruma:</strong> Cam kavanozlar özel balonlu koruyucu ve darbe emici bölmeli kutulara sabitlenir; kargo sırasında sarsıntı ve kırılma riski en aza indirilir.</li>
  <li><strong>Ürüne Özel Hava Almayan Ambalaj:</strong> Pestil, köme, kuru kaymak, dağ reyhanı ve güneş kurusu aşmalar nem ve ışıktan koruyan gıdaya uygun ambalajlarla tazeliğini korur.</li>
  <li><strong>Aynı Gün Hızlı Gönderim:</strong> Hafta içi saat <strong>15:00&apos;e kadar</strong> oluşturulan siparişler aynı gün anlaşmalı kargo firmalarına teslim edilir ve 1–3 iş günü içinde kapınıza ulaşır.</li>
</ol>

<h3>Kargo Hasarı Olursa Ne Olur?</h3>
<p>Tüm önlemlerimize rağmen kargo sürecinde kırılma veya hasar yaşanması durumunda <strong>%100 PEKEFE garantisi</strong> altındasınız. WhatsApp destek hattımıza fotoğraf iletmeniz halinde ürününüz ücretsiz olarak yenisiyle değiştirilir veya iade alınır.</p>

${ctaBox({
  eyebrow: '500 TL ÜZERİ ÜCRETSİZ KARGO',
  title: 'Güvenli Paketleme ve Tazelik Garantisiyle Hemen Sipariş Verin',
  desc: 'Doğrudan Erzurum İspir üretim tesisimizden kapınıza kadar güvenle ulaşan katkısız PEKEFE ürünlerini keşfedin.',
  primaryLabel: 'Alışverişe Başla →',
  primaryHref: '/kategoriler',
  secondaryLabel: 'Hediyelik Setleri İncele',
  secondaryHref: '/hediyelik-lezzetler',
})}`,
    },

    // 11. Dut Pestili Nasıl Yenir ve Saklanır? (Kapak görseli & bakır kazan düzeltildi!)
    {
      id: 'blog-11',
      title: 'Dut Pestili Nasıl Yenir ve Saklanır? Sade, Cevizli, Sarma ve Muska Rehberi',
      slug: 'dut-pestili-nasil-yenir-ve-saklanir-cesitleri-rehberi',
      category: 'Tarifler',
      image: '/ispir-pestil-kurutma-gercek.png',
      metaDesc:
        'İspir dut pestili çeşitleri nelerdir? Sade yaprak pestil, cevizli pestil, pestil sarma ve muska tatlısı arasındaki farklar ve taze saklama rehberi.',
      isFeatured: false,
      isActive: true,
      content: `<h2>Geleneksel İspir Dut Pestili Nasıl Hazırlanır?</h2>
<p>Erzurum İspir&apos;de yaz aylarında toplanan beyaz dutların %100 saf şırası, ilave şeker ve glikoz şurubu kullanılmadan kontrollü ısıda geleneksel <em>herle</em> kıvamına getirilir ve saf keten bezlerin üzerine ince katmanlar halinde serilir. İspir&apos;in temiz dağ güneşi ve nemsiz rüzgârında doğal olarak kuruyan pestiller, esnek ve yumuşak dokusuyla Anadolu mutfağının en temiz enerji kaynaklarından biridir.</p>

<h3>Hangi Dut Pestili Size Göre? 4 Popüler PEKEFE Çeşidi</h3>
<ul>
  <li><strong>Sade Yaprak Dut Pestili:</strong> İnce, esnek ve hafif yapısıyla sade atıştırmalık veya içine ceviz/kaymak sararak tüketmek için idealdir.</li>
  <li><strong>Cevizli Dut Pestili:</strong> Saf dut şırasının yerli İspir ceviziyle buluştuğu, doyurucu ve yüksek besin değerli klasik lezzettir.</li>
  <li><strong>Dut Pestil Sarma Tatlısı:</strong> Özenle sarılmış rulo formuyla Türk kahvesi yanında ve misafir ikramlarında şık, hafif bir tatlı alternatifi sunar.</li>
  <li><strong>Dut Pestil Muska Tatlısı:</strong> Üçgen (muska) formunda katlanan, içi bol fındık/ceviz harçlı geleneksel bayram ve hediyelik lezzetidir.</li>
</ul>

<h3>Dut Pestili Kurumadan Nasıl Saklanır?</h3>
<ol>
  <li>Ambalajı açtıktan sonra hava ile temasını kesmek için kilitli poşette veya kapaklı cam kapta muhafaza edin.</li>
  <li>Sıcak ve nemli ortamlardan uzak, serin bir dolapta saklayın.</li>
  <li>Doğal yapısı gereği serin ortamda hafifçe sertleşirse, tüketmeden 10 dakika önce oda sıcaklığına çıkarmanız eski yumuşak dokusuna dönmesi için yeterlidir.</li>
</ol>

${ctaBox({
  eyebrow: 'KETEN BEZDE GÜNEŞTE DOĞAL KURUTMA',
  title: 'Tüm PEKEFE İspir Dut Pestili Çeşitlerini Keşfedin',
  desc: 'Glikoz şurubu ve koruyucu içermeyen, taze hasat sade, cevizli, sarma ve muska pestil çeşitlerimizi hemen inceleyin.',
  primaryLabel: 'Sade & Cevizli Pestiller →',
  primaryHref: cevizliPestilUrl,
  secondaryLabel: 'Pestil Sarma & Muska',
  secondaryHref: sarmaPestilUrl,
})}`,
    },

    // 12. Cevizli Dut Kömesi (Cevizli Sucuk) Nedir? (Kapak görseli eklendi!)
    {
      id: 'blog-12',
      title: 'Cevizli Dut Kömesi (Cevizli Sucuk) Nedir? Tek Çekim ve Klasik Köme Farkı',
      slug: 'cevizli-dut-komesi-nedir-tek-cekim-kome-farki-ve-kalori',
      category: 'Tarifler',
      image: '/ispir-kome-gercek-hasat.jpg',
      metaDesc:
        'Erzurum İspir cevizli dut kömesi (cevizli sucuk) nasıl yapılır? Tek çekim köme ile klasik cevizli köme farkı, besin değerleri ve saklama ipuçları.',
      isFeatured: true,
      isActive: true,
      content: `<h2>İspir Cevizli Dut Kömesi Nedir?</h2>
<p>Türkiye&apos;nin pek çok yöresinde <em>cevizli sucuk</em> olarak bilinen, Erzurum ve İspir kültüründe ise <strong>köme</strong> adıyla anılan bu asırlık lezzet; yerli İspir kelebek cevizlerinin pamuk ipliğe dizilip %100 doğal dut şırası, süt ve doğal buğday unundan hazırlanan sıcak <em>herle</em> harcına batırılarak dağ güneşinde kurutulmasıyla elde edilir.</p>

<h3>Tek Çekim Köme ile Klasik Cevizli Köme Arasındaki Fark</h3>
<ul>
  <li><strong>Tek Çekim Cevizli Köme:</strong> İpe dizili yerli cevizler dut şıralı herleye yalnızca <strong>bir kez ince bir katman</strong> halinde batırılır. Her lokmada yoğun ceviz tadı ön plandadır; daha hafif, az tatlı ve yüksek sağlıklı yağ/protein oranlı bir atıştırmalıktır.</li>
  <li><strong>Klasik (Çift Çekim) İspir Cevizli Dut Kömesi:</strong> Cevizler herleye birden fazla kez batırılıp aralarında dinlendirilerek dolgun, ipeksi ve yumuşak bir dut kaplaması oluşturulur. Tatlı isteğini rafine şekersiz karşılayan doyurucu bir enerji kaynağıdır.</li>
</ul>

<h3>Köme Nasıl Tüketilir ve Saklanır?</h3>
<p>Kahve ve çay yanında, spor öncesinde veya çocukların beslenme çantasında rafine şekerli atıştırmalıklara en doğal alternatiftir. Koruyucu içermediği için hava almayan ambalajda, güneş görmeyen serin bir ortamda (yaz aylarında buzdolabında) muhafaza edip servis öncesi 5 dakika oda sıcaklığında bekletmeniz ideal yumuşaklığı verir.</p>

${ctaBox({
  eyebrow: 'YERLİ İSPİR CEVİZİ & SAF DUT ŞIRASI',
  title: 'Bol Cevizli Taze İspir Dut Kömelerini Şimdi Deneyin',
  desc: 'Glikoz şurubu ve ilave şeker içermeyen Tek Çekim ve Klasik Cevizli İspir Dut Kömeleri doğrudan İspir&apos;den kapınızda.',
  primaryLabel: 'Cevizli Dut Kömesi İncele →',
  primaryHref: komeUrl,
  secondaryLabel: 'Tek Çekim Köme',
  secondaryHref: tekCekimKomeUrl,
})}`,
    },

    // 13. BONUS: Horis (İspir Peynir Helvası) — Yeni Ürünümüzün Amiral Gemisi SEO Yazısı!
    {
      id: 'blog-horis',
      title: 'Her Helva Tatlı Değildir: İspir Peynir Helvası (Horis) Nedir, Nasıl Yenir?',
      slug: 'ispir-peynir-helvasi-horis-nedir-nasil-yenir',
      category: 'Tarifler',
      image: '/kome-keci-peyniri.jpg',
      metaDesc:
        'Erzurum İspir peynir helvası (Horis / Hores) nedir? Tatlı değil hafif tuzlu, hafif ısıtıldığında lif lif uzayan civil peynirli geleneksel kahvaltılık rehberi.',
      isFeatured: true,
      isActive: true,
      content: `<h2>Her Helva Tatlı Değildir: İspir&apos;in Unutulmaz Kahvaltı Mirası Horis</h2>
<p>Erzurum&apos;un İspir yöresine özgü <strong>Horis</strong> (halk arasında <em>Hores</em> veya <em>İspir Peynir Helvası</em> olarak da bilinir), alışılmış tatlı helva anlayışını tamamen değiştiren özgün bir Anadolu lezzetidir. İlk kez karşılaşanları şaşırtan, tadına bakanların ise bir daha unutamadığı Horis; <strong>tatlı değil, hafif tuzlu</strong> karakterde, yoğun süt ve peynir aromalı geleneksel bir kahvaltılıktır.</p>

<h3>Horis&apos;i Diğer Tüm Peynir ve Helvalardan Ayıran 3 Özellik</h3>
<ul>
  <li><strong>Civil Peynirinin Lifli Dokusu:</strong> Geleneksel tarifinde süt kaymağı ve unun özenle kavrulmasının ardından tel tel ayrılmış civil peyniri ve tuz eklenir; bu sayede lif lif ayrılan karakteristik bir kıvam doğar.</li>
  <li><strong>Sıcak Serviste Uzayan Kıvam:</strong> Tüketmeden önce tavada veya benmari usulü hafifçe ısıtıldığında peynirin lifli dokusu belirginleşir ve iştah açıcı biçimde uzar.</li>
  <li><strong>Geleneksel Tuzlu Helva Karakteri:</strong> Şerbetli veya şekerli tatlıların aksine, sıcak ekmek ve kete eşliğinde kahvaltı sofralarının yıldızıdır.</li>
</ul>

<h3>PEKEFE İspir Horis Nasıl Tüketilir?</h3>
<ol>
  <li><strong>Hafifçe Isıtın:</strong> Kısık ateşte birkaç dakika ısıtmanız civil peynirinin lif lif uzayan dokusunu ve tereyağımsı yayla kaymağı aromasını ortaya çıkarır.</li>
  <li><strong>Sıcak Ekmek veya Kete ile Servis Edin:</strong> İspir kahvaltı geleneğinde sıcak ekmek, kete, taze çay ve yöresel kahvaltılıklarla birlikte sunulur.</li>
</ol>
<p style="font-size:13px;color:#64748b;"><em>Alerjen Bilgisi: Geleneksel Horis tarifi süt ve gluten (buğday) içerir. Saklama koşulları ve kesin içerik için ürün etiketini kontrol ediniz.</em></p>

${ctaBox({
  eyebrow: 'HER HELVA TATLI DEĞİLDİR!',
  title: 'İspir’in Meşhur Horis Lezzetiyle Kahvaltınızı Değiştirin',
  desc: 'Civil peynirinin lif lif uzayan dokusunu ve İspir’in geleneksel kahvaltı kültürünü taze üretim PEKEFE güvencesiyle sofranıza taşıyın.',
  primaryLabel: 'PEKEFE İspir Horis Sipariş Ver →',
  primaryHref: horisUrl,
  secondaryLabel: 'Diğer İspir Lezzetleri',
  secondaryHref: '/yoresel-urunler/diger-ispir-lezzetleri',
})}`,
    },

    // 14. Hakiki İspir Dut Pekmezi Nasıl Anlaşılır? Gün Pekmezi ile Kaynatma Pekmez Farkı
    {
      id: 'blog-14',
      title: 'Hakiki İspir Dut Pekmezi Nasıl Anlaşılır? Gün Pekmezi ile Kaynatma Pekmez Arasındaki 6 Fark',
      slug: 'hakiki-ispir-dut-pekmezi-nasil-anlasilir-gun-pekmezi-farki',
      category: 'Üretim',
      image: '/pekefe-dut-pekmezi-kavanoz-tr.jpg',
      metaDesc:
        'Hakiki İspir dut pekmezi nasıl anlaşılır? Güneşle yoğunlaştırılan Gün Pekmezi ile kaynatma pekmez arasındaki 6 temel fark, HMF ve kıvam testi rehberi.',
      isFeatured: true,
      isActive: true,
      content: `<h2>Hakiki İspir Dut Pekmezini Diğer Pekmezlerden Ayıran Gerçek Kriterler</h2>
<p>Doğal pekmez seçerken yalnızca etiket üzerindeki ifadeler değil; pekmezin <strong>rengi, akışkanlığı, kokusu, boğazda bıraktığı his ve üretim yöntemi</strong> belirleyicidir. Erzurum İspir vadisinin asırlık geleneğinde öne çıkan <strong>Dut Gün Pekmezi</strong>, şırayı yüksek ateşte uzun süre kaynatmak yerine yayla güneşinin doğal sıcaklığıyla sabırla yoğunlaştırarak bambaşka bir kalite standardı sunar.</p>

<h3>Gün Pekmezi ile Kaynatma Pekmez Arasındaki 6 Temel Fark</h3>
<ol>
  <li><strong>Isıl İşlem ve HMF Dengesi:</strong> Kaynatma pekmezler yüksek ateşte uzun süre piştiğinde karamelize olur ve yanık şeker kokusu gelişebilir. Gün Pekmezi ise şırayı yakmadan güneşin doğal sıcaklığıyla yoğunlaştırıldığı için doğal aroması ve HMF dengesi korunur.</li>
  <li><strong>Renk ve Parlaklık:</strong> Hakiki İspir Dut Gün Pekmezi koyu kehribar-bordo tonlarında, berrak ve canlı bir görünüme sahiptir; kömürleşmiş siyaha dönük donuk bir renk taşımaz.</li>
  <li><strong>Koku ve Boğaz Hissi:</strong> Kavanoz açıldığında taze beyaz dutun hafif meyvemsi kokusu hissedilir. Kaşıkla tadıldığında boğazı yakan acımsı bir yanık tat bırakmaz.</li>
  <li><strong>Akışkanlık ve Kıvam:</strong> Ne su gibi akıp gider ne de glikoz şurubu eklenmiş ürünler gibi yapay biçimde lastikleşir; ipeksi ve dengeli bir akışkanlığa sahiptir.</li>
  <li><strong>İlave Şeker ve Katkı Yokluğu:</strong> Gerçek İspir dut pekmezi yalnızca %100 saf İspir beyaz dutunun kendi doğal şırasından oluşur; rafine şeker, glikoz şurubu, kıvam artırıcı veya koruyucu içermez.</li>
  <li><strong>Mevsimsel Sınırlı Rekolte:</strong> Yayla güneşine ve yaz hasadına bağlı olarak üretildiği için her yıl sınırlı miktarda elde edilir.</li>
</ol>

<h3>Evde Hakiki Dut Pekmezi Nasıl Kontrol Edilir?</h3>
<p>Bir kaşık pekmezi oda sıcaklığında beyaz bir tabağa damlattığınızda renginin canlı kehribar tonunu koruduğunu, kokusunun yanık değil taze meyve karakterli olduğunu ve buzdolabında donmadan yoğunlaştığını görürsünüz. En güvenilir yöntem ise şeffaf üretim yapan, menşei ve analiz süreçleri açık bir üreticiden doğrudan temin etmektir.</p>

${ctaBox({
  eyebrow: 'YAYLA GÜNEŞİNDE SABIRLA YOĞUNLAŞTIRILDI',
  title: 'Hakiki PEKEFE İspir Dut Gün Pekmezini Sofranıza Taşıyın',
  desc: 'Şırayı yakmadan, ilave şeker ve katkı eklemeden Erzurum İspir’de üretilen hakiki Dut Gün Pekmezi cam kavanozda kapınızda.',
  primaryLabel: 'İspir Dut Gün Pekmezi İncele →',
  primaryHref: dutPekmezUrl,
  secondaryLabel: 'Tüm Pekmez Çeşitleri',
  secondaryHref: '/pekmez-cesitleri',
})}`,
    },

    // 15. HMF Nedir? Pekmez Üretiminde Sıcaklık, Süre ve Güneşin Önemi
    {
      id: 'blog-hmf',
      title: 'HMF Nedir? Pekmez Üretiminde Sıcaklık, Süre ve Güneşin Önemi',
      slug: 'hmf-nedir-pekmez-uretiminde-sicakligin-onemi',
      category: 'Üretim',
      image: '/uploads/hmf-bilimsel-laboratuvar-analizi.jpg',
      metaDesc:
        'Dut pekmezi üretiminde HMF (5-Hidroksimetilfurfural) nedir? Yüksek ateşte yakmadan, yayla güneşinde doğal ve kontrollü yoğunlaştırmanın bilimsel incelikleri.',
      isFeatured: true,
      isActive: true,
      content: `<h2>HMF (5-Hidroksimetilfurfural) Nedir?</h2>
<p>HMF (5-Hidroksimetilfurfural), şeker içeren gıdaların yüksek sıcaklığa maruz kalması sırasında oluşabilen doğal bir bileşiktir. Özellikle dut pekmezi, bal, reçel ve benzeri meyve şekeri bakımından zengin ürünlerde sıcaklık ve ısıl işlem süresi, HMF oluşumunu etkileyen en önemli faktörler arasında yer alır.</p>

<h3>Pekmez Üretiminde Sıcaklık ve Süre Neden Önemlidir?</h3>
<p>Pekmez üretiminde dut şırasının çok yüksek sıcaklıklarda ve uzun süre kaynatılması, HMF oluşumunun artmasına ve meyvenin doğal aromasının kaybolmasına neden olabilir. Bu nedenle geleneksel pekmez üretiminde sıcaklığın kontrol edilmesi ve şıranın gereğinden fazla ısıya maruz bırakılmaması büyük önem taşır.</p>

<h3>PEKEFE&apos;de HMF&apos;ye Neden Dikkat Ediyoruz?</h3>
<p>PEKEFE&apos;nin geleneksel üretim anlayışında dut şırasını yüksek ateşte uzun süre kaynatmak yerine, güneş ışığının ve doğal sıcaklığın etkisinden yararlanarak kontrollü biçimde yoğunlaştırmak esastır. Bu yaklaşım, İlhan Efe&apos;nin İspir vadisinde yıllardır sürdürdüğü geleneksel üretim anlayışının ve zanaatkarlığının önemli bir parçasıdır.</p>

<blockquote>“Şırayı yakmadan, güneşin doğal sıcaklığından yararlanarak, uzun sürede yoğunlaştırmak.” — İlhan Efe</blockquote>

<h3>Doğal Üretim, Kontrollü Süreç</h3>
<p>HMF oluşumu yalnızca sıcaklığa bağlı değildir; süre, pH dengesi, meyve şekeri konsantrasyonu ve saklama koşulları da HMF miktarını etkileyebilir. Bu nedenle PEKEFE&apos;nin yaklaşımı: <strong>“HMF yoktur” demek değil; yüksek sıcaklıkta gereksiz ve uzun süreli kaynatmadan kaçınan, şeffaf ve kontrollü geleneksel üretim yöntemini benimsemektir.</strong></p>

${ctaBox({
  eyebrow: 'BİLİNÇLİ VE ŞEFFAF ÜRETİM',
  title: 'Güneşin Doğal Sıcaklığıyla Yoğunlaştırılan İspir Dut Gün Pekmezi',
  desc: 'Yüksek ateşte yakmadan, İspir yayla güneşiyle sabırla hazırlanan katkısız PEKEFE Dut Gün Pekmezini keşfedin.',
  primaryLabel: 'İspir Dut Gün Pekmezi Satın Al →',
  primaryHref: dutPekmezUrl,
  secondaryLabel: 'Karadut Pekmezi',
  secondaryHref: karadutUrl,
})}`,
    },
  ];
}
