"use strict";(()=>{var a={};a.id=1397,a.ids=[1397],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},8128:a=>{a.exports=require("next/dist/server/runtime-reacts.external.js")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},13086:(a,b,c)=>{c.r(b),c.d(b,{GET:()=>w});var d=c(23211),e=c(93061),f=c(41916),g=c(87969);function h(a,b="TRY"){return new Intl.NumberFormat("tr-TR",{style:"currency",currency:b,minimumFractionDigits:2}).format(a)}var i=c(52789),j=c(28329),k=c(61968),l=c(61101),m=c(48944),n=c(35803),o=c(29021),p=c.n(o),q=c(33873),r=c.n(q),s=c(55511),t=c.n(s);let u=new Set(["SUPER_ADMIN","ADMIN","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"]);function v(a,b,c){if(c||/kargo|sevkiyat|teslimat/i.test(a))return"Hizmet";let d=String(b||"").trim();if(d&&!/^standart paket$/i.test(d))return d;let e=String(a||"").match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|litre|gram|adet|paket))\b/i);return e?e[1]:"Adet"}async function w(a){try{var b;let c,o=await (0,f.getServerSession)(g.authOptions);if(!o?.user)return new d.NextResponse("Bu belgeyi g\xf6r\xfcnt\xfclemek i\xe7in oturum a\xe7manız gerekmektedir.",{status:401});let q=String(o.user?.role||"").toUpperCase(),s=String(o.user.email||"").trim().toLowerCase(),w=u.has(q),{searchParams:x}=new URL(a.url),y=x.get("id");if(x.get("no"),x.get("type"),!y)return new d.NextResponse("Fatura ID bulunamadı.",{status:400});let z=await e.prisma.invoice.findUnique({where:{id:y},include:{currentAccount:!0,invoiceItems:!0}});if(!z)return new d.NextResponse("Fatura bulunamadı.",{status:404});let A=String(z.currentAccount?.email||"").trim().toLowerCase();if(!w&&(!s||A!==s))return new d.NextResponse("Bu faturayı g\xf6r\xfcnt\xfcleme yetkiniz bulunmamaktadır.",{status:403});let B=x.get("source"),C=(x.get("format")||"pdf").toLowerCase(),D=(0,n._1)(z.notes);if("nes"===B&&D.nesUuid&&(0,m.nl)()&&("pdf"===C||"xml"===C||"html"===C))try{let a=(0,l.ax)(),b=D.nesModule||("e-Fatura"===z.type?"einvoice":"earchive"),c=await a.downloadDocumentBinary(b,D.nesUuid,C,"outgoing");return new d.NextResponse(c.buffer,{status:200,headers:{"Content-Type":"pdf"===C?"application/pdf":"xml"===C?"application/xml; charset=utf-8":"text/html; charset=utf-8","Content-Disposition":`${"pdf"===C?"inline":"attachment"}; filename="${D.nesDocNo||D.nesUuid}.${C}"`}})}catch(a){console.warn("[NES PDF/XML DOWNLOAD WARN]:",a?.message||a)}let E=await e.prisma.cMSData.findUnique({where:{id:"singleton"}}).catch(()=>null),F={...function(){try{let a=r().join(process.cwd(),"public","data","cms_settings_fallback.json");if(p().existsSync(a))return JSON.parse(p().readFileSync(a,"utf-8"))}catch{}return{}}(),...E||{}},G=await e.prisma.bank.findMany().catch(()=>[]),H=z.notes?.match(/\[Sipariş:\s*([^\]]+)\]/)?.[1]||z.notes?.match(/#?([A-Z]{2,4}-\d{4}-\d+)/i)?.[1]||null,I=(0,j.readLocalOrders)(),J=await (0,k.dV)(),K=null;if(H){K=await e.prisma.order.findFirst({where:{id:H}}).catch(()=>null);let a=I.find(a=>String(a.id).toUpperCase()===H.toUpperCase()||String(a.orderNumber||"").toUpperCase()===H.toUpperCase())||null;a&&(K={...K||{},...a})}if(!K){let a=Math.round(100*z.totalAmount.toNumber())/100,b=(z.currentAccount?.email||"").toLowerCase().trim(),c=(z.currentAccount?.name||"").toLowerCase().trim(),d=I.find(d=>{let e=Math.round(100*Number(d.amount??d.total??0))/100;if(Math.abs(e-a)>1)return!1;let f=(d.email||"").toLowerCase().trim(),g=(d.client||d.customerName||"").toLowerCase().trim();return b&&f===b||c&&g===c});d?K=d:z.currentAccountId&&(K=(await e.prisma.order.findMany({where:{currentAccountId:z.currentAccountId},orderBy:{date:"desc"},take:5}).catch(()=>[])).find(b=>1>=Math.abs(Number(b.total)-a))||null)}let L=a=>String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),M=z.currentAccount,N={...M,name:L(M?.name),address:L(M?.address),taxOffice:L(M?.taxOffice),taxId:L(M?.taxId),taxNo:L(M?.taxNo),phone:L(M?.phone),email:L(M?.email)},O="KURUMSAL"===M.cariTipi,P=z.notes?.match(/\[Fatura Tipi:\s*([A-Z]+)\]/)?.[1]||(N.taxNo&&10===N.taxNo.trim().replace(/\s/g,"").length?"EFATURA":"EARSIV"),Q="EFATURA"===P?"e-FATURA":"e-ARŞİV FATURA",R=z.notes?.match(/\[eF-Senaryo:\s*([A-Z]+)\]/)?.[1]||"TEMELFATURA",S=z.notes?.match(/\[eF-Tip:\s*([A-Z]+)\]/)?.[1]||"SATIS",T=z.notes?.match(/\[eF-OdemeSekli:\s*([A-Z\/]+)\]/)?.[1]||"",U=z.notes?.match(/\[eF-OdemeArac:\s*([^\]]+)\]/)?.[1]||"",V=z.notes?.match(/\[eF-Tasiyici:\s*([^\]]+)\]/)?.[1]||"",W=z.notes?.match(/\[eF-TasiyiciVKN:\s*([^\]]+)\]/)?.[1]||"",X=z.notes?.match(/\[eF-Gonderim:\s*([^\]]+)\]/)?.[1]||"",Y=z.notes?.match(/\[eF-WebSite:\s*([^\]]+)\]/)?.[1]||"";z.notes?.includes("[eF-Gonder: EVET]");let Z=z.notes?.match(/\[Ödeme:\s*([^\]]+)\]/)?.[1],$=(Z&&"CARI_HESAP"!==Z?Z:null)||K?.method||Z||"CARI_HESAP",_=K?.summary?.match(/^\[([^\]|]+)/)?.[1]?.trim()||"",aa=(V?({ARAS:"Aras Kargo",MNG:"MNG Kargo",YURTICI:"Yurt İ\xe7i Kargo",PTT:"PTT Kargo",UPS:"UPS Kargo",DHL:"DHL Express",FEDEX:"FedEx",TRENDYOL:"Trendyol Express",DIGER:"Diğer"})[V]||V:"")||K?.cargoCompany||_||"",ab=K?.orderNumber||K?.id||H||"",ac=K?.date?new Date(K.date).toLocaleDateString("tr-TR"):"",ad=z.notes?.match(/\[e-Fatura No:\s*([A-Za-z0-9]+)\]/)?.[1]||z.notes?.match(/e-Fatura No:\s*([A-Za-z0-9]+)/)?.[1],ae=z.notes?.match(/\[Seri No:\s*([A-Za-z0-9]+)\]/)?.[1],af=F?.efaturaPrefix||"GIB",ag=F?.earsivPrefix||"EAR",ah=await e.prisma.invoice.count({where:{type:z.type,date:{lt:z.date}}}),ai=String(ah+1).padStart(9,"0"),aj=ad||ae||`${"EFATURA"===P?af:ag}${new Date(z.date).getFullYear()}${ai}`,ak=z.notes?.match(/\[Para:\s*([A-Z]+)/)?.[1]||N.currency||"TRY",al=z.notes?.match(/UUID: ([a-z0-9-]+)/)?.[1]||(b=z.id,c=t().createHash("sha256").update(b).digest("hex"),`${c.slice(0,8)}-${c.slice(8,12)}-4${c.slice(13,16)}-a${c.slice(17,20)}-${c.slice(20,32)}`),am=new Date(z.date).toLocaleDateString("tr-TR"),an=new Date(z.date).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),ao=0,ap=0,aq=z.invoiceItems||[],ar=K&&Array.isArray(K.items)&&K.items.length>0&&aq.length>0&&aq.every(a=>20===Number(a.vatRate)&&!/kargo|sevkiyat/i.test(String(a.name||"")));if(0===aq.length||ar)if(K&&Array.isArray(K.items)&&K.items.length>0){let a=[],b=0;for(let c=0;c<K.items.length;c++){let d=K.items[c],e=Math.max(1,Number(d.quantity||1)),f=Number(d.price||0);b+=f*e;let g=Math.round(f/1.01*100)/100,h=(0,k.ib)(d,J);a.push({id:`linked-${c}`,invoiceId:z.id,name:d.name||"\xdcr\xfcn",measure:v(d.name||"",h,!1),quantity:e,unitPrice:{toNumber:()=>g},vatRate:1,isShipping:!1,totalAmount:{toNumber:()=>Math.round(g*e*100)/100}})}let c=Math.round(100*z.totalAmount.toNumber())/100,d=Number(K.shippingFee||0),e=d>0?d:c-b>1?Math.round((c-b)*100)/100:0;if(e>0){let b=Math.round(e/1.2*100)/100;a.push({id:"linked-shipping",invoiceId:z.id,name:aa?`Kargo / Sevkiyat Bedeli (${aa})`:"Kargo / Sevkiyat Bedeli",measure:"Hizmet",quantity:1,unitPrice:{toNumber:()=>b},vatRate:20,isShipping:!0,totalAmount:{toNumber:()=>b}})}aq=a}else{let a="string"==typeof z.items?z.items:z.items?JSON.stringify(z.items):"";aq=(await (0,i.sh)(a,z.totalAmount.toNumber())).map((a,b)=>({id:`fallback-${b}`,invoiceId:z.id,name:a.name,measure:v(a.name,a.measure,/kargo|sevkiyat/i.test(a.name)),quantity:a.quantity,unitPrice:{toNumber:()=>a.price},vatRate:a.taxRate??1,isShipping:/kargo|sevkiyat/i.test(a.name),totalAmount:{toNumber:()=>a.price*a.quantity}}))}let as=aq.map(a=>{let b=a.quantity,c=a.unitPrice.toNumber(),d=b*c,e=a.name,f=0,g="PERCENT",h=a.name.match(/\s*\[İskonto:\s*([%₺$€])?([0-9.]+)([%₺$€])?\]/);if(h){e=a.name.replace(/\s*\[İskonto:\s*[^\]]+\]/,"").trim();let b=h[1],c=h[2],d=h[3];f=parseFloat(c)||0,g="%"===b||"%"===d?"PERCENT":"AMOUNT"}let i=c,j=d,k=0;if(f>0)if("PERCENT"===g){let a=1-f/100;i=a>0?c/a:0,k=(j=b*i)-d}else j=d+f,i=b>0?j/b:0,k=f;return ao+=j,ap+=k,{...a,cleanName:e,discountValue:f,discountType:g,grossUnitPrice:i,grossRowTotal:j,rowDiscountAmount:k,netUnitPrice:c,netRowTotal:d}}),at=`
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>${Q} - ${aj}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      color: #333;
      margin: 0;
      padding: 20px;
      font-size: 11px;
      background-color: #fff;
    }
    .invoice-box {
      max-width: 800px;
      margin: auto;
      border: 1px solid #ccc;
      padding: 20px;
      position: relative;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .header-table td {
      vertical-align: top;
    }
    .logo-section {
      width: 50%;
    }
    .company-title {
      font-size: 14px;
      font-weight: bold;
      margin-bottom: 5px;
      color: #111;
    }
    .company-details {
      line-height: 1.4;
      color: #555;
    }
    .info-section {
      width: 50%;
      text-align: right;
    }
    .invoice-title {
      font-size: 18px;
      font-weight: bold;
      color: #c0392b;
      margin-bottom: 10px;
    }
    .info-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    .info-table td {
      padding: 3px 0;
      font-size: 10px;
    }
    .info-table td.lbl {
      color: #666;
      text-align: right;
      padding-right: 10px;
      font-weight: bold;
    }
    .info-table td.val {
      text-align: left;
      width: 120px;
      font-weight: bold;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .details-table td {
      vertical-align: top;
      width: 50%;
      border: 1px solid #ddd;
      padding: 10px;
    }
    .details-title {
      font-size: 12px;
      font-weight: bold;
      border-bottom: 1px solid #eee;
      padding-bottom: 5px;
      margin-bottom: 8px;
      color: #2c3e50;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .items-table th {
      background-color: #f8f9fa;
      border: 1px solid #ddd;
      padding: 6px;
      font-weight: bold;
      text-align: left;
      font-size: 10px;
    }
    .items-table td {
      border: 1px solid #ddd;
      padding: 6px;
      font-size: 10px;
    }
    .totals-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    .totals-table td {
      padding: 4px 6px;
      font-size: 10px;
    }
    .totals-table td.lbl {
      text-align: right;
      font-weight: bold;
      color: #555;
    }
    .totals-table td.val {
      text-align: right;
      width: 120px;
      font-weight: bold;
      border-bottom: 1px solid #ddd;
    }
    .totals-table tr.grand-total td {
      font-size: 12px;
      font-weight: bold;
      color: #c0392b;
      border-bottom: 2px double #c0392b;
    }
    .footer-section {
      margin-top: 30px;
      border-top: 1px solid #eee;
      padding-top: 10px;
      text-align: center;
      color: #777;
      font-size: 9px;
    }
    .barcode {
      margin-top: 15px;
      text-align: right;
    }
    .stamp-container {
      display: inline-block;
      margin-top: 12px;
      border: 2px dashed #3498db;
      color: #3498db;
      padding: 8px 14px;
      transform: rotate(-4deg);
      font-weight: bold;
      text-align: center;
      border-radius: 5px;
      opacity: 0.85;
      font-size: 10px;
    }
    @media print {
      body { padding: 0; }
      .invoice-box { border: none; }
      #print-bar, #print-spacer { display: none !important; }
      @page { margin: 10mm; }
    }
  </style>
</head>
<body>

  <div class="invoice-box">
    \x3c!-- Header Section --\x3e
    <table class="header-table">
      <tr>
        <td class="logo-section">
          ${F?.logoUrl?`<img src="${F.logoUrl}" alt="${F.siteName||"Logo"}" style="max-height:60px; max-width:200px; object-fit:contain; margin-bottom:8px; display:block;" />`:""}
          <div class="company-title">${F?.companyName||F?.siteName||"PEKEFE Geleneksel & Doğal Lezzetler"}</div>
          <div class="company-details">
            ${F?.contactAddress?F.contactAddress.replace(/\n/g,"<br>"):"İspir / ERZURUM"}<br>
            Tel: ${F?.contactPhone||"+90 534 270 91 40"}<br>
            E-Posta: ${F?.contactEmail||"info@pekefe.com"} | Web: www.pekefe.com<br>
            ${F?.companyMersis?`Mersis No: ${F.companyMersis} | `:""}${F?.companyTaxOffice?`${F.companyTaxOffice} - `:""}${F?.companyTaxNo?`VKN: ${F.companyTaxNo}`:""}
          </div>
        </td>
        <td class="info-section">
          <div class="invoice-title">${Q}</div>
          <table class="info-table" style="float: right; width: auto;">
            <tr>
              <td class="lbl">\xd6zelleştirme No:</td>
              <td class="val">TR1.2</td>
            </tr>
            <tr>
              <td class="lbl">Senaryo:</td>
              <td class="val">${{TEMELFATURA:"TEMEL FATURA",TICARIFATURA:"TİCARİ FATURA"}[R]||R}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tipi:</td>
              <td class="val">${{SATIS:"SATIŞ",IADE:"İADE",TEVKIFAT:"TEVKİFAT",ISTISNA:"İSTİSNA",OZELMATRAH:"\xd6ZEL MATRAH"}[S]||S}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura No:</td>
              <td class="val" style="color: #c0392b; font-size: 12px;">${aj}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tarihi:</td>
              <td class="val">${am}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Zamanı:</td>
              <td class="val">${an}</td>
            </tr>
            <tr>
              <td class="lbl">ETTN (UUID):</td>
              <td class="val" style="font-size: 8px; word-break: break-all; width: 140px;">${al}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    \x3c!-- Customer Details --\x3e
    <table class="details-table">
      <tr>
        <td>
          <div class="details-title">M\xdcŞTERİ BİLGİLERİ (ALICI)</div>
          <div class="company-title">${N.name}</div>
          <div class="company-details">
            ${N.address||"Adres bilgisi girilmemiştir."}<br>
            E-Posta: ${N.email||"-"}<br>
            Telefon: ${N.phone||"-"}<br>
            ${N.taxOffice?`Vergi Dairesi: ${N.taxOffice}`:""}<br>
            <strong>${O?"VKN":"TCKN"}:</strong> ${N.taxNo||N.tckn||"-"}
          </div>
        </td>
        <td>
          <div class="details-title">G\xd6NDERİM VE \xd6DEME BİLGİLERİ</div>
          <div class="company-details">
            <strong>\xd6deme Y\xf6ntemi:</strong> ${{CARI_HESAP:"Cari Hesap (Vadeli)",HAVALE_EFT:"Banka Havalesi/EFT",KREDI_KARTI:"Kredi Kartı",NAKIT:"Nakit"}[$]||$}<br>
            ${T?`<strong>\xd6deme Şekli:</strong> ${({NAKIT:"Nakit",KREDIKARTI:"Kredi Kartı",EFT:"EFT/Havale",CEK:"\xc7ek",SENET:"Senet",KAPIDAODEME:"Kapıda \xd6deme",DIGER:"Diğer"})[T]||T}<br>`:""}
            ${U?`<strong>\xd6deme Aracı Kurum:</strong> ${U}<br>`:""}
            ${ab?`<strong>Sipariş No:</strong> #${ab}<br>`:""}
            ${ac?`<strong>Sipariş Tarihi:</strong> ${ac}<br>`:""}
            <strong>Vade Tarihi:</strong> ${new Date(z.dueDate).toLocaleDateString("tr-TR")}<br>
            ${aa?`<strong>Taşıyıcı / Kargo Firması:</strong> ${aa}<br>`:""}
            ${W?`<strong>Taşıyıcı VKN/TCKN:</strong> ${W}<br>`:""}
            ${X?`<strong>G\xf6nderim Tarihi:</strong> ${new Date(X).toLocaleDateString("tr-TR")}<br>`:""}
            <strong>Satış Web Sitesi:</strong> ${Y||"https://www.pekefe.com"}<br>
            <strong>Para Birimi:</strong> ${ak}<br>
            <br>
            <span style="font-size: 9px; color: #777;">
              * Bu fatura 213 sayılı V.U.K. h\xfck\xfcmlerine g\xf6re elektronik ortamda d\xfczenlenmiş olup, aslı ile aynı hukuki vasıflara sahiptir.
            </span>
          </div>
        </td>
      </tr>
    </table>

    \x3c!-- Line Items --\x3e
    <table class="items-table">
      <thead>
        <tr>
          <th style="width: 5%;">No</th>
          <th style="width: 41%;">\xdcr\xfcn / Hizmet A\xe7ıklaması</th>
          <th style="width: 14%;">\xd6l\xe7\xfc / Birim</th>
          <th style="width: 8%; text-align: right;">Miktar</th>
          <th style="width: 11%; text-align: right;">Birim Fiyat</th>
          <th style="width: 8%; text-align: center;">KDV %</th>
          <th style="width: 13%; text-align: right;">Toplam Tutar</th>
        </tr>
      </thead>
      <tbody>
        ${as.map((a,b)=>{let c=a.measure||v(a.cleanName,(0,k.ib)({name:a.cleanName,price:Math.round(a.netUnitPrice*(1+a.vatRate/100)*100)/100},J),a.isShipping);return`
            <tr>
              <td style="text-align: center;">${b+1}</td>
              <td>
                <div style="font-weight: bold;">${a.cleanName}</div>
                ${a.rowDiscountAmount>0?`<div style="font-size: 9px; color: #777; margin-top: 2px;">Br\xfct Birim Fiyat: ${h(a.grossUnitPrice,ak)} | İskonto: ${"PERCENT"===a.discountType?`%${a.discountValue}`:h(a.rowDiscountAmount,ak)}</div>`:""}
              </td>
              <td>${c}</td>
              <td style="text-align: right;">${a.quantity} Adet</td>
              <td style="text-align: right;">${h(a.netUnitPrice,ak)}</td>
              <td style="text-align: center;">%${a.vatRate}</td>
              <td style="text-align: right; font-weight: bold;">${h(a.netRowTotal+a.netRowTotal*a.vatRate/100,ak)}</td>
            </tr>
          `}).join("")}
      </tbody>
    </table>

    \x3c!-- Totals Area (Matematiksel olarak %100 tutarlı Matrah + KDV = \xd6denecek Toplam) --\x3e
    ${(()=>{let a=a=>Math.round(100*a)/100,b=a(ao-ap),c=new Map;for(let b of as){let d=Number(b.vatRate??1),e=a(b.netRowTotal*d/100);c.set(d,a((c.get(d)||0)+e))}let d=a(Array.from(c.values()).reduce((a,b)=>a+b,0)),e=a(z.taxAmount.toNumber()),f=a(z.totalAmount.toNumber()),g=ar||d>0?d:e,i=a(b+g),j=f>b&&1>=Math.abs(f-i)?f:i,k=a(j-a(b+g));if(Math.abs(k)>0&&.05>=Math.abs(k)){let b=c.has(1)?1:Array.from(c.keys())[0]??1;c.has(b)&&(c.set(b,a((c.get(b)||0)+k)),g=d=a(Array.from(c.values()).reduce((a,b)=>a+b,0)))}let l=c.size>1?Array.from(c.entries()).sort((a,b)=>a[0]-b[0]).map(([a,b])=>`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${a}${1===a?" — Gıda":20===a?" — Kargo/Hizmet":""}):</td>
              <td class="val">${h(b,ak)}</td>
            </tr>`).join(""):`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${as[0]?.vatRate??1}):</td>
              <td class="val">${h(g,ak)}</td>
            </tr>`;return`
    <table style="width: 100%;">
      <tr>
        <td style="vertical-align: top; width: 58%;">
          <div class="company-details" style="font-style: italic;">
            <strong>Yazıyla:</strong> # ${function(a,b="TRY"){let c="T\xdcRK LİRASI",d="KURUŞ";"USD"===b?(c="ABD DOLARI",d="SENT"):"EUR"===b&&(c="AVRO",d="SENT");let e=["","BİR","İKİ","\xdc\xc7","D\xd6RT","BEŞ","ALTI","YEDİ","SEKİZ","DOKUZ"],f=["","ON","YİRMİ","OTUZ","KIRK","ELLİ","ALTMIŞ","YETMİŞ","SEKSEN","DOKSAN"],g=["","BİN","MİLYON","MİLYAR","TRİLYON"],h=a.toFixed(2).split("."),i=parseInt(h[0]),j=parseInt(h[1]),k=a=>{let b="",c=Math.floor(a%100/10),d=Math.floor(a/100);return d>0&&(1===d?b+="Y\xdcZ":b+=e[d]+"Y\xdcZ"),b+=f[c]+e[a%10]},l=a=>{if(0===a)return"SIFIR";let b="",c=0;for(;a>0;){let d=a%1e3;if(d>0){let a=k(d);1===c&&"BİR"===a&&(a=""),b=a+g[c]+b}a=Math.floor(a/1e3),c++}return b},m=l(i),n=j>0?l(j):"";return n?`${m} ${c} ${n} ${d}`:`${m} ${c}`}(j,ak)} #
          </div>
          <div style="margin-top: 10px; display: flex; align-items: center; gap: 18px;">
            ${"EARSIV"===P&&F?.companyStampUrl?`<div><img src="${F.companyStampUrl}" alt="Firma Kaşesi" style="max-width:130px; max-height:85px; opacity:0.88; transform:rotate(-4deg);" /></div>`:'<div class="stamp-container">GİB ONAYLI<br>E-FATURA SİSTEMİ</div>'}
            <div style="font-size: 8px; color: #555; font-family: monospace;">
              ETTN: ${al.substring(0,18).toUpperCase()}
            </div>
          </div>
        </td>
        <td style="vertical-align: top; width: 42%;">
          <table class="totals-table">
            <tr>
              <td class="lbl">Mal Hizmet Toplamı:</td>
              <td class="val">${h(ao,ak)}</td>
            </tr>
            ${ap>0?`
            <tr>
              <td class="lbl">Toplam İskonto:</td>
              <td class="val" style="color: #e74c3c;">-${h(ap,ak)}</td>
            </tr>
            <tr>
              <td class="lbl">KDV Matrahı:</td>
              <td class="val">${h(b,ak)}</td>
            </tr>
            `:""}
            ${l}
            <tr class="grand-total">
              <td class="lbl" style="font-size: 11px;">\xd6denecek Toplam Tutar:</td>
              <td class="val" style="font-size: 12px;">${h(j,ak)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
      `})()}

    \x3c!-- Bank Account Details (IBAN) & Custom Invoice Footer HTML --\x3e
    ${F?.companyInvoiceFooter?`
    <div style="margin-top: 15px; font-family: Arial, sans-serif;">
      ${F.companyInvoiceFooter}
    </div>
    `:F?.bankName&&F?.bankIban||G&&G.length>0?`
    <div style="margin-top: 20px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc; font-family: Arial, sans-serif; text-align: left;">
      <div style="font-size: 10px; font-weight: 800; color: #1e293b; text-transform: uppercase; tracking-wider; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        BANKA HESAP BİLGİLERİ (\xd6DEME İ\xc7İN)
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        ${F?.bankName&&F?.bankIban?`
        <tr style="border-bottom: 1px dashed #e2e8f0;">
          <td style="padding: 4px 0; font-weight: bold; color: #475569; width: 120px;">${F.bankName}</td>
          <td style="padding: 4px 0; font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a;">${F.bankIban}</td>
          <td style="padding: 4px 0; text-align: right; color: #64748b;">(Ana Hesap)</td>
        </tr>
        `:""}
        ${G.map(a=>`
        <tr style="border-bottom: 1px dashed #e2e8f0;">
          <td style="padding: 4px 0; font-weight: bold; color: #475569; width: 120px;">${a.name}</td>
          <td style="padding: 4px 0; font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a;">${a.iban}</td>
          <td style="padding: 4px 0; text-align: right; color: #64748b;">(${a.type} - ${a.currency})</td>
        </tr>
        `).join("")}
      </table>
    </div>
    `:""}

    \x3c!-- Footer Disclaimer --\x3e
    <div class="footer-section">
      ${"EARSIV"===P&&F?.companyStampUrl?"":`<span style="font-size:9px;color:#aaa;">Bu belge ${F?.companyName||"PEKEFE B2B"} tarafından elektronik ortamda d\xfczenlenmiştir.</span>`}
      <br>e-Fatura Entegrasyon Altyapısı PEKEFE B2B Bulut \xc7\xf6z\xfcmleri tarafından sağlanmaktadır.<br>
      Raporlama Kodu: ISO-9001:2015 | Yazılım Versiyonu: v4.2.1-prod
    </div>
  </div>

  \x3c!-- Print Toolbar (hidden on print) --\x3e
  <div id="print-bar" style="position:fixed;top:0;left:0;right:0;z-index:9999;background:#1e293b;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 2px 12px rgba(0,0,0,0.4);font-family:Arial,sans-serif;">
    <div style="display:flex;align-items:center;gap:10px;">
      <span style="color:#f97316;font-weight:900;font-size:13px;letter-spacing:1px;">🖨️ YAZDIR / PDF KAYDET</span>
      <span style="color:#94a3b8;font-size:11px;">Yazdır'a tıklayın veya &nbsp;<kbd style="background:#334155;color:#e2e8f0;padding:2px 6px;border-radius:4px;font-size:10px;">Ctrl+P</kbd>&nbsp; kullanın</span>
    </div>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()" style="background:#f97316;color:#000;border:none;padding:8px 20px;border-radius:8px;font-weight:900;font-size:13px;cursor:pointer;letter-spacing:0.5px;">🖨️ Yazdır</button>
      <button onclick="window.close()" style="background:#334155;color:#e2e8f0;border:none;padding:8px 16px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">✕ Kapat</button>
    </div>
  </div>
  \x3c!-- Spacer for toolbar --\x3e
  <div id="print-spacer" style="height:52px;"></div>

  <script>
    window.onload = function() {
      // Auto-trigger print dialog after short delay so page renders fully
      setTimeout(() => { window.print(); }, 400);
    };
  <\/script>
</body>
</html>
    `;return new d.NextResponse(at,{headers:{"Content-Type":"text/html; charset=utf-8"}})}catch(a){return new d.NextResponse(`Fatura y\xfcklenemedi: ${a.message}`,{status:500})}}},14985:a=>{a.exports=require("dns")},16698:a=>{a.exports=require("node:async_hooks")},19121:a=>{a.exports=require("next/dist/server/app-render/action-async-storage.external.js")},21820:a=>{a.exports=require("os")},23816:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>B,patchFetch:()=>A,routeModule:()=>w,serverHooks:()=>z,workAsyncStorage:()=>x,workUnitAsyncStorage:()=>y});var d=c(19225),e=c(84006),f=c(8317),g=c(99373),h=c(34775),i=c(24235),j=c(261),k=c(54365),l=c(90771),m=c(73461),n=c(67798),o=c(92280),p=c(63739),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(10246),v=c(37527);let w=new d.AppRouteRouteModule({definition:{kind:e.RouteKind.APP_ROUTE,page:"/api/integrations/efatura/pdf/route",pathname:"/api/integrations/efatura/pdf",filename:"route",bundlePath:"app/api/integrations/efatura/pdf/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\integrations\\efatura\\pdf\\route.ts",nextConfigOutput:"",userland:()=>c(13086),...{}}),{workAsyncStorage:x,workUnitAsyncStorage:y,serverHooks:z}=w;function A(){return(0,f.patchFetch)({workAsyncStorage:x,workUnitAsyncStorage:y})}async function B(a,b,c){c.requestMeta&&(0,g.setRequestMeta)(a,c.requestMeta),w.isDev&&(0,g.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/integrations/efatura/pdf/route";"/index"===d&&(d="/");let{instrumentation:f}=await w.ensureInstrumentation(a,{deferSpans:!0});return w.traceRequest(a,{tracer:(0,h.getTracer)(),spanName:`${a.method||"GET"} ${d}`,httpTarget:a.url,instrumentation:f},(f,x)=>(async function(a,b,c,d,f,x,y){let z=await w.prepare(a,b,{srcPage:d,multiZoneDraftMode:f});if(!z)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:A,deploymentId:B,params:C,nextConfig:D,parsedUrl:E,isDraftMode:F,prerenderManifest:G,routerServerContext:H,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,resolvedPathname:K,clientReferenceManifest:L,serverActionsManifest:M,previewProps:N}=z,O=(0,j.normalizeAppPath)(d),P=!!G.routes[K]&&(w.isDev||(0,u.isRouteCacheOwner)(K,w.cacheOwner,G.routes[K])),Q=!!(G.dynamicRoutes[O]||P);if(Q&&!F){let c=G.dynamicRoutes[O];if(c&&!1===c.fallback&&!P){if(D.adapterPath)return await (async()=>((null==H?void 0:H.render404)?await H.render404(a,b,E,!1):b.end("This page could not be found"),null))();throw new t.NoFallbackError}}let R=null;!Q||w.isDev||F||(R="/index"===(R=K)?"/":R),M&&L&&(0,i.setManifestsSingleton)({page:d,clientReferenceManifest:L,serverActionsManifest:M});let S=a.method||"GET",T=(0,h.getTracer)(),U=!!(null==H?void 0:H.isWrappedByNextServer),V=!!(0,g.getRequestMeta)(a,"minimalMode"),W=(0,g.getRequestMeta)(a,"incrementalCache")||await w.getIncrementalCache(a,D,N,G,V);null==W||W.resetRequestCache(),globalThis.__incrementalCache=W;let X={params:C,previewProps:N,renderOpts:{experimental:{authInterrupts:!!D.experimental.authInterrupts,useCacheTimeout:D.experimental.useCacheTimeout,durableUseCacheEntries:!!D.experimental.durableUseCacheEntries},cacheComponents:!!D.cacheComponents,validationLevel:D.experimental.instantInsights.validationLevel,isDraftMode:F,incrementalCache:W,hmrRefreshHash:(0,g.getRequestMeta)(a,"hmrRefreshHash"),cacheLifeProfiles:D.cacheLife,staticPageGenerationTimeout:D.staticPageGenerationTimeout,waitUntil:c.waitUntil,onClose:a=>{b.closed?a():b.once("close",a)},onAfterTaskError:void 0},sharedContext:{buildId:A,deploymentId:B}},Y=new k.NodeNextRequest(a),Z=new k.NodeNextResponse(b),$=l.NextRequestAdapter.fromNodeNextRequest(Y,(0,l.signalFromNodeResponse)(b)),_=async({previousCacheEntry:e})=>{try{if(!V&&I&&J&&!e)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=null===R?await w.handle($,X):await w.prerender($,X);a.fetchMetrics=X.renderOpts.fetchMetrics;let f=X.renderOpts.pendingWaitUntil;f&&c.waitUntil&&(c.waitUntil(f),f=void 0);let g=X.renderOpts.collectedTags;if(!Q)return await (0,o.I)(Y,Z,d,f),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);g&&(b[s.NEXT_CACHE_TAGS_HEADER]=g),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==X.renderOpts.collectedRevalidate&&!(X.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&X.renderOpts.collectedRevalidate,e=void 0===X.renderOpts.collectedExpire||X.renderOpts.collectedExpire>=s.INFINITE_CACHE?!1!==c&&c>0?D.expireTime:void 0:X.renderOpts.collectedExpire;return{value:{kind:v.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==e?void 0:e.isStale)&&await w.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),b}};U||void 0===a.url||null==x||x.setAttribute("http.target",a.url),await (async d=>{try{var f,g;let d=await w.handleResponse({req:a,nextConfig:D,cacheKey:R,routeKind:e.RouteKind.APP_ROUTE,isFallback:!1,previewProps:N,prerenderManifest:G,isRoutePPREnabled:!1,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,responseGenerator:_,waitUntil:c.waitUntil,isMinimalMode:V});if(null!==d&&"error"in d)throw d.error;if(!Q)return;if((null==d||null==(f=d.value)?void 0:f.kind)!==v.CachedRouteKind.APP_ROUTE)throw Error(`Invariant: app-route received invalid cache entry ${null==d||null==(g=d.value)?void 0:g.kind}`);V||b.setHeader("x-nextjs-cache",I?"REVALIDATED":d.isMiss?"MISS":d.isStale?"STALE":"HIT"),F&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let h=(0,q.fromNodeOutgoingHttpHeaders)(d.value.headers);V&&Q||h.delete(s.NEXT_CACHE_TAGS_HEADER),!d.cacheControl||b.getHeader("Cache-Control")||h.get("Cache-Control")||h.set("Cache-Control",(0,r.getCacheControlHeader)(d.cacheControl));let i=d.value.status||200,j=(0,p.isNullBodyStatus)(i)?null:d.value.body;await (0,o.I)(Y,Z,new Response(j,{headers:h,status:i}));return}catch(c){if(c instanceof t.NoFallbackError||await w.onRequestError(a,c,{routerKind:"App Router",routePath:O,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),Q)throw c;if(b.headersSent){if(d){let a=c instanceof Error?c:Error("Unknown app route error");d.recordException(a),d.setStatus({code:h.SpanStatusCode.ERROR,message:a.message}),d.setAttribute("error.type",a.name)}b.writableEnded||b.destroyed||b.end()}else await (0,o.I)(Y,Z,new Response(null,{status:500}));return}finally{(()=>{if(!d)return;let a=b.statusCode;d.setAttributes({"http.status_code":a,"next.rsc":!1}),a&&a>=500&&(d.setStatus({code:h.SpanStatusCode.ERROR}),d.setAttribute("error.type",a.toString()));let c=T.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==m.BaseServerSpan.handleRequest)return console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let e=c.get("next.route")||O,f=`${S} ${e}`;d.setAttributes({"next.route":e,"http.route":e,"next.span_name":f}),d.updateName(f),y&&y!==d&&(y.setAttribute("http.route",e),y.updateName(f))})()}})(x)})(a,b,c,d,!1,f,x))}},27910:a=>{a.exports=require("stream")},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},34631:a=>{a.exports=require("tls")},40610:a=>{a.exports=require("node:dns")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},61968:(a,b,c)=>{c.d(b,{dV:()=>h,ib:()=>i,xp:()=>j});var d=c(93061),e=c(95218);let f=new Set(["price","oldprice","saleprice","listprice","b2bprice","cost","stock","sku","barcode","image","images","id","active","isactive","sortorder"]);function g(a){return String(a||"").toLocaleLowerCase("tr-TR").replace(/[^\p{L}\p{N}]+/gu," ").trim()}async function h(){let a=[];try{a=await (0,d.w)(d.prisma.product.findMany({select:{id:!0,name:!0,sku:!0,price:!0,oldPrice:!0,sale_price:!0,list_price:!0,attributes:!0,variants:{select:{id:!0,sku:!0,price:!0,attributes:!0}}}}),5e3,[])}catch(b){console.warn("[variant-hydrator] Prisma product load failed:",b),a=[]}let b=(0,e.readLocalProducts)();if(0===a.length)return b;if(0===b.length)return a;let c=new Map;for(let a of b)c.set(String(a.id),a);for(let b of a)c.set(String(b.id),b);return Array.from(c.values())}function i(a,b){let c=String(a?.variantLabel||a?.measure||a?.weight||"").trim();if(c&&!/^standart paket$/i.test(c)&&!/^adet$/i.test(c))return c;if(!Array.isArray(b)||0===b.length)return"";let d=String(a?.productId||a?.id||"").trim(),e=String(a?.variantId||"").trim(),h=String(a?.sku||"").trim(),i=Number(a?.price??a?.unitPrice??0),j=g(a?.name||""),k=b.find(a=>{if(d&&String(a.id)===d||h&&a.sku&&String(a.sku)===h||e&&Array.isArray(a.variants)&&a.variants.some(a=>String(a.id)===e))return!0;if(j){let b=g(a.name||"");if(b&&(b===j||b.includes(j)||j.includes(b)))return!0}return!1});if(!k)return"";let l=k.attributes;if("string"==typeof l)try{l=JSON.parse(l)}catch{l={}}let m=Array.isArray(k.variants)&&k.variants.length>0?k.variants:Array.isArray(l?.variants)&&l.variants.length>0?l.variants:[];if(m.length>0){let a=m.find(a=>e&&String(a.id)===e||h&&a.sku&&String(a.sku)===h);if(!a&&i>0){let b=1/0;for(let c of m)for(let d of function(a,b){let c=new Set,d=a?.attributes;if("string"==typeof d)try{d=JSON.parse(d)}catch{d={}}let e=Number(a?.price??d?.price??0),f=Number(a?.salePrice??d?.salePrice??0),g=Number(a?.b2bPrice??d?.b2bPrice??0);e>0&&c.add(e),f>0&&c.add(f),g>0&&c.add(g);let h=Number(b?.list_price??b?.oldPrice??b?.price??0),i=Number(b?.sale_price??b?.price??0);if(e>0&&h>0&&i>0&&i<h){let a=i/h;c.add(Math.round(e*a*100)/100),c.add(Math.round(e*a))}return Array.from(c)}(c,k)){let e=Math.abs(d-i);e<=2&&e<b&&(b=e,a=c)}}if(a||1!==m.length||(a=m[0]),a){let b=function(a){if(!a||"object"!=typeof a)return"";let b=a.label||a.variantLabel||a.name||"";if(b&&String(b).trim())return String(b).trim();let c=a.attributes;if("string"==typeof c)try{c=JSON.parse(c)}catch{c={}}if(c&&"object"==typeof c&&!Array.isArray(c)){let a=String(c.size||"").trim(),b=String(c.color||"").trim();if(a&&b&&a!==b)return`${a} \xb7 ${b}`;if(a)return a;if(b)return b;if(c.name&&String(c.name).trim())return String(c.name).trim();let d=[];for(let[a,b]of Object.entries(c)){if(f.has(a.toLowerCase())||null==b||"object"==typeof b||"boolean"==typeof b)continue;let c=String(b).trim();c&&d.push(c)}if(d.length>0)return d.join(" \xb7 ")}return[a.weight||a.gramaj,a.option1||a.value,a.option2].filter(Boolean).join(" \xb7 ").trim()}(a);if(b)return b}}let n=l?.specsWeight||l?.weight||l?.gramaj||l?.olcu||l?.agirlik||"";return n?String(n).trim():""}function j(a,b){return Array.isArray(a)&&0!==a.length?a.map(a=>{if(!a||"object"!=typeof a)return a;let c=i(a,b);return c?{...a,variantLabel:c}:a}):[]}},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},79646:a=>{a.exports=require("child_process")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},91645:a=>{a.exports=require("net")},94735:a=>{a.exports=require("events")}};var b=require("../../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[7266,5592,4013,5573,8914,2827,4744,3061,3365,6641,4135,908,2526,1101,2355],()=>b(b.s=23816));module.exports=c})();