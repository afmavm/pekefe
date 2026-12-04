"use strict";(()=>{var a={};a.id=1397,a.ids=[1397,5218],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},14985:a=>{a.exports=require("dns")},16698:a=>{a.exports=require("node:async_hooks")},21820:a=>{a.exports=require("os")},27910:a=>{a.exports=require("stream")},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},34631:a=>{a.exports=require("tls")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},71567:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>P,patchFetch:()=>O,routeModule:()=>K,serverHooks:()=>N,workAsyncStorage:()=>L,workUnitAsyncStorage:()=>M});var d={};c.r(d),c.d(d,{GET:()=>J});var e=c(19225),f=c(84006),g=c(8317),h=c(99373),i=c(34775),j=c(24235),k=c(261),l=c(54365),m=c(90771),n=c(73461),o=c(67798),p=c(92280),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(37527),v=c(23211),w=c(93061);function x(a,b="TRY"){return new Intl.NumberFormat("tr-TR",{style:"currency",currency:b,minimumFractionDigits:2}).format(a)}var y=c(66814),z=c(28329),A=c(95218),B=c(29021),C=c.n(B),D=c(33873),E=c.n(D),F=c(55511),G=c.n(F);function H(a,b,c){if(c||/kargo|sevkiyat|teslimat/i.test(a))return"Hizmet";let d=String(b||"").trim();if(d&&!/^standart paket$/i.test(d))return d;let e=String(a||"").match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|litre|gram|adet|paket))\b/i);return e?e[1]:"Adet"}function I(a,b){let c=String(a?.variantLabel||a?.measure||a?.weight||"").trim();if(c&&!/^standart paket$/i.test(c)&&!/^adet$/i.test(c))return c;let d=a=>String(a||"").toLocaleLowerCase("tr-TR").replace(/[^\p{L}\p{N}]+/gu," ").trim(),e=d(a?.name||""),f=Number(a?.price??a?.unitPrice??0),g=b.find(b=>{if(a?.productId&&String(b.id)===String(a.productId))return!0;let c=d(b.name||"");return e&&c&&(c===e||c.includes(e)||e.includes(c))});if(!g)return"";let h=Array.isArray(g.variants)?g.variants:Array.isArray(g.attributes?.variants)?g.attributes.variants:[];if(h.length>0){let a=h.find(a=>{let b=Number(a?.salePrice??a?.price??0);return b>0&&f>0&&1.5>=Math.abs(b-f)})||(1===h.length?h[0]:null);if(a){let b=a.label||a.variantLabel||a.name||[a.weight||a.gramaj,a.option1||a.value,a.option2].filter(Boolean).join(" \xb7 ");if(b)return String(b).trim()}}return String(g.attributes?.weight||g.attributes?.gramaj||"").trim()}async function J(a){try{var b;let c,{searchParams:d}=new URL(a.url),e=d.get("id");if(d.get("no"),d.get("type"),!e)return new v.NextResponse("Fatura ID bulunamadı.",{status:400});let f=await w.prisma.invoice.findUnique({where:{id:e},include:{currentAccount:!0,invoiceItems:!0}});if(!f)return new v.NextResponse("Fatura bulunamadı.",{status:404});let g=await w.prisma.cMSData.findUnique({where:{id:"singleton"}}).catch(()=>null),h={...function(){try{let a=E().join(process.cwd(),"public","data","cms_settings_fallback.json");if(C().existsSync(a))return JSON.parse(C().readFileSync(a,"utf-8"))}catch{}return{}}(),...g||{}},i=await w.prisma.bank.findMany().catch(()=>[]),j=f.notes?.match(/\[Sipariş:\s*([^\]]+)\]/)?.[1]||f.notes?.match(/#?([A-Z]{2,4}-\d{4}-\d+)/i)?.[1]||null,k=(0,z.readLocalOrders)(),l=(0,A.readLocalProducts)(),m=null;if(j){m=await w.prisma.order.findFirst({where:{id:j}}).catch(()=>null);let a=k.find(a=>String(a.id).toUpperCase()===j.toUpperCase()||String(a.orderNumber||"").toUpperCase()===j.toUpperCase())||null;a&&(m={...m||{},...a})}if(!m){let a=Math.round(100*f.totalAmount.toNumber())/100,b=(f.currentAccount?.email||"").toLowerCase().trim(),c=(f.currentAccount?.name||"").toLowerCase().trim(),d=k.find(d=>{let e=Math.round(100*Number(d.amount??d.total??0))/100;if(Math.abs(e-a)>1)return!1;let f=(d.email||"").toLowerCase().trim(),g=(d.client||d.customerName||"").toLowerCase().trim();return b&&f===b||c&&g===c});d?m=d:f.currentAccountId&&(m=(await w.prisma.order.findMany({where:{currentAccountId:f.currentAccountId},orderBy:{date:"desc"},take:5}).catch(()=>[])).find(b=>1>=Math.abs(Number(b.total)-a))||null)}let n=f.currentAccount,o="KURUMSAL"===n.cariTipi,p=f.notes?.match(/\[Fatura Tipi:\s*([A-Z]+)\]/)?.[1]||(n.taxNo&&10===n.taxNo.trim().replace(/\s/g,"").length?"EFATURA":"EARSIV"),q="EFATURA"===p?"e-FATURA":"e-ARŞİV FATURA",r=f.notes?.match(/\[eF-Senaryo:\s*([A-Z]+)\]/)?.[1]||"TEMELFATURA",s=f.notes?.match(/\[eF-Tip:\s*([A-Z]+)\]/)?.[1]||"SATIS",t=f.notes?.match(/\[eF-OdemeSekli:\s*([A-Z\/]+)\]/)?.[1]||"",u=f.notes?.match(/\[eF-OdemeArac:\s*([^\]]+)\]/)?.[1]||"",B=f.notes?.match(/\[eF-Tasiyici:\s*([^\]]+)\]/)?.[1]||"",D=f.notes?.match(/\[eF-TasiyiciVKN:\s*([^\]]+)\]/)?.[1]||"",F=f.notes?.match(/\[eF-Gonderim:\s*([^\]]+)\]/)?.[1]||"",J=f.notes?.match(/\[eF-WebSite:\s*([^\]]+)\]/)?.[1]||"";f.notes?.includes("[eF-Gonder: EVET]");let K=f.notes?.match(/\[Ödeme:\s*([^\]]+)\]/)?.[1],L=(K&&"CARI_HESAP"!==K?K:null)||m?.method||K||"CARI_HESAP",M=m?.summary?.match(/^\[([^\]|]+)/)?.[1]?.trim()||"",N=(B?({ARAS:"Aras Kargo",MNG:"MNG Kargo",YURTICI:"Yurt İ\xe7i Kargo",PTT:"PTT Kargo",UPS:"UPS Kargo",DHL:"DHL Express",FEDEX:"FedEx",TRENDYOL:"Trendyol Express",DIGER:"Diğer"})[B]||B:"")||m?.cargoCompany||M||"",O=m?.orderNumber||m?.id||j||"",P=m?.date?new Date(m.date).toLocaleDateString("tr-TR"):"",Q=f.notes?.match(/\[e-Fatura No:\s*([A-Za-z0-9]+)\]/)?.[1]||f.notes?.match(/e-Fatura No:\s*([A-Za-z0-9]+)/)?.[1],R=f.notes?.match(/\[Seri No:\s*([A-Za-z0-9]+)\]/)?.[1],S=h?.efaturaPrefix||"GIB",T=h?.earsivPrefix||"EAR",U=await w.prisma.invoice.count({where:{type:f.type,date:{lt:f.date}}}),V=String(U+1).padStart(9,"0"),W=Q||R||`${"EFATURA"===p?S:T}${new Date(f.date).getFullYear()}${V}`,X=f.notes?.match(/\[Para:\s*([A-Z]+)/)?.[1]||n.currency||"TRY",Y=f.notes?.match(/UUID: ([a-z0-9-]+)/)?.[1]||(b=f.id,c=G().createHash("sha256").update(b).digest("hex"),`${c.slice(0,8)}-${c.slice(8,12)}-4${c.slice(13,16)}-a${c.slice(17,20)}-${c.slice(20,32)}`),Z=new Date(f.date).toLocaleDateString("tr-TR"),$=new Date(f.date).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),_=0,aa=0,ab=f.invoiceItems||[],ac=m&&Array.isArray(m.items)&&m.items.length>0&&ab.length>0&&ab.every(a=>20===Number(a.vatRate)&&!/kargo|sevkiyat/i.test(String(a.name||"")));if(0===ab.length||ac)if(m&&Array.isArray(m.items)&&m.items.length>0){let a=[],b=0;for(let c=0;c<m.items.length;c++){let d=m.items[c],e=Math.max(1,Number(d.quantity||1)),g=Number(d.price||0);b+=g*e;let h=Math.round(g/1.01*100)/100,i=I(d,l);a.push({id:`linked-${c}`,invoiceId:f.id,name:d.name||"\xdcr\xfcn",measure:H(d.name||"",i,!1),quantity:e,unitPrice:{toNumber:()=>h},vatRate:1,isShipping:!1,totalAmount:{toNumber:()=>Math.round(h*e*100)/100}})}let c=Math.round(100*f.totalAmount.toNumber())/100,d=Number(m.shippingFee||0),e=d>0?d:c-b>1?Math.round((c-b)*100)/100:0;if(e>0){let b=Math.round(e/1.2*100)/100;a.push({id:"linked-shipping",invoiceId:f.id,name:N?`Kargo / Sevkiyat Bedeli (${N})`:"Kargo / Sevkiyat Bedeli",measure:"Hizmet",quantity:1,unitPrice:{toNumber:()=>b},vatRate:20,isShipping:!0,totalAmount:{toNumber:()=>b}})}ab=a}else{let a="string"==typeof f.items?f.items:f.items?JSON.stringify(f.items):"";ab=(await (0,y.sh)(a,f.totalAmount.toNumber())).map((a,b)=>({id:`fallback-${b}`,invoiceId:f.id,name:a.name,measure:H(a.name,a.measure,/kargo|sevkiyat/i.test(a.name)),quantity:a.quantity,unitPrice:{toNumber:()=>a.price},vatRate:a.taxRate??1,isShipping:/kargo|sevkiyat/i.test(a.name),totalAmount:{toNumber:()=>a.price*a.quantity}}))}let ad=ab.map(a=>{let b=a.quantity,c=a.unitPrice.toNumber(),d=b*c,e=a.name,f=0,g="PERCENT",h=a.name.match(/\s*\[İskonto:\s*([%₺$€])?([0-9.]+)([%₺$€])?\]/);if(h){e=a.name.replace(/\s*\[İskonto:\s*[^\]]+\]/,"").trim();let b=h[1],c=h[2],d=h[3];f=parseFloat(c)||0,g="%"===b||"%"===d?"PERCENT":"AMOUNT"}let i=c,j=d,k=0;if(f>0)if("PERCENT"===g){let a=1-f/100;i=a>0?c/a:0,k=(j=b*i)-d}else j=d+f,i=b>0?j/b:0,k=f;return _+=j,aa+=k,{...a,cleanName:e,discountValue:f,discountType:g,grossUnitPrice:i,grossRowTotal:j,rowDiscountAmount:k,netUnitPrice:c,netRowTotal:d}}),ae=`
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>${q} - ${W}</title>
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
          ${h?.logoUrl?`<img src="${h.logoUrl}" alt="${h.siteName||"Logo"}" style="max-height:60px; max-width:200px; object-fit:contain; margin-bottom:8px; display:block;" />`:""}
          <div class="company-title">${h?.companyName||h?.siteName||"PEKEFE Geleneksel & Doğal Lezzetler"}</div>
          <div class="company-details">
            ${h?.contactAddress?h.contactAddress.replace(/\n/g,"<br>"):"İspir / ERZURUM"}<br>
            Tel: ${h?.contactPhone||"+90 534 270 91 40"}<br>
            E-Posta: ${h?.contactEmail||"info@pekefe.com"} | Web: www.pekefe.com<br>
            ${h?.companyMersis?`Mersis No: ${h.companyMersis} | `:""}${h?.companyTaxOffice?`${h.companyTaxOffice} - `:""}${h?.companyTaxNo?`VKN: ${h.companyTaxNo}`:""}
          </div>
        </td>
        <td class="info-section">
          <div class="invoice-title">${q}</div>
          <table class="info-table" style="float: right; width: auto;">
            <tr>
              <td class="lbl">\xd6zelleştirme No:</td>
              <td class="val">TR1.2</td>
            </tr>
            <tr>
              <td class="lbl">Senaryo:</td>
              <td class="val">${{TEMELFATURA:"TEMEL FATURA",TICARIFATURA:"TİCARİ FATURA"}[r]||r}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tipi:</td>
              <td class="val">${{SATIS:"SATIŞ",IADE:"İADE",TEVKIFAT:"TEVKİFAT",ISTISNA:"İSTİSNA",OZELMATRAH:"\xd6ZEL MATRAH"}[s]||s}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura No:</td>
              <td class="val" style="color: #c0392b; font-size: 12px;">${W}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Tarihi:</td>
              <td class="val">${Z}</td>
            </tr>
            <tr>
              <td class="lbl">Fatura Zamanı:</td>
              <td class="val">${$}</td>
            </tr>
            <tr>
              <td class="lbl">ETTN (UUID):</td>
              <td class="val" style="font-size: 8px; word-break: break-all; width: 140px;">${Y}</td>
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
          <div class="company-title">${n.name}</div>
          <div class="company-details">
            ${n.address||"Adres bilgisi girilmemiştir."}<br>
            E-Posta: ${n.email||"-"}<br>
            Telefon: ${n.phone||"-"}<br>
            ${n.taxOffice?`Vergi Dairesi: ${n.taxOffice}`:""}<br>
            <strong>${o?"VKN":"TCKN"}:</strong> ${n.taxNo||n.tckn||"-"}
          </div>
        </td>
        <td>
          <div class="details-title">G\xd6NDERİM VE \xd6DEME BİLGİLERİ</div>
          <div class="company-details">
            <strong>\xd6deme Y\xf6ntemi:</strong> ${{CARI_HESAP:"Cari Hesap (Vadeli)",HAVALE_EFT:"Banka Havalesi/EFT",KREDI_KARTI:"Kredi Kartı",NAKIT:"Nakit"}[L]||L}<br>
            ${t?`<strong>\xd6deme Şekli:</strong> ${({NAKIT:"Nakit",KREDIKARTI:"Kredi Kartı",EFT:"EFT/Havale",CEK:"\xc7ek",SENET:"Senet",KAPIDAODEME:"Kapıda \xd6deme",DIGER:"Diğer"})[t]||t}<br>`:""}
            ${u?`<strong>\xd6deme Aracı Kurum:</strong> ${u}<br>`:""}
            ${O?`<strong>Sipariş No:</strong> #${O}<br>`:""}
            ${P?`<strong>Sipariş Tarihi:</strong> ${P}<br>`:""}
            <strong>Vade Tarihi:</strong> ${new Date(f.dueDate).toLocaleDateString("tr-TR")}<br>
            ${N?`<strong>Taşıyıcı / Kargo Firması:</strong> ${N}<br>`:""}
            ${D?`<strong>Taşıyıcı VKN/TCKN:</strong> ${D}<br>`:""}
            ${F?`<strong>G\xf6nderim Tarihi:</strong> ${new Date(F).toLocaleDateString("tr-TR")}<br>`:""}
            <strong>Satış Web Sitesi:</strong> ${J||"https://www.pekefe.com"}<br>
            <strong>Para Birimi:</strong> ${X}<br>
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
        ${ad.map((a,b)=>{let c=a.measure||H(a.cleanName,I({name:a.cleanName,price:Math.round(a.netUnitPrice*(1+a.vatRate/100)*100)/100},l),a.isShipping);return`
            <tr>
              <td style="text-align: center;">${b+1}</td>
              <td>
                <div style="font-weight: bold;">${a.cleanName}</div>
                ${a.rowDiscountAmount>0?`<div style="font-size: 9px; color: #777; margin-top: 2px;">Br\xfct Birim Fiyat: ${x(a.grossUnitPrice,X)} | İskonto: ${"PERCENT"===a.discountType?`%${a.discountValue}`:x(a.rowDiscountAmount,X)}</div>`:""}
              </td>
              <td>${c}</td>
              <td style="text-align: right;">${a.quantity} Adet</td>
              <td style="text-align: right;">${x(a.netUnitPrice,X)}</td>
              <td style="text-align: center;">%${a.vatRate}</td>
              <td style="text-align: right; font-weight: bold;">${x(a.netRowTotal+a.netRowTotal*a.vatRate/100,X)}</td>
            </tr>
          `}).join("")}
      </tbody>
    </table>

    <!-- Totals Area (Matematiksel olarak %100 tutarlı Matrah + KDV = \xd6denecek Toplam) -->
    ${(()=>{let a=Math.round((_-aa)*100)/100,b=new Map;for(let a of ad){let c=Number(a.vatRate??1),d=Math.round(a.netRowTotal*c/100*100)/100;b.set(c,Math.round(((b.get(c)||0)+d)*100)/100)}let c=Math.round(100*Array.from(b.values()).reduce((a,b)=>a+b,0))/100,d=Math.round(100*f.taxAmount.toNumber())/100,e=Math.round(100*f.totalAmount.toNumber())/100,g=ac||c>0?c:d,i=Math.round((a+g)*100)/100,j=e>a&&1>=Math.abs(e-i)?e:i,k=b.size>1?Array.from(b.entries()).sort((a,b)=>a[0]-b[0]).map(([a,b])=>`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${a}${1===a?" — Gıda":20===a?" — Kargo/Hizmet":""}):</td>
              <td class="val">${x(b,X)}</td>
            </tr>`).join(""):`
            <tr>
              <td class="lbl">Hesaplanan KDV (%${ad[0]?.vatRate??1}):</td>
              <td class="val">${x(g,X)}</td>
            </tr>`;return`
    <table style="width: 100%;">
      <tr>
        <td style="vertical-align: top; width: 58%;">
          <div class="company-details" style="font-style: italic;">
            <strong>Yazıyla:</strong> # ${function(a,b="TRY"){let c="T\xdcRK LİRASI",d="KURUŞ";"USD"===b?(c="ABD DOLARI",d="SENT"):"EUR"===b&&(c="AVRO",d="SENT");let e=["","BİR","İKİ","\xdc\xc7","D\xd6RT","BEŞ","ALTI","YEDİ","SEKİZ","DOKUZ"],f=["","ON","YİRMİ","OTUZ","KIRK","ELLİ","ALTMIŞ","YETMİŞ","SEKSEN","DOKSAN"],g=["","BİN","MİLYON","MİLYAR","TRİLYON"],h=a.toFixed(2).split("."),i=parseInt(h[0]),j=parseInt(h[1]),k=a=>{let b="",c=Math.floor(a%100/10),d=Math.floor(a/100);return d>0&&(1===d?b+="Y\xdcZ":b+=e[d]+"Y\xdcZ"),b+=f[c]+e[a%10]},l=a=>{if(0===a)return"SIFIR";let b="",c=0;for(;a>0;){let d=a%1e3;if(d>0){let a=k(d);1===c&&"BİR"===a&&(a=""),b=a+g[c]+b}a=Math.floor(a/1e3),c++}return b},m=l(i),n=j>0?l(j):"";return n?`${m} ${c} ${n} ${d}`:`${m} ${c}`}(j,X)} #
          </div>
          <div style="margin-top: 10px; display: flex; align-items: center; gap: 18px;">
            ${"EARSIV"===p&&h?.companyStampUrl?`<div><img src="${h.companyStampUrl}" alt="Firma Kaşesi" style="max-width:130px; max-height:85px; opacity:0.88; transform:rotate(-4deg);" /></div>`:'<div class="stamp-container">GİB ONAYLI<br>E-FATURA SİSTEMİ</div>'}
            <div style="font-size: 8px; color: #555; font-family: monospace;">
              ETTN: ${Y.substring(0,18).toUpperCase()}
            </div>
          </div>
        </td>
        <td style="vertical-align: top; width: 42%;">
          <table class="totals-table">
            <tr>
              <td class="lbl">Mal Hizmet Toplamı:</td>
              <td class="val">${x(_,X)}</td>
            </tr>
            ${aa>0?`
            <tr>
              <td class="lbl">Toplam İskonto:</td>
              <td class="val" style="color: #e74c3c;">-${x(aa,X)}</td>
            </tr>
            <tr>
              <td class="lbl">KDV Matrahı:</td>
              <td class="val">${x(a,X)}</td>
            </tr>
            `:""}
            ${k}
            <tr class="grand-total">
              <td class="lbl" style="font-size: 11px;">\xd6denecek Toplam Tutar:</td>
              <td class="val" style="font-size: 12px;">${x(j,X)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
      `})()}

    <!-- Bank Account Details (IBAN) & Custom Invoice Footer HTML -->
    ${h?.companyInvoiceFooter?`
    <div style="margin-top: 15px; font-family: Arial, sans-serif;">
      ${h.companyInvoiceFooter}
    </div>
    `:h?.bankName&&h?.bankIban||i&&i.length>0?`
    <div style="margin-top: 20px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc; font-family: Arial, sans-serif; text-align: left;">
      <div style="font-size: 10px; font-weight: 800; color: #1e293b; text-transform: uppercase; tracking-wider; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        BANKA HESAP BİLGİLERİ (\xd6DEME İ\xc7İN)
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        ${h?.bankName&&h?.bankIban?`
        <tr style="border-bottom: 1px dashed #e2e8f0;">
          <td style="padding: 4px 0; font-weight: bold; color: #475569; width: 120px;">${h.bankName}</td>
          <td style="padding: 4px 0; font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a;">${h.bankIban}</td>
          <td style="padding: 4px 0; text-align: right; color: #64748b;">(Ana Hesap)</td>
        </tr>
        `:""}
        ${i.map(a=>`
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
      ${"EARSIV"===p&&h?.companyStampUrl?"":`<span style="font-size:9px;color:#aaa;">Bu belge ${h?.companyName||"PEKEFE B2B"} tarafından elektronik ortamda d\xfczenlenmiştir.</span>`}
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
    `;return new v.NextResponse(ae,{headers:{"Content-Type":"text/html; charset=utf-8"}})}catch(a){return new v.NextResponse(`Fatura y\xfcklenemedi: ${a.message}`,{status:500})}}let K=new e.AppRouteRouteModule({definition:{kind:f.RouteKind.APP_ROUTE,page:"/api/integrations/efatura/pdf/route",pathname:"/api/integrations/efatura/pdf",filename:"route",bundlePath:"app/api/integrations/efatura/pdf/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\integrations\\efatura\\pdf\\route.ts",nextConfigOutput:"",userland:d,...{}}),{workAsyncStorage:L,workUnitAsyncStorage:M,serverHooks:N}=K;function O(){return(0,g.patchFetch)({workAsyncStorage:L,workUnitAsyncStorage:M})}async function P(a,b,c){c.requestMeta&&(0,h.setRequestMeta)(a,c.requestMeta),K.isDev&&(0,h.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/integrations/efatura/pdf/route";"/index"===d&&(d="/");let e=await K.prepare(a,b,{srcPage:d,multiZoneDraftMode:!1});if(!e)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:g,deploymentId:v,params:w,nextConfig:x,parsedUrl:y,isDraftMode:z,prerenderManifest:A,routerServerContext:B,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,resolvedPathname:E,clientReferenceManifest:F,serverActionsManifest:G}=e,H=(0,k.normalizeAppPath)(d),I=!!(A.dynamicRoutes[H]||A.routes[E]),J=async()=>((null==B?void 0:B.render404)?await B.render404(a,b,y,!1):b.end("This page could not be found"),null);if(I&&!z){let a=!!A.routes[E],b=A.dynamicRoutes[H];if(b&&!1===b.fallback&&!a){if(x.adapterPath)return await J();throw new t.NoFallbackError}}let L=null;!I||K.isDev||z||(L="/index"===(L=E)?"/":L);let M=!0===K.isDev||!I,N=I&&!M;G&&F&&(0,j.setManifestsSingleton)({page:d,clientReferenceManifest:F,serverActionsManifest:G});let O=a.method||"GET",P=(0,i.getTracer)(),Q=P.getActiveScopeSpan(),R=!!(null==B?void 0:B.isWrappedByNextServer),S=!!(0,h.getRequestMeta)(a,"minimalMode"),T=(0,h.getRequestMeta)(a,"incrementalCache")||await K.getIncrementalCache(a,x,A,S);null==T||T.resetRequestCache(),globalThis.__incrementalCache=T;let U={params:w,previewProps:A.preview,renderOpts:{experimental:{authInterrupts:!!x.experimental.authInterrupts},cacheComponents:!!x.cacheComponents,supportsDynamicResponse:M,incrementalCache:T,cacheLifeProfiles:x.cacheLife,waitUntil:c.waitUntil,onClose:a=>{b.on("close",a)},onAfterTaskError:void 0,onInstrumentationRequestError:(b,c,d,e)=>K.onRequestError(a,b,d,e,B)},sharedContext:{buildId:g,deploymentId:v}},V=new l.NodeNextRequest(a),W=new l.NodeNextResponse(b),X=m.NextRequestAdapter.fromNodeNextRequest(V,(0,m.signalFromNodeResponse)(b));try{let e,g=async a=>K.handle(X,U).finally(()=>{if(!a)return;a.setAttributes({"http.status_code":b.statusCode,"next.rsc":!1});let c=P.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==n.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let f=c.get("next.route");if(f){let b=`${O} ${f}`;a.setAttributes({"next.route":f,"http.route":f,"next.span_name":b}),a.updateName(b),e&&e!==a&&(e.setAttribute("http.route",f),e.updateName(b))}else a.updateName(`${O} ${d}`)}),h=async e=>{var h,i;let j=async({previousCacheEntry:f})=>{try{if(!S&&C&&D&&!f)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=await g(e);a.fetchMetrics=U.renderOpts.fetchMetrics;let h=U.renderOpts.pendingWaitUntil;h&&c.waitUntil&&(c.waitUntil(h),h=void 0);let i=U.renderOpts.collectedTags;if(!I)return await (0,p.I)(V,W,d,U.renderOpts.pendingWaitUntil),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);i&&(b[s.NEXT_CACHE_TAGS_HEADER]=i),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==U.renderOpts.collectedRevalidate&&!(U.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&U.renderOpts.collectedRevalidate,e=void 0===U.renderOpts.collectedExpire||U.renderOpts.collectedExpire>=s.INFINITE_CACHE?void 0:U.renderOpts.collectedExpire;return{value:{kind:u.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==f?void 0:f.isStale)&&await K.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),b}},k=await K.handleResponse({req:a,nextConfig:x,cacheKey:L,routeKind:f.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:A,isRoutePPREnabled:!1,isOnDemandRevalidate:C,revalidateOnlyGenerated:D,responseGenerator:j,waitUntil:c.waitUntil,isMinimalMode:S});if(!I)return null;if((null==k||null==(h=k.value)?void 0:h.kind)!==u.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==k||null==(i=k.value)?void 0:i.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});S||b.setHeader("x-nextjs-cache",C?"REVALIDATED":k.isMiss?"MISS":k.isStale?"STALE":"HIT"),z&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let l=(0,q.fromNodeOutgoingHttpHeaders)(k.value.headers);return S&&I||l.delete(s.NEXT_CACHE_TAGS_HEADER),!k.cacheControl||b.getHeader("Cache-Control")||l.get("Cache-Control")||l.set("Cache-Control",(0,r.getCacheControlHeader)(k.cacheControl)),await (0,p.I)(V,W,new Response(k.value.body,{headers:l,status:k.value.status||200})),null};R&&Q?await h(Q):(e=P.getActiveScopeSpan(),await P.withPropagatedContext(a.headers,()=>P.trace(n.BaseServerSpan.handleRequest,{spanName:`${O} ${d}`,kind:i.SpanKind.SERVER,attributes:{"http.method":O,"http.target":a.url}},h),void 0,!R))}catch(b){if(b instanceof t.NoFallbackError||await K.onRequestError(a,b,{routerKind:"App Router",routePath:H,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),I)throw b;return await (0,p.I)(V,W,new Response(null,{status:500})),null}}},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},79646:a=>{a.exports=require("child_process")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},91645:a=>{a.exports=require("net")},94735:a=>{a.exports=require("events")},95218:(a,b,c)=>{c.r(b),c.d(b,{deductLocalProductStock:()=>m,deleteLocalProduct:()=>o,readLocalProducts:()=>j,restoreLocalProductStock:()=>n,saveLocalProduct:()=>k,saveLocalProductsBulk:()=>p});var d=c(29021),e=c.n(d),f=c(33873),g=c.n(f);let h=g().join(process.cwd(),"data","products_db.json"),i=Promise.resolve();function j(){try{if(!e().existsSync(h)){let a=g().dirname(h);return e().existsSync(a)||e().mkdirSync(a,{recursive:!0}),e().writeFileSync(h,JSON.stringify([],null,2),"utf8"),[]}let a=e().readFileSync(h,"utf8").replace(/^\uFEFF/,""),b=JSON.parse(a);return Array.isArray(b)?b:[]}catch(a){return console.error("Error reading local JSON products:",a),[]}}function k(a,b=!1){let c=j(),d=Date.now(),f=b&&a.id||`PKF-${d}`,l="object"==typeof a.attributes&&null!==a.attributes?{...a.attributes}:{},m=void 0!==a.active?!!a.active:void 0!==l.isActive?!!l.isActive:void 0===l.active||!!l.active,n=void 0!==a.isPublished?!!a.isPublished:m,o={id:f,name:a.name||"Yeni \xdcr\xfcn",sku:a.sku||`PKF-${Math.floor(1e5+9e5*Math.random())}`,brand:a.brand||"",model:a.model||"",category:a.category||"Pestil - K\xf6me",stock:Number(a.stock??a.stock_quantity??10),stock_quantity:Number(a.stock??a.stock_quantity??10),price:Number(a.price??a.sale_price??100),oldPrice:null!=a.oldPrice?Number(a.oldPrice):Number(a.price??a.sale_price??100),list_price:null!=a.list_price?Number(a.list_price):Number(a.price??a.sale_price??100),sale_price:Number(a.sale_price??a.price??100),cost:Number(a.cost??50),active:m,isPublished:n,image:a.image||"/logo.png",images:a.images||[],desc:a.desc||"",shortDesc:a.shortDesc||"",seoTitle:a.seoTitle||"",seoDesc:a.seoDesc||"",seoKeywords:a.seoKeywords||"",videoUrl:a.videoUrl||"",isCampaignActive:!!a.isCampaignActive,discount_start_date:a.discount_start_date?String(a.discount_start_date):null,discount_end_date:a.discount_end_date?String(a.discount_end_date):null,attributes:{...l,isActive:m,isPublished:n,...a.harvestStory?{harvestStory:a.harvestStory}:{},...a.ingredients?{ingredients:a.ingredients}:{},...a.ritual?{ritual:a.ritual}:{},...a.nutrients?{nutrients:a.nutrients}:{},...a.hmfLevel?{hmfLevel:a.hmfLevel}:{},...a.specsMaterial?{specsMaterial:a.specsMaterial}:{},...a.specsWeight?{specsWeight:a.specsWeight}:{},...a.specsDimensions?{specsDimensions:a.specsDimensions}:{},...a.specsBellows?{specsBellows:a.specsBellows}:{},...a.usageGuide?{usageGuide:a.usageGuide}:{},...a.warrantyInfo?{warrantyInfo:a.warrantyInfo}:{},...a.unitCoefficients?{unitCoefficients:a.unitCoefficients}:{},...a.branchPrices?{branchPrices:a.branchPrices}:{},...a.marketplaces?{marketplaces:a.marketplaces}:{}},variants:a.variants||[],warehouses:a.warehouses||[],locations:a.locations||[],createdAt:new Date().toISOString(),isDeleted:!1},p=String(a.sku||"").trim().toLowerCase(),q=String(a.id||"").trim().toLowerCase(),r=c.findIndex(a=>{let b=String(a.id||"").trim().toLowerCase(),c=String(a.sku||"").trim().toLowerCase();return q&&b===q||p&&c===p});return -1!==r?c[r]={...c[r],...o,active:m,isPublished:n,id:c[r].id||o.id,sku:a.sku||c[r].sku}:c.unshift(o),i=i.then(()=>{try{let a=g().dirname(h);e().existsSync(a)||e().mkdirSync(a,{recursive:!0}),e().writeFileSync(h,JSON.stringify(c,null,2),"utf8")}catch(a){console.error("Error saving local JSON product:",a)}}),o}function l(a,b=1,c){try{let d=j(),e=String("object"==typeof a?a.id||a.productId||a.sku||"":a).trim(),f=e.split("_")[0].trim(),g="object"==typeof a?String(a.sku||"").trim():"",h="object"==typeof a?String(a.name||"").toLowerCase().replace(/\s*\([^)]*\)/g,"").replace(/[^a-z0-9çğıöşü]/gi,"").trim():"",i=d.findIndex(a=>{let b=String(a.id||"").trim(),c=String(a.sku||"").trim();return b===e||c===e||f&&b===f||f&&c===f||g&&(b===g||c===g)});if(-1===i&&h&&(i=d.findIndex(a=>{let b=String(a.name||"").toLowerCase().replace(/[^a-z0-9çğıöşü]/gi,"").trim();return b===h||b.includes(h)||h.includes(b)})),!(i>=0))return console.warn(`[JSON DB STOCK WARNING] Product not resolved for stock ${c}:`,a),!1;{let f=Number(d[i].stock??d[i].stock_quantity??0),g=Math.max(0,Number(b||1)),h="restore"===c?f+g:Math.max(0,f-g);if(d[i].stock=h,d[i].stock_quantity=h,Array.isArray(d[i].variants)&&d[i].variants.length>0){let b="object"==typeof a&&(a.variantSku||a.sku)||"",f="object"==typeof a&&(a.weight||a.gramaj||a.variant)||"";d[i].variants=d[i].variants.map(a=>{let d=String(a.sku||a.variantSku||"").trim(),h=String(a.name||a.gramaj||a.title||"").toLowerCase();if(b&&d===b||f&&h.includes(String(f).toLowerCase())||e.includes(d)){let b=Number(a.stock??a.stock_quantity??1e3),d="restore"===c?b+g:Math.max(0,b-g);return{...a,stock:d,stock_quantity:d}}return a})}return k(d[i],!0),console.log(`[JSON DB STOCK SUCCESS] ${"restore"===c?"Restored":"Deducted"} ${g} for "${d[i].name}". Old Stock: ${f} -> New Stock: ${h}`),!0}}catch(a){return console.error(`Error ${c}ing local product stock:`,a),!1}}function m(a,b=1){return l(a,b,"deduct")}function n(a,b=1){return l(a,b,"restore")}function o(a){try{let b=j(),c=String(a||"").trim().toLowerCase(),d=b.filter(a=>{let b=String(a.id||"").trim().toLowerCase(),d=String(a.sku||"").trim().toLowerCase();return b!==c&&d!==c}),f=g().dirname(h);return e().existsSync(f)||e().mkdirSync(f,{recursive:!0}),e().writeFileSync(h,JSON.stringify(d,null,2),"utf8"),!0}catch(a){return console.error("Error deleting local JSON product:",a),!1}}function p(a,b=!0){let c=j(),d=0,f=0,k=[];for(let e=0;e<a.length;e++){let g=a[e];if(!g||!g.name)continue;let h=Date.now()+e,i=String(g.sku||"").trim(),j=i.toLowerCase(),l=String(g.id||"").trim().toLowerCase(),m=c.findIndex(a=>{let b=String(a.id||"").trim().toLowerCase(),c=String(a.sku||"").trim().toLowerCase();return l&&b===l||j&&c===j}),n="object"==typeof g.attributes&&null!==g.attributes?{...g.attributes}:{},o=void 0!==g.active?!!g.active:void 0!==n.isActive?!!n.isActive:void 0===n.active||!!n.active,p=void 0!==g.isPublished?!!g.isPublished:o,q=Number(g.price??g.sale_price??0),r=Number(g.sale_price??g.price??q),s=Number(g.list_price??g.oldPrice??r),t=Number(g.cost??Math.round(.45*r)),u=Number(g.stock??g.stock_quantity??0),v=Number(g.criticalLimit??5);if(-1!==m){if(b){let a=c[m],b={...a,name:g.name||a.name,sku:i||a.sku,brand:void 0!==g.brand?g.brand:a.brand,model:void 0!==g.model?g.model:a.model,category:g.category||a.category,stock:u,stock_quantity:u,price:r,sale_price:r,oldPrice:s,list_price:s,cost:t,active:o,isPublished:p,image:g.image||a.image||"/logo.png",images:Array.isArray(g.images)&&g.images.length>0?g.images:a.images,desc:g.desc||a.desc||"",shortDesc:g.shortDesc||a.shortDesc||"",attributes:{...a.attributes||{},...n,isActive:o,isPublished:p,unit:g.unit||a.attributes?.unit||"Adet",barcode:g.barcode||a.attributes?.barcode||""}};c[m]=b,f++,k.push(b)}}else{let a=i||`PKF-${Math.floor(1e5+9e5*Math.random())}`,b={id:g.id||`PKF-${h}`,name:String(g.name).trim(),sku:a,brand:g.brand||"",model:g.model||"",category:g.category||"Pestil - K\xf6me",stock:u,stock_quantity:u,price:r,oldPrice:s,list_price:s,sale_price:r,cost:t,active:o,isPublished:p,image:g.image||"/logo.png",images:Array.isArray(g.images)?g.images:g.image?[g.image]:[],desc:g.desc||g.shortDesc||"",shortDesc:g.shortDesc||"",seoTitle:g.seoTitle||g.name,seoDesc:g.seoDesc||g.shortDesc||g.name,seoKeywords:g.seoKeywords||"",videoUrl:g.videoUrl||"",isCampaignActive:!!g.isCampaignActive,discount_start_date:null,discount_end_date:null,attributes:{...n,isActive:o,isPublished:p,unit:g.unit||"Adet",barcode:g.barcode||"",criticalLimit:v},variants:Array.isArray(g.variants)?g.variants:[],warehouses:[],locations:[{warehouseId:"wh-1",stock:u}],createdAt:new Date().toISOString(),isDeleted:!1};c.unshift(b),d++,k.push(b)}}return i=i.then(()=>{try{let a=g().dirname(h);e().existsSync(a)||e().mkdirSync(a,{recursive:!0}),e().writeFileSync(h,JSON.stringify(c,null,2),"utf8")}catch(a){console.error("Error batch saving local JSON products:",a)}}),{added:d,updated:f,total:d+f,products:k}}}};var b=require("../../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[3445,5592,4013,5573,8914,9663,3061,3365,4135,4569],()=>b(b.s=71567));module.exports=c})();