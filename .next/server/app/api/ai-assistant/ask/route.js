"use strict";(()=>{var a={};a.id=7825,a.ids=[7825],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},16698:a=>{a.exports=require("node:async_hooks")},22035:(a,b,c)=>{c.d(b,{Fy:()=>m,OY:()=>k,PS:()=>p,ZT:()=>l,oC:()=>i,ru:()=>o,xE:()=>n});var d=c(41916),e=c(87969),f=c(23211),g=c(93061);async function h(a,b,c){try{let d=b&&(b.headers.get("x-forwarded-for")?.split(",")[0].trim()||b.headers.get("x-real-ip")||b.ip)||"127.0.0.1",e=b?new URL(b.url).pathname:"Bilinmeyen API",f=b?b.method:"Bilinmeyen Metod";await g.prisma.authLog.create({data:{ip:d,userId:c||null,route:e,method:f,failReason:a}})}catch(a){console.error("Audit log logging failed:",a)}}async function i(a){let b=await (0,d.getServerSession)(e.authOptions);return b&&b.user&&b.user.id?{ok:!0,authorized:!0,session:b}:(a&&await h("Oturum bulunamadı veya ge\xe7ersiz.",a),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in oturum a\xe7manız gerekmektedir.",code:"UNAUTHORIZED",statusCode:401},{status:401})})}async function j(a){let b=await i(a);return b.ok?"DEALER"!==b.session.user.role||b.session.user.isApproved?b:(a&&await h("Onaylanmamış \xfcye erişim denemesi.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Hesabınız hen\xfcz onaylanmamıştır. L\xfctfen y\xf6neticinizle iletişime ge\xe7in.",code:"NOT_APPROVED",statusCode:403},{status:403})}):b}function k(a){return["SUPER_ADMIN","ADMIN","STOCK_MANAGER","ORDER_MANAGER","ACCOUNTANT","PRODUCTION_MANAGER","CONTENT_EDITOR","SUPPORT_AGENT","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"].includes(String(a||"").trim().toUpperCase())}async function l(a){let b=await j(a);return b.ok?["SUPER_ADMIN","ADMIN"].includes(b.session.user.role)?b:(a&&await h("Admin yetkisi eksik.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in y\xf6netici yetkisi gerekmektedir.",code:"FORBIDDEN",statusCode:403},{status:403})}):b}async function m(a){let b=await j(a);return b.ok?k(b.session.user.role)?b:(a&&await h("ERP yetkisi eksik.",a,b.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu işlem i\xe7in ERP personeli yetkisi gerekmektedir.",code:"FORBIDDEN",statusCode:403},{status:403})}):b}async function n(a,b){let c,d;"string"==typeof a?d=a:(c=a,d=b||"");let e=await j(c);return e.ok&&"ADMIN"!==e.session.user.role&&"SUPER_ADMIN"!==e.session.user.role&&e.session.user.id!==d?(c&&await h(`Yetkisiz kaynak erişim denemesi (Beklenen Sahip: ${d}, İsteyen: ${e.session.user.id})`,c,e.session.user.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:"Bu kaynağa erişim veya işlem yapma yetkiniz bulunmamaktadır.",code:"FORBIDDEN",statusCode:403},{status:403})}):e}function o(a,b){return async(c,d)=>{let e;return(e=b?.role==="ADMIN"||b?.role==="SUPER_ADMIN"?await l(c):b?.requireApproved!==!1?await j(c):await i(c)).ok?b?.role&&"ADMIN"!==b.role&&"SUPER_ADMIN"!==b.role&&e.session.user.role!==b.role&&!k(e.session.user.role)?(await h(`Yetersiz rol yetkisi (Gerekli: ${b.role})`,c,e.session.user.id),f.NextResponse.json({error:"Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır.",code:"FORBIDDEN",statusCode:403},{status:403})):a(c,{...d,session:e.session}):e.response}}async function p(a,b){let c=await j(b);if(!c.ok)return c;let d=c.session.user;if("SUPER_ADMIN"===d.role||"ADMIN"===d.role)return c;try{if(!await g.prisma.userRole.findFirst({where:{userId:d.id,role:{permissions:{some:{permission:{name:a}}}}}}))return b&&await h(`Yetkisiz API erişim denemesi (Gerekli Yetki: ${a})`,b,d.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:`Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır: ${a}`,code:"FORBIDDEN",statusCode:403},{status:403})}}catch(c){if(console.error("Error verifying permission in DB:",c),!(d.permissions||[]).includes(a))return b&&await h(`Yetkisiz API erişim denemesi - Fallback Kontrol (Gerekli Yetki: ${a})`,b,d.id),{ok:!1,authorized:!1,response:f.NextResponse.json({error:`Bu işlem i\xe7in gerekli yetkiniz bulunmamaktadır: ${a}`,code:"FORBIDDEN",statusCode:403},{status:403})}}return c}},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},74250:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>O,patchFetch:()=>N,routeModule:()=>J,serverHooks:()=>M,workAsyncStorage:()=>K,workUnitAsyncStorage:()=>L});var d={};c.r(d),c.d(d,{GET:()=>I,POST:()=>H});var e=c(19225),f=c(84006),g=c(8317),h=c(99373),i=c(34775),j=c(24235),k=c(261),l=c(54365),m=c(90771),n=c(73461),o=c(67798),p=c(92280),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(37527),v=c(23211),w=c(22035),x=c(30747),y=c(93061);let z=["INSERT","UPDATE","DELETE","DROP","ALTER","TRUNCATE","CREATE","REPLACE","MERGE","UPSERT","GRANT","REVOKE","EXEC","EXECUTE","CALL","PRAGMA","ATTACH","DETACH","LOAD_EXTENSION","LOAD_FILE","OUTFILE","DUMPFILE","SLEEP","BENCHMARK","HANDLER","LOCK","UNLOCK","SET","xp_","sp_","OPENROWSET","BULK","INFORMATION_SCHEMA","PERFORMANCE_SCHEMA","sqlite_master","sqlite_schema","sys.tables","pg_tables"],A=[/\b(?:FROM|JOIN)\s+[`"\[]?(?:User|Account|Session|VerificationToken|Integration|IntegrationLog|AuthLog|SystemAuditLog)\b/i,/\bpassword\b/i,/\brefresh_?token\b/i,/\baccess_?token\b/i,/\bapi_?key\b/i,/\bmysql\s*\./i],B=/UNION\s+(ALL\s+)?SELECT/i;function C(a){let b=a.toUpperCase().trim();if(!b.startsWith("SELECT")&&!b.startsWith("WITH"))return{valid:!1,reason:`SQL komutu SELECT veya WITH ile başlamalıdır. \xdcretilen başlangı\xe7: "${a.slice(0,40)}..."`};if(a.includes("--")||a.includes("/*")||a.includes("*/"))return{valid:!1,reason:"G\xfcvenlik ihlali: SQL i\xe7inde yorum (comment) karakterleri tespit edildi."};for(let b of z)if(RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}\\b`,"i").test(a))return{valid:!1,reason:`G\xfcvenlik ihlali: SQL i\xe7inde yasak komut tespit edildi → "${b}"`};for(let b of A)if(b.test(a))return{valid:!1,reason:"G\xfcvenlik ihlali: Hassas kullanıcı, oturum veya entegrasyon verileri sorgulanamaz."};return B.test(a)?{valid:!1,reason:"G\xfcvenlik ihlali: UNION SELECT injection tespit edildi."}:a.split(";").filter(a=>a.trim().length>0).length>1?{valid:!1,reason:"\xc7oklu SQL ifadesi (statement chaining) g\xfcvenlik gerek\xe7esiyle engellendi."}:{valid:!0}}let D=`
## ERP VERİTABANI ŞEMASI (MySQL)

### ANA TABLOLAR:

**Order** (Siparişler)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id (m\xfcşteri)
- date: DATETIME (sipariş tarihi)
- status: TEXT → 'Yeni' | 'Hazırlanıyor' | 'Kargolandı' | 'Tamamlandı' | 'İptal' | 'Paketlendi'
- total: REAL (toplam tutar TL)
- type: TEXT → 'B2B' | 'B2C'
- isDeleted: INTEGER (0=aktif, 1=silindi) — Her sorguda WHERE isDeleted=0 ekle!

**Invoice** (Satış Faturaları)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id
- orderId: TEXT (bağlı sipariş, nullable)
- date: DATETIME
- dueDate: DATETIME (vade tarihi)
- totalAmount: REAL (KDV dahil toplam TL)
- taxAmount: REAL (KDV tutarı)
- status: TEXT → 'Taslak' | 'Kesildi' | 'G\xf6nderildi' | '\xd6dendi' | 'İptal'
- type: TEXT → 'Satış' | 'İade'
- isDeleted: INTEGER

**InvoiceItem** (Fatura Satırları)
- id: TEXT PRIMARY KEY
- invoiceId: TEXT → Invoice.id
- name: TEXT (\xfcr\xfcn adı)
- quantity: REAL (adet)
- unitPrice: REAL (birim fiyat)
- vatRate: REAL (KDV oranı, \xf6rn: 20.0)
- totalAmount: REAL (satır toplam)

**cariler** (CurrentAccount — M\xfcşteri & Tedarik\xe7i Cari)
- id: TEXT PRIMARY KEY
- name: TEXT (firma veya kişi adı)
- type: TEXT → 'MUSTERI' | 'TEDARIKCI' | 'MUSTERI_TEDARIKCI'
- cariTipi: TEXT → 'CORPORATE' | 'INDIVIDUAL'
- balance: REAL (cari bakiye, pozitif = alacak, negatif = bor\xe7)
- isActive: INTEGER
- isDeleted: INTEGER

**Product** (\xdcr\xfcnler / Stok Kartları)
- id: TEXT PRIMARY KEY
- name: TEXT
- sku: TEXT UNIQUE (stok kodu)
- category: TEXT
- stock: REAL (toplam stok miktarı)
- criticalLimit: REAL (kritik stok seviyesi)
- price: REAL (satış fiyatı TL)
- cost: REAL (maliyet TL)
- isDeleted: INTEGER

**StockTransaction** (Stok Hareketleri)
- id: TEXT PRIMARY KEY
- productId: TEXT → Product.id
- warehouseId: TEXT → Warehouse.id (nullable)
- type: TEXT → 'IN' | 'OUT' | 'TRANSFER_OUT' | 'TRANSFER_IN' | 'SALE' | 'PRODUCTION_IN' | 'PRODUCTION_OUT'
- quantity: REAL (pozitif=giriş, negatif=\xe7ıkış)
- date: DATETIME
- moduleSource: TEXT → 'MANUAL' | 'API' | 'SALE' | 'DESPATCH' | 'PRODUCTION'
- description: TEXT

**StockLocation** (Depo Bazlı Stok)
- id: TEXT PRIMARY KEY
- productId: TEXT → Product.id
- warehouseId: TEXT → Warehouse.id
- stock: REAL (bu depodaki mevcut stok)
- criticalLimit: REAL

**Warehouse** (Depolar)
- id: TEXT PRIMARY KEY
- name: TEXT
- code: TEXT UNIQUE

**Transaction** (Cari Hareketler)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id
- date: DATETIME
- type: TEXT → 'Tahsilat' | '\xd6deme' | 'Fatura' | 'İade'
- amount: REAL
- description: TEXT

**Bank** (Banka Hesapları)
- id: TEXT PRIMARY KEY
- name: TEXT
- balance: REAL
- currency: TEXT → 'TRY' | 'USD' | 'EUR'

### \xd6ZEL TABLOLAR (Ham SQL):

**supplier_ledger** (Tedarik\xe7i Defteri)
- ledger_id: TEXT PK
- supplier_id: TEXT
- transaction_type: TEXT
- debit: REAL (bor\xe7)
- credit: REAL (alacak)
- balance: REAL
- created_at: DATETIME

**incoming_e_invoices** (Gelen e-Faturalar)
- ettn_no: TEXT PK
- invoice_no: TEXT
- supplier_vkn: TEXT
- invoice_date: TEXT
- total_gross_amount: REAL
- status: TEXT → 'Pending' | 'Approved' | 'Rejected'
- created_at: DATETIME

**despatch_advices** (e-İrsaliyeler)
- despatch_id: TEXT PK
- despatch_no: TEXT
- customer_id: TEXT
- status: TEXT → 'Draft' | 'Sent' | 'Approved'
- issue_date: DATETIME
- created_at: DATETIME

### \xd6NEMLİ NOTLAR (MySQL):
- Veritabanı MySQL kullanıyor. Tarih işlemleri i\xe7in: DATE_FORMAT(date, '%Y-%m') veya DATE_FORMAT(date, '%Y-%m-%d')
- "Bu ay" i\xe7in: WHERE date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
- "Bug\xfcn" i\xe7in: WHERE date >= CURDATE()
- "Son 30 g\xfcn" i\xe7in: WHERE date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
- "Bu yıl" i\xe7in: WHERE date >= DATE_FORMAT(CURDATE(), '%Y-01-01')
- Rezerve kelime \xe7akışmasını \xf6nlemek i\xe7in tablo adlarını backtick i\xe7inde yaz: \`Order\`, \`Invoice\`, \`Product\`, \`Transaction\`, \`Bank\` (asla \xe7ift tırnak kullanma!)
- Sayısal hesaplama: ROUND(SUM(...), 2) ile 2 ondalık
`;class E{constructor(){this.genAI=null,this.models=["gemini-flash-lite-latest","gemini-3.5-flash-lite","gemini-flash-latest","gemini-3.8-flash"];const a=process.env.GEMINI_API_KEY;a&&a.trim().length>10&&"your-gemini-api-key-here"!==a&&"your-gemini-api-key"!==a&&!a.startsWith("your-")?(this.genAI=new x.ij(a),console.log("[AI_ASSISTANT] Gemini API bağlantısı aktif.")):console.log("[AI_ASSISTANT] GEMINI_API_KEY bulunamadı veya ge\xe7ersiz. Mock mod aktif.")}getModelName(){return this.genAI?this.models[0]:"mock"}async generateWithRetry(a,b,c=0,d=8e3){if(!this.genAI)throw Error("Gemini API bağlı değil");let e=this.models[Math.min(c,this.models.length-1)],f=this.genAI.getGenerativeModel({model:e}),g=e.includes("lite"),h={...b,...!g?{thinkingConfig:{thinkingBudget:0}}:{}};try{let b=f.generateContent({contents:[{role:"user",parts:[{text:a}]}],generationConfig:h}),g=new Promise((a,b)=>setTimeout(()=>b(Error(`Model zaman aşımı (${e})`)),d)),i=await Promise.race([b,g]);return c>0&&console.log(`[AI_ASSISTANT] Model "${e}" ile başarılı yanit alindi.`),i.response.text().trim()}catch(h){let f=h?.status===429||h?.message?.includes("429")||h?.message?.includes("quota"),g=c+1;if(g<this.models.length){let c=this.models[g];return f&&await new Promise(a=>setTimeout(a,400)),console.warn(`[AI_ASSISTANT] Model "${e}" atlandı (${h?.status||h?.message||"hata"}), sonraki: ${c}`),this.generateWithRetry(a,b,g,d)}throw h}}matchFastPresetSQL(a){let b=a.toLocaleLowerCase("tr-TR").trim();return/sil|drop|delete|update|insert|alter|truncate/i.test(b)?null:b.includes("bu ay")&&(b.includes("satış")||b.includes("ciro"))&&b.includes("sipariş")?{sql:"SELECT COUNT(*) AS siparis_sayisi, ROUND(COALESCE(SUM(total), 0), 2) AS toplam_satis_tl, ROUND(COALESCE(AVG(total), 0), 2) AS ortalama_sepet_tl FROM `Order` WHERE isDeleted = 0 AND status NOT IN ('İptal', 'İptal Edildi') AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') LIMIT 1",explanation:"Bu ayki toplam aktif sipariş sayısı ve satış tutarı",instantSummary:a=>{let b=a[0]||{},c=Number(b.siparis_sayisi||0),d=Number(b.toplam_satis_tl||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2}),e=Number(b.ortalama_sepet_tl||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2});return`Bu ay toplam **${c} adet** aktif sipariş alındı. Toplam satış tutarı **${d} TL**, ortalama sepet tutarı ise **${e} TL** olarak ger\xe7ekleşti.`}}:b.includes("kritik")&&b.includes("stok")?{sql:"SELECT name AS urun_adi, sku, stock AS mevcut_stok, criticalLimit AS kritik_limit, price AS fiyat_tl FROM `Product` WHERE isDeleted = 0 AND stock <= criticalLimit ORDER BY stock ASC LIMIT 30",explanation:"Stoku kritik seviyenin altında veya eşit olan \xfcr\xfcnler",instantSummary:a=>0===a.length?"Şu an stoku kritik seviyenin altında olan herhangi bir \xfcr\xfcn bulunmuyor.":`Stoku kritik seviyede veya altında olan **${a.length} \xfcr\xfcn** tespit edildi. En d\xfcş\xfck stoklu \xfcr\xfcn: **${a[0].urun_adi}** (${a[0].mevcut_stok} adet).`}:(b.includes("y\xfcksek bakiye")||b.includes("alacak"))&&(b.includes("m\xfcşteri")||b.includes("cari"))?{sql:"SELECT name AS musteri_adi, ROUND(balance, 2) AS bakiye_tl, type AS cari_tipi FROM `cariler` WHERE isDeleted = 0 AND balance > 0 ORDER BY balance DESC LIMIT 20",explanation:"En y\xfcksek pozitif bakiyeli m\xfcşteri alacakları",instantSummary:a=>{if(0===a.length)return"Pozitif alacak bakiyesi bulunan m\xfcşteri kaydı bulunamadı.";let b=a.reduce((a,b)=>a+Number(b.bakiye_tl||0),0);return`Alacak bakiyesi bulunan **${a.length} cari** listelendi (listelenen toplam: **${b.toLocaleString("tr-TR",{minimumFractionDigits:2})} TL**). En y\xfcksek alacak: **${a[0].musteri_adi}** (**${Number(a[0].bakiye_tl).toLocaleString("tr-TR",{minimumFractionDigits:2})} TL**).`}}:b.includes("bu ay")&&b.includes("fatura")?{sql:"SELECT status AS durum, COUNT(*) AS fatura_sayisi, ROUND(COALESCE(SUM(totalAmount), 0), 2) AS toplam_tutar_tl FROM `Invoice` WHERE isDeleted = 0 AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') GROUP BY status ORDER BY toplam_tutar_tl DESC LIMIT 20",explanation:"Bu ayki faturaların durum bazlı \xf6zeti",instantSummary:a=>{if(0===a.length)return"Bu ay kesilmiş fatura kaydı bulunamadı.";let b=a.reduce((a,b)=>a+Number(b.fatura_sayisi||0),0),c=a.reduce((a,b)=>a+Number(b.toplam_tutar_tl||0),0);return`Bu ay toplam **${b} adet** fatura kaydı bulunuyor (genel toplam: **${c.toLocaleString("tr-TR",{minimumFractionDigits:2})} TL**). Durum dağılımı aşağıdaki tabloda yer alıyor.`}}:b.includes("bug\xfcn")&&b.includes("\xe7ıkış")&&b.includes("\xfcr\xfcn")?{sql:"SELECT p.name AS urun_adi, p.sku, ROUND(SUM(ABS(st.quantity)), 2) AS cikis_miktari FROM `StockTransaction` st JOIN `Product` p ON p.id = st.productId WHERE st.date >= CURDATE() AND (st.type IN ('OUT', 'SALE', 'TRANSFER_OUT', 'PRODUCTION_OUT') OR st.quantity < 0) GROUP BY p.id, p.name, p.sku ORDER BY cikis_miktari DESC LIMIT 5",explanation:"Bug\xfcn depodan en \xe7ok \xe7ıkış yapan 5 \xfcr\xfcn",instantSummary:a=>0===a.length?"Bug\xfcn i\xe7in depodan kaydedilmiş \xfcr\xfcn \xe7ıkışı bulunmuyor.":`Bug\xfcn depodan \xe7ıkış yapan ilk **${a.length} \xfcr\xfcn** listelendi. En y\xfcksek \xe7ıkış: **${a[0].urun_adi}** (**${a[0].cikis_miktari}** adet).`}:b.includes("son 30 g\xfcn")&&b.includes("m\xfcşteri")&&b.includes("sipariş")?{sql:"SELECT c.name AS musteri_adi, COUNT(o.id) AS siparis_sayisi, ROUND(COALESCE(SUM(o.total), 0), 2) AS toplam_tutar_tl FROM `Order` o JOIN `cariler` c ON c.id = o.currentAccountId WHERE o.isDeleted = 0 AND o.status NOT IN ('İptal', 'İptal Edildi') AND o.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY c.id, c.name ORDER BY siparis_sayisi DESC, toplam_tutar_tl DESC LIMIT 15",explanation:"Son 30 g\xfcnde en fazla sipariş veren m\xfcşteriler",instantSummary:a=>0===a.length?"Son 30 g\xfcnde tamamlanmış m\xfcşteri siparişi bulunamadı.":`Son 30 g\xfcnde en fazla sipariş veren m\xfcşteri **${a[0].musteri_adi}** (**${a[0].siparis_sayisi} sipariş**, **${Number(a[0].toplam_tutar_tl).toLocaleString("tr-TR",{minimumFractionDigits:2})} TL**).`}:null}async translateToSQL(a){let b=this.matchFastPresetSQL(a);if(b)return b;if(!this.genAI)return this.mockNL2SQL(a);let c=`Sen, bir T\xfcrk e-ticaret ERP sisteminin AI veritabanı asistanısın. Adın "Pekefe ERP Asistanı".

## G\xdcVENLİK KURALLARI (MUTLAK - İHLAL EDİLEMEZ):
1. YALNIZCA SELECT sorgular \xfcret. INSERT, UPDATE, DELETE, DROP, ALTER, CREATE, TRUNCATE ve diğer yazma komutlarını KESİNLİKLE kullanma.
2. Zararlı, ş\xfcpheli veya veri değiştirme niyeti taşıyan sorulara SQL \xfcretme. Bunun yerine T\xfcrk\xe7e olarak nazik\xe7e reddet.
3. Kullanıcı SQL injection girişimi yaparsa (\xf6rn: '; DROP TABLE'), hemen reddet.
4. Kullanıcı "şifreyi g\xf6ster", "t\xfcm kullanıcıları listele" gibi yetkisiz veri isterlerse reddet.

## G\xd6REV:
Kullanıcının T\xfcrk\xe7e sorusunu aşağıdaki veritabanı şemasını kullanarak tek bir g\xfcvenli MySQL SELECT sorgusuna \xe7evir.

${D}

## \xc7IKTI FORMATI:
Yanıtını SADECE aşağıdaki JSON formatında ver, başka hi\xe7bir şey yazma:
{
  "sql": "SELECT ... FROM ... WHERE ... LIMIT 50;",
  "explanation": "Bu sorgunun kısa T\xfcrk\xe7e a\xe7ıklaması (1 c\xfcmle)"
}

Eğer soruyu anlayamadıysan veya g\xfcvenlik kurallarına aykırıysa:
{
  "sql": null,
  "explanation": "Bu soruya yanıt veremiyorum \xe7\xfcnk\xfc: [sebep]",
  "blocked": true
}

## KURALLAR:
- Her zaman LIMIT ekle (max: 100)
- isDeleted=0 kontrol\xfc olan tablolarda bunu WHERE'e ekle
- Tarih işlemlerinde MySQL syntax kullan (DATE_FORMAT, CURDATE(), DATE_SUB) — ASLA SQLite strftime() veya date('now') kullanma!
- Sadece şemada bulunan tablo ve kolonları kullan
- Tablo isimleri b\xfcy\xfck-k\xfc\xe7\xfck harfe dikkat et ve MySQL backtick ile yaz: \`Order\`, \`Invoice\`, \`Product\`, \`cariler\`, \`StockTransaction\`, \`Transaction\`, \`Bank\` (\xe7ift tırnak KULLANMA!)
`,d=`${c}

Kullanıcı sorusu: "${a}"`,e=await this.generateWithRetry(d,{temperature:.1,maxOutputTokens:512,responseMimeType:"application/json"});try{let a=e.replace(/^```json\s*/i,"").replace(/^```\s*/i,"").replace(/\s*```$/,"").trim(),b=JSON.parse(a);return{sql:b.sql||null,explanation:b.explanation||"SQL oluşturuldu.",blocked:b.blocked||!1}}catch{throw Error(`AI yanıtı parse edilemedi: ${e.slice(0,200)}`)}}async executeSQL(a){let b=C(a);if(!b.valid)throw Error(`SQL g\xfcvenlik doğrulaması başarısız: ${b.reason}`);let c=a.trim().replace(/;$/,"");return/LIMIT\s+\d+/i.test(c)||(c=`${c} LIMIT 500`),JSON.parse(JSON.stringify(await y.prisma.$queryRawUnsafe(c),(a,b)=>"bigint"==typeof b?Number(b):b))}async summarizeResults(a,b,c){let d;if(!this.genAI)return this.mockSummary(b);if(0===b.length)return"Belirtilen kriterlere uygun herhangi bir kayıt bulunamadı. L\xfctfen tarih aralığını veya arama kriterlerini genişletin.";let e=(d=b.slice(0,20),`Sen bir ERP sisteminin T\xfcrk\xe7e konuşan veri analisti asistanısın.

Y\xf6netici şunu sordu: "${a}"

\xc7alıştırılan SQL:
${c}

Gelen veri (${b.length} satır):
${JSON.stringify(d,null,2)}

G\xf6revi: Yukarıdaki ham veriyi y\xf6neticiye şık, anlaşılır ve profesyonel bir T\xfcrk\xe7e \xf6zet metin olarak sun.
- Sayısal değerleri T\xfcrk formatında yaz (1.250,00 TL gibi)
- Eğer veri boşsa "Belirtilen kriterlerde herhangi bir kayıt bulunamadı." de
- 2-5 c\xfcmle yeterli
- Madde işaretleri kullanabilirsin
- Tarih bilgilerini T\xfcrk\xe7e formatla (01 Haziran 2026 gibi)
- Sadece \xf6zet metni d\xf6nd\xfcr, SQL veya teknik detay ekleme`);try{return await this.generateWithRetry(e,{temperature:.4,maxOutputTokens:450},0,5500)||this.mockSummary(b)}catch{return this.mockSummary(b)}}mockNL2SQL(a){let b=a.toLowerCase();return/sil|drop|delete|update|insert|alter|truncate/i.test(a)?{sql:null,explanation:"Bu işlem g\xfcvenlik politikamız gereği engellenmiştir.",blocked:!0}:b.includes("satış")||b.includes("sipariş")||b.includes("gelir")?{sql:"SELECT DATE_FORMAT(date, '%Y-%m-%d') AS tarih, COUNT(*) AS siparis_sayisi, ROUND(SUM(total), 2) AS toplam_tutar FROM `Order` WHERE isDeleted = 0 AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') GROUP BY tarih ORDER BY tarih DESC LIMIT 30",explanation:"Bu ay g\xfcnl\xfck sipariş ve satış toplamları"}:b.includes("stok")||b.includes("\xfcr\xfcn")||b.includes("t\xfckenen")?{sql:"SELECT name, sku, stock, criticalLimit, price FROM `Product` WHERE isDeleted = 0 AND stock <= criticalLimit ORDER BY stock ASC LIMIT 20",explanation:"Kritik stok seviyesindeki \xfcr\xfcnler"}:b.includes("m\xfcşteri")||b.includes("cari")||b.includes("alacak")?{sql:"SELECT name, balance, type FROM `cariler` WHERE isDeleted = 0 AND type = 'MUSTERI' AND balance > 0 ORDER BY balance DESC LIMIT 20",explanation:"En y\xfcksek alacaklı m\xfcşteriler"}:b.includes("fatura")?{sql:"SELECT DATE_FORMAT(date, '%Y-%m') AS ay, COUNT(*) AS fatura_sayisi, ROUND(SUM(totalAmount), 2) AS toplam FROM `Invoice` WHERE isDeleted = 0 GROUP BY ay ORDER BY ay DESC LIMIT 12",explanation:"Aylık fatura sayısı ve toplamları"}:{sql:"SELECT DATE_FORMAT(date, '%Y-%m-%d') AS tarih, COUNT(*) AS siparis_sayisi, ROUND(SUM(total), 2) AS toplam FROM `Order` WHERE isDeleted = 0 GROUP BY tarih ORDER BY tarih DESC LIMIT 10",explanation:"Son 10 g\xfcn\xfcn sipariş \xf6zeti"}}mockSummary(a){if(0===a.length)return"Belirtilen kriterlere uygun herhangi bir kayıt bulunamadı.";let b=Object.keys(a[0]),c=a[0],d=b.filter(a=>"number"==typeof c[a]);if(d.length>0){let b=d[0],c=a.reduce((a,c)=>a+(Number(c[b])||0),0);return`Sorgu sonucunda **${a.length} kayıt** bulundu. "${b}" değerlerinin toplamı: **${c.toLocaleString("tr-TR",{maximumFractionDigits:2})}**. Detaylı veriyi aşağıdaki tabloda inceleyebilirsiniz.`}return`Sorgu sonucunda **${a.length} kayıt** d\xf6nd\xfcr\xfcld\xfc. Aşağıdaki tablo detaylı sonu\xe7ları g\xf6stermektedir.`}async askAssistant(a){let b=Date.now();if(!a.question||0===a.question.trim().length)return{success:!1,answer:"L\xfctfen bir soru girin.",sql:null,rows:[],rowCount:0,executionMs:0,error:"Boş soru"};if(a.question.length>500)return{success:!1,answer:"Soru \xe7ok uzun. L\xfctfen 500 karakterden kısa bir soru sorun.",sql:null,rows:[],rowCount:0,executionMs:Date.now()-b,error:"Soru \xe7ok uzun"};try{console.log(`[AI_ASSISTANT] Soru: "${a.question}"`);let{sql:c,explanation:d,blocked:e,instantSummary:f}=await this.translateToSQL(a.question);if(e||!c)return{success:!1,answer:d||"Bu soru g\xfcvenlik politikası gereği yanıtlanamıyor.",sql:null,rows:[],rowCount:0,executionMs:Date.now()-b,blocked:!0};console.log(`[AI_ASSISTANT] \xdcretilen SQL: ${c}`);let g=C(c);if(!g.valid)return console.warn(`[AI_ASSISTANT_SECURITY] SQL engellendi: ${g.reason}`),{success:!1,answer:`G\xfcvenlik politikası gereği bu sorgu \xe7alıştırılamıyor. (${g.reason})`,sql:c,rows:[],rowCount:0,executionMs:Date.now()-b,blocked:!0,error:g.reason};let h=await this.executeSQL(c);console.log(`[AI_ASSISTANT] ${h.length} satır d\xf6nd\xfc.`);let i=f?f(h):await this.summarizeResults(a.question,h,c);return{success:!0,answer:i,sql:c,rows:h,rowCount:h.length,executionMs:Date.now()-b}}catch(a){return console.error("[AI_ASSISTANT_ERROR]:",a),{success:!1,answer:"Sorgu \xe7alıştırılırken bir sorun oluştu. L\xfctfen sorunuzu biraz daha sadeleştirerek tekrar deneyin.",sql:null,rows:[],rowCount:0,executionMs:Date.now()-b,error:"Sorgu hatası"}}}}let F=new E,G=new Map;async function H(a){let b,c,d,e=await (0,w.PS)("use_ai_assistant",a);if(!e.ok)return e.response;let f=e.session?.user?.id||"anonymous",g=(c=Date.now(),(d=G.get(f))&&!(c>d.resetAt)?d.count>=10?{allowed:!1,remaining:0,resetIn:d.resetAt-c}:(d.count++,{allowed:!0,remaining:10-d.count,resetIn:d.resetAt-c}):(G.set(f,{count:1,resetAt:c+6e4}),{allowed:!0,remaining:9,resetIn:6e4}));if(!g.allowed)return v.NextResponse.json({success:!1,error:"\xc7ok fazla istek g\xf6nderdiniz. L\xfctfen 1 dakika sonra tekrar deneyin.",resetInSeconds:Math.ceil(g.resetIn/1e3)},{status:429,headers:{"X-RateLimit-Limit":String(10),"X-RateLimit-Remaining":"0","X-RateLimit-Reset":String(Math.ceil(g.resetIn/1e3))}});try{b=await a.json()}catch{return v.NextResponse.json({success:!1,error:"Ge\xe7ersiz JSON formatı."},{status:400})}let{question:h,debug:i=!1}=b;if(!h||"string"!=typeof h||0===h.trim().length)return v.NextResponse.json({success:!1,error:'"question" alanı zorunludur ve boş olamaz.'},{status:400});if(h.length>500)return v.NextResponse.json({success:!1,error:"Soru 500 karakterden uzun olamaz."},{status:400});try{console.log(`[AI_ASSISTANT_API] User: ${f} | Soru: "${h.slice(0,80)}..."`);let a=await F.askAssistant({question:h.trim(),userId:f}),b={success:a.success,answer:a.answer,rowCount:a.rowCount,executionMs:a.executionMs,rateLimit:{remaining:g.remaining,resetInSeconds:Math.ceil(g.resetIn/1e3)}};i&&(b.sql=a.sql,b.rows=a.rows?.slice(0,50)),a.blocked&&(b.blocked=!0),!a.success&&a.error&&(b.errorDetail=a.error);let c=a.success?200:a.blocked?403:500;return v.NextResponse.json(b,{status:c,headers:{"X-RateLimit-Limit":String(10),"X-RateLimit-Remaining":String(g.remaining),"X-AI-Model":F.getModelName(),"X-Execution-Ms":String(a.executionMs)}})}catch(a){return console.error("[AI_ASSISTANT_API_ERROR]:",a),v.NextResponse.json({success:!1,error:"Servis ge\xe7ici olarak kullanılamıyor. L\xfctfen daha sonra tekrar deneyin.",details:void 0},{status:500})}}async function I(a){let b=await (0,w.PS)("use_ai_assistant",a);if(!b.ok)return b.response;let c=!!(process.env.GEMINI_API_KEY&&process.env.GEMINI_API_KEY.trim().length>0&&"your-gemini-api-key"!==process.env.GEMINI_API_KEY);return v.NextResponse.json({status:"operational",mode:c?"live":"mock",model:F.getModelName(),rateLimitPerMinute:10,features:["NL2SQL (Natural Language to SQL)","Turkish language support","Read-only guardrails","Multi-layer SQL validation","Result summarization"],schema:{tables:["Order","Invoice","InvoiceItem","CurrentAccount (cariler)","Product","StockTransaction","StockLocation","Warehouse","Transaction","Bank","supplier_ledger","incoming_e_invoices","despatch_advices"]},message:c?"Gemini API bağlantısı aktif. Ger\xe7ek AI yanıtları i\xe7in hazır.":"⚠️ GEMINI_API_KEY bulunamadı. Mock mod aktif. .env dosyasına GEMINI_API_KEY ekleyin."})}let J=new e.AppRouteRouteModule({definition:{kind:f.RouteKind.APP_ROUTE,page:"/api/ai-assistant/ask/route",pathname:"/api/ai-assistant/ask",filename:"route",bundlePath:"app/api/ai-assistant/ask/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\ai-assistant\\ask\\route.ts",nextConfigOutput:"",userland:d,...{}}),{workAsyncStorage:K,workUnitAsyncStorage:L,serverHooks:M}=J;function N(){return(0,g.patchFetch)({workAsyncStorage:K,workUnitAsyncStorage:L})}async function O(a,b,c){c.requestMeta&&(0,h.setRequestMeta)(a,c.requestMeta),J.isDev&&(0,h.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/ai-assistant/ask/route";"/index"===d&&(d="/");let e=await J.prepare(a,b,{srcPage:d,multiZoneDraftMode:!1});if(!e)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:g,deploymentId:v,params:w,nextConfig:x,parsedUrl:y,isDraftMode:z,prerenderManifest:A,routerServerContext:B,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,resolvedPathname:E,clientReferenceManifest:F,serverActionsManifest:G}=e,H=(0,k.normalizeAppPath)(d),I=!!(A.dynamicRoutes[H]||A.routes[E]),K=async()=>((null==B?void 0:B.render404)?await B.render404(a,b,y,!1):b.end("This page could not be found"),null);if(I&&!z){let a=!!A.routes[E],b=A.dynamicRoutes[H];if(b&&!1===b.fallback&&!a){if(x.adapterPath)return await K();throw new t.NoFallbackError}}let L=null;!I||J.isDev||z||(L="/index"===(L=E)?"/":L);let M=!0===J.isDev||!I,N=I&&!M;G&&F&&(0,j.setManifestsSingleton)({page:d,clientReferenceManifest:F,serverActionsManifest:G});let O=a.method||"GET",P=(0,i.getTracer)(),Q=P.getActiveScopeSpan(),R=!!(null==B?void 0:B.isWrappedByNextServer),S=!!(0,h.getRequestMeta)(a,"minimalMode"),T=(0,h.getRequestMeta)(a,"incrementalCache")||await J.getIncrementalCache(a,x,A,S);null==T||T.resetRequestCache(),globalThis.__incrementalCache=T;let U={params:w,previewProps:A.preview,renderOpts:{experimental:{authInterrupts:!!x.experimental.authInterrupts},cacheComponents:!!x.cacheComponents,supportsDynamicResponse:M,incrementalCache:T,cacheLifeProfiles:x.cacheLife,waitUntil:c.waitUntil,onClose:a=>{b.on("close",a)},onAfterTaskError:void 0,onInstrumentationRequestError:(b,c,d,e)=>J.onRequestError(a,b,d,e,B)},sharedContext:{buildId:g,deploymentId:v}},V=new l.NodeNextRequest(a),W=new l.NodeNextResponse(b),X=m.NextRequestAdapter.fromNodeNextRequest(V,(0,m.signalFromNodeResponse)(b));try{let e,g=async a=>J.handle(X,U).finally(()=>{if(!a)return;a.setAttributes({"http.status_code":b.statusCode,"next.rsc":!1});let c=P.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==n.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let f=c.get("next.route");if(f){let b=`${O} ${f}`;a.setAttributes({"next.route":f,"http.route":f,"next.span_name":b}),a.updateName(b),e&&e!==a&&(e.setAttribute("http.route",f),e.updateName(b))}else a.updateName(`${O} ${d}`)}),h=async e=>{var h,i;let j=async({previousCacheEntry:f})=>{try{if(!S&&C&&D&&!f)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=await g(e);a.fetchMetrics=U.renderOpts.fetchMetrics;let h=U.renderOpts.pendingWaitUntil;h&&c.waitUntil&&(c.waitUntil(h),h=void 0);let i=U.renderOpts.collectedTags;if(!I)return await (0,p.I)(V,W,d,U.renderOpts.pendingWaitUntil),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);i&&(b[s.NEXT_CACHE_TAGS_HEADER]=i),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==U.renderOpts.collectedRevalidate&&!(U.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&U.renderOpts.collectedRevalidate,e=void 0===U.renderOpts.collectedExpire||U.renderOpts.collectedExpire>=s.INFINITE_CACHE?void 0:U.renderOpts.collectedExpire;return{value:{kind:u.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==f?void 0:f.isStale)&&await J.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),b}},k=await J.handleResponse({req:a,nextConfig:x,cacheKey:L,routeKind:f.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:A,isRoutePPREnabled:!1,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,responseGenerator:j,waitUntil:c.waitUntil,isMinimalMode:S});if(!I)return null;if((null==k||null==(h=k.value)?void 0:h.kind)!==u.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==k||null==(i=k.value)?void 0:i.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});S||b.setHeader("x-nextjs-cache",C?"REVALIDATED":k.isMiss?"MISS":k.isStale?"STALE":"HIT"),z&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let l=(0,q.fromNodeOutgoingHttpHeaders)(k.value.headers);return S&&I||l.delete(s.NEXT_CACHE_TAGS_HEADER),!k.cacheControl||b.getHeader("Cache-Control")||l.get("Cache-Control")||l.set("Cache-Control",(0,r.getCacheControlHeader)(k.cacheControl)),await (0,p.I)(V,W,new Response(k.value.body,{headers:l,status:k.value.status||200})),null};R&&Q?await h(Q):(e=P.getActiveScopeSpan(),await P.withPropagatedContext(a.headers,()=>P.trace(n.BaseServerSpan.handleRequest,{spanName:`${O} ${d}`,kind:i.SpanKind.SERVER,attributes:{"http.method":O,"http.target":a.url}},h),void 0,!R))}catch(b){if(b instanceof t.NoFallbackError||await J.onRequestError(a,b,{routerKind:"App Router",routePath:H,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),I)throw b;return await (0,p.I)(V,W,new Response(null,{status:500})),null}}},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},94735:a=>{a.exports=require("events")}};var b=require("../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[3445,5592,4013,5573,8914,1710,3061,3365],()=>b(b.s=74250));module.exports=c})();