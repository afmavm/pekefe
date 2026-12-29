"use strict";(()=>{var a={};a.id=4321,a.ids=[4321],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},8128:a=>{a.exports=require("next/dist/server/runtime-reacts.external.js")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},16698:a=>{a.exports=require("node:async_hooks")},19121:a=>{a.exports=require("next/dist/server/app-render/action-async-storage.external.js")},19225:(a,b,c)=>{a.exports=c(44870)},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},52267:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>B,patchFetch:()=>A,routeModule:()=>w,serverHooks:()=>z,workAsyncStorage:()=>x,workUnitAsyncStorage:()=>y});var d=c(19225),e=c(84006),f=c(8317),g=c(99373),h=c(34775),i=c(24235),j=c(261),k=c(54365),l=c(90771),m=c(73461),n=c(67798),o=c(92280),p=c(63739),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(10246),v=c(37527);let w=new d.AppRouteRouteModule({definition:{kind:e.RouteKind.APP_ROUTE,page:"/api/despatch/[id]/pdf/route",pathname:"/api/despatch/[id]/pdf",filename:"route",bundlePath:"app/api/despatch/[id]/pdf/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\despatch\\[id]\\pdf\\route.ts",nextConfigOutput:"",userland:()=>c(69465),...{}}),{workAsyncStorage:x,workUnitAsyncStorage:y,serverHooks:z}=w;function A(){return(0,f.patchFetch)({workAsyncStorage:x,workUnitAsyncStorage:y})}async function B(a,b,c){c.requestMeta&&(0,g.setRequestMeta)(a,c.requestMeta),w.isDev&&(0,g.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/despatch/[id]/pdf/route";"/index"===d&&(d="/");let{instrumentation:f}=await w.ensureInstrumentation(a,{deferSpans:!0});return w.traceRequest(a,{tracer:(0,h.getTracer)(),spanName:`${a.method||"GET"} ${d}`,httpTarget:a.url,instrumentation:f},(f,x)=>(async function(a,b,c,d,f,x,y){let z=await w.prepare(a,b,{srcPage:d,multiZoneDraftMode:f});if(!z)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:A,deploymentId:B,params:C,nextConfig:D,parsedUrl:E,isDraftMode:F,prerenderManifest:G,routerServerContext:H,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,resolvedPathname:K,clientReferenceManifest:L,serverActionsManifest:M,previewProps:N}=z,O=(0,j.normalizeAppPath)(d),P=!!G.routes[K]&&(w.isDev||(0,u.isRouteCacheOwner)(K,w.cacheOwner,G.routes[K])),Q=!!(G.dynamicRoutes[O]||P);if(Q&&!F){let c=G.dynamicRoutes[O];if(c&&!1===c.fallback&&!P){if(D.adapterPath)return await (async()=>((null==H?void 0:H.render404)?await H.render404(a,b,E,!1):b.end("This page could not be found"),null))();throw new t.NoFallbackError}}let R=null;!Q||w.isDev||F||(R="/index"===(R=K)?"/":R),M&&L&&(0,i.setManifestsSingleton)({page:d,clientReferenceManifest:L,serverActionsManifest:M});let S=a.method||"GET",T=(0,h.getTracer)(),U=!!(null==H?void 0:H.isWrappedByNextServer),V=!!(0,g.getRequestMeta)(a,"minimalMode"),W=(0,g.getRequestMeta)(a,"incrementalCache")||await w.getIncrementalCache(a,D,N,G,V);null==W||W.resetRequestCache(),globalThis.__incrementalCache=W;let X={params:C,previewProps:N,renderOpts:{experimental:{authInterrupts:!!D.experimental.authInterrupts,useCacheTimeout:D.experimental.useCacheTimeout,durableUseCacheEntries:!!D.experimental.durableUseCacheEntries},cacheComponents:!!D.cacheComponents,validationLevel:D.experimental.instantInsights.validationLevel,isDraftMode:F,incrementalCache:W,hmrRefreshHash:(0,g.getRequestMeta)(a,"hmrRefreshHash"),cacheLifeProfiles:D.cacheLife,staticPageGenerationTimeout:D.staticPageGenerationTimeout,waitUntil:c.waitUntil,onClose:a=>{b.closed?a():b.once("close",a)},onAfterTaskError:void 0},sharedContext:{buildId:A,deploymentId:B}},Y=new k.NodeNextRequest(a),Z=new k.NodeNextResponse(b),$=l.NextRequestAdapter.fromNodeNextRequest(Y,(0,l.signalFromNodeResponse)(b)),_=async({previousCacheEntry:e})=>{try{if(!V&&I&&J&&!e)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=null===R?await w.handle($,X):await w.prerender($,X);a.fetchMetrics=X.renderOpts.fetchMetrics;let f=X.renderOpts.pendingWaitUntil;f&&c.waitUntil&&(c.waitUntil(f),f=void 0);let g=X.renderOpts.collectedTags;if(!Q)return await (0,o.I)(Y,Z,d,f),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);g&&(b[s.NEXT_CACHE_TAGS_HEADER]=g),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==X.renderOpts.collectedRevalidate&&!(X.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&X.renderOpts.collectedRevalidate,e=void 0===X.renderOpts.collectedExpire||X.renderOpts.collectedExpire>=s.INFINITE_CACHE?!1!==c&&c>0?D.expireTime:void 0:X.renderOpts.collectedExpire;return{value:{kind:v.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==e?void 0:e.isStale)&&await w.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),b}};U||void 0===a.url||null==x||x.setAttribute("http.target",a.url),await (async d=>{try{var f,g;let d=await w.handleResponse({req:a,nextConfig:D,cacheKey:R,routeKind:e.RouteKind.APP_ROUTE,isFallback:!1,previewProps:N,prerenderManifest:G,isRoutePPREnabled:!1,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,responseGenerator:_,waitUntil:c.waitUntil,isMinimalMode:V});if(null!==d&&"error"in d)throw d.error;if(!Q)return;if((null==d||null==(f=d.value)?void 0:f.kind)!==v.CachedRouteKind.APP_ROUTE)throw Error(`Invariant: app-route received invalid cache entry ${null==d||null==(g=d.value)?void 0:g.kind}`);V||b.setHeader("x-nextjs-cache",I?"REVALIDATED":d.isMiss?"MISS":d.isStale?"STALE":"HIT"),F&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let h=(0,q.fromNodeOutgoingHttpHeaders)(d.value.headers);V&&Q||h.delete(s.NEXT_CACHE_TAGS_HEADER),!d.cacheControl||b.getHeader("Cache-Control")||h.get("Cache-Control")||h.set("Cache-Control",(0,r.getCacheControlHeader)(d.cacheControl));let i=d.value.status||200,j=(0,p.isNullBodyStatus)(i)?null:d.value.body;await (0,o.I)(Y,Z,new Response(j,{headers:h,status:i}));return}catch(c){if(c instanceof t.NoFallbackError||await w.onRequestError(a,c,{routerKind:"App Router",routePath:O,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),Q)throw c;if(b.headersSent){if(d){let a=c instanceof Error?c:Error("Unknown app route error");d.recordException(a),d.setStatus({code:h.SpanStatusCode.ERROR,message:a.message}),d.setAttribute("error.type",a.name)}b.writableEnded||b.destroyed||b.end()}else await (0,o.I)(Y,Z,new Response(null,{status:500}));return}finally{(()=>{if(!d)return;let a=b.statusCode;d.setAttributes({"http.status_code":a,"next.rsc":!1}),a&&a>=500&&(d.setStatus({code:h.SpanStatusCode.ERROR}),d.setAttribute("error.type",a.toString()));let c=T.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==m.BaseServerSpan.handleRequest)return console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let e=c.get("next.route")||O,f=`${S} ${e}`;d.setAttributes({"next.route":e,"http.route":e,"next.span_name":f}),d.updateName(f),y&&y!==d&&(y.setAttribute("http.route",e),y.updateName(f))})()}})(x)})(a,b,c,d,!1,f,x))}},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},63739:(a,b)=>{Object.defineProperty(b,"__esModule",{value:!0});var c={HTTP_METHODS:function(){return e},isHTTPMethod:function(){return f},isNullBodyStatus:function(){return g}};for(var d in c)Object.defineProperty(b,d,{enumerable:!0,get:c[d]});let e=["GET","HEAD","OPTIONS","POST","PUT","DELETE","PATCH"];function f(a){return e.includes(a)}function g(a){return 204===a||205===a||304===a}},69465:(a,b,c)=>{c.r(b),c.d(b,{GET:()=>i});var d=c(23211),e=c(93061),f=c(41916),g=c(87969);let h=new Set(["SUPER_ADMIN","ADMIN","BRANCH_MANAGER","WAREHOUSE_SUPERVISOR","SALES_STAFF"]);async function i(a,{params:b}){try{let a=await (0,f.getServerSession)(g.authOptions);if(!a?.user)return new d.NextResponse("Bu belgeyi g\xf6r\xfcnt\xfclemek i\xe7in oturum a\xe7manız gerekmektedir.",{status:401});let c=String(a.user?.role||"").toUpperCase(),i=String(a.user.email||"").trim().toLowerCase(),j=h.has(c),{id:k}=await b,l=await e.prisma.despatchAdvice.findUnique({where:{id:k},include:{customerAccount:!0,lines:{include:{product:!0}}}});if(!l)return new d.NextResponse("İrsaliye bulunamadı.",{status:404});let m=String(l.customerAccount?.email||"").trim().toLowerCase();if(!j&&(!i||m!==i))return new d.NextResponse("Bu irsaliyeyi g\xf6r\xfcnt\xfcleme yetkiniz bulunmamaktadır.",{status:403});let n=await e.prisma.cMSData.findUnique({where:{id:"singleton"}}),o=a=>String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),p=l.customerAccount,q=p?{...p,name:o(p.name),address:o(p.address),taxOffice:o(p.taxOffice),taxId:o(p.taxId),phone:o(p.phone),email:o(p.email)}:null,r=new Date(l.issueDate).toLocaleDateString("tr-TR"),s=new Date(l.issueDate).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),t=new Date(l.actualDespatchDate).toLocaleDateString("tr-TR"),u=`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Sevk İrsaliyesi - ${l.despatchNo}</title>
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
      border: 1.5px solid #e6dccf;
      border-top: 7px solid #6b1d2f;
      padding: 24px;
      position: relative;
      background: #ffffff;
    }
    /* GIB Watermark (inline, never overlaps signature boxes) */
    .gib-stamp {
      display: inline-block;
      border: 2px dashed #c5a059;
      color: #6b1d2f;
      background: #faf6ef;
      padding: 8px 14px;
      transform: rotate(-3deg);
      font-weight: 900;
      text-align: center;
      border-radius: 6px;
      opacity: 0.9;
      font-size: 10px;
      letter-spacing: 1px;
    }
    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 18px;
      padding: 14px;
      background: #faf6ef;
      border: 1px solid #e8dfd1;
      border-bottom: 2.5px solid #6b1d2f;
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
      font-size: 20px;
      font-weight: 900;
      color: #6b1d2f;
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
      color: #6b1d2f;
      border-bottom: 1px solid #eadfd0;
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
      background: #6b1d2f;
      color: #faf6ef;
      border-bottom: 2px solid #c5a059;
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
      background: #faf6ef;
      border: 1px solid #c5a059;
      color: #6b1d2f;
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
      border: 2px solid #6b1d2f;
      background: #faf6ef;
      border-radius: 6px;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 900;
      color: #6b1d2f;
    }
    .total-box span { color: #9b7634; font-size: 16px; }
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

    \x3c!-- Header --\x3e
    <div class="header">
      <div class="company-logo">
        ${n?.logoUrl?`<img src="${n.logoUrl}" alt="${n.siteName||"PEKEFE"}" />`:""}
        <div class="company-name">${n?.companyName||"PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER"}</div>
        <div class="company-info">
          ${n?.contactAddress?.replace(/\n/g,"<br>")||"\xc7amlıca Mah. No:00<br>İspir / ERZURUM"}<br>
          Tel: ${n?.contactPhone||"+90 534 270 91 40"} | E-Posta: ${n?.contactEmail||"info@pekefe.com"}<br>
          VKN: ${n?.companyTaxNo||"3250088534"}
        </div>
      </div>

      <div class="doc-info">
        <div class="doc-title">Sevk İrsaliyesi</div>
        <div class="doc-subtitle">e-İrsaliye (GİB Entegre)</div>
        <table class="meta-table">
          <tr><td class="lbl">İrsaliye No:</td><td class="val">${l.despatchNo}</td></tr>
          <tr><td class="lbl">ETTN No:</td><td class="val" style="font-size:9px">${l.ettnNo.substring(0,18).toUpperCase()}…</td></tr>
          <tr><td class="lbl">D\xfczenleme Tarihi:</td><td class="val">${r} ${s}</td></tr>
          <tr><td class="lbl">Sevk Tarihi:</td><td class="val">${t}</td></tr>
          <tr><td class="lbl">Durum:</td><td class="val" style="color:#27ae60">${l.status}</td></tr>
        </table>
      </div>
    </div>

    \x3c!-- Parties --\x3e
    <div class="parties">
      <div class="party-box">
        <div class="party-title">📦 G\xf6nderen (Satıcı)</div>
        <div class="party-name">${n?.companyName||"PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER"}</div>
        <div class="party-detail">
          ${n?.contactAddress?.replace(/\n/g,"<br>")||"\xc7amlıca Mah.<br>İspir / ERZURUM"}<br>
          VKN: ${n?.companyTaxNo||"3250088534"}<br>
          Tel: ${n?.contactPhone||"+90 534 270 91 40"}
        </div>
      </div>
      <div class="party-box">
        <div class="party-title">🏢 Alıcı (M\xfcşteri)</div>
        <div class="party-name">${q?.cariTipi==="KURUMSAL"?q?.name||`${q?.ad||""} ${q?.soyad||""}`.trim():`${q?.ad||""} ${q?.soyad||""}`.trim()||"M\xfcşteri"}</div>
        <div class="party-detail">
          ${q?.address?q.address.replace(/\n/g,"<br>"):"—"}<br>
          ${q?.taxNo?`VKN/TCKN: ${q.taxNo}<br>`:""}
          ${q?.taxOffice?`Vergi Dairesi: ${q.taxOffice}<br>`:""}
          Tel: ${q?.phone||"—"} | E-Posta: ${q?.email||"—"}
        </div>
      </div>
    </div>

    \x3c!-- Transport Info --\x3e
    ${l.carrierId||l.driverName||l.licensePlate?`
    <div class="transport-box">
      <div class="section-title">🚛 Taşıma Bilgileri</div>
      <div class="transport-grid">
        <div>
          <div class="t-lbl">Taşıyıcı</div>
          <div class="t-val">${l.carrierId||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">S\xfcr\xfcc\xfc Adı</div>
          <div class="t-val">${l.driverName||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">TC Kimlik No</div>
          <div class="t-val">${l.driverIdentityNo||"—"}</div>
        </div>
        <div>
          <div class="t-lbl">Plaka</div>
          <div class="t-val">${l.licensePlate||"—"}</div>
        </div>
      </div>
    </div>
    `:""}

    \x3c!-- Line Items --\x3e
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
        ${l.lines.map((a,b)=>{let c=a.product?.name||"—",d=a.product?.attributes&&"object"==typeof a.product.attributes?a.product.attributes:{},e=c.match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt))\b/i),f=d?.weight||d?.gramaj||d?.unit||(e?e[1]:"Adet");return`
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

    \x3c!-- Total --\x3e
    <div class="totals-row" style="justify-content: space-between; align-items: center;">
      <div class="gib-stamp">
        GİB ONAYLI<br>
        e-İRSALİYE
      </div>
      <div class="total-box">
        Toplam Kalem Sayısı: <span>${l.lines.length}</span> &nbsp;|&nbsp;
        Toplam Adet: <span>${l.lines.reduce((a,b)=>a+b.quantity,0)}</span>
      </div>
    </div>

    \x3c!-- Signature Boxes --\x3e
    <div class="signatures">
      <div class="sig-box">G\xf6nderen İmza / Kaşe</div>
      <div class="sig-box">Taşıyıcı İmza</div>
      <div class="sig-box">Teslim Alan İmza / Kaşe</div>
    </div>

    \x3c!-- Legal Note --\x3e
    <div class="legal-note">
      Bu belge 213 sayılı V.U.K. h\xfck\xfcmlerine g\xf6re elektronik ortamda d\xfczenlenmiş Sevk İrsaliyesidir. GİB entegrasyonu ile oluşturulmuştur.<br>
      ${n?.companyName||"PEKEFE B2B"} | ${n?.contactPhone||""} | ${n?.contactEmail||""}
    </div>

    \x3c!-- Footer --\x3e
    <div class="footer">
      e-İrsaliye Altyapısı PEKEFE B2B Bulut \xc7\xf6z\xfcmleri tarafından sağlanmaktadır. | Yazılım Versiyonu: v4.2.1-prod
    </div>

  </div>

  \x3c!-- Print Toolbar (hidden on print) --\x3e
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
  \x3c!-- Spacer for toolbar --\x3e
  <div id="print-spacer" style="height:52px;"></div>

  <script>
    window.onload = () => {
      document.title = "İrsaliye - ${l.despatchNo}";
      // Auto-trigger print dialog after short delay so page renders fully
      setTimeout(() => { window.print(); }, 400);
    };
  <\/script>
</body>
</html>`;return new d.NextResponse(u,{headers:{"Content-Type":"text/html; charset=utf-8"}})}catch(a){return console.error("İrsaliye PDF hatası:",a),new d.NextResponse("İrsaliye oluşturulamadı: "+a.message,{status:500})}}},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},79428:a=>{a.exports=require("buffer")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},92280:(a,b,c)=>{Object.defineProperty(b,"I",{enumerable:!0,get:function(){return i}});let d=c(28208),e=c(47617),f=c(62018),g=["content-length","content-encoding","transfer-encoding"],h=()=>{};async function i(a,b,c,i){if((0,d.isNodeNextResponse)(b)){var j;b.statusCode=c.status,b.statusMessage=c.statusText;let d=["set-cookie","www-authenticate","proxy-authenticate","vary"];null==(j=c.headers)||j.forEach((a,c)=>{if("x-middleware-set-cookie"!==c.toLowerCase()&&!g.includes(c))if("set-cookie"===c.toLowerCase())for(let d of(0,f.splitCookiesString)(a))b.appendHeader(c,d);else{let e=b.hasHeader(c);(d.includes(c.toLowerCase())||!e)&&b.appendHeader(c,a)}});let{originalResponse:k}=b;if(c.body&&"HEAD"!==a.method)await (0,e.pipeToNodeResponse)(c.body,k,i);else{if(c.body)try{c.body.cancel().catch(h)}catch{}k.end()}}}},94735:a=>{a.exports=require("events")}};var b=require("../../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[7266,5592,4013,5573,8914,3061,3365],()=>b(b.s=52267));module.exports=c})();