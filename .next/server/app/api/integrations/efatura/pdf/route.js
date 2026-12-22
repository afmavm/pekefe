"use strict";(()=>{var a={};a.id=1397,a.ids=[1397],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},14985:a=>{a.exports=require("dns")},16698:a=>{a.exports=require("node:async_hooks")},18798:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>R,patchFetch:()=>Q,routeModule:()=>M,serverHooks:()=>P,workAsyncStorage:()=>N,workUnitAsyncStorage:()=>O});var d={};c.r(d),c.d(d,{GET:()=>L});var e=c(19225),f=c(84006),g=c(8317),h=c(99373),i=c(34775),j=c(24235),k=c(261),l=c(54365),m=c(90771),n=c(73461),o=c(67798),p=c(92280),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(37527),v=c(23211),w=c(93061),x=c(41916),y=c(87969);function z(a,b="TRY"){return new Intl.NumberFormat("tr-TR",{style:"currency",currency:b,minimumFractionDigits:2}).format(a)}var A=c(66814),B=c(28329),C=c(61968),D=c(29021),E=c.n(D),F=c(33873),G=c.n(F),H=c(55511),I=c.n(H);let J=new Set(["SUPER_ADMIN","ADMIN","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"]);function K(a,b,c){if(c||/kargo|sevkiyat|teslimat/i.test(a))return"Hizmet";let d=String(b||"").trim();if(d&&!/^standart paket$/i.test(d))return d;let e=String(a||"").match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|litre|gram|adet|paket))\b/i);return e?e[1]:"Adet"}async function L(a){try{var b;let c,d=await (0,x.getServerSession)(y.authOptions);if(!d?.user)return new v.NextResponse("Bu belgeyi g\xf6r\xfcnt\xfclemek i\xe7in oturum a\xe7manız gerekmektedir.",{status:401});let e=String(d.user?.role||"").toUpperCase(),f=String(d.user.email||"").trim().toLowerCase(),g=J.has(e),{searchParams:h}=new URL(a.url),i=h.get("id");if(h.get("no"),h.get("type"),!i)return new v.NextResponse("Fatura ID bulunamadı.",{status:400});let j=await w.prisma.invoice.findUnique({where:{id:i},include:{currentAccount:!0,invoiceItems:!0}});if(!j)return new v.NextResponse("Fatura bulunamadı.",{status:404});let k=String(j.currentAccount?.email||"").trim().toLowerCase();if(!g&&(!f||k!==f))return new v.NextResponse("Bu faturayı g\xf6r\xfcnt\xfcleme yetkiniz bulunmamaktadır.",{status:403});let l=await w.prisma.cMSData.findUnique({where:{id:"singleton"}}).catch(()=>null),m={...function(){try{let a=G().join(process.cwd(),"public","data","cms_settings_fallback.json");if(E().existsSync(a))return JSON.parse(E().readFileSync(a,"utf-8"))}catch{}return{}}(),...l||{}},n=await w.prisma.bank.findMany().catch(()=>[]),o=j.notes?.match(/\[Sipariş:\s*([^\]]+)\]/)?.[1]||j.notes?.match(/#?([A-Z]{2,4}-\d{4}-\d+)/i)?.[1]||null,p=(0,B.readLocalOrders)(),q=await (0,C.dV)(),r=null;if(o){r=await w.prisma.order.findFirst({where:{id:o}}).catch(()=>null);let a=p.find(a=>String(a.id).toUpperCase()===o.toUpperCase()||String(a.orderNumber||"").toUpperCase()===o.toUpperCase())||null;a&&(r={...r||{},...a})}if(!r){let a=Math.round(100*j.totalAmount.toNumber())/100,b=(j.currentAccount?.email||"").toLowerCase().trim(),c=(j.currentAccount?.name||"").toLowerCase().trim(),d=p.find(d=>{let e=Math.round(100*Number(d.amount??d.total??0))/100;if(Math.abs(e-a)>1)return!1;let f=(d.email||"").toLowerCase().trim(),g=(d.client||d.customerName||"").toLowerCase().trim();return b&&f===b||c&&g===c});d?r=d:j.currentAccountId&&(r=(await w.prisma.order.findMany({where:{currentAccountId:j.currentAccountId},orderBy:{date:"desc"},take:5}).catch(()=>[])).find(b=>1>=Math.abs(Number(b.total)-a))||null)}let s=a=>String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),t=j.currentAccount,u={...t,name:s(t?.name),address:s(t?.address),taxOffice:s(t?.taxOffice),taxId:s(t?.taxId),taxNo:s(t?.taxNo),phone:s(t?.phone),email:s(t?.email)},D="KURUMSAL"===t.cariTipi,F=j.notes?.match(/\[Fatura Tipi:\s*([A-Z]+)\]/)?.[1]||(u.taxNo&&10===u.taxNo.trim().replace(/\s/g,"").length?"EFATURA":"EARSIV"),H="EFATURA"===F?"e-FATURA":"e-ARŞİV FATURA",L=j.notes?.match(/\[eF-Senaryo:\s*([A-Z]+)\]/)?.[1]||"TEMELFATURA",M=j.notes?.match(/\[eF-Tip:\s*([A-Z]+)\]/)?.[1]||"SATIS",N=j.notes?.match(/\[eF-OdemeSekli:\s*([A-Z\/]+)\]/)?.[1]||"",O=j.notes?.match(/\[eF-OdemeArac:\s*([^\]]+)\]/)?.[1]||"",P=j.notes?.match(/\[eF-Tasiyici:\s*([^\]]+)\]/)?.[1]||"",Q=j.notes?.match(/\[eF-TasiyiciVKN:\s*([^\]]+)\]/)?.[1]||"",R=j.notes?.match(/\[eF-Gonderim:\s*([^\]]+)\]/)?.[1]||"",S=j.notes?.match(/\[eF-WebSite:\s*([^\]]+)\]/)?.[1]||"";j.notes?.includes("[eF-Gonder: EVET]");let T=j.notes?.match(/\[Ödeme:\s*([^\]]+)\]/)?.[1],U=(T&&"CARI_HESAP"!==T?T:null)||r?.method||T||"CARI_HESAP",V=r?.summary?.match(/^\[([^\]|]+)/)?.[1]?.trim()||"",W=(P?({ARAS:"Aras Kargo",MNG:"MNG Kargo",YURTICI:"Yurt İ\xe7i Kargo",PTT:"PTT Kargo",UPS:"UPS Kargo",DHL:"DHL Express",FEDEX:"FedEx",TRENDYOL:"Trendyol Express",DIGER:"Diğer"})[P]||P:"")||r?.cargoCompany||V||"",X=r?.orderNumber||r?.id||o||"",Y=r?.date?new Date(r.date).toLocaleDateString("tr-TR"):"",Z=j.notes?.match(/\[e-Fatura No:\s*([A-Za-z0-9]+)\]/)?.[1]||j.notes?.match(/e-Fatura No:\s*([A-Za-z0-9]+)/)?.[1],$=j.notes?.match(/\[Seri No:\s*([A-Za-z0-9]+)\]/)?.[1],_=m?.efaturaPrefix||"GIB",aa=m?.earsivPrefix||"EAR",ab=await w.prisma.invoice.count({where:{type:j.type,date:{lt:j.date}}}),ac=String(ab+1).padStart(9,"0"),ad=Z||$||`${"EFATURA"===F?_:aa}${new Date(j.date).getFullYear()}${ac}`,ae=j.notes?.match(/\[Para:\s*([A-Z]+)/)?.[1]||u.currency||"TRY",af=j.notes?.match(/UUID: ([a-z0-9-]+)/)?.[1]||(b=j.id,c=I().createHash("sha256").update(b).digest("hex"),`${c.slice(0,8)}-${c.slice(8,12)}-4${c.slice(13,16)}-a${c.slice(17,20)}-${c.slice(20,32)}`),ag=new Date(j.date).toLocaleDateString("tr-TR"),ah=new Date(j.date).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),ai=0,aj=0,ak=j.invoiceItems||[],al=r&&Array.isArray(r.items)&&r.items.length>0&&ak.length>0&&ak.every(a=>20===Number(a.vatRate)&&!/kargo|sevkiyat/i.test(String(a.name||"")));if(0===ak.length||al)if(r&&Array.isArray(r.items)&&r.items.length>0){let a=[],b=0;for(let c=0;c<r.items.length;c++){let d=r.items[c],e=Math.max(1,Number(d.quantity||1)),f=Number(d.price||0);b+=f*e;let g=Math.round(f/1.01*100)/100,h=(0,C.ib)(d,q);a.push({id:`linked-${c}`,invoiceId:j.id,name:d.name||"\xdcr\xfcn",measure:K(d.name||"",h,!1),quantity:e,unitPrice:{toNumber:()=>g},vatRate:1,isShipping:!1,totalAmount:{toNumber:()=>Math.round(g*e*100)/100}})}let c=Math.round(100*j.totalAmount.toNumber())/100,d=Number(r.shippingFee||0),e=d>0?d:c-b>1?Math.round((c-b)*100)/100:0;if(e>0){let b=Math.round(e/1.2*100)/100;a.push({id:"linked-shipping",invoiceId:j.id,name:W?`Kargo / Sevkiyat Bedeli (${W})`:"Kargo / Sevkiyat Bedeli",measure:"Hizmet",quantity:1,unitPrice:{toNumber:()=>b},vatRate:20,isShipping:!0,totalAmount:{toNumber:()=>b}})}ak=a}else{let a="string"==typeof j.items?j.items:j.items?JSON.stringify(j.items):"";ak=(await (0,A.sh)(a,j.totalAmount.toNumber())).map((a,b)=>({id:`fallback-${b}`,invoiceId:j.id,name:a.name,measure:K(a.name,a.measure,/kargo|sevkiyat/i.test(a.name)),quantity:a.quantity,unitPrice:{toNumber:()=>a.price},vatRate:a.taxRate??1,isShipping:/kargo|sevkiyat/i.test(a.name),totalAmount:{toNumber:()=>a.price*a.quantity}}))}let am=ak.map(a=>{let b=a.quantity,c=a.unitPrice.toNumber(),d=b*c,e=a.name,f=0,g="PERCENT",h=a.name.match(/\s*\[İskonto:\s*([%₺$€])?([0-9.]+)([%₺$€])?\]/);if(h){e=a.name.replace(/\s*\[İskonto:\s*[^\]]+\]/,"").trim();let b=h[1],c=h[2],d=h[3];f=parseFloat(c)||0,g="%"===b||"%"===d?"PERCENT":"AMOUNT"}let i=c,j=d,k=0;if(f>0)if("PERCENT"===g){let a=1-f/100;i=a>0?c/a:0,k=(j=b*i)-d}else j=d+f,i=b>0?j/b:0,k=f;return ai+=j,aj+=k,{...a,cleanName:e,discountValue:f,discountType:g,grossUnitPrice:i,grossRowTotal:j,rowDiscountAmount:k,netUnitPrice:c,netRowTotal:d}}),an=`
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>${H} - ${ad}</title>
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
    <!-- Header Section -->
    <table class="header-table">
      <tr>
        <td class="logo-section">
          ${m?.logoUrl?`<img src="${m.logoUrl}" alt="${m.siteName||"Logo"}" style="max-height:60px; max-width:200px; object-fit:contain; margin-bottom:8px; display:block;" />`:""}
          <div class="company-title">${m?.companyName||m?.siteName||"PEKEFE Geleneksel & Doğal Lezzetler"}</div>
          <div class="company-details">
            ${m?.contactAddress?m.contactAddress.replace(/\n/g,"<br>"):"İspir / ERZURUM"}<br>
            Tel: ${m?.contactPhone||"+90 534 270 91 40"}<br>
            E-Posta: ${m?.contactEmail||"info@pekefe.com"} | Web: www.pekefe.com<br>
            ${m?.companyMersis?`Mersis No: ${m.companyMersis} | `:""}${m?.companyTaxOffice?`${m.companyTaxOffice} - `:""}${m?.companyTaxNo?`VKN: ${m.companyTaxNo}`:""}
          </div>
        </td>
        <td class="info-section">
          <div class="invoice-title">${H}</div>
          <table class="info-table" style="float: right; width: auto;">
            <tr>
              <td class="lbl">\xd6zelleştirme No:</td>
              <td class="val">TR1.2</td>
            </tr>
            <tr>
              <td class="lbl">Senaryo:</td>
              <td class="val">${{TEMELFATURA:"TEMEL FATURA",TICARIFATURA:"TİCARİ FATURA"}[L]||L}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tipi:</td>
              <td class="val">${{SATIS:"SATIŞ",IADE:"İADE",TEVKIFAT:"TEVKİFAT",ISTISNA:"İSTİSNA",OZELMATRAH:"\xd6ZEL MATRAH"}[M]||M}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura No:</td>
              <td class="val" style="color: #c0392b; font-size: 12px;">${ad}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tarihi:</td>
              <td class="val">${ag}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Zamanı:</td>
              <td class="val">${ah}</td>
            </tr>
            <tr>
              <td class="lbl">ETTN (UUID):</td>
              <td class="val" style="font-size: 8px; word-break: break-all; width: 140px;">${af}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Customer Details -->
    <table class="details-table">
      <tr>
        <td>
          <div class="details-title">M\xdcŞTERİ BİLGİLERİ (ALICI)</div>
          <div class="company-title">${u.name}</div>
          <div class="company-details">
            ${u.address||"Adres bilgisi girilmemiştir."}<br>
            E-Posta: ${u.email||"-"}<br>
            Telefon: ${u.phone||"-"}<br>
            ${u.taxOffice?`Vergi Dairesi: ${u.taxOffice}`:""}<br>
            <strong>${D?"VKN":"TCKN"}:</strong> ${u.taxNo||u.tckn||"-"}
          </div>
        </td>
        <td>
          <div class="details-title">G\xd6NDERİM VE \xd6DEME BİLGİLERİ</div>
          <div class="company-details">
            <strong>\xd6deme Y\xf6ntemi:</strong> ${{CARI_HESAP:"Cari Hesap (Vadeli)",HAVALE_EFT:"Banka Havalesi/EFT",KREDI_KARTI:"Kredi Kartı",NAKIT:"Nakit"}[U]||U}<br>
            ${N?`<strong>\xd6deme Şekli:</strong> ${({NAKIT:"Nakit",KREDIKARTI:"Kredi Kartı",EFT:"EFT/Havale",CEK:"\xc7ek",SENET:"Senet",KAPIDAODEME:"Kapıda \xd6deme",DIGER:"Diğer"})[N]||N}<br>`:""}
            ${O?`<strong>\xd6deme Aracı Kurum:</strong> ${O}<br>`:""}
            ${X?`<strong>Sipariş No:</strong> #${X}<br>`:""}
            ${Y?`<strong>Sipariş Tarihi:</strong> ${Y}<br>`:""}
            <strong>Vade Tarihi:</strong> ${new Date(j.dueDate).toLocaleDateString("tr-TR")}<br>
            ${W?`<strong>Taşıyıcı / Kargo Firması:</strong> ${W}<br>`:""}
            ${Q?`<strong>Taşıyıcı VKN/TCKN:</strong> ${Q}<br>`:""}
            ${R?`<strong>G\xf6nderim Tarihi:</strong> ${new Date(R).toLocaleDateString("tr-TR")}<br>`:""}
            <strong>Satış Web Sitesi:</strong> ${S||"https://www.pekefe.com"}<br>
            <strong>Para Birimi:</strong> ${ae}<br>
            <br>
            <span style="font-size: 9px; color: #777;">
              * Bu fatura 213 sayılı V.U.K. h\xfck\xfcmlerine g\xf6re elektronik ortamda d\xfczenlenmiş olup, aslı ile aynı hukuki vasıflara sahiptir.
            </span>
          </div>
        </td>
      </tr>
    </table>

    <!-- Line Items -->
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
        ${am.map((a,b)=>{let c=a.measure||K(a.cleanName,(0,C.ib)({name:a.cleanName,price:Math.round(a.netUnitPrice*(1+a.vatRate/100)*100)/100},q),a.isShipping);return`
            <tr>
              <td style="text-align: center;">${b+1}</td>
              <td>
                <div style="font-weight: bold;">${a.cleanName}</div>
                ${a.rowDiscountAmount>0?`<div style="font-size: 9px; color: #777; margin-top: 2px;">Br\xfct Birim Fiyat: ${z(a.grossUnitPrice,ae)} | İskonto: ${"PERCENT"===a.discountType?`%${a.discountValue}`:z(a.rowDiscountAmount,ae)}</div>`:""}
              </td>
              <td>${c}</td>
              <td style="text-align: right;">${a.quantity} Adet</td>
              <td style="text-align: right;">${z(a.netUnitPrice,ae)}</td>
              <td style="text-align: center;">%${a.vatRate}</td>
              <td style="text-align: right; font-weight: bold;">${z(a.netRowTotal+a.netRowTotal*a.vatRate/100,ae)}</td>
            </tr>
          `}).join("")}
      </tbody>
    </table>

    <!-- Totals Area (Matematiksel olarak %100 tutarlı Matrah + KDV = \xd6denecek Toplam) -->
    ${(()=>{let a=a=>Math.round(100*a)/100,b=a(ai-aj),c=new Map;for(let b of am){let d=Number(b.vatRate??1),e=a(b.netRowTotal*d/100);c.set(d,a((c.get(d)||0)+e))}let d=a(Array.from(c.values()).reduce((a,b)=>a+b,0)),e=a(j.taxAmount.toNumber()),f=a(j.totalAmount.toNumber()),g=al||d>0?d:e,h=a(b+g),i=f>b&&1>=Math.abs(f-h)?f:h,k=a(i-a(b+g));if(Math.abs(k)>0&&.05>=Math.abs(k)){let b=c.has(1)?1:Array.from(c.keys())[0]??1;c.has(b)&&(c.set(b,a((c.get(b)||0)+k)),g=d=a(Array.from(c.values()).reduce((a,b)=>a+b,0)))}let l=c.size>1?Array.from(c.entries()).sort((a,b)=>a[0]-b[0]).map(([a,b])=>`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${a}${1===a?" — Gıda":20===a?" — Kargo/Hizmet":""}):</td>
              <td class="val">${z(b,ae)}</td>
            </tr>`).join(""):`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${am[0]?.vatRate??1}):</td>
              <td class="val">${z(g,ae)}</td>
            </tr>`;return`
    <table style="width: 100%;">
      <tr>
        <td style="vertical-align: top; width: 58%;">
          <div class="company-details" style="font-style: italic;">
            <strong>Yazıyla:</strong> # ${function(a,b="TRY"){let c="T\xdcRK LİRASI",d="KURUŞ";"USD"===b?(c="ABD DOLARI",d="SENT"):"EUR"===b&&(c="AVRO",d="SENT");let e=["","BİR","İKİ","\xdc\xc7","D\xd6RT","BEŞ","ALTI","YEDİ","SEKİZ","DOKUZ"],f=["","ON","YİRMİ","OTUZ","KIRK","ELLİ","ALTMIŞ","YETMİŞ","SEKSEN","DOKSAN"],g=["","BİN","MİLYON","MİLYAR","TRİLYON"],h=a.toFixed(2).split("."),i=parseInt(h[0]),j=parseInt(h[1]),k=a=>{let b="",c=Math.floor(a%100/10),d=Math.floor(a/100);return d>0&&(1===d?b+="Y\xdcZ":b+=e[d]+"Y\xdcZ"),b+=f[c]+e[a%10]},l=a=>{if(0===a)return"SIFIR";let b="",c=0;for(;a>0;){let d=a%1e3;if(d>0){let a=k(d);1===c&&"BİR"===a&&(a=""),b=a+g[c]+b}a=Math.floor(a/1e3),c++}return b},m=l(i),n=j>0?l(j):"";return n?`${m} ${c} ${n} ${d}`:`${m} ${c}`}(i,ae)} #
          </div>
          <div style="margin-top: 10px; display: flex; align-items: center; gap: 18px;">
            ${"EARSIV"===F&&m?.companyStampUrl?`<div><img src="${m.companyStampUrl}" alt="Firma Kaşesi" style="max-width:130px; max-height:85px; opacity:0.88; transform:rotate(-4deg);" /></div>`:'<div class="stamp-container">GİB ONAYLI<br>E-FATURA SİSTEMİ</div>'}
            <div style="font-size: 8px; color: #555; font-family: monospace;">
              ETTN: ${af.substring(0,18).toUpperCase()}
            </div>
          </div>
        </td>
        <td style="vertical-align: top; width: 42%;">
          <table class="totals-table">
            <tr>
              <td class="lbl">Mal Hizmet Toplamı:</td>
              <td class="val">${z(ai,ae)}</td>
            </tr>
            ${aj>0?`
            <tr>
              <td class="lbl">Toplam İskonto:</td>
              <td class="val" style="color: #e74c3c;">-${z(aj,ae)}</td>
            </tr>
            <tr>
              <td class="lbl">KDV Matrahı:</td>
              <td class="val">${z(b,ae)}</td>
            </tr>
            `:""}
            ${l}
            <tr class="grand-total">
              <td class="lbl" style="font-size: 11px;">\xd6denecek Toplam Tutar:</td>
              <td class="val" style="font-size: 12px;">${z(i,ae)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
      `})()}

    <!-- Bank Account Details (IBAN) & Custom Invoice Footer HTML -->
    ${m?.companyInvoiceFooter?`
    <div style="margin-top: 15px; font-family: Arial, sans-serif;">
      ${m.companyInvoiceFooter}
    </div>
    `:m?.bankName&&m?.bankIban||n&&n.length>0?`
    <div style="margin-top: 20px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc; font-family: Arial, sans-serif; text-align: left;">
      <div style="font-size: 10px; font-weight: 800; color: #1e293b; text-transform: uppercase; tracking-wider; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        BANKA HESAP BİLGİLERİ (\xd6DEME İ\xc7İN)
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        ${m?.bankName&&m?.bankIban?`
        <tr style="border-bottom: 1px dashed #e2e8f0;">
          <td style="padding: 4px 0; font-weight: bold; color: #475569; width: 120px;">${m.bankName}</td>
          <td style="padding: 4px 0; font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a;">${m.bankIban}</td>
          <td style="padding: 4px 0; text-align: right; color: #64748b;">(Ana Hesap)</td>
        </tr>
        `:""}
        ${n.map(a=>`
        <tr style="border-bottom: 1px dashed #e2e8f0;">
          <td style="padding: 4px 0; font-weight: bold; color: #475569; width: 120px;">${a.name}</td>
          <td style="padding: 4px 0; font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a;">${a.iban}</td>
          <td style="padding: 4px 0; text-align: right; color: #64748b;">(${a.type} - ${a.currency})</td>
        </tr>
        `).join("")}
      </table>
    </div>
    `:""}

    <!-- Footer Disclaimer -->
    <div class="footer-section">
      ${"EARSIV"===F&&m?.companyStampUrl?"":`<span style="font-size:9px;color:#aaa;">Bu belge ${m?.companyName||"PEKEFE B2B"} tarafından elektronik ortamda d\xfczenlenmiştir.</span>`}
      <br>e-Fatura Entegrasyon Altyapısı PEKEFE B2B Bulut \xc7\xf6z\xfcmleri tarafından sağlanmaktadır.<br>
      Raporlama Kodu: ISO-9001:2015 | Yazılım Versiyonu: v4.2.1-prod
    </div>
  </div>

  <!-- Print Toolbar (hidden on print) -->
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
  <!-- Spacer for toolbar -->
  <div id="print-spacer" style="height:52px;"></div>

  <script>
    window.onload = function() {
      // Auto-trigger print dialog after short delay so page renders fully
      setTimeout(() => { window.print(); }, 400);
    };
  </script>
</body>
</html>
    `;return new v.NextResponse(an,{headers:{"Content-Type":"text/html; charset=utf-8"}})}catch(a){return new v.NextResponse(`Fatura y\xfcklenemedi: ${a.message}`,{status:500})}}let M=new e.AppRouteRouteModule({definition:{kind:f.RouteKind.APP_ROUTE,page:"/api/integrations/efatura/pdf/route",pathname:"/api/integrations/efatura/pdf",filename:"route",bundlePath:"app/api/integrations/efatura/pdf/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\integrations\\efatura\\pdf\\route.ts",nextConfigOutput:"",userland:d,...{}}),{workAsyncStorage:N,workUnitAsyncStorage:O,serverHooks:P}=M;function Q(){return(0,g.patchFetch)({workAsyncStorage:N,workUnitAsyncStorage:O})}async function R(a,b,c){c.requestMeta&&(0,h.setRequestMeta)(a,c.requestMeta),M.isDev&&(0,h.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/integrations/efatura/pdf/route";"/index"===d&&(d="/");let e=await M.prepare(a,b,{srcPage:d,multiZoneDraftMode:!1});if(!e)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:g,deploymentId:v,params:w,nextConfig:x,parsedUrl:y,isDraftMode:z,prerenderManifest:A,routerServerContext:B,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,resolvedPathname:E,clientReferenceManifest:F,serverActionsManifest:G}=e,H=(0,k.normalizeAppPath)(d),I=!!(A.dynamicRoutes[H]||A.routes[E]),J=async()=>((null==B?void 0:B.render404)?await B.render404(a,b,y,!1):b.end("This page could not be found"),null);if(I&&!z){let a=!!A.routes[E],b=A.dynamicRoutes[H];if(b&&!1===b.fallback&&!a){if(x.adapterPath)return await J();throw new t.NoFallbackError}}let K=null;!I||M.isDev||z||(K="/index"===(K=E)?"/":K);let L=!0===M.isDev||!I,N=I&&!L;G&&F&&(0,j.setManifestsSingleton)({page:d,clientReferenceManifest:F,serverActionsManifest:G});let O=a.method||"GET",P=(0,i.getTracer)(),Q=P.getActiveScopeSpan(),R=!!(null==B?void 0:B.isWrappedByNextServer),S=!!(0,h.getRequestMeta)(a,"minimalMode"),T=(0,h.getRequestMeta)(a,"incrementalCache")||await M.getIncrementalCache(a,x,A,S);null==T||T.resetRequestCache(),globalThis.__incrementalCache=T;let U={params:w,previewProps:A.preview,renderOpts:{experimental:{authInterrupts:!!x.experimental.authInterrupts},cacheComponents:!!x.cacheComponents,supportsDynamicResponse:L,incrementalCache:T,cacheLifeProfiles:x.cacheLife,waitUntil:c.waitUntil,onClose:a=>{b.on("close",a)},onAfterTaskError:void 0,onInstrumentationRequestError:(b,c,d,e)=>M.onRequestError(a,b,d,e,B)},sharedContext:{buildId:g,deploymentId:v}},V=new l.NodeNextRequest(a),W=new l.NodeNextResponse(b),X=m.NextRequestAdapter.fromNodeNextRequest(V,(0,m.signalFromNodeResponse)(b));try{let e,g=async a=>M.handle(X,U).finally(()=>{if(!a)return;a.setAttributes({"http.status_code":b.statusCode,"next.rsc":!1});let c=P.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==n.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let f=c.get("next.route");if(f){let b=`${O} ${f}`;a.setAttributes({"next.route":f,"http.route":f,"next.span_name":b}),a.updateName(b),e&&e!==a&&(e.setAttribute("http.route",f),e.updateName(b))}else a.updateName(`${O} ${d}`)}),h=async e=>{var h,i;let j=async({previousCacheEntry:f})=>{try{if(!S&&C&&D&&!f)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=await g(e);a.fetchMetrics=U.renderOpts.fetchMetrics;let h=U.renderOpts.pendingWaitUntil;h&&c.waitUntil&&(c.waitUntil(h),h=void 0);let i=U.renderOpts.collectedTags;if(!I)return await (0,p.I)(V,W,d,U.renderOpts.pendingWaitUntil),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);i&&(b[s.NEXT_CACHE_TAGS_HEADER]=i),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==U.renderOpts.collectedRevalidate&&!(U.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&U.renderOpts.collectedRevalidate,e=void 0===U.renderOpts.collectedExpire||U.renderOpts.collectedExpire>=s.INFINITE_CACHE?void 0:U.renderOpts.collectedExpire;return{value:{kind:u.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==f?void 0:f.isStale)&&await M.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),b}},k=await M.handleResponse({req:a,nextConfig:x,cacheKey:K,routeKind:f.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:A,isRoutePPREnabled:!1,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,responseGenerator:j,waitUntil:c.waitUntil,isMinimalMode:S});if(!I)return null;if((null==k||null==(h=k.value)?void 0:h.kind)!==u.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==k||null==(i=k.value)?void 0:i.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});S||b.setHeader("x-nextjs-cache",C?"REVALIDATED":k.isMiss?"MISS":k.isStale?"STALE":"HIT"),z&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let l=(0,q.fromNodeOutgoingHttpHeaders)(k.value.headers);return S&&I||l.delete(s.NEXT_CACHE_TAGS_HEADER),!k.cacheControl||b.getHeader("Cache-Control")||l.get("Cache-Control")||l.set("Cache-Control",(0,r.getCacheControlHeader)(k.cacheControl)),await (0,p.I)(V,W,new Response(k.value.body,{headers:l,status:k.value.status||200})),null};R&&Q?await h(Q):(e=P.getActiveScopeSpan(),await P.withPropagatedContext(a.headers,()=>P.trace(n.BaseServerSpan.handleRequest,{spanName:`${O} ${d}`,kind:i.SpanKind.SERVER,attributes:{"http.method":O,"http.target":a.url}},h),void 0,!R))}catch(b){if(b instanceof t.NoFallbackError||await M.onRequestError(a,b,{routerKind:"App Router",routePath:H,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),I)throw b;return await (0,p.I)(V,W,new Response(null,{status:500})),null}}},21820:a=>{a.exports=require("os")},27910:a=>{a.exports=require("stream")},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},34631:a=>{a.exports=require("tls")},40610:a=>{a.exports=require("node:dns")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},79646:a=>{a.exports=require("child_process")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},91645:a=>{a.exports=require("net")},94735:a=>{a.exports=require("events")}};var b=require("../../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[3445,5592,4013,5573,8914,9663,3061,3365,4135,8561,7206],()=>b(b.s=18798));module.exports=c})();