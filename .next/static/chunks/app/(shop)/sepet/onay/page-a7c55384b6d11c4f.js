(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[4712],{39528:(e,t,s)=>{"use strict";s.r(t),s.d(t,{default:()=>$});var a=s(95155),r=s(12115),i=s(73321),l=s(98500),n=s.n(l),d=s(5772),o=s(23352),c=s(38694),m=s(64577),x=s(64962),p=s(50981),f=s(86272),b=s(99314),h=s(3565),g=s(5669),u=s(16720),j=s(13488),y=s(54154),N=s(44539),w=s(6923),v=s(71019),k=s(67033),A=s(86154),z=s(24551),E=s(90467),S=s(45425);function T(){let e=(0,i.useSearchParams)(),t=e.get("orderId"),s=e.get("oid"),[l,T]=(0,r.useState)(null),[$,K]=(0,r.useState)([]),[F,I]=(0,r.useState)(null),[B,C]=(0,r.useState)("");(0,r.useEffect)(()=>{let e=null;try{let s=localStorage.getItem("pekefe_completed_order")||sessionStorage.getItem("pekefe_completed_order");if(!s&&"u">typeof document){let e=document.cookie.match(RegExp("(?:^|; )pekefe_completed_order=([^;]*)"));e&&e[1]&&(s=decodeURIComponent(e[1]))}if(s){let a=JSON.parse(s);e=a,t&&a.orderId!==t||T(a)}}catch(e){console.error("Error reading completed order from storage:",e)}(s||e?.orderId&&(!e?.paymentMethod||e?.paymentMethod==="creditCard"))&&fetch("/api/checkout/confirm-paytr",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({oid:s||"",orderId:t||e?.orderId||"",completedOrder:e})}).catch(()=>{});let a=Date.now();fetch(`/api/settings?t=${a}`,{cache:"no-store"}).then(e=>e.ok?e.json():null).then(e=>{e&&I(e)}).catch(()=>{}),e?.paymentMethod==="bankTransfer"&&fetch(`/api/accounting/banks?t=${a}`,{cache:"no-store"}).then(e=>e.ok?e.json():null).then(e=>{K(Array.isArray(e)?e:e?.data||[])}).catch(()=>{}),t&&fetch("/api/orders?personal=true").then(e=>e.ok?e.json():[]).then(e=>{if(Array.isArray(e)){let s=e.find(e=>e.id===t||e.orderNumber===t);s&&T(e=>({...e,orderId:s.id||t,date:s.date||e?.date,total:Number(s.total??s.amount??0),subtotal:Number(s.total??s.amount??0),shippingCost:Number(s.shippingFee||0),paymentMethod:"Banka Havalesi"===s.method?"bankTransfer":"A\xe7ık Hesap"===s.method?"openAccount":"Kapıda \xd6deme"===s.method?"cashOnDelivery":"creditCard",cargoCompany:s.cargoCompany||e?.cargoCompany||"S\xfcrat Kargo",items:Array.isArray(s.items)&&s.items.length>0?s.items:e?.items||[],shippingAddress:{name:s.client||s.customerName||e?.shippingAddress?.name,email:s.email||e?.shippingAddress?.email||e?.email,address:s.address||e?.shippingAddress?.address,city:s.city||e?.shippingAddress?.city,phone:s.phone||e?.shippingAddress?.phone}}))}}).catch(e=>console.error("Error fetching order by query id:",e)),(0,o.sX)(),(0,o.Xx)()},[t,s]),(0,r.useEffect)(()=>{if(!l?.orderId)return;let e=l?.shippingAddress||{},t=e.email||l?.email||"",s=e.phone||l?.phone||"",a=e.name||[e.firstName,e.lastName].filter(Boolean).join(" ").trim()||l?.customerName||"",r=e.address||e.fullAddress||l?.address||"";if((0,c.Du)({orderId:l.orderId,total:l.total,subtotal:l.subtotal,shippingCost:l.shippingCost,coupon:l.coupon?.code||l.couponCode||null,items:l.items||[],email:t,phone:s,firstName:e.firstName||void 0,lastName:e.lastName||void 0,customerName:a,city:e.city||l?.city||"",district:e.district||"",address:r,fullAddress:r,googleAdsSendTo:F?.googleAdsConversionId||void 0}),t||s){let e=`pekefe_cart_recovered_${l.orderId}`,a=!1;try{(a="1"===sessionStorage.getItem(e))||sessionStorage.setItem(e,"1")}catch{}a||fetch("/api/retention/abandoned-cart",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"recover",email:t,phone:s,orderId:l.orderId})}).catch(()=>{})}if(t&&t.includes("@")&&1){let e=`pekefe_gcr_optin_${l.orderId}`,s=!1;try{s="1"===sessionStorage.getItem(e)}catch{}if(!s){let s=l?.date?new Date(l.date):new Date,a=new Date((isNaN(s.getTime())?Date.now():s.getTime())+3456e5).toISOString().slice(0,10),r=(Array.isArray(l.items)?l.items:[]).map(e=>(e=>{let t=String(e||"").replace(/\D/g,"");if(![8,12,13,14].includes(t.length))return null;let s=t.slice(0,-1),a=Number(t[t.length-1]),r=0;for(let e=0;e<s.length;e++)r+=(s.length-e)%2==1?3*Number(s[e]):Number(s[e]);return(10-r%10)%10===a?t:null})(e?.gtin||e?.barcode)).filter(Boolean).map(e=>({gtin:e}));try{sessionStorage.setItem(e,"1")}catch{}if(window.renderOptIn=function(){window.gapi&&"function"==typeof window.gapi.load&&window.gapi.load("surveyoptin",function(){window.gapi?.surveyoptin?.render&&window.gapi.surveyoptin.render({merchant_id:0x1609238b6,order_id:String(l.orderId),email:t.trim(),delivery_country:"TR",estimated_delivery_date:a,...r.length>0?{products:r}:{}})})},window.gapi&&"function"==typeof window.gapi.load)window.renderOptIn();else if(!document.getElementById("google-customer-reviews-platform")){let e=document.createElement("script");e.id="google-customer-reviews-platform",e.src="https://apis.google.com/js/platform.js?onload=renderOptIn",e.async=!0,e.defer=!0,document.head.appendChild(e)}}}},[l,F]);let D=(e,t)=>{"u">typeof navigator&&navigator.clipboard&&(navigator.clipboard.writeText(String(e||"")),C(t),setTimeout(()=>C(""),2200))},H=e=>String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),_=l?.orderId||"PKF-"+Math.floor(1e5+9e5*Math.random()),P=e=>Number(e||0).toLocaleString("tr-TR",{minimumFractionDigits:0,maximumFractionDigits:2}),R=e=>String(e||"").replace(/\s+/g,"").toUpperCase().replace(/(.{4})/g,"$1 ").trim(),L=(e=>{if(!e)return new Date().toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"});try{let t=new Date(e);if(!isNaN(t.getTime()))return t.toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"})}catch{}return"string"==typeof e&&e.trim().length>3&&!e.includes("Invalid")?e:new Date().toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"})})(l?.date),O=l?.items||[],M=l?.subtotal??O.reduce((e,t)=>e+Number(t.price||0)*Number(t.quantity||1),0),U=Number(l?.shippingCost??0),Y=Number(l?.bankDiscount??0),q=Number(l?.total??Math.max(0,M-Y+U)),W=l?.shippingAddress,G=l?.paymentMethod==="bankTransfer",V=l?.paymentMethod==="bankTransfer"?"Banka Havalesi / EFT":l?.paymentMethod==="openAccount"?"B2B Vadeli A\xe7ık Hesap":l?.paymentMethod==="cashOnDelivery"?"Kapıda \xd6deme":"Kredi / Banka Kartı (3D Secure)",Z=($||[]).filter(e=>e?.status!=="inactive"&&e?.iban).map(e=>({...e,bankName:e.bankName||e.name||"Banka Hesabı",accountHolder:e.accountHolder||F?.companyName||"İLHAN EFE"})),J=Z.length>0?Z:F?.bankIban?[{id:"cms-bank",bankName:F.bankName||"HALKBANK",branch:"",accountHolder:F.companyName||"İLHAN EFE",iban:F.bankIban}]:[],X=String(F?.socialWhatsapp||F?.contactPhone||"905342709140").replace(/\D/g,""),Q=X.startsWith("0")?"9"+X:10===X.length?"90"+X:X,ee=`https://wa.me/${Q}?text=${encodeURIComponent(`Merhaba PEKEFE, #${_} numaralı siparişim hakkında bilgi almak istiyorum.`)}`;return(0,a.jsx)("div",{className:"w-full bg-gradient-to-b from-[#faf6f2] via-[#fdfbf9] to-[#f7f2ec] text-slate-900 min-h-screen py-8 sm:py-12",children:(0,a.jsxs)("main",{className:"max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8",children:[(0,a.jsxs)("div",{className:"flex flex-wrap items-center justify-center gap-2 sm:gap-5 print:hidden",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 sm:gap-2 whitespace-nowrap",children:[(0,a.jsx)("div",{className:"w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0",children:(0,a.jsx)(m.A,{className:"w-4 h-4 stroke-[3]"})}),(0,a.jsx)("span",{className:"text-xs sm:text-sm font-bold text-emerald-800",children:"Sepetim"})]}),(0,a.jsx)("div",{className:"w-5 sm:w-16 h-[2px] bg-emerald-500 rounded-full"}),(0,a.jsxs)("div",{className:"flex items-center gap-1.5 sm:gap-2 whitespace-nowrap",children:[(0,a.jsx)("div",{className:"w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0",children:(0,a.jsx)(m.A,{className:"w-4 h-4 stroke-[3]"})}),(0,a.jsx)("span",{className:"text-xs sm:text-sm font-bold text-emerald-800",children:"Teslimat & \xd6deme"})]}),(0,a.jsx)("div",{className:"w-5 sm:w-16 h-[2px] bg-[#6b1d2f] rounded-full"}),(0,a.jsxs)("div",{className:"flex items-center gap-1.5 sm:gap-2 whitespace-nowrap",children:[(0,a.jsx)("div",{className:"w-8 h-8 rounded-full bg-[#6b1d2f] text-amber-300 flex items-center justify-center text-xs font-bold shadow-md shadow-[#6b1d2f]/25 ring-4 ring-[#6b1d2f]/10 shrink-0",children:(0,a.jsx)(m.A,{className:"w-4 h-4 stroke-[3]"})}),(0,a.jsx)("span",{className:"text-xs sm:text-sm font-black text-[#6b1d2f]",children:"Sipariş Onayı"})]})]}),(0,a.jsxs)("section",{className:"relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#521222] via-[#6b1d2f] to-[#3f0e1a] text-white shadow-xl shadow-[#6b1d2f]/15 border border-[#8b2b41]/40",children:[(0,a.jsx)("div",{className:"pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl"}),(0,a.jsx)("div",{className:"pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-rose-400/10 blur-3xl"}),(0,a.jsxs)("div",{className:"relative p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6",children:[(0,a.jsxs)("div",{className:"flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5",children:[(0,a.jsxs)("div",{className:"relative shrink-0",children:[(0,a.jsx)("div",{className:"w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-amber-300/40 flex items-center justify-center shadow-inner",children:(0,a.jsx)(x.A,{className:"w-10 h-10 sm:w-11 sm:h-11 text-amber-300"})}),(0,a.jsx)("div",{className:"absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-[#6b1d2f] shadow-sm",children:(0,a.jsx)(p.A,{className:"w-3.5 h-3.5"})})]}),(0,a.jsxs)("div",{className:"space-y-2",children:[(0,a.jsxs)("div",{className:"inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[11px] font-bold uppercase tracking-widest",children:[(0,a.jsx)(f.A,{className:"w-3 h-3"}),G?"Sipariş Alındı \xb7 Havale Bekleniyor":"Siparişiniz Onaylandı"]}),(0,a.jsx)("h1",{className:"font-serif font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-white",children:"Teşekk\xfcr Ederiz, Siparişiniz Alındı!"}),(0,a.jsx)("p",{className:"text-rose-100/90 text-xs sm:text-sm max-w-xl leading-relaxed",children:G?"Banka havalesi / EFT \xf6deme bilgileriniz e-posta adresinize g\xf6nderildi. \xd6deme teyidinin ardından İspir'in doğal lezzetleri aynı g\xfcn \xf6zenle kargoya hazırlanacaktır.":"İspir yaylalarının katkısız doğal lezzetlerini sizin i\xe7in tazelik kontrol\xfcnden ge\xe7irip \xf6zenle paketlemeye başladık."})]})]}),(0,a.jsxs)("div",{className:"flex flex-col items-center md:items-end gap-2.5 shrink-0 w-full md:w-auto",children:[(0,a.jsxs)("div",{className:"bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 flex items-center gap-3 w-full md:w-auto justify-between md:justify-start",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("span",{className:"text-[10px] font-bold uppercase tracking-widest text-amber-200/90 block",children:"SİPARİŞ NUMARANIZ"}),(0,a.jsxs)("span",{className:"font-mono font-black text-base sm:text-lg text-white tracking-wider",children:["#",_]})]}),(0,a.jsx)("button",{type:"button",onClick:()=>D(_,"orderNum"),className:"px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer print:hidden",title:"Sipariş Numarasını Kopyala",children:"orderNum"===B?(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(m.A,{className:"w-3.5 h-3.5 text-emerald-300"}),(0,a.jsx)("span",{children:"Kopyalandı"})]}):(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(b.A,{className:"w-3.5 h-3.5"}),(0,a.jsx)("span",{children:"Kopyala"})]})})]}),(0,a.jsxs)("button",{type:"button",onClick:()=>{if("u"<typeof document)return;let e=O.length>0?O.map((e,t)=>`
          <tr>
            <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;">${t+1}</td>
            <td style="padding:10px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">
              ${H(e.name||"PEKEFE \xdcr\xfcn")}
              ${e.variantLabel?`<div style="font-size:11px;color:#64748b;font-weight:400;margin-top:2px;">${H(e.variantLabel)}</div>`:""}
            </td>
            <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${Number(e.quantity||1)}</td>
            <td style="padding:10px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">₺${P(e.price)}</td>
            <td style="padding:10px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;color:#6b1d2f;">₺${P((e.price||0)*(e.quantity||1))}</td>
          </tr>`).join(""):'<tr><td colspan="5" style="padding:14px;text-align:center;color:#64748b;">Sipariş kalemleri Hesabım &gt; Siparişlerim ekranında yer almaktadır.</td></tr>',t=G&&J.length>0?`
        <div style="margin-top:20px;padding:14px 16px;border:1.5px solid #f59e0b;border-radius:10px;background:#fffbeb;">
          <div style="font-size:12px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">
            Banka Havalesi / EFT \xd6deme Bilgileri
          </div>
          ${J.map(e=>`
            <div style="margin-bottom:8px;padding:8px 10px;background:#ffffff;border:1px solid #fde68a;border-radius:8px;font-size:12px;">
              <strong>${H(e.bankName)}${e.branch?` \xb7 ${H(e.branch)}`:""}</strong> — Alıcı: <strong>${H(e.accountHolder||F?.companyName||"İLHAN EFE")}</strong><br/>
              <span style="font-family:monospace;font-size:13px;font-weight:800;color:#6b1d2f;letter-spacing:0.05em;">${H(R(e.iban))}</span>
            </div>`).join("")}
          <div style="font-size:11px;color:#78350f;margin-top:6px;">
            <strong>\xd6nemli:</strong> Havale/EFT a\xe7ıklama kısmına mutlaka <strong>#${H(_)}</strong> sipariş numaranızı yazınız.
          </div>
        </div>`:"",s=W?[W.name?`<strong>${H(W.name)}</strong>`:"",H(W.address||W.fullAddress||W.street||""),W.city?H(`${W.district?`${W.district} / `:""}${W.city}`):"",W.phone?`Tel: ${H(W.phone)}`:""].filter(Boolean).join("<br/>"):H(l?.address||"Adres Bilgisi Kaydedildi"),a=`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>PEKEFE Sipariş \xd6zeti — #${H(_)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet { max-width: 780px; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2.5px solid #6b1d2f;
      padding-bottom: 14px;
      margin-bottom: 20px;
    }
    .brand { font-size: 24px; font-weight: 900; color: #6b1d2f; letter-spacing: 0.06em; }
    .brand-sub { font-size: 11px; color: #64748b; margin-top: 3px; }
    .doc-meta { text-align: right; }
    .doc-title { font-size: 16px; font-weight: 900; color: #0f172a; letter-spacing: 0.08em; }
    .order-no { font-family: monospace; font-size: 15px; font-weight: 800; color: #6b1d2f; margin-top: 4px; }
    .grid { display: flex; gap: 16px; margin-bottom: 20px; }
    .box {
      flex: 1;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      background: #f8fafc;
      font-size: 12px;
      line-height: 1.6;
    }
    .box-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #6b1d2f;
      margin-bottom: 6px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th {
      background: #6b1d2f;
      color: #ffffff;
      padding: 9px 10px;
      text-align: left;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .totals {
      margin-top: 16px;
      margin-left: auto;
      width: 280px;
      font-size: 13px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 5px 0;
      color: #475569;
    }
    .totals-grand {
      display: flex;
      justify-content: space-between;
      padding-top: 10px;
      margin-top: 6px;
      border-top: 2px solid #6b1d2f;
      font-size: 17px;
      font-weight: 900;
      color: #6b1d2f;
    }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 10px;
      color: #64748b;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">PEKEFE</div>
        <div class="brand-sub">İspir Y\xf6resel \xdcr\xfcnler \xb7 ${H(F?.companyName||"İLHAN EFE")}</div>
        <div class="brand-sub">www.pekefe.com \xb7 ${H(F?.contactPhone||"+90 534 270 91 40")} \xb7 ${H(F?.contactEmail||"info@pekefe.com")}</div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">SİPARİŞ \xd6ZETİ</div>
        <div class="order-no">#${H(_)}</div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Tarih: ${H(L)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="box-title">Teslimat Bilgileri</div>
        <div>${s}</div>
      </div>
      <div class="box">
        <div class="box-title">Sipariş &amp; \xd6deme Bilgileri</div>
        <div><strong>Durum:</strong> ${G?"\xd6deme Bekliyor":"Onaylandı / Hazırlanıyor"}</div>
        <div><strong>\xd6deme Y\xf6ntemi:</strong> ${H(V)}</div>
        <div><strong>Kargo Firması:</strong> ${H(l?.cargoCompany||"S\xfcrat Kargo")}</div>
        <div><strong>Tahmini Teslimat:</strong> 2–3 İş G\xfcn\xfc</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:40px;text-align:center;">#</th>
          <th>\xdcr\xfcn</th>
          <th style="width:65px;text-align:center;">Adet</th>
          <th style="width:105px;text-align:right;">Birim Fiyat</th>
          <th style="width:115px;text-align:right;">Tutar</th>
        </tr>
      </thead>
      <tbody>
        ${e}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row">
        <span>\xdcr\xfcnler Ara Toplamı</span>
        <strong style="font-family:monospace;">₺${P(M)}</strong>
      </div>
      ${Y>0?`<div class="totals-row" style="color:#b45309;">
              <span>Havale / EFT İndirimi</span>
              <strong style="font-family:monospace;">-₺${P(Y)}</strong>
            </div>`:""}
      <div class="totals-row">
        <span>Kargo Bedeli</span>
        <strong style="font-family:monospace;">${0===U?"\xdcCRETSİZ":`₺${P(U)}`}</strong>
      </div>
      <div class="totals-grand">
        <span>Genel Toplam</span>
        <span style="font-family:monospace;">₺${P(q)}</span>
      </div>
      <div style="text-align:right;font-size:10px;color:#64748b;margin-top:3px;">T\xfcm fiyatlara KDV d\xe2hildir.</div>
    </div>

    ${t}

    <div class="footer">
      Bu belge PEKEFE dijital sipariş \xf6zetidir ve bilgilendirme ama\xe7lıdır. Mali fatura yerine ge\xe7mez; e-Arşiv / e-Faturanız ayrıca e-posta adresinize iletilecektir.<br/>
      PEKEFE İspir Y\xf6resel \xdcr\xfcnler \xb7 \xc7amlıca Mah. İspir / Erzurum \xb7 www.pekefe.com
    </div>
  </div>
</body>
</html>`,r=document.createElement("iframe");r.style.position="fixed",r.style.right="0",r.style.bottom="0",r.style.width="0",r.style.height="0",r.style.border="0",document.body.appendChild(r);let i=r.contentWindow?.document;if(!i){document.body.removeChild(r),window.print();return}i.open(),i.write(a),i.close(),setTimeout(()=>{try{r.contentWindow?.focus(),r.contentWindow?.print()}finally{setTimeout(()=>{r.parentNode&&r.parentNode.removeChild(r)},1500)}},250)},className:"inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 hover:text-white transition cursor-pointer print:hidden",children:[(0,a.jsx)(h.A,{className:"w-3.5 h-3.5"})," Sipariş \xd6zetini Yazdır / PDF"]})]})]})]}),G&&(0,a.jsxs)("section",{className:"rounded-3xl bg-gradient-to-br from-amber-50 via-[#fffcf5] to-orange-50/70 border-2 border-amber-300/80 shadow-md p-6 sm:p-8 space-y-5",children:[(0,a.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-200/80",children:[(0,a.jsxs)("div",{className:"flex items-center gap-3",children:[(0,a.jsx)("div",{className:"w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0",children:(0,a.jsx)(g.A,{className:"w-6 h-6"})}),(0,a.jsxs)("div",{children:[(0,a.jsx)("h2",{className:"font-serif font-bold text-lg sm:text-xl text-[#6b1d2f]",children:"Banka Havalesi / EFT \xd6deme Bilgileri"}),(0,a.jsx)("p",{className:"text-xs text-amber-900/80 font-medium",children:"Aynı bilgiler e-posta adresinize de otomatik olarak g\xf6nderildi."})]})]}),(0,a.jsxs)("span",{className:"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold self-start sm:self-center",children:[(0,a.jsx)(x.A,{className:"w-3.5 h-3.5"})," E-posta İletildi"]})]}),(0,a.jsxs)("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[(0,a.jsxs)("div",{className:"p-4 rounded-2xl bg-white border border-amber-200/80 flex items-center justify-between",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("span",{className:"text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block",children:"\xd6DENECEK NET TUTAR"}),(0,a.jsxs)("span",{className:"font-mono font-black text-2xl text-[#6b1d2f]",children:["₺",P(q)]})]}),(0,a.jsx)("span",{className:"text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900",children:"Havale / EFT / FAST"})]}),(0,a.jsxs)("div",{className:"p-4 rounded-2xl bg-white border border-amber-200/80 flex items-center justify-between gap-3",children:[(0,a.jsxs)("div",{className:"min-w-0",children:[(0,a.jsx)("span",{className:"text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block",children:"HAVALE A\xc7IKLAMA KODU (ZORUNLU)"}),(0,a.jsxs)("span",{className:"font-mono font-black text-lg text-[#6b1d2f]",children:["#",_]})]}),(0,a.jsx)("button",{type:"button",onClick:()=>D(_,"transferRef"),className:"px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition",children:"transferRef"===B?(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(m.A,{className:"w-3.5 h-3.5 text-emerald-700"})," Kopyalandı"]}):(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(b.A,{className:"w-3.5 h-3.5"})," Kodu Kopyala"]})})]})]}),J.length>0&&(0,a.jsx)("div",{className:"space-y-3",children:J.map((e,t)=>{let s=R(e.iban),r=e.id||`bank-${t}`;return(0,a.jsxs)("div",{className:"bg-white rounded-2xl p-4 sm:p-5 border border-amber-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4",children:[(0,a.jsxs)("div",{className:"space-y-1",children:[(0,a.jsxs)("div",{className:"text-xs font-black uppercase tracking-wider text-amber-800",children:[e.bankName,e.branch?` \xb7 ${e.branch}`:""]}),(0,a.jsxs)("div",{className:"text-xs sm:text-sm font-semibold text-slate-600",children:["Alıcı \xdcnvanı:"," ",(0,a.jsx)("strong",{className:"text-slate-900",children:e.accountHolder||F?.companyName||"İLHAN EFE"})]}),(0,a.jsx)("div",{className:"font-mono font-black text-sm sm:text-lg text-[#6b1d2f] tracking-wider pt-0.5 break-all",children:s})]}),(0,a.jsx)("button",{type:"button",onClick:()=>D(s.replace(/\s+/g,""),r),className:"px-4 py-2.5 rounded-xl bg-[#6b1d2f] hover:bg-[#521222] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition shadow-sm",children:B===r?(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(m.A,{className:"w-4 h-4 text-amber-300"})," IBAN Kopyalandı"]}):(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(b.A,{className:"w-4 h-4"})," IBAN Kopyala"]})})]},r)})})]}),(0,a.jsxs)("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start",children:[(0,a.jsxs)("div",{className:"lg:col-span-7 space-y-6",children:[(0,a.jsxs)("section",{className:"bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs",children:[(0,a.jsxs)("div",{className:"flex items-center justify-between pb-4 mb-5 border-b border-slate-100",children:[(0,a.jsxs)("div",{className:"flex items-center gap-2.5",children:[(0,a.jsx)("div",{className:"w-9 h-9 rounded-xl bg-[#6b1d2f]/10 text-[#6b1d2f] flex items-center justify-center",children:(0,a.jsx)(u.A,{className:"w-5 h-5"})}),(0,a.jsxs)("div",{children:[(0,a.jsx)("h2",{className:"font-serif font-bold text-lg sm:text-xl text-slate-900",children:"Sipariş \xd6zeti"}),(0,a.jsxs)("p",{className:"text-xs text-slate-500 font-medium",children:[O.length," kalem \xfcr\xfcn se\xe7ildi"]})]})]}),(0,a.jsxs)("span",{className:"inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80",children:[(0,a.jsx)(j.A,{className:"w-3.5 h-3.5 text-[#6b1d2f]"}),l?.cargoCompany||"S\xfcrat Kargo"]})]}),O.length>0?(0,a.jsx)("div",{className:"divide-y divide-slate-100",children:O.map((e,t)=>(0,a.jsxs)("div",{className:"flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0",children:[(0,a.jsxs)("div",{className:"flex items-center gap-3.5 min-w-0",children:[(0,a.jsx)("div",{className:"w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#faf6f2] border border-slate-200/70 shrink-0 relative overflow-hidden",children:(0,a.jsx)(d.A,{className:"object-cover",alt:e.name||"PEKEFE \xdcr\xfcn",src:e.img||e.image||"/pekefe-dut-pekmezi-kavanoz-tr.jpg",fill:!0,sizes:"80px"})}),(0,a.jsxs)("div",{className:"min-w-0 space-y-1",children:[(0,a.jsx)("p",{className:"font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2",children:e.name}),(0,a.jsxs)("div",{className:"flex flex-wrap items-center gap-2 text-xs text-slate-500",children:[e.variantLabel&&(0,a.jsx)("span",{className:"px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold",children:e.variantLabel}),(0,a.jsxs)("span",{children:[e.quantity," adet \xd7 ₺",P(e.price)]})]})]})]}),(0,a.jsx)("div",{className:"text-right shrink-0",children:(0,a.jsxs)("p",{className:"font-mono font-black text-base sm:text-lg text-[#6b1d2f]",children:["₺",P((e.price||0)*(e.quantity||1))]})})]},e.id||t))}):(0,a.jsxs)("div",{className:"py-6 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl",children:["Sipariş kalemleri hesabınızdaki ",(0,a.jsx)("strong",{children:"Siparişlerim"})," b\xf6l\xfcm\xfcnde listelenmektedir."]}),(0,a.jsxs)("div",{className:"mt-6 pt-5 border-t border-slate-100 space-y-2.5 text-sm",children:[(0,a.jsxs)("div",{className:"flex justify-between text-slate-600",children:[(0,a.jsx)("span",{children:"\xdcr\xfcnler Ara Toplamı"}),(0,a.jsxs)("span",{className:"font-mono font-bold text-slate-900",children:["₺",P(M)]})]}),Y>0&&(0,a.jsxs)("div",{className:"flex justify-between text-amber-700 font-semibold",children:[(0,a.jsx)("span",{children:"Havale / EFT İndirimi"}),(0,a.jsxs)("span",{className:"font-mono",children:["-₺",P(Y)]})]}),(0,a.jsxs)("div",{className:"flex justify-between items-center text-slate-600",children:[(0,a.jsx)("span",{children:"Kargo Bedeli"}),0===U?(0,a.jsx)("span",{className:"font-bold font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg text-xs",children:"\xdcCRETSİZ"}):(0,a.jsxs)("span",{className:"font-mono font-bold text-slate-900",children:["₺",P(U)]})]}),(0,a.jsxs)("div",{className:"flex justify-between items-baseline pt-4 mt-2 border-t border-slate-200",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("span",{className:"font-serif font-bold text-lg text-slate-900 block",children:"Genel Toplam"}),(0,a.jsx)("span",{className:"text-[11px] text-slate-400 font-medium",children:"KDV D\xe2hil"})]}),(0,a.jsxs)("span",{className:"font-mono font-black text-2xl sm:text-3xl text-[#6b1d2f]",children:["₺",P(q)]})]})]})]}),(0,a.jsxs)("section",{className:"bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs",children:[(0,a.jsxs)("h3",{className:"font-serif font-bold text-lg text-slate-900 mb-5 flex items-center gap-2.5",children:[(0,a.jsx)(j.A,{className:"w-5 h-5 text-[#6b1d2f]"})," Siparişiniz Nasıl Ulaşacak?"]}),(0,a.jsxs)("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-4",children:[(0,a.jsxs)("div",{className:"relative p-4 rounded-2xl bg-[#faf6f2] border border-[#6b1d2f]/15 space-y-2",children:[(0,a.jsxs)("div",{className:"flex items-center justify-between",children:[(0,a.jsx)("span",{className:"w-7 h-7 rounded-full bg-[#6b1d2f] text-white flex items-center justify-center text-xs font-black",children:"1"}),(0,a.jsx)("span",{className:"text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200",children:"Tamamlandı"})]}),(0,a.jsx)("p",{className:"font-bold text-slate-900 text-sm",children:"Sipariş Kaydı"}),(0,a.jsx)("p",{className:"text-slate-600 text-xs leading-relaxed",children:"Sipariş detaylarınız e-posta adresinize iletildi."})]}),(0,a.jsxs)("div",{className:"relative p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2",children:[(0,a.jsx)("span",{className:"w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-black",children:"2"}),(0,a.jsx)("p",{className:"font-bold text-slate-900 text-sm",children:"Taze Paketleme"}),(0,a.jsx)("p",{className:"text-slate-600 text-xs leading-relaxed",children:"İspir'den cam koruma ambalajıyla \xf6zenle hazırlanır."})]}),(0,a.jsxs)("div",{className:"relative p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2",children:[(0,a.jsx)("span",{className:"w-7 h-7 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs font-black",children:"3"}),(0,a.jsx)("p",{className:"font-bold text-slate-900 text-sm",children:"Hızlı Sevkiyat"}),(0,a.jsx)("p",{className:"text-slate-600 text-xs leading-relaxed",children:"Kargo takip kodunuz SMS ve e-posta ile paylaşılır."})]})]})]})]}),(0,a.jsxs)("div",{className:"lg:col-span-5 space-y-6",children:[(0,a.jsxs)("section",{className:"bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5",children:[(0,a.jsxs)("div",{className:"flex items-center justify-between pb-4 border-b border-slate-100",children:[(0,a.jsxs)("h3",{className:"font-serif font-bold text-lg text-slate-900 flex items-center gap-2",children:[(0,a.jsx)(y.A,{className:"w-5 h-5 text-[#6b1d2f]"})," Sipariş Detayları"]}),(0,a.jsx)("span",{className:`text-[11px] font-bold px-2.5 py-1 rounded-full border ${G?"bg-amber-50 text-amber-800 border-amber-200":"bg-emerald-50 text-emerald-700 border-emerald-200"}`,children:G?"\xd6deme Bekliyor":"Hazırlanıyor"})]}),(0,a.jsxs)("div",{className:"grid grid-cols-2 gap-3",children:[(0,a.jsxs)("div",{className:"p-3.5 rounded-2xl bg-slate-50 border border-slate-100",children:[(0,a.jsxs)("span",{className:"text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1",children:[(0,a.jsx)(N.A,{className:"w-3 h-3"})," Tarih"]}),(0,a.jsx)("p",{className:"font-bold text-slate-800 text-xs sm:text-sm",children:L})]}),(0,a.jsxs)("div",{className:"p-3.5 rounded-2xl bg-slate-50 border border-slate-100",children:[(0,a.jsxs)("span",{className:"text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1",children:[(0,a.jsx)(w.A,{className:"w-3 h-3"})," Tahmini Teslimat"]}),(0,a.jsx)("p",{className:"font-bold text-slate-800 text-xs sm:text-sm",children:"2–3 İş G\xfcn\xfc"})]})]}),(0,a.jsxs)("div",{className:"p-3.5 rounded-2xl bg-slate-50 border border-slate-100",children:[(0,a.jsxs)("span",{className:"text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1",children:[(0,a.jsx)(v.A,{className:"w-3 h-3"})," \xd6deme Y\xf6ntemi"]}),(0,a.jsx)("p",{className:"font-bold text-slate-900 text-sm",children:V})]}),(0,a.jsxs)("div",{className:"pt-2 space-y-2",children:[(0,a.jsxs)("span",{className:"text-[11px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1.5",children:[(0,a.jsx)(k.A,{className:"w-3.5 h-3.5 text-[#6b1d2f]"})," Teslimat Adresi"]}),(0,a.jsx)("div",{className:"bg-[#faf6f2] p-4 rounded-2xl border border-[#6b1d2f]/10 text-sm text-slate-700 space-y-1",children:W?(0,a.jsxs)(a.Fragment,{children:[W.name&&(0,a.jsx)("p",{className:"font-bold text-[#6b1d2f]",children:W.name}),(0,a.jsx)("p",{className:"text-xs sm:text-sm leading-relaxed",children:W.address||W.fullAddress||W.street||"Adres Bilgisi Kaydedildi"}),W.city&&(0,a.jsxs)("p",{className:"text-xs text-slate-500 font-semibold",children:[W.district?`${W.district} / `:"",W.city]}),W.phone&&(0,a.jsxs)("p",{className:"font-mono text-xs font-bold text-slate-700 pt-1",children:["Tel: ",W.phone]})]}):(0,a.jsx)("p",{className:"text-xs",children:l?.address||"Adres Bilgisi Kaydedildi"})})]})]}),(0,a.jsxs)("section",{className:"p-5 rounded-3xl bg-gradient-to-r from-amber-50 via-[#fffbf0] to-orange-50/60 border border-amber-300/60 flex items-center gap-4 shadow-xs",children:[(0,a.jsx)("div",{className:"w-12 h-12 rounded-2xl bg-amber-400/25 border border-amber-400/50 flex items-center justify-center shrink-0",children:(0,a.jsx)(A.A,{className:"w-6 h-6 text-amber-800"})}),(0,a.jsxs)("div",{children:[(0,a.jsx)("p",{className:"text-[10px] font-extrabold uppercase tracking-widest text-amber-800",children:"Kazanılan Sadakat Puanı"}),(0,a.jsxs)("p",{className:"font-mono font-black text-lg text-amber-950",children:["+",P(q)," Lezzet Puanı"]})]})]}),(0,a.jsxs)("section",{className:"p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3 print:hidden",children:[(0,a.jsxs)("div",{className:"flex items-center gap-3",children:[(0,a.jsx)("div",{className:"w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0",children:(0,a.jsx)(z.A,{className:"w-5 h-5"})}),(0,a.jsxs)("div",{children:[(0,a.jsx)("h4",{className:"font-bold text-sm text-slate-900",children:"Bir Sorunuz mu Var?"}),(0,a.jsx)("p",{className:"text-xs text-slate-500",children:"Siparişinizle ilgili WhatsApp hattımızdan anında destek alabilirsiniz."})]})]}),(0,a.jsxs)("a",{href:ee,target:"_blank",rel:"noopener noreferrer",className:"w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs",children:[(0,a.jsx)(z.A,{className:"w-4 h-4"}),"WhatsApp Destek Hattına Yaz"]})]})]})]}),(0,a.jsxs)("div",{className:"pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5 print:hidden",children:[(0,a.jsxs)(n(),{href:"/hesap",className:"w-full sm:w-auto px-9 py-4 bg-[#6b1d2f] hover:bg-[#521222] text-white font-bold text-sm sm:text-base rounded-2xl text-center transition-all shadow-lg shadow-[#6b1d2f]/20 flex items-center justify-center gap-2.5 group",children:[(0,a.jsx)(u.A,{className:"w-5 h-5"}),(0,a.jsx)("span",{children:"Siparişlerimi G\xf6r\xfcnt\xfcle"}),(0,a.jsx)(E.A,{className:"w-4 h-4 group-hover:translate-x-1 transition-transform"})]}),(0,a.jsxs)(n(),{href:"/",className:"w-full sm:w-auto px-9 py-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-sm sm:text-base rounded-2xl text-center transition-all flex items-center justify-center gap-2.5 shadow-2xs",children:[(0,a.jsx)(S.A,{className:"w-5 h-5 text-[#6b1d2f]"}),(0,a.jsx)("span",{children:"Alışverişe Devam Et"})]})]}),(0,a.jsxs)("footer",{className:"pt-8 border-t border-slate-200/70 text-center max-w-xl mx-auto",children:[(0,a.jsx)("p",{className:"font-serif italic text-slate-500 text-sm",children:"“İspir'in y\xfcksek yaylalarından sofranıza uzanan bu eşsiz lezzet yolculuğunda bizi tercih ettiğiniz i\xe7in teşekk\xfcr ederiz.”"}),(0,a.jsx)("p",{className:"text-[11px] font-mono font-extrabold text-[#6b1d2f] uppercase tracking-[0.2em] mt-2",children:"PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER"})]})]})})}function $(){return(0,a.jsx)(r.Suspense,{fallback:(0,a.jsx)("div",{className:"min-h-screen flex items-center justify-center text-slate-500 font-mono text-sm",children:"Sipariş onayınız y\xfckleniyor..."}),children:(0,a.jsx)(T,{})})}},54718:(e,t,s)=>{Promise.resolve().then(s.bind(s,39528))}},e=>{e.O(0,[3738,8437,8903,3352,8441,3794,7358],()=>e(e.s=54718)),_N_E=e.O()}]);