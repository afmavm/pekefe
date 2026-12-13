"use strict";(()=>{var a={};a.id=4321,a.ids=[4321],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},16698:a=>{a.exports=require("node:async_hooks")},19225:(a,b,c)=>{a.exports=c(44870)},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},69507:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>G,patchFetch:()=>F,routeModule:()=>B,serverHooks:()=>E,workAsyncStorage:()=>C,workUnitAsyncStorage:()=>D});var d={};c.r(d),c.d(d,{GET:()=>A});var e=c(19225),f=c(84006),g=c(8317),h=c(99373),i=c(34775),j=c(24235),k=c(261),l=c(54365),m=c(90771),n=c(73461),o=c(67798),p=c(92280),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(37527),v=c(23211),w=c(93061),x=c(41916),y=c(87969);let z=new Set(["SUPER_ADMIN","ADMIN","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"]);async function A(a,{params:b}){try{let a=await (0,x.getServerSession)(y.authOptions);if(!a?.user)return new v.NextResponse("Bu belgeyi g\xf6r\xfcnt\xfclemek i\xe7in oturum a\xe7manız gerekmektedir.",{status:401});let c=String(a.user?.role||"").toUpperCase(),d=String(a.user.email||"").trim().toLowerCase(),e=z.has(c),{id:f}=await b,g=await w.prisma.despatchAdvice.findUnique({where:{id:f},include:{customerAccount:!0,lines:{include:{product:!0}}}});if(!g)return new v.NextResponse("İrsaliye bulunamadı.",{status:404});let h=String(g.customerAccount?.email||"").trim().toLowerCase();if(!e&&(!d||h!==d))return new v.NextResponse("Bu irsaliyeyi g\xf6r\xfcnt\xfcleme yetkiniz bulunmamaktadır.",{status:403});let i=await w.prisma.cMSData.findUnique({where:{id:"singleton"}}),j=a=>String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),k=g.customerAccount,l=k?{...k,name:j(k.name),address:j(k.address),taxOffice:j(k.taxOffice),taxId:j(k.taxId),phone:j(k.phone),email:j(k.email)}:null,m=new Date(g.issueDate).toLocaleDateString("tr-TR"),n=new Date(g.issueDate).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),o=new Date(g.actualDespatchDate).toLocaleDateString("tr-TR"),p=`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Sevk İrsaliyesi - ${g.despatchNo}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, sans-serif;
      color: #1a1a2e;
      background: #fff;
      padding: 24px;
      font-size: 12px;
    }
    .page {
      max-width: 820px;
      margin: auto;
      border: 2px solid #1a1a2e;
      padding: 24px;
      position: relative;
    }
    /* GIB Watermark (inline, never overlaps signature boxes) */
    .gib-stamp {
      display: inline-block;
      border: 2.5px dashed #e67e22;
      color: #e67e22;
      padding: 8px 14px;
      transform: rotate(-4deg);
      font-weight: 900;
      text-align: center;
      border-radius: 6px;
      opacity: 0.8;
      font-size: 10px;
      letter-spacing: 1px;
    }
    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 18px;
      padding-bottom: 14px;
      border-bottom: 3px solid #1a1a2e;
    }
    .company-logo img {
      max-height: 60px;
      max-width: 180px;
      object-fit: contain;
      margin-bottom: 6px;
      display: block;
    }
    .company-name {
      font-size: 16px;
      font-weight: 900;
      color: #1a1a2e;
      margin-bottom: 4px;
    }
    .company-info {
      font-size: 10px;
      line-height: 1.6;
      color: #555;
    }
    .doc-info {
      text-align: right;
      min-width: 220px;
    }
    .doc-title {
      font-size: 22px;
      font-weight: 900;
      color: #e67e22;
      letter-spacing: 1px;
      margin-bottom: 6px;
      text-transform: uppercase;
    }
    .doc-subtitle {
      font-size: 11px;
      font-weight: bold;
      color: #555;
      margin-bottom: 10px;
    }
    .meta-table {
      border-collapse: collapse;
      font-size: 10px;
      width: 100%;
    }
    .meta-table td {
      padding: 2px 4px;
    }
    .meta-table td.lbl {
      font-weight: bold;
      color: #666;
      text-align: right;
      padding-right: 8px;
      white-space: nowrap;
    }
    .meta-table td.val {
      font-weight: 700;
      color: #111;
    }
    /* Parties */
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    .party-box {
      border: 1px solid #ddd;
      border-radius: 6px;
      padding: 12px;
    }
    .party-box .party-title {
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #e67e22;
      border-bottom: 1px solid #eee;
      padding-bottom: 5px;
      margin-bottom: 8px;
    }
    .party-box .party-name {
      font-size: 13px;
      font-weight: 900;
      color: #111;
      margin-bottom: 4px;
    }
    .party-box .party-detail {
      font-size: 10px;
      line-height: 1.6;
      color: #555;
    }
    /* Transport */
    .transport-box {
      border: 1px solid #ddd;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 18px;
      background: #fafafa;
    }
    .transport-box .section-title {
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #1a1a2e;
      margin-bottom: 10px;
    }
    .transport-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      font-size: 10px;
    }
    .transport-grid .t-lbl { color: #888; font-weight: bold; margin-bottom: 2px; }
    .transport-grid .t-val { font-weight: 900; color: #111; }
    /* Line Items Table */
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .items-table thead tr {
      background: #1a1a2e;
      color: #fff;
    }
    .items-table th {
      padding: 7px 8px;
      font-size: 10px;
      font-weight: 700;
      text-align: left;
    }
    .items-table th.right { text-align: right; }
    .items-table td {
      padding: 7px 8px;
      font-size: 11px;
      border-bottom: 1px solid #eee;
    }
    .items-table td.right { text-align: right; font-weight: bold; }
    .items-table tbody tr:nth-child(even) { background: #f9f9f9; }
    .items-table tbody tr:last-child td { border-bottom: 2px solid #1a1a2e; }
    .qty-badge {
      background: #e67e22;
      color: #fff;
      font-weight: 900;
      font-size: 12px;
      padding: 2px 10px;
      border-radius: 20px;
      display: inline-block;
    }
    /* Total */
    .totals-row {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 20px;
    }
    .total-box {
      border: 2px solid #1a1a2e;
      border-radius: 6px;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 900;
      color: #1a1a2e;
    }
    .total-box span { color: #e67e22; font-size: 16px; }
    /* Legal note */
    .legal-note {
      font-size: 9px;
      color: #888;
      text-align: center;
      border-top: 1px solid #eee;
      padding-top: 10px;
      margin-top: 10px;
    }
    /* Signature boxes */
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 20px;
      margin-top: 30px;
    }
    .sig-box {
      border-top: 1px solid #aaa;
      padding-top: 8px;
      text-align: center;
      font-size: 10px;
      color: #555;
      font-weight: bold;
    }
    /* Footer */
    .footer {
      margin-top: 20px;
      text-align: center;
      font-size: 9px;
      color: #aaa;
    }
    @media print {
      body { padding: 0; }
      .page { border: none; max-width: 100%; }
      #print-bar, #print-spacer { display: none !important; }
      @page { margin: 15mm; }
    }
  </style>
</head>
<body>
  <div class="page">

    <!-- Header -->
    <div class="header">
      <div class="company-logo">
        ${i?.logoUrl?`<img src="${i.logoUrl}" alt="${i.siteName||"PEKEFE"}" />`:""}
        <div class="company-name">${i?.companyName||"PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER"}</div>
        <div class="company-info">
          ${i?.contactAddress?.replace(/\n/g,"<br>")||"\xc7amlıca Mah. No:00<br>İspir / ERZURUM"}<br>
          Tel: ${i?.contactPhone||"+90 534 270 91 40"} | E-Posta: ${i?.contactEmail||"info@pekefe.com"}<br>
          VKN: ${i?.companyTaxNo||"3250088534"}
        </div>
      </div>

      <div class="doc-info">
        <div class="doc-title">Sevk İrsaliyesi</div>
        <div class="doc-subtitle">e-İrsaliye (GİB Entegre)</div>
        <table class="meta-table">
          <tr><td class="lbl">İrsaliye No:</td><td class="val">${g.despatchNo}</td></tr>
          <tr><td class="lbl">ETTN No:</td><td class="val" style="font-size:9px">${g.ettnNo.substring(0,18).toUpperCase()}…</td></tr>
          <tr><td class="lbl">D\xfczenleme Tarihi:</td><td class="val">${m} ${n}</td></tr>
          <tr><td class="lbl">Sevk Tarihi:</td><td class="val">${o}</td></tr>
          <tr><td class="lbl">Durum:</td><td class="val" style="color:#27ae60">${g.status}</td></tr>
        </table>
      </div>
    </div>

    <!-- Parties -->
    <div class="parties">
      <div class="party-box">
        <div class="party-title">📦 G\xf6nderen (Satıcı)</div>
        <div class="party-name">${i?.companyName||"PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER"}</div>
        <div class="party-detail">
          ${i?.contactAddress?.replace(/\n/g,"<br>")||"\xc7amlıca Mah.<br>İspir / ERZURUM"}<br>
          VKN: ${i?.companyTaxNo||"3250088534"}<br>
          Tel: ${i?.contactPhone||"+90 534 270 91 40"}
        </div>
      </div>
      <div class="party-box">
        <div class="party-title">🏢 Alıcı (M\xfcşteri)</div>
        <div class="party-name">${l?.cariTipi==="KURUMSAL"?l?.name||`${l?.ad||""} ${l?.soyad||""}`.trim():`${l?.ad||""} ${l?.soyad||""}`.trim()||"M\xfcşteri"}</div>
        <div class="party-detail">
          ${l?.address?l.address.replace(/\n/g,"<br>"):"—"}<br>
          ${l?.taxNo?`VKN/TCKN: ${l.taxNo}<br>`:""}
          ${l?.taxOffice?`Vergi Dairesi: ${l.taxOffice}<br>`:""}
          Tel: ${l?.phone||"—"} | E-Posta: ${l?.email||"—"}
        </div>
      </div>
    </div>

    <!-- Transport Info -->
    ${g.carrierId||g.driverName||g.licensePlate?`
    <div class="transport-box">
      <div class="section-title">🚛 Taşıma Bilgileri</div>
      <div class="transport-grid">
        <div>
          <div class="t-lbl">Taşıyıcı</div>
          <div class="t-val">${g.carrierId||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">S\xfcr\xfcc\xfc Adı</div>
          <div class="t-val">${g.driverName||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">TC Kimlik No</div>
          <div class="t-val">${g.driverIdentityNo||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">Plaka</div>
          <div class="t-val">${g.licensePlate||"—"}</div>
        </div>
      </div>
    </div>
    `:""}

    <!-- Line Items -->
    <table class="items-table">
      <thead>
        <tr>
          <th style="width:5%">No</th>
          <th style="width:45%">\xdcr\xfcn / Hizmet A\xe7ıklaması</th>
          <th style="width:15%">\xdcr\xfcn Kodu</th>
          <th style="width:15%">\xd6l\xe7\xfc / Birim</th>
          <th class="right" style="width:20%">Miktar</th>
        </tr>
      </thead>
      <tbody>
        ${g.lines.map((a,b)=>{let c=a.product?.name||"—",d=a.product?.attributes&&"object"==typeof a.product.attributes?a.product.attributes:{},e=c.match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt))\b/i),f=d?.weight||d?.gramaj||d?.unit||(e?e[1]:"Adet");return`
        <tr>
          <td style="text-align:center;color:#888">${b+1}</td>
          <td style="font-weight:bold">${c}</td>
          <td style="font-family:monospace;font-size:10px;color:#555">${a.product?.sku||a.productId.substring(0,10)}</td>
          <td>${f}</td>
          <td class="right"><span class="qty-badge">${a.quantity}</span></td>
        </tr>
        `}).join("")}
      </tbody>
    </table>

    <!-- Total -->
    <div class="totals-row" style="justify-content: space-between; align-items: center;">
      <div class="gib-stamp">
        GİB ONAYLI<br>
        e-İRSALİYE
      </div>
      <div class="total-box">
        Toplam Kalem Sayısı: <span>${g.lines.length}</span> &nbsp;|&nbsp;
        Toplam Adet: <span>${g.lines.reduce((a,b)=>a+b.quantity,0)}</span>
      </div>
    </div>

    <!-- Signature Boxes -->
    <div class="signatures">
      <div class="sig-box">G\xf6nderen İmza / Kaşe</div>
      <div class="sig-box">Taşıyıcı İmza</div>
      <div class="sig-box">Teslim Alan İmza / Kaşe</div>
    </div>

    <!-- Legal Note -->
    <div class="legal-note">
      Bu belge 213 sayılı V.U.K. h\xfck\xfcmlerine g\xf6re elektronik ortamda d\xfczenlenmiş Sevk İrsaliyesidir. GİB entegrasyonu ile oluşturulmuştur.<br>
      ${i?.companyName||"PEKEFE B2B"} | ${i?.contactPhone||""} | ${i?.contactEmail||""}
    </div>

    <!-- Footer -->
    <div class="footer">
      e-İrsaliye Altyapısı PEKEFE B2B Bulut \xc7\xf6z\xfcmleri tarafından sağlanmaktadır. | Yazılım Versiyonu: v4.2.1-prod
    </div>

  </div>

  <!-- Print Toolbar (hidden on print) -->
  <div id="print-bar" style="position:fixed;top:0;left:0;right:0;z-index:9999;background:#1a1a2e;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 2px 12px rgba(0,0,0,0.4);font-family:Arial,sans-serif;">
    <div style="display:flex;align-items:center;gap:10px;">
      <span style="color:#e67e22;font-weight:900;font-size:13px;letter-spacing:1px;">🖨️ YAZDIR / PDF KAYDET</span>
      <span style="color:#94a3b8;font-size:11px;">Yazdır'a tıklayın veya &nbsp;<kbd style="background:#334155;color:#e2e8f0;padding:2px 6px;border-radius:4px;font-size:10px;">Ctrl+P</kbd>&nbsp; kullanın</span>
    </div>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()" style="background:#e67e22;color:#fff;border:none;padding:8px 20px;border-radius:8px;font-weight:900;font-size:13px;cursor:pointer;letter-spacing:0.5px;">🖨️ Yazdır</button>
      <button onclick="window.close()" style="background:#334155;color:#e2e8f0;border:none;padding:8px 16px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">✕ Kapat</button>
    </div>
  </div>
  <!-- Spacer for toolbar -->
  <div id="print-spacer" style="height:52px;"></div>

  <script>
    window.onload = () => {
      document.title = "\u0130rsaliye - ${g.despatchNo}";
      // Auto-trigger print dialog after short delay so page renders fully
      setTimeout(() => { window.print(); }, 400);
    };
  </script>
</body>
</html>`;return new v.NextResponse(p,{headers:{"Content-Type":"text/html; charset=utf-8"}})}catch(a){return console.error("İrsaliye PDF hatası:",a),new v.NextResponse("İrsaliye oluşturulamadı: "+a.message,{status:500})}}let B=new e.AppRouteRouteModule({definition:{kind:f.RouteKind.APP_ROUTE,page:"/api/despatch/[id]/pdf/route",pathname:"/api/despatch/[id]/pdf",filename:"route",bundlePath:"app/api/despatch/[id]/pdf/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\despatch\\[id]\\pdf\\route.ts",nextConfigOutput:"",userland:d,...{}}),{workAsyncStorage:C,workUnitAsyncStorage:D,serverHooks:E}=B;function F(){return(0,g.patchFetch)({workAsyncStorage:C,workUnitAsyncStorage:D})}async function G(a,b,c){c.requestMeta&&(0,h.setRequestMeta)(a,c.requestMeta),B.isDev&&(0,h.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/despatch/[id]/pdf/route";"/index"===d&&(d="/");let e=await B.prepare(a,b,{srcPage:d,multiZoneDraftMode:!1});if(!e)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:g,deploymentId:v,params:w,nextConfig:x,parsedUrl:y,isDraftMode:z,prerenderManifest:A,routerServerContext:C,isOnDemandRevalidate:D,revalidateOnlyGenerated:E,resolvedPathname:F,clientReferenceManifest:G,serverActionsManifest:H}=e,I=(0,k.normalizeAppPath)(d),J=!!(A.dynamicRoutes[I]||A.routes[F]),K=async()=>((null==C?void 0:C.render404)?await C.render404(a,b,y,!1):b.end("This page could not be found"),null);if(J&&!z){let a=!!A.routes[F],b=A.dynamicRoutes[I];if(b&&!1===b.fallback&&!a){if(x.adapterPath)return await K();throw new t.NoFallbackError}}let L=null;!J||B.isDev||z||(L="/index"===(L=F)?"/":L);let M=!0===B.isDev||!J,N=J&&!M;H&&G&&(0,j.setManifestsSingleton)({page:d,clientReferenceManifest:G,serverActionsManifest:H});let O=a.method||"GET",P=(0,i.getTracer)(),Q=P.getActiveScopeSpan(),R=!!(null==C?void 0:C.isWrappedByNextServer),S=!!(0,h.getRequestMeta)(a,"minimalMode"),T=(0,h.getRequestMeta)(a,"incrementalCache")||await B.getIncrementalCache(a,x,A,S);null==T||T.resetRequestCache(),globalThis.__incrementalCache=T;let U={params:w,previewProps:A.preview,renderOpts:{experimental:{authInterrupts:!!x.experimental.authInterrupts},cacheComponents:!!x.cacheComponents,supportsDynamicResponse:M,incrementalCache:T,cacheLifeProfiles:x.cacheLife,waitUntil:c.waitUntil,onClose:a=>{b.on("close",a)},onAfterTaskError:void 0,onInstrumentationRequestError:(b,c,d,e)=>B.onRequestError(a,b,d,e,C)},sharedContext:{buildId:g,deploymentId:v}},V=new l.NodeNextRequest(a),W=new l.NodeNextResponse(b),X=m.NextRequestAdapter.fromNodeNextRequest(V,(0,m.signalFromNodeResponse)(b));try{let e,g=async a=>B.handle(X,U).finally(()=>{if(!a)return;a.setAttributes({"http.status_code":b.statusCode,"next.rsc":!1});let c=P.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==n.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let f=c.get("next.route");if(f){let b=`${O} ${f}`;a.setAttributes({"next.route":f,"http.route":f,"next.span_name":b}),a.updateName(b),e&&e!==a&&(e.setAttribute("http.route",f),e.updateName(b))}else a.updateName(`${O} ${d}`)}),h=async e=>{var h,i;let j=async({previousCacheEntry:f})=>{try{if(!S&&D&&E&&!f)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=await g(e);a.fetchMetrics=U.renderOpts.fetchMetrics;let h=U.renderOpts.pendingWaitUntil;h&&c.waitUntil&&(c.waitUntil(h),h=void 0);let i=U.renderOpts.collectedTags;if(!J)return await (0,p.I)(V,W,d,U.renderOpts.pendingWaitUntil),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);i&&(b[s.NEXT_CACHE_TAGS_HEADER]=i),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==U.renderOpts.collectedRevalidate&&!(U.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&U.renderOpts.collectedRevalidate,e=void 0===U.renderOpts.collectedExpire||U.renderOpts.collectedExpire>=s.INFINITE_CACHE?void 0:U.renderOpts.collectedExpire;return{value:{kind:u.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==f?void 0:f.isStale)&&await B.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:D})},!1,C),b}},k=await B.handleResponse({req:a,nextConfig:x,cacheKey:L,routeKind:f.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:A,isRoutePPREnabled:!1,isOnDemandRevalidate:D,revalidateOnlyGenerated:E,responseGenerator:j,waitUntil:c.waitUntil,isMinimalMode:S});if(!J)return null;if((null==k||null==(h=k.value)?void 0:h.kind)!==u.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==k||null==(i=k.value)?void 0:i.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});S||b.setHeader("x-nextjs-cache",D?"REVALIDATED":k.isMiss?"MISS":k.isStale?"STALE":"HIT"),z&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let l=(0,q.fromNodeOutgoingHttpHeaders)(k.value.headers);return S&&J||l.delete(s.NEXT_CACHE_TAGS_HEADER),!k.cacheControl||b.getHeader("Cache-Control")||l.get("Cache-Control")||l.set("Cache-Control",(0,r.getCacheControlHeader)(k.cacheControl)),await (0,p.I)(V,W,new Response(k.value.body,{headers:l,status:k.value.status||200})),null};R&&Q?await h(Q):(e=P.getActiveScopeSpan(),await P.withPropagatedContext(a.headers,()=>P.trace(n.BaseServerSpan.handleRequest,{spanName:`${O} ${d}`,kind:i.SpanKind.SERVER,attributes:{"http.method":O,"http.target":a.url}},h),void 0,!R))}catch(b){if(b instanceof t.NoFallbackError||await B.onRequestError(a,b,{routerKind:"App Router",routePath:I,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:D})},!1,C),J)throw b;return await (0,p.I)(V,W,new Response(null,{status:500})),null}}},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},92280:(a,b,c)=>{Object.defineProperty(b,"I",{enumerable:!0,get:function(){return g}});let d=c(28208),e=c(47617),f=c(62018);async function g(a,b,c,g){if((0,d.isNodeNextResponse)(b)){var h;b.statusCode=c.status,b.statusMessage=c.statusText;let d=["set-cookie","www-authenticate","proxy-authenticate","vary"];null==(h=c.headers)||h.forEach((a,c)=>{if("x-middleware-set-cookie"!==c.toLowerCase())if("set-cookie"===c.toLowerCase())for(let d of(0,f.splitCookiesString)(a))b.appendHeader(c,d);else{let e=void 0!==b.getHeader(c);(d.includes(c.toLowerCase())||!e)&&b.appendHeader(c,a)}});let{originalResponse:i}=b;c.body&&"HEAD"!==a.method?await (0,e.pipeToNodeResponse)(c.body,i,g):i.end()}}},94735:a=>{a.exports=require("events")}};var b=require("../../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[3445,5592,4013,5573,8914,3061,3365],()=>b(b.s=69507));module.exports=c})();