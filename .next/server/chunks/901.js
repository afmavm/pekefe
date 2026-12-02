"use strict";exports.id=901,exports.ids=[901],exports.modules={22035:(a,b,c)=>{c.d(b,{Fy:()=>m,OY:()=>k,PS:()=>p,ZT:()=>l,ru:()=>o,xE:()=>n});var d=c(41916),e=c(87969),f=c(23211),g=c(93061);async function h(a,b,c){try{let d=b&&(b.headers.get("x-forwarded-for")?.split(",")[0].trim()||b.headers.get("x-real-ip")||b.ip)||"127.0.0.1",e=b?new URL(b.url).pathname:"Bilinmeyen API",f=b?b.method:"Bilinmeyen Metod";await g.prisma.authLog.create({data:{ip:d,userId:c||null,route:e,method:f,failReason:a}})}catch(a){console.error("Audit log logging failed:",a)}}async function i(a){let b=await (0,d.getServerSession)(e.authOptions);return b&&b.user&&b.user.id?{ok:!0,authorized:!0,session:b}:(a&&await h("Oturum bulunamadı veya ge\xe7ersiz.",a),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in oturum a\xe7manız gerekmektedir.",code:"UNAUTHORIZED",statusCode:401},{status:401})})}async function j(a){let b=await i(a);return b.ok?"DEALER"!==b.session.user.role||b.session.user.isApproved?b:(a&&await h("Onaylanmamış \xfcye erişim denemesi.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Hesabınız hen\xfcz onaylanmamıştır. L\xfctfen y\xf6neticinizle iletişime ge\xe7in.",code:"NOT_APPROVED",statusCode:403},{status:403})}):b}function k(a){return["SUPER_ADMIN","ADMIN","STOCK_MANAGER","ORDER_MANAGER","ACCOUNTANT","PRODUCTION_MANAGER","CONTENT_EDITOR","SUPPORT_AGENT","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"].includes(String(a||"").trim().toUpperCase())}async function l(a){let b=await j(a);return b.ok?["SUPER_ADMIN","ADMIN"].includes(b.session.user.role)?b:(a&&await h("Admin yetkisi eksik.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in y\xf6netici yetkisi gerekmektedir.",code:"FORBIDDEN",statusCode:403},{status:403})}):b}async function m(a){let b=await j(a);return b.ok?k(b.session.user.role)?b:(a&&await h("ERP yetkisi eksik.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in ERP personeli yetkisi gerekmektedir.",code:"FORBIDDEN",statusCode:403},{status:403})}):b}async function n(a,b){let c,d;"string"==typeof a?d=a:(c=a,d=b||"");let e=await j(c);return e.ok&&"ADMIN"!==e.session.user.role&&"SUPER_ADMIN"!==e.session.user.role&&e.session.user.id!==d?(c&&await h(`Yetkisiz kaynak erişim denemesi (Beklenen Sahip: ${d}, İsteyen: ${e.session.user.id})`,c,e.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu kaynağa erişim veya işlem yapma yetkiniz bulunmamaktadır.",code:"FORBIDDEN",statusCode:403},{status:403})}):e}function o(a,b){return async(c,d)=>{let e;return(e=b?.role==="ADMIN"||b?.role==="SUPER_ADMIN"?await l(c):b?.requireApproved!==!1?await j(c):await i(c)).ok?b?.role&&"ADMIN"!==b.role&&"SUPER_ADMIN"!==b.role&&e.session.user.role!==b.role&&!k(e.session.user.role)?(await h(`Yetersiz rol yetkisi (Gerekli: ${b.role})`,c,e.session.user.id),f.NextResponse.json({error:"Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır.",code:"FORBIDDEN",statusCode:403},{status:403})):a(c,{...d,session:e.session}):e.response}}async function p(a,b){let c=await j(b);if(!c.ok)return c;let d=c.session.user;if("SUPER_ADMIN"===d.role||"ADMIN"===d.role)return c;try{if(!await g.prisma.userRole.findFirst({where:{userId:d.id,role:{permissions:{some:{permission:{name:a}}}}}}))return b&&await h(`Yetkisiz API erişim denemesi (Gerekli Yetki: ${a})`,b,d.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:`Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır: ${a}`,code:"FORBIDDEN",statusCode:403},{status:403})}}catch(c){if(console.error("Error verifying permission in DB:",c),!(d.permissions||[]).includes(a))return b&&await h(`Yetkisiz API erişim denemesi - Fallback Kontrol (Gerekli Yetki: ${a})`,b,d.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:`Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır: ${a}`,code:"FORBIDDEN",statusCode:403},{status:403})}}return c}},74867:(a,b,c)=>{function d(a,b,c){for(let c of b){let b=a.find(a=>{let b=`${a.name||""} ${a.slug||""}`.toLocaleLowerCase("tr-TR");return c.test(b)&&a.slug});if(b?.slug)return`/urun/${b.slug}`}return c}function e(a){let b=a.secondaryLabel&&a.secondaryHref?`<a href="${a.secondaryHref}" style="display:inline-block;background-color:#b45309;color:#ffffff;padding:12px 22px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;margin:6px;">${a.secondaryLabel}</a>`:"";return`<div style="background:linear-gradient(135deg,#fdf8f6 0%,#fffbeb 100%);border:1.5px solid #e7d5cc;padding:24px;border-radius:18px;margin:28px 0;text-align:center;">
  <p style="margin:0 0 6px 0;font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#b45309;">${a.eyebrow}</p>
  <h3 style="color:#6b1d2f;margin:0 0 10px 0;font-size:20px;line-height:1.3;">${a.title}</h3>
  <p style="color:#475569;font-size:14px;line-height:1.65;max-width:580px;margin:0 auto 16px auto;">${a.desc}</p>
  <div>
    <a href="${a.primaryHref}" style="display:inline-block;background-color:#6b1d2f;color:#ffffff;padding:12px 24px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;margin:6px;">${a.primaryLabel}</a>
    ${b}
  </div>
  <p style="margin:12px 0 0 0;font-size:12px;color:#64748b;">✓ %100 Katkısız Erzurum İspir \xdcretimi &nbsp;\xb7&nbsp; ✓ 500 TL \xdczeri \xdccretsiz Kargo &nbsp;\xb7&nbsp; ✓ 15:00&apos;e Kadar Aynı G\xfcn Kargo</p>
</div>`}function f(a=[]){let b=d(a,[/dut gün pekmezi|dut gun pekmezi/,/dut pekmez/],"/pekmez-cesitleri/dut-pekmezi"),c=d(a,[/karadut pekmez/,/karadut/],"/pekmez-cesitleri/karadut-pekmezi"),g=d(a,[/karakovan/,/çiçek bal|cicek bal|yayla bal|ham bal/],"/yoresel-urunler");d(a,[/sade.*pestil/],"/pestil-cesitleri/sade-dut-pestili");let h=d(a,[/cevizli.*pestil/],"/pestil-cesitleri/cevizli-dut-pestili"),i=d(a,[/sarma.*pestil|muska.*pestil/],"/pestil-cesitleri/geleneksel-dut-pestili"),j=d(a,[/cevizli.*köme|cevizli.*kome|dut kömesi|dut komesi/],"/kome-cesitleri/cevizli-kome"),k=d(a,[/tek çekim|tek cekim/],"/kome-cesitleri"),l=d(a,[/ispir.*fasulye|şeker fasulye|seker fasulye|fasulye/],"/yoresel-urunler"),m=d(a,[/kuru kaymak|yayla.*kaymak/],"/yoresel-urunler/diger-ispir-lezzetleri"),n=d(a,[/horis|hores|peynir helva/],"/yoresel-urunler/diger-ispir-lezzetleri"),o=d(a,[/dut sirke|sirke/],"/yoresel-urunler");return[{id:"blog-1",title:"Geleneksel İspir Dut G\xfcn Pekmezi Nasıl \xdcretilir? Sırları ve Farkı",slug:"geleneksel-ispir-dut-pekmezi-nasil-uretilir",category:"\xdcretim",image:"/ispir-dut-hasadi.png",metaDesc:"Erzurum İspir dut g\xfcn pekmezi nasıl \xfcretilir? Y\xfcksek ateşte yakılmadan g\xfcneşin doğal sıcaklığıyla yoğunlaştırılan katkısız pekmezin sırları.",isFeatured:!0,isActive:!0,content:`<h2>2000 Metre Rakımda Başlayan Saf İspir Dut Hasadı</h2>
<p>Erzurum&apos;un <strong>İspir vadisi</strong>, y\xfcksek rakımı, berrak dağ havası ve yoğun yaz g\xfcneşiyle T\xfcrkiye&apos;nin en aromatik beyaz dutlarının yetiştiği nadide bir mikroklimadır. Her yaz Temmuz ve Ağustos aylarında tam olgunluğa ulaşan beyaz dutlar, toprağa değmeden dokuma hasavan bezlerine \xf6zenle toplanır.</p>
<p>Pekmezin ger\xe7ek kalitesi yalnızca meyvenin g\xfczelliğinden değil, <strong>şıranın nasıl yoğunlaştırıldığından</strong> doğar. Market raflarında g\xf6rd\xfcğ\xfcn\xfcz, boğazda yanık ve acı bir his bırakan end\xfcstriyel pekmezlerin aksine, PEKEFE İspir Dut G\xfcn Pekmezi y\xfcksek ateşte yakılmadan, <strong>İspir g\xfcneşinin doğal sıcaklığında</strong> sabırla kıvam alır.</p>

<h3>PEKEFE İspir Dut G\xfcn Pekmezini Benzersiz Kılan 4 Adım</h3>
<ol>
  <li><strong>Saf Beyaz Dut Şırası:</strong> Olgunlaşmış dutlar hi\xe7bir ilave şeker, glikoz şurubu veya katkı eklenmeden sıkılır; yalnızca dutun kendi \xf6z şırası alınır.</li>
  <li><strong>Y\xfcksek Ateş Yerine G\xfcneşin Doğal Sıcaklığı:</strong> Şıra uzun s\xfcre y\xfcksek ateşte kaynatılarak karamelize edilmez; İspir g\xfcneşinin altında kontroll\xfc ve sabırlı bi\xe7imde yoğunlaştırılır.</li>
  <li><strong>D\xfcş\xfck HMF ve Yumuşak İ\xe7im:</strong> Aşırı ısıl işlem g\xf6rmediği i\xe7in boğazı yakmaz; berrak kehribar rengini, doğal meyve kokusunu ve besin karakterini korur.</li>
  <li><strong>Hijyenik Cam Kavanoz M\xfch\xfcrleme:</strong> Kıvamına ulaşan g\xfcn pekmezi, koruyucu kullanılmadan steril cam kavanozlara doldurulup vakumlu emniyet kapağıyla sofranıza hazırlanır.</li>
</ol>

${e({eyebrow:"İSPİR G\xdcNEŞİYLE DOĞAL YOĞUNLAŞTIRMA",title:"İlk Kaşıkta Farkı Hissedeceğiniz Hakiki İspir Dut G\xfcn Pekmezi",desc:"İlave şekersiz, glikozsuz ve d\xfcş\xfck HMF analiz raporlu sınırlı sezon hasadı PEKEFE İspir Dut Pekmezi \xe7eşitlerini doğrudan \xfcreticisinden g\xfcvenle sipariş verin.",primaryLabel:"İspir Dut Pekmezini İncele →",primaryHref:b,secondaryLabel:"T\xfcm Pekmez \xc7eşitleri",secondaryHref:"/pekmez-cesitleri"})}

<h3>Ger\xe7ek Dut G\xfcn Pekmezi Evde Nasıl Anlaşılır?</h3>
<ul>
  <li><strong>Boğazda Yanma Yapmaz:</strong> Yutulduğunda acı yanık tat değil, taze beyaz dutun yumuşak ve ferah aroması kalır.</li>
  <li><strong>Kaşık Testi:</strong> Soğuk kaşıktan kopmadan, akıcı ama dolgun bir şerit halinde iner; su gibi dağılmaz, sakız gibi uzamaz.</li>
  <li><strong>Sade Etiket:</strong> İ\xe7indekiler satırında yalnızca <em>%100 Doğal İspir Beyaz Dut Şırası</em> bulunur.</li>
</ul>

<h3>Sık\xe7a Sorulan Sorular</h3>
<p><strong>Dut g\xfcn pekmezi neden buzdolabına konmaz?</strong> Oda sıcaklığında (18–22\xb0C), serin ve doğrudan g\xfcneş almayan bir dolapta saklamak ideal akışkanlığını korur. Soğukta kıvamı doğal olarak koyulaşabilir; oda ısısında tekrar akışkan hale gelir.</p>
<p><strong>G\xfcnde ne kadar t\xfcketilmeli?</strong> Kahvaltıda sade olarak veya taş değirmen tahin eşliğinde g\xfcnde 1–2 tatlı kaşığı t\xfcketilmesi \xf6nerilir.</p>`},{id:"blog-2",title:"Ham \xc7i\xe7ek Balı ve İşlenmiş Bal Arasındaki 5 Hayati Fark",slug:"ham-cicek-bali-ve-islenmis-bal-arasindaki-farklar",category:"Sağlık",image:"/ispir-manzara-hero.png",metaDesc:"Ham \xe7i\xe7ek balı ile işlenmiş bal arasındaki 5 temel fark nedir? Past\xf6rize edilmemiş, polen zenginliğini koruyan y\xfcksek rakım İspir yayla balı rehberi.",isFeatured:!0,isActive:!0,content:`<h2>Kovandan Sofraya: Ham Bal Neden Market Ballarından Farklıdır?</h2>
<p>Market raflarında aylarca kristalize olmadan cam gibi duran ballar ile 2200 metre rakımlı Ka\xe7kar ve İspir yaylalarından elde edilen <strong>ham \xe7i\xe7ek balı</strong> arasında b\xfcy\xfck bir kalite farkı vardır. Ham bal; y\xfcksek ısıl işlem (past\xf6rizasyon) uygulanmadan ve mikron d\xfczeyinde polen filtresinden ge\xe7irilmeden doğal haliyle kavanozlanan saf baldır.</p>

<h3>Hakiki Ham \xc7i\xe7ek Balını Ayıran 5 Kritik \xd6zellik</h3>
<ol>
  <li><strong>Past\xf6rize Edilmez (Y\xfcksek Isı G\xf6rmez):</strong> End\xfcstriyel ballar raf \xf6mr\xfc boyunca sıvı kalsın diye 65–70\xb0C \xfczerinde ısıtılır; bu işlem hassas enzimlerin yapısını bozar. Ham bal ise ısıl işlem g\xf6rmeden doğal formunda saklanır.</li>
  <li><strong>Doğal Polen Zenginliği Korunur:</strong> \xc7i\xe7ek polenleri balın botanik kimliğini ve besin değerini taşır. Ham balda polenler filtre edilerek yok edilmez.</li>
  <li><strong>Doğal Kristalleşme Saflık G\xf6stergesidir:</strong> Hakiki ham bal serin ortamda zamanla kremsi bir yapıya b\xfcr\xfcnerek kristalleşebilir. Bu bozulma değil, balın işlem g\xf6rmediğinin doğal işaretidir.</li>
  <li><strong>Y\xfcksek Rakım Endemik Yayla Florası:</strong> Tarım ila\xe7larından uzak 2000m+ İspir yaylalarındaki kır \xe7i\xe7eklerinin zengin nektarı ham balda belirgin, \xe7ok katmanlı bir aroma bırakır.</li>
  <li><strong>Şeker Şurubu ve Katkı İ\xe7ermez:</strong> Analiz raporlarıyla doğrulanan saf yayla balı, kahvaltılarda \xe7ocuklardan yetişkinlere kadar g\xfcvenle t\xfcketilir.</li>
</ol>

${e({eyebrow:"2200M Y\xdcKSEK RAKIM YAYLA FLORASI",title:"Isıl İşlem G\xf6rmemiş Hakiki İspir Yayla Balıyla Tanışın",desc:"Doğal polen dokusunu ve Ka\xe7kar yaylalarının eşsiz \xe7i\xe7ek aromasını koruyan katkısız PEKEFE y\xf6resel \xfcr\xfcnlerini şimdi keşfedin.",primaryLabel:"Doğal Yayla \xdcr\xfcnlerini İncele →",primaryHref:g,secondaryLabel:"T\xfcm Y\xf6resel \xdcr\xfcnler",secondaryHref:"/yoresel-urunler"})}

<h3>Ham Bal Nasıl Saklanmalı ve T\xfcketilmelidir?</h3>
<p>Ham balı doğrudan g\xfcneş ışığından uzak, serin ve kuru bir dolapta (18–22\xb0C) cam kavanoz kapağı sıkıca kapalı olarak muhafaza ediniz. Sıcak \xe7ayın veya kaynar s\xfct\xfcn i\xe7ine doğrudan eklemek yerine ılık i\xe7eceklerle veya kahvaltıda sade / tereyağı-kaymak eşliğinde tahta ya da seramik kaşıkla t\xfcketmeniz aromasını en iyi şekilde korur.</p>`},{id:"blog-3",title:"Erzurum İspir Pestil ve K\xf6me Hazırlamanın Asırlık Sırları",slug:"pestil-ve-kome-hazirlamanin-incelikleri",category:"Tarifler",image:"/ispir-pestil-kome-kompozisyon.png",metaDesc:"Erzurum İspir dut pestili ve cevizli k\xf6me nasıl hazırlanır? Glikozsuz saf dut şırası ve yerli İspir ceviziyle g\xfcneşte kurutmanın incelikleri.",isFeatured:!1,isActive:!0,content:`<h2>İspir&apos;in Asırlık Enerji Mirası: Pestil ve Cevizli K\xf6me</h2>
<p>Erzurum İspir&apos;de yaz sonu dut hasadı başladığında, y\xf6renin en \xf6zel mutfak geleneklerinden biri canlanır: <strong>doğal dut pestili</strong> ve <strong>yerli cevizli k\xf6me</strong> \xfcretimi. Rafine şekerli, glikoz şuruplu paketli atıştırmalıklara karşı Anadolu&apos;nun y\xfczyıllardır koruduğu en temiz, en doyurucu doğal lezzetlerdir.</p>

<h3>Hakiki İspir Pestil ve K\xf6mesinin 4 Altın Kuralı</h3>
<ul>
  <li><strong>Sıfır Glikoz Şurubu ve İlave Şeker:</strong> Har\xe7 (<em>herle</em>), yalnızca %100 İspir beyaz dut şırası, s\xfct ve doğal buğday unu ile hazırlanır; tatlandırıcı veya kıvam artırıcı kullanılmaz.</li>
  <li><strong>Yerli İspir Kelebek Cevizi:</strong> K\xf6me yapımında ipe dizilen b\xfct\xfcn yerli cevizler, yağ oranı y\xfcksek ve yoğun aromalıdır; her dilimde diri dokusunu hissettirir.</li>
  <li><strong>Keten Bezlerde G\xfcneşte Kurutma:</strong> Fırınlama veya kimyasal şoklama yapılmaz; incecik serilen pestiller ve şıraya batırılan k\xf6meler İspir&apos;in nemsiz dağ r\xfczgarı ve g\xfcneşinde doğal olarak kurutulur.</li>
  <li><strong>Esnek, Ağızda Dağılan Doku:</strong> Doğru nem dengesinde toplanan pestil ve k\xf6meler sertleşmez; kahve ve \xe7ay yanında kusursuz bir lokum kıvamı sunar.</li>
</ul>

${e({eyebrow:"GLİKOZSUZ & G\xdcNEŞTE DOĞAL KURUTMA",title:"\xc7ay ve Kahve Yanına En Doğal İspir İkramlığı",desc:"Yerli İspir cevizli k\xf6me, yaprak dut pestili, sarma ve muska tatlılarını taze \xfcretim garantisiyle hemen sipariş edin.",primaryLabel:"Pestil \xc7eşitlerini İncele →",primaryHref:"/pestil-cesitleri",secondaryLabel:"Cevizli K\xf6me \xc7eşitleri",secondaryHref:"/kome-cesitleri"})}

<h3>Misafir Sofraları ve Ara \xd6ğ\xfcnler İ\xe7in Servis \xd6nerileri</h3>
<p>Cevizli k\xf6meyi verev (\xe7apraz) dilimleyerek T\xfcrk kahvesinin yanında ikram edebilir; sade yaprak pestilin i\xe7ine taze İspir cevizi veya yayla kaymağı sararak 1 dakikada rafine şekersiz gurme bir tatlı hazırlayabilirsiniz.</p>`},{id:"blog-4",title:"Dut Pekmezinin 7 Temel Besin Değeri ve G\xfcnl\xfck T\xfcketim Rehberi",slug:"dut-pekmezinin-sagliga-faydalari",category:"Sağlık",image:"/pekefe-dut-pekmezi-kavanoz-tr.jpg",metaDesc:"Doğal İspir dut pekmezinin besin değerleri, demir-kalsiyum zenginliği ve g\xfcnl\xfck t\xfcketim \xf6nerileri. Katkısız g\xfcn pekmezi rehberi.",isFeatured:!1,isActive:!0,content:`<h2>Neden Her Kahvaltı Sofrasında Hakiki Dut Pekmezi Olmalı?</h2>
<p>Geleneksel Anadolu beslenme k\xfclt\xfcr\xfcn\xfcn temel taşlarından biri olan <strong>İspir dut pekmezi</strong>, rafine şeker i\xe7ermeyen doğal meyve şekeri ve yoğun mineral profiliyle g\xfcn\xfcn her saatinde g\xfcvenle tercih edilen bir besindir. \xd6zellikle y\xfcksek ateşte yakılmadan <strong>g\xfcneşte yoğunlaştırılan g\xfcn pekmezi</strong>, dutun doğal karakterini en saf haliyle korur.</p>

<h3>PEKEFE İspir Dut Pekmezinin \xd6ne \xc7ıkan 7 Besinsel \xd6zelliği</h3>
<ol>
  <li><strong>Doğal Demir Kaynağı:</strong> 100 gramında ortalama 9–10 mg organik demir i\xe7ererek g\xfcnl\xfck demir alımına doğal katkı sunar.</li>
  <li><strong>Kalsiyum ve Magnezyum Zenginliği:</strong> Kemik ve diş yapısının korunması i\xe7in \xf6nemli mineralleri doğal meyve \xf6z\xfcnde barındırır.</li>
  <li><strong>Temiz ve Hızlı Enerji:</strong> Sporcular, \xf6ğrenciler ve yoğun \xe7alışanlar i\xe7in rafine şekersiz, katkısız enerji desteği sağlar.</li>
  <li><strong>Potasyum ve Antioksidan İ\xe7erik:</strong> Olgun İspir beyaz ve karadutlarından gelen doğal bitkisel bileşenleri taşır.</li>
  <li><strong>Yumuşak İ\xe7imli G\xfcn Pekmezi Konforu:</strong> Y\xfcksek ateşte kavrulmadığı i\xe7in mideyi ve boğazı yormayan hafif, ferah bir tada sahiptir.</li>
  <li><strong>\xc7ocuklar İ\xe7in G\xfcvenilir Tatlandırıcı:</strong> Yoğurt, yulaf lapası, pankek veya ev yapımı kurabiyelerde beyaz şeker yerine doğal alternatif olarak kullanılır.</li>
  <li><strong>Tahinle M\xfckemmel Besin Dengesi:</strong> Taş değirmen tahinle birleştiğinde sağlıklı yağlar, bitkisel protein ve doğal meyve şekerini tek kasede buluşturur.</li>
</ol>

${e({eyebrow:"AKREDİTE LABORATUVAR ANALİZ RAPORLU",title:"Aileniz İ\xe7in %100 Saf İspir Dut & Karadut Pekmezi",desc:"Sıfır ilave şeker, sıfır glikoz şurubu ve g\xfcneşin doğal sıcaklığında kıvam alan PEKEFE pekmezlerini hemen deneyin.",primaryLabel:"Dut G\xfcn Pekmezi Sipariş Ver →",primaryHref:b,secondaryLabel:"Karadut Pekmezini İncele",secondaryHref:c})}

<h3>G\xfcnl\xfck T\xfcketim \xd6nerisi</h3>
<p>Sabah kahvaltılarında sade olarak 1–2 tatlı kaşığı t\xfcketebilir, tahinle karıştırabilir veya ılık s\xfct/yoğurt kaselerinize ekleyebilirsiniz. Besin ve aroma kalitesini korumak i\xe7in temiz, kuru kaşık kullanmayı ve kavanozu serin, karanlık bir dolapta saklamayı unutmayın.</p>`},{id:"blog-5",title:"2200m Rakımlı Ka\xe7kar ve İspir Yaylalarının Endemik Flora Zenginliği",slug:"ispir-yaylalarinin-2200m-rakimli-flora-zenginligi",category:"Genel",image:"/ispir-manzara-hero.png",metaDesc:"Erzurum İspir ve Ka\xe7kar dağlarının 2200m rakımlı yaylalarındaki endemik bitki florası, PEKEFE bal, pekmez, reyhan ve yayla \xfcr\xfcnlerinin sırrı.",isFeatured:!1,isActive:!0,content:`<h2>Bir \xdcr\xfcn\xfcn Tadını Coğrafya Belirler: İspir Mikrokliması</h2>
<p>Erzurum&apos;un kuzeyinde, \xc7oruh Vadisi ile Ka\xe7kar Dağları&apos;nın kucaklaştığı <strong>İspir</strong>; hem Doğu Anadolu&apos;nun serin yayla iklimini hem de vadideki bol g\xfcneşli verimli toprakları aynı anda barındıran eşsiz bir coğrafyadır.</p>
<p>Sanayi tesislerinden ve yoğun tarım kimyasallarından uzak 2000–2400 metre rakımlı bu y\xfcksek yaylalarda yetişen y\xfczlerce endemik \xe7i\xe7ek, PEKEFE&apos;nin yalnızca balına değil; yayla s\xfct\xfcnden \xfcretilen <strong>kuru kaymağına</strong>, <strong>mor dağ reyhanına</strong>, <strong>dut pekmezine</strong> ve <strong>İspir şeker fasulyesine</strong> de başka hi\xe7bir yerde taklit edilemeyen bir aroma kazandırır.</p>

<h3>Y\xfcksek Rakım Neden Daha Değerli Mahsul \xdcretir?</h3>
<ul>
  <li><strong>Gece-G\xfcnd\xfcz Sıcaklık Farkı:</strong> Meyvelerde doğal şeker ve aroma bileşenlerinin daha yoğun birikmesini sağlar.</li>
  <li><strong>Nemsiz Dağ Havası:</strong> Dut, ekşi aşma (kayısı), pestil ve k\xf6melerin k\xfck\xfcrt veya koruyucu gerektirmeden g\xfcneş altında tertemiz kurumasına imk\xe2n tanır.</li>
  <li><strong>Zengin Endemik Bitki \xd6rt\xfcs\xfc:</strong> Yayla meralarında doğal otlarla beslenen s\xfcr\xfclerin s\xfct\xfc ve kır \xe7i\xe7eklerinden toplanan ham bal, y\xfcksek besin yoğunluğuna ulaşır.</li>
</ul>

${e({eyebrow:"ERZURUM İSPİR DOĞAL HASAT",title:"İspir Yaylalarının Ger\xe7ek Lezzetlerini Sofranıza Taşıyın",desc:"Dut g\xfcn pekmezinden coğrafi işaretli İspir fasulyesine, dağ reyhanından kuru kaymağa kadar t\xfcm PEKEFE koleksiyonunu keşfedin.",primaryLabel:"T\xfcm PEKEFE \xdcr\xfcnlerini Keşfet →",primaryHref:"/kategoriler",secondaryLabel:"Doğal Y\xf6resel \xdcr\xfcnler",secondaryHref:"/yoresel-urunler"})}`},{id:"blog-6",title:"Coğrafi İşaretli İspir Fasulyesi Neden \xd6zel? P\xfcf Noktaları & G\xfcve\xe7 Tarifi",slug:"ispir-kuru-fasulyesi-neden-dunyanin-en-lezzetli-fasulyesidir",category:"Tarifler",image:"/ispir-meyve-kurutma.jpg",metaDesc:"Coğrafi işaretli hakiki İspir şeker fasulyesi nasıl anlaşılır? Kabuk atmayan, \xe7abuk pişen lokum kıvamında İspir kuru fasulye g\xfcve\xe7 tarifi.",isFeatured:!0,isActive:!0,content:`<h2>T\xfcrkiye&apos;nin Gururu: Coğrafi İşaretli İspir Şeker Fasulyesi</h2>
<p>Gastronomi d\xfcnyasında adı tek başına bir kalite standardı haline gelen <strong>İspir Şeker Fasulyesi</strong>, Erzurum İspir&apos;in \xc7oruh Vadisi \xe7evresindeki kire\xe7siz, mineral zengini topraklarında yerli ata tohumlarıyla yetiştirilir. Sıradan kuru fasulyelerden farklı olarak <strong>incecik kabuklu, dolgun taneli ve pişerken asla kabuk atmayan</strong> eşsiz bir dokuya sahiptir.</p>

<h3>Hakiki İspir Fasulyesini Diğerlerinden Ayıran 4 \xd6zellik</h3>
<ul>
  <li><strong>İnce Kabuk &amp; Kabuk Atmama:</strong> Piştiğinde dağılmaz, kabuğu tanesinden ayrılmaz ve ağızda kremsi bir tereyağı yumuşaklığı bırakır.</li>
  <li><strong>Kısa Pişme S\xfcresi:</strong> Doğru ıslatma sonrası klasik fasulyelere kıyasla \xe7ok daha hızlı lokum kıvamına gelir.</li>
  <li><strong>Rahatsızlık Vermeyen Hafif Yapı:</strong> İnce zarlı doğal genetik yapısı sayesinde sindirimi diğer bakliyatlara g\xf6re \xe7ok daha rahattır.</li>
  <li><strong>El Se\xe7imi Yeni Mahsul:</strong> PEKEFE İspir fasulyeleri mevsiminde hasat edilip doğal ortamda kurutulur ve tek tek elenerek paketlenir.</li>
</ul>

<h3>Lokum Kıvamında Geleneksel İspir Fasulyesi G\xfcve\xe7 Tarifi</h3>
<ol>
  <li><strong>Islatma:</strong> 2 su bardağı PEKEFE İspir Fasulyesini bir gece \xf6nceden (8–10 saat) oda sıcaklığındaki bol i\xe7me suyunda bekletin.</li>
  <li><strong>\xd6n Haşlama:</strong> Suyunu s\xfcz\xfcp taze suyla 10 dakika hafif\xe7e kaynatın ve ilk k\xf6p\xfcğ\xfcn\xfc alın.</li>
  <li><strong>Kavurma:</strong> Toprak g\xfcve\xe7te veya kalın tabanlı tencerede yemeklik doğranmış soğanı tereyağında pembeleştirip 1 yemek kaşığı domates-biber sal\xe7ası ekleyin.</li>
  <li><strong>Yavaş Pişirme:</strong> Fasulyeleri ve \xfczerini 2 parmak ge\xe7ecek sıcak suyu ekleyip kısık ateşte yaklaşık 40–50 dakika ağır ağır pişirin; tuzu son 10 dakikada ilave edin.</li>
</ol>

${e({eyebrow:"COĞRAFİ İŞARETLİ \xb7 YENİ MAHSUL",title:"Ger\xe7ek İspir Şeker Fasulyesinin Tadına Bakın",desc:"İnce kabuklu, kolay pişen, el se\xe7imi taze sezon hakiki İspir Şeker Fasulyesi şimdi doğrudan İspir&apos;den kapınızda.",primaryLabel:"İspir Fasulyesi Sipariş Ver →",primaryHref:l,secondaryLabel:"T\xfcm Y\xf6resel \xdcr\xfcnler",secondaryHref:"/yoresel-urunler"})}`},{id:"blog-7",title:"Hakiki İspir Karakovan Balı Nedir? Doğal Petek Mumu Yenir mi?",slug:"ispir-karakovan-bali-nedir-mumu-yenir-mi",category:"Sağlık",image:"/premium-pekefe-kavanoz-tr.png",metaDesc:"Hakiki İspir karakovan balı nasıl \xfcretilir? Suni temel petek kullanılmadan arının kendi \xf6rd\xfcğ\xfc doğal petek mumu yenir mi? Detaylı rehber.",isFeatured:!1,isActive:!0,content:`<h2>İnsan Eli Değmeden Doğan Şaheser: İspir Karakovan Balı</h2>
<p><strong>Karakovan balı</strong>, arıcılık k\xfclt\xfcr\xfcn\xfcn en zahmetli ve en nadide \xfcr\xfcn\xfcd\xfcr. Standart petek ballardan en b\xfcy\xfck farkı; kovan i\xe7ine fabrikasyon temel petek (hazır mum levha) <strong>kesinlikle yerleştirilmemesidir</strong>. Arılar peteğin tamamını sıfırdan kendi salgıladıkları doğal balmumuyla \xf6rer ve 2200 metre rakımlı İspir yaylalarının kır \xe7i\xe7eklerinden topladıkları nektarla doldururlar.</p>

<h3>Karakovan Balının Doğal Mumu Yenir mi?</h3>
<p>Evet! Hakiki karakovan balındaki petek son derece <strong>ince, \xe7ıtır ve tamamen arının kendi \xfcretimi olan saf balmumudur</strong>. \xc7iğnendiğinde ağızda sakız gibi sertleşip topaklanmaz; balıyla birlikte \xe7iğneyerek rahatlıkla t\xfcketilebilir. Yapay temel petekli ballarda ise mum kalın, sert ve yutulması zor olur.</p>

<h3>Hakiki Karakovan Balını Ayırt Etmenin 3 İpucu</h3>
<ul>
  <li><strong>D\xfczensiz Doğal H\xfccre Yapısı:</strong> Arı peteği kendi \xf6rd\xfcğ\xfc i\xe7in kusursuz fabrika cetveli gibi değil, organik ve zarif kıvrımlı g\xf6r\xfcn\xfcr.</li>
  <li><strong>Kağıt Gibi İnce Petek Duvarı:</strong> \xc7atal veya bı\xe7akla kesildiğinde diren\xe7 g\xf6stermez, tereyağı gibi kolayca ayrılır.</li>
  <li><strong>Yoğun Yayla \xc7i\xe7eği Aroması:</strong> Tek bir \xe7i\xe7ek değil, y\xfcksek rakım yaylalarının zengin florasının derin kokusunu taşır.</li>
</ul>

${e({eyebrow:"DOĞAL & KATKISIZ İSPİR HASADI",title:"Y\xfcksek Rakım İspir Lezzetlerini G\xfcvenle Keşfedin",desc:"Katkısız, analiz raporlu ve doğrudan İspir&apos;den \xf6zenle paketlenen PEKEFE y\xf6resel \xfcr\xfcn koleksiyonuna g\xf6z atın.",primaryLabel:"Y\xf6resel \xdcr\xfcnleri İncele →",primaryHref:g,secondaryLabel:"Hediyelik Se\xe7kiler",secondaryHref:"/hediyelik-lezzetler"})}`},{id:"blog-8",title:"Doğal \xc7am Kozalağı Pekmezi ve Şurubu Nedir? Geleneksel Kullanım Rehberi",slug:"cam-kozalagi-surubunun-akciger-ve-solunum-yollarina-faydalari",category:"Sağlık",image:"/ispir-modern-tesis.png",metaDesc:"Doğal \xe7am kozalağı şurubu ve pekmezi nedir, nasıl t\xfcketilir? Mevsim ge\xe7işlerinde geleneksel Anadolu sofralarının aromatik doğal \xf6zleri.",isFeatured:!1,isActive:!0,content:`<h2>Anadolu&apos;nun Kadim Kış Geleneği: Doğal Bitki \xd6zleri ve Pekmezler</h2>
<p>İlkbaharda y\xfcksek rakımlı \xe7am ormanlarından toplanan taze yeşil kozalaklar, Anadolu mutfak k\xfclt\xfcr\xfcnde yıllardır mevsim ge\xe7işlerinde tercih edilen aromatik bir geleneksel şurup ve pekmez olarak hazırlanır. Yoğun \xe7am re\xe7inesi kokusu ve ferahlatıcı tadıyla \xf6zellikle sonbahar ve kış aylarında sofralarda kendine yer bulur.</p>

<h3>Katkısız Doğal Pekmez ve \xd6zleri Se\xe7erken Nelere Dikkat Etmelisiniz?</h3>
<ul>
  <li><strong>Glikoz Şurubu ve Yapay Aroma İ\xe7ermemeli:</strong> Ger\xe7ek geleneksel pekmez ve \xf6zler, sentetik tatlandırıcı veya renklendirici eklenmeden hazırlanır.</li>
  <li><strong>Kontroll\xfc Isıl İşlem:</strong> Y\xfcksek sıcaklıklarda uzun s\xfcre yakılmadan, hammaddenin doğal aromasını koruyacak şekilde işlenmelidir.</li>
  <li><strong>Cam Kavanoz ve G\xfcvenilir \xdcretici:</strong> Şeffaf i\xe7erik bilgisine ve analiz standartlarına sahip, doğrudan y\xf6resinden \xfcretim yapan markalar tercih edilmelidir.</li>
</ul>

<h3>Mevsim Ge\xe7işlerinde İspir&apos;in Doğal Destek\xe7ileri</h3>
<p>Geleneksel kış sofralarınızı zenginleştirmek i\xe7in yalnızca \xe7am \xf6zleriyle değil; <strong>İspir Dut G\xfcn Pekmezi</strong>, <strong>Karadut Pekmezi</strong> ve canlı sirke analı <strong>Doğal İspir Dut Sirkesi</strong> ile de doğal, katkısız bir g\xfcnl\xfck rutin oluşturabilirsiniz.</p>

${e({eyebrow:"KATKISIZ & ANALİZ RAPORLU",title:"Kış Sofralarınız İ\xe7in İspir&apos;in En Saf Doğal Pekmez ve Sirkeleri",desc:"İlave şekersiz İspir Dut G\xfcn Pekmezi, Karadut Pekmezi ve doğal fermantasyon Dut Sirkesini hemen keşfedin.",primaryLabel:"Pekmez \xc7eşitlerini İncele →",primaryHref:"/pekmez-cesitleri",secondaryLabel:"Doğal Dut Sirkesi",secondaryHref:o})}

<p style="font-size:12px;color:#64748b;"><em>Not: Bu yazı bilgilendirme ve geleneksel beslenme k\xfclt\xfcr\xfc ama\xe7lıdır; herhangi bir hastalığın teşhis veya tedavisi yerine ge\xe7mez.</em></p>`},{id:"blog-9",title:"Erzurum Yayla S\xfct\xfc \xdcr\xfcnleri: Kuru Kaymak, Horis ve Y\xf6resel Peynir Rehberi",slug:"erzurum-gogermis-peyniri-ve-dogal-koy-tereyagi-rehberi",category:"\xdcretim",image:"/kome-keci-peyniri.jpg",metaDesc:"Erzurum ve İspir kahvaltı k\xfclt\xfcr\xfcn\xfcn nadide lezzetleri: İspir Kuru Kaymak, tuzlu Peynir Helvası (Horis) ve y\xf6resel yayla s\xfct \xfcr\xfcnleri rehberi.",isFeatured:!1,isActive:!0,content:`<h2>Erzurum ve İspir Kahvaltı Sofralarının Nadir Gastronomi Mirası</h2>
<p>Erzurum İspir&apos;in 2000 metre rakımlı serin yaylalarında doğal kır otlarıyla beslenen hayvanların saf s\xfct\xfc, Anadolu&apos;nun en karakteristik s\xfct \xfcr\xfcnlerine hayat verir. G\xf6ğermiş (yeşil) peynir ve sarı yayla tereyağının yanı sıra, b\xf6lge dışında bulunması son derece zor olan iki ger\xe7ek başyapıt vardır: <strong>İspir Kuru Kaymak</strong> ve <strong>Geleneksel İspir Peynir Helvası (Horis)</strong>.</p>

<h3>1. İspir Kuru Kaymak (Geleneksel Yayla S\xfct\xfc Kaymağı)</h3>
<p>Saf yayla s\xfct\xfcn\xfcn \xfczerinde oluşan doğal kaymak tabakalarının, hi\xe7bir katkı veya bitkisel yağ eklenmeden temiz yayla havasında suyunu salarak kurutulmasıyla elde edilir. Yoğun s\xfct aroması ve kıtır-kremsi eşsiz dokusuyla kahvaltılarda <strong>İspir Dut Pekmezi</strong> veya ham bal ile buluştuğunda unutulmaz bir lezzet sunar.</p>

<h3>2. Her Helva Tatlı Değildir: İspir Peynir Helvası (Horis / Hores)</h3>
<p>İlk kez duyanları şaşırtan, tadanların ise vazge\xe7emediği <strong>Horis</strong>; klasik tatlı helvalardan tamamen farklı olarak <strong>hafif tuzlu, yoğun s\xfct ve peynir aromalı geleneksel bir kahvaltılıktır</strong>. Civil peyniri, s\xfct kaymağı, un ve tuzun ustalıkla buluşmasıyla hazırlanır. T\xfcketmeden \xf6nce hafif\xe7e ısıtıldığında civil peynirinin etkisiyle <strong>lif lif uzayan</strong> eşsiz kıvamı ortaya \xe7ıkar; sıcak ekmek veya kete ile kahvaltıda benzersizdir.</p>
<p style="font-size:13px;color:#64748b;"><em>Alerjen Notu: Geleneksel Horis tarifi s\xfct ve gluten (buğday) i\xe7erir.</em></p>

${e({eyebrow:"ERZURUM İSPİR KAHVALTI MİRASI",title:"Klasik Kahvaltıların Dışına \xc7ıkın: İspir Kuru Kaymak & Horis",desc:"B\xf6lge dışında bulması zor bu iki nadide Erzurum İspir kahvaltılığını taze \xfcretim ve korumalı ambalajla doğrudan sofranıza getirin.",primaryLabel:"İspir Kuru Kaymak İncele →",primaryHref:m,secondaryLabel:"İspir Horis (Peynir Helvası)",secondaryHref:n})}`},{id:"blog-10",title:"PEKEFE İle Doğrudan İspir’den Sofranıza G\xfcvenli ve Korumalı Kargo S\xfcreci",slug:"pekefe-ile-dogrudan-ureticiden-sofraniza-guvenli-kargo",category:"Haberler",image:"/ispir-paketleme-boutique.png",metaDesc:"PEKEFE kargo ve paketleme standartları: Cam kavanozlarda kırılma korumalı ambalaj, hafta i\xe7i 15:00 aynı g\xfcn kargo ve 500 TL \xfczeri \xfccretsiz teslimat.",isFeatured:!1,isActive:!0,content:`<h2>İspir&apos;den T\xfcrkiye&apos;nin Her K\xf6şesine Sapasağlam Teslimat</h2>
<p>Online y\xf6resel gıda alışverişinde m\xfcşterilerin en \xe7ok merak ettiği iki soru vardır: <em>"Cam kavanoz kırılmadan gelir mi?"</em> ve <em>"\xdcr\xfcn tazeliğini korur mu?"</em>. PEKEFE olarak 2014&apos;ten bu yana \xfcretim kalitemiz kadar <strong>paketleme ve kargo g\xfcvenliğine</strong> de aynı hassasiyeti g\xf6steriyoruz.</p>

<h3>PEKEFE 4 Aşamalı G\xfcvenli Paketleme Standardı</h3>
<ol>
  <li><strong>Vakumlu Emniyet Kapağı &amp; Koruma Bandı:</strong> T\xfcm pekmez, sirke ve bal kavanozları ilk a\xe7ılış garantili emniyet bandıyla m\xfch\xfcrlenir.</li>
  <li><strong>Darbe Emici \xc7ok Katmanlı Koruma:</strong> Cam kavanozlar \xf6zel balonlu koruyucu ve darbe emici b\xf6lmeli kutulara sabitlenir; kargo sırasında sarsıntı ve kırılma riski en aza indirilir.</li>
  <li><strong>\xdcr\xfcne \xd6zel Hava Almayan Ambalaj:</strong> Pestil, k\xf6me, kuru kaymak, dağ reyhanı ve g\xfcneş kurusu aşmalar nem ve ışıktan koruyan gıdaya uygun ambalajlarla tazeliğini korur.</li>
  <li><strong>Aynı G\xfcn Hızlı G\xf6nderim:</strong> Hafta i\xe7i saat <strong>15:00&apos;e kadar</strong> oluşturulan siparişler aynı g\xfcn anlaşmalı kargo firmalarına teslim edilir ve 1–3 iş g\xfcn\xfc i\xe7inde kapınıza ulaşır.</li>
</ol>

<h3>Kargo Hasarı Olursa Ne Olur?</h3>
<p>T\xfcm \xf6nlemlerimize rağmen kargo s\xfcrecinde kırılma veya hasar yaşanması durumunda <strong>%100 PEKEFE garantisi</strong> altındasınız. WhatsApp destek hattımıza fotoğraf iletmeniz halinde \xfcr\xfcn\xfcn\xfcz \xfccretsiz olarak yenisiyle değiştirilir veya iade alınır.</p>

${e({eyebrow:"500 TL \xdcZERİ \xdcCRETSİZ KARGO",title:"G\xfcvenli Paketleme ve Tazelik Garantisiyle Hemen Sipariş Verin",desc:"Doğrudan Erzurum İspir \xfcretim tesisimizden kapınıza kadar g\xfcvenle ulaşan katkısız PEKEFE \xfcr\xfcnlerini keşfedin.",primaryLabel:"Alışverişe Başla →",primaryHref:"/kategoriler",secondaryLabel:"Hediyelik Setleri İncele",secondaryHref:"/hediyelik-lezzetler"})}`},{id:"blog-11",title:"Dut Pestili Nasıl Yenir ve Saklanır? Sade, Cevizli, Sarma ve Muska Rehberi",slug:"dut-pestili-nasil-yenir-ve-saklanir-cesitleri-rehberi",category:"Tarifler",image:"/ispir-pestil-kurutma-gercek.png",metaDesc:"İspir dut pestili \xe7eşitleri nelerdir? Sade yaprak pestil, cevizli pestil, pestil sarma ve muska tatlısı arasındaki farklar ve taze saklama rehberi.",isFeatured:!1,isActive:!0,content:`<h2>Geleneksel İspir Dut Pestili Nasıl Hazırlanır?</h2>
<p>Erzurum İspir&apos;de yaz aylarında toplanan beyaz dutların %100 saf şırası, ilave şeker ve glikoz şurubu kullanılmadan kontroll\xfc ısıda geleneksel <em>herle</em> kıvamına getirilir ve saf keten bezlerin \xfczerine ince katmanlar halinde serilir. İspir&apos;in temiz dağ g\xfcneşi ve nemsiz r\xfczg\xe2rında doğal olarak kuruyan pestiller, esnek ve yumuşak dokusuyla Anadolu mutfağının en temiz enerji kaynaklarından biridir.</p>

<h3>Hangi Dut Pestili Size G\xf6re? 4 Pop\xfcler PEKEFE \xc7eşidi</h3>
<ul>
  <li><strong>Sade Yaprak Dut Pestili:</strong> İnce, esnek ve hafif yapısıyla sade atıştırmalık veya i\xe7ine ceviz/kaymak sararak t\xfcketmek i\xe7in idealdir.</li>
  <li><strong>Cevizli Dut Pestili:</strong> Saf dut şırasının yerli İspir ceviziyle buluştuğu, doyurucu ve y\xfcksek besin değerli klasik lezzettir.</li>
  <li><strong>Dut Pestil Sarma Tatlısı:</strong> \xd6zenle sarılmış rulo formuyla T\xfcrk kahvesi yanında ve misafir ikramlarında şık, hafif bir tatlı alternatifi sunar.</li>
  <li><strong>Dut Pestil Muska Tatlısı:</strong> \xdc\xe7gen (muska) formunda katlanan, i\xe7i bol fındık/ceviz har\xe7lı geleneksel bayram ve hediyelik lezzetidir.</li>
</ul>

<h3>Dut Pestili Kurumadan Nasıl Saklanır?</h3>
<ol>
  <li>Ambalajı a\xe7tıktan sonra hava ile temasını kesmek i\xe7in kilitli poşette veya kapaklı cam kapta muhafaza edin.</li>
  <li>Sıcak ve nemli ortamlardan uzak, serin bir dolapta saklayın.</li>
  <li>Doğal yapısı gereği serin ortamda hafif\xe7e sertleşirse, t\xfcketmeden 10 dakika \xf6nce oda sıcaklığına \xe7ıkarmanız eski yumuşak dokusuna d\xf6nmesi i\xe7in yeterlidir.</li>
</ol>

${e({eyebrow:"KETEN BEZDE G\xdcNEŞTE DOĞAL KURUTMA",title:"T\xfcm PEKEFE İspir Dut Pestili \xc7eşitlerini Keşfedin",desc:"Glikoz şurubu ve koruyucu i\xe7ermeyen, taze hasat sade, cevizli, sarma ve muska pestil \xe7eşitlerimizi hemen inceleyin.",primaryLabel:"Sade & Cevizli Pestiller →",primaryHref:h,secondaryLabel:"Pestil Sarma & Muska",secondaryHref:i})}`},{id:"blog-12",title:"Cevizli Dut K\xf6mesi (Cevizli Sucuk) Nedir? Tek \xc7ekim ve Klasik K\xf6me Farkı",slug:"cevizli-dut-komesi-nedir-tek-cekim-kome-farki-ve-kalori",category:"Tarifler",image:"/ispir-kome-gercek-hasat.jpg",metaDesc:"Erzurum İspir cevizli dut k\xf6mesi (cevizli sucuk) nasıl yapılır? Tek \xe7ekim k\xf6me ile klasik cevizli k\xf6me farkı, besin değerleri ve saklama ipu\xe7ları.",isFeatured:!0,isActive:!0,content:`<h2>İspir Cevizli Dut K\xf6mesi Nedir?</h2>
<p>T\xfcrkiye&apos;nin pek \xe7ok y\xf6resinde <em>cevizli sucuk</em> olarak bilinen, Erzurum ve İspir k\xfclt\xfcr\xfcnde ise <strong>k\xf6me</strong> adıyla anılan bu asırlık lezzet; yerli İspir kelebek cevizlerinin pamuk ipliğe dizilip %100 doğal dut şırası, s\xfct ve doğal buğday unundan hazırlanan sıcak <em>herle</em> harcına batırılarak dağ g\xfcneşinde kurutulmasıyla elde edilir.</p>

<h3>Tek \xc7ekim K\xf6me ile Klasik Cevizli K\xf6me Arasındaki Fark</h3>
<ul>
  <li><strong>Tek \xc7ekim Cevizli K\xf6me:</strong> İpe dizili yerli cevizler dut şıralı herleye yalnızca <strong>bir kez ince bir katman</strong> halinde batırılır. Her lokmada yoğun ceviz tadı \xf6n plandadır; daha hafif, az tatlı ve y\xfcksek sağlıklı yağ/protein oranlı bir atıştırmalıktır.</li>
  <li><strong>Klasik (\xc7ift \xc7ekim) İspir Cevizli Dut K\xf6mesi:</strong> Cevizler herleye birden fazla kez batırılıp aralarında dinlendirilerek dolgun, ipeksi ve yumuşak bir dut kaplaması oluşturulur. Tatlı isteğini rafine şekersiz karşılayan doyurucu bir enerji kaynağıdır.</li>
</ul>

<h3>K\xf6me Nasıl T\xfcketilir ve Saklanır?</h3>
<p>Kahve ve \xe7ay yanında, spor \xf6ncesinde veya \xe7ocukların beslenme \xe7antasında rafine şekerli atıştırmalıklara en doğal alternatiftir. Koruyucu i\xe7ermediği i\xe7in hava almayan ambalajda, g\xfcneş g\xf6rmeyen serin bir ortamda (yaz aylarında buzdolabında) muhafaza edip servis \xf6ncesi 5 dakika oda sıcaklığında bekletmeniz ideal yumuşaklığı verir.</p>

${e({eyebrow:"YERLİ İSPİR CEVİZİ & SAF DUT ŞIRASI",title:"Bol Cevizli Taze İspir Dut K\xf6melerini Şimdi Deneyin",desc:"Glikoz şurubu ve ilave şeker i\xe7ermeyen Tek \xc7ekim ve Klasik Cevizli İspir Dut K\xf6meleri doğrudan İspir&apos;den kapınızda.",primaryLabel:"Cevizli Dut K\xf6mesi İncele →",primaryHref:j,secondaryLabel:"Tek \xc7ekim K\xf6me",secondaryHref:k})}`},{id:"blog-horis",title:"Her Helva Tatlı Değildir: İspir Peynir Helvası (Horis) Nedir, Nasıl Yenir?",slug:"ispir-peynir-helvasi-horis-nedir-nasil-yenir",category:"Tarifler",image:"/kome-keci-peyniri.jpg",metaDesc:"Erzurum İspir peynir helvası (Horis / Hores) nedir? Tatlı değil hafif tuzlu, hafif ısıtıldığında lif lif uzayan civil peynirli geleneksel kahvaltılık rehberi.",isFeatured:!0,isActive:!0,content:`<h2>Her Helva Tatlı Değildir: İspir&apos;in Unutulmaz Kahvaltı Mirası Horis</h2>
<p>Erzurum&apos;un İspir y\xf6resine \xf6zg\xfc <strong>Horis</strong> (halk arasında <em>Hores</em> veya <em>İspir Peynir Helvası</em> olarak da bilinir), alışılmış tatlı helva anlayışını tamamen değiştiren \xf6zg\xfcn bir Anadolu lezzetidir. İlk kez karşılaşanları şaşırtan, tadına bakanların ise bir daha unutamadığı Horis; <strong>tatlı değil, hafif tuzlu</strong> karakterde, yoğun s\xfct ve peynir aromalı geleneksel bir kahvaltılıktır.</p>

<h3>Horis&apos;i Diğer T\xfcm Peynir ve Helvalardan Ayıran 3 \xd6zellik</h3>
<ul>
  <li><strong>Civil Peynirinin Lifli Dokusu:</strong> Geleneksel tarifinde s\xfct kaymağı ve unun \xf6zenle kavrulmasının ardından tel tel ayrılmış civil peyniri ve tuz eklenir; bu sayede lif lif ayrılan karakteristik bir kıvam doğar.</li>
  <li><strong>Sıcak Serviste Uzayan Kıvam:</strong> T\xfcketmeden \xf6nce tavada veya benmari usul\xfc hafif\xe7e ısıtıldığında peynirin lifli dokusu belirginleşir ve iştah a\xe7ıcı bi\xe7imde uzar.</li>
  <li><strong>Geleneksel Tuzlu Helva Karakteri:</strong> Şerbetli veya şekerli tatlıların aksine, sıcak ekmek ve kete eşliğinde kahvaltı sofralarının yıldızıdır.</li>
</ul>

<h3>PEKEFE İspir Horis Nasıl T\xfcketilir?</h3>
<ol>
  <li><strong>Hafif\xe7e Isıtın:</strong> Kısık ateşte birka\xe7 dakika ısıtmanız civil peynirinin lif lif uzayan dokusunu ve tereyağımsı yayla kaymağı aromasını ortaya \xe7ıkarır.</li>
  <li><strong>Sıcak Ekmek veya Kete ile Servis Edin:</strong> İspir kahvaltı geleneğinde sıcak ekmek, kete, taze \xe7ay ve y\xf6resel kahvaltılıklarla birlikte sunulur.</li>
</ol>
<p style="font-size:13px;color:#64748b;"><em>Alerjen Bilgisi: Geleneksel Horis tarifi s\xfct ve gluten (buğday) i\xe7erir. Saklama koşulları ve kesin i\xe7erik i\xe7in \xfcr\xfcn etiketini kontrol ediniz.</em></p>

${e({eyebrow:"HER HELVA TATLI DEĞİLDİR!",title:"İspir’in Meşhur Horis Lezzetiyle Kahvaltınızı Değiştirin",desc:"Civil peynirinin lif lif uzayan dokusunu ve İspir’in geleneksel kahvaltı k\xfclt\xfcr\xfcn\xfc taze \xfcretim PEKEFE g\xfcvencesiyle sofranıza taşıyın.",primaryLabel:"PEKEFE İspir Horis Sipariş Ver →",primaryHref:n,secondaryLabel:"Diğer İspir Lezzetleri",secondaryHref:"/yoresel-urunler/diger-ispir-lezzetleri"})}`},{id:"blog-14",title:"Hakiki İspir Dut Pekmezi Nasıl Anlaşılır? G\xfcn Pekmezi ile Kaynatma Pekmez Arasındaki 6 Fark",slug:"hakiki-ispir-dut-pekmezi-nasil-anlasilir-gun-pekmezi-farki",category:"\xdcretim",image:"/pekefe-dut-pekmezi-kavanoz-tr.jpg",metaDesc:"Hakiki İspir dut pekmezi nasıl anlaşılır? G\xfcneşle yoğunlaştırılan G\xfcn Pekmezi ile kaynatma pekmez arasındaki 6 temel fark, HMF ve kıvam testi rehberi.",isFeatured:!0,isActive:!0,content:`<h2>Hakiki İspir Dut Pekmezini Diğer Pekmezlerden Ayıran Ger\xe7ek Kriterler</h2>
<p>Doğal pekmez se\xe7erken yalnızca etiket \xfczerindeki ifadeler değil; pekmezin <strong>rengi, akışkanlığı, kokusu, boğazda bıraktığı his ve \xfcretim y\xf6ntemi</strong> belirleyicidir. Erzurum İspir vadisinin asırlık geleneğinde \xf6ne \xe7ıkan <strong>Dut G\xfcn Pekmezi</strong>, şırayı y\xfcksek ateşte uzun s\xfcre kaynatmak yerine yayla g\xfcneşinin doğal sıcaklığıyla sabırla yoğunlaştırarak bambaşka bir kalite standardı sunar.</p>

<h3>G\xfcn Pekmezi ile Kaynatma Pekmez Arasındaki 6 Temel Fark</h3>
<ol>
  <li><strong>Isıl İşlem ve HMF Dengesi:</strong> Kaynatma pekmezler y\xfcksek ateşte uzun s\xfcre piştiğinde karamelize olur ve yanık şeker kokusu gelişebilir. G\xfcn Pekmezi ise şırayı yakmadan g\xfcneşin doğal sıcaklığıyla yoğunlaştırıldığı i\xe7in doğal aroması ve HMF dengesi korunur.</li>
  <li><strong>Renk ve Parlaklık:</strong> Hakiki İspir Dut G\xfcn Pekmezi koyu kehribar-bordo tonlarında, berrak ve canlı bir g\xf6r\xfcn\xfcme sahiptir; k\xf6m\xfcrleşmiş siyaha d\xf6n\xfck donuk bir renk taşımaz.</li>
  <li><strong>Koku ve Boğaz Hissi:</strong> Kavanoz a\xe7ıldığında taze beyaz dutun hafif meyvemsi kokusu hissedilir. Kaşıkla tadıldığında boğazı yakan acımsı bir yanık tat bırakmaz.</li>
  <li><strong>Akışkanlık ve Kıvam:</strong> Ne su gibi akıp gider ne de glikoz şurubu eklenmiş \xfcr\xfcnler gibi yapay bi\xe7imde lastikleşir; ipeksi ve dengeli bir akışkanlığa sahiptir.</li>
  <li><strong>İlave Şeker ve Katkı Yokluğu:</strong> Ger\xe7ek İspir dut pekmezi yalnızca %100 saf İspir beyaz dutunun kendi doğal şırasından oluşur; rafine şeker, glikoz şurubu, kıvam artırıcı veya koruyucu i\xe7ermez.</li>
  <li><strong>Mevsimsel Sınırlı Rekolte:</strong> Yayla g\xfcneşine ve yaz hasadına bağlı olarak \xfcretildiği i\xe7in her yıl sınırlı miktarda elde edilir.</li>
</ol>

<h3>Evde Hakiki Dut Pekmezi Nasıl Kontrol Edilir?</h3>
<p>Bir kaşık pekmezi oda sıcaklığında beyaz bir tabağa damlattığınızda renginin canlı kehribar tonunu koruduğunu, kokusunun yanık değil taze meyve karakterli olduğunu ve buzdolabında donmadan yoğunlaştığını g\xf6r\xfcrs\xfcn\xfcz. En g\xfcvenilir y\xf6ntem ise şeffaf \xfcretim yapan, menşei ve analiz s\xfcre\xe7leri a\xe7ık bir \xfcreticiden doğrudan temin etmektir.</p>

${e({eyebrow:"YAYLA G\xdcNEŞİNDE SABIRLA YOĞUNLAŞTIRILDI",title:"Hakiki PEKEFE İspir Dut G\xfcn Pekmezini Sofranıza Taşıyın",desc:"Şırayı yakmadan, ilave şeker ve katkı eklemeden Erzurum İspir’de \xfcretilen hakiki Dut G\xfcn Pekmezi cam kavanozda kapınızda.",primaryLabel:"İspir Dut G\xfcn Pekmezi İncele →",primaryHref:b,secondaryLabel:"T\xfcm Pekmez \xc7eşitleri",secondaryHref:"/pekmez-cesitleri"})}`},{id:"blog-hmf",title:"HMF Nedir? Pekmez \xdcretiminde Sıcaklık, S\xfcre ve G\xfcneşin \xd6nemi",slug:"hmf-nedir-pekmez-uretiminde-sicakligin-onemi",category:"\xdcretim",image:"/uploads/hmf-bilimsel-laboratuvar-analizi.jpg",metaDesc:"Dut pekmezi \xfcretiminde HMF (5-Hidroksimetilfurfural) nedir? Y\xfcksek ateşte yakmadan, yayla g\xfcneşinde doğal ve kontroll\xfc yoğunlaştırmanın bilimsel incelikleri.",isFeatured:!0,isActive:!0,content:`<h2>HMF (5-Hidroksimetilfurfural) Nedir?</h2>
<p>HMF (5-Hidroksimetilfurfural), şeker i\xe7eren gıdaların y\xfcksek sıcaklığa maruz kalması sırasında oluşabilen doğal bir bileşiktir. \xd6zellikle dut pekmezi, bal, re\xe7el ve benzeri meyve şekeri bakımından zengin \xfcr\xfcnlerde sıcaklık ve ısıl işlem s\xfcresi, HMF oluşumunu etkileyen en \xf6nemli fakt\xf6rler arasında yer alır.</p>

<h3>Pekmez \xdcretiminde Sıcaklık ve S\xfcre Neden \xd6nemlidir?</h3>
<p>Pekmez \xfcretiminde dut şırasının \xe7ok y\xfcksek sıcaklıklarda ve uzun s\xfcre kaynatılması, HMF oluşumunun artmasına ve meyvenin doğal aromasının kaybolmasına neden olabilir. Bu nedenle geleneksel pekmez \xfcretiminde sıcaklığın kontrol edilmesi ve şıranın gereğinden fazla ısıya maruz bırakılmaması b\xfcy\xfck \xf6nem taşır.</p>

<h3>PEKEFE&apos;de HMF&apos;ye Neden Dikkat Ediyoruz?</h3>
<p>PEKEFE&apos;nin geleneksel \xfcretim anlayışında dut şırasını y\xfcksek ateşte uzun s\xfcre kaynatmak yerine, g\xfcneş ışığının ve doğal sıcaklığın etkisinden yararlanarak kontroll\xfc bi\xe7imde yoğunlaştırmak esastır. Bu yaklaşım, İlhan Efe&apos;nin İspir vadisinde yıllardır s\xfcrd\xfcrd\xfcğ\xfc geleneksel \xfcretim anlayışının ve zanaatkarlığının \xf6nemli bir par\xe7asıdır.</p>

<blockquote>“Şırayı yakmadan, g\xfcneşin doğal sıcaklığından yararlanarak, uzun s\xfcrede yoğunlaştırmak.” — İlhan Efe</blockquote>

<h3>Doğal \xdcretim, Kontroll\xfc S\xfcre\xe7</h3>
<p>HMF oluşumu yalnızca sıcaklığa bağlı değildir; s\xfcre, pH dengesi, meyve şekeri konsantrasyonu ve saklama koşulları da HMF miktarını etkileyebilir. Bu nedenle PEKEFE&apos;nin yaklaşımı: <strong>“HMF yoktur” demek değil; y\xfcksek sıcaklıkta gereksiz ve uzun s\xfcreli kaynatmadan ka\xe7ınan, şeffaf ve kontroll\xfc geleneksel \xfcretim y\xf6ntemini benimsemektir.</strong></p>

${e({eyebrow:"BİLİN\xc7Lİ VE ŞEFFAF \xdcRETİM",title:"G\xfcneşin Doğal Sıcaklığıyla Yoğunlaştırılan İspir Dut G\xfcn Pekmezi",desc:"Y\xfcksek ateşte yakmadan, İspir yayla g\xfcneşiyle sabırla hazırlanan katkısız PEKEFE Dut G\xfcn Pekmezini keşfedin.",primaryLabel:"İspir Dut G\xfcn Pekmezi Satın Al →",primaryHref:b,secondaryLabel:"Karadut Pekmezi",secondaryHref:c})}`}]}c.d(b,{l:()=>f})}};