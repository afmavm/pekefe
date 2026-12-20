"use strict";(()=>{var a={};a.id=5312,a.ids=[5312],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},1932:a=>{a.exports=require("url")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},11723:a=>{a.exports=require("querystring")},12412:a=>{a.exports=require("assert")},14985:a=>{a.exports=require("dns")},16698:a=>{a.exports=require("node:async_hooks")},21820:a=>{a.exports=require("os")},27910:a=>{a.exports=require("stream")},28354:a=>{a.exports=require("util")},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},34631:a=>{a.exports=require("tls")},40610:a=>{a.exports=require("node:dns")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},55591:a=>{a.exports=require("https")},57975:a=>{a.exports=require("node:util")},60435:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>I,patchFetch:()=>H,routeModule:()=>D,serverHooks:()=>G,workAsyncStorage:()=>E,workUnitAsyncStorage:()=>F});var d={};c.r(d),c.d(d,{POST:()=>C});var e=c(19225),f=c(84006),g=c(8317),h=c(99373),i=c(34775),j=c(24235),k=c(261),l=c(54365),m=c(90771),n=c(73461),o=c(67798),p=c(92280),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(37527),v=c(23211),w=c(93061),x=c(61288),y=c(66814),z=c(78796),A=c(22035),B=c(28329);async function C(a){let b=await (0,A.ZT)();if(!b.authorized)return b.response;try{let{orderId:b,type:c}=await a.json(),d=c||"e-Fatura",e=null;try{e=await (0,w.w)(w.prisma.order.findUnique({where:{id:b},include:{currentAccount:!0}}),2500,null)}catch(a){}if(!e){let a=(0,B.readLocalOrders)().find(a=>a.id===b||a.orderNumber===b);a&&(e={id:a.id,date:a.date,total:{toNumber:()=>Number(a.amount||a.total||0)},summary:a.summary,type:a.type||"B2C",currentAccount:{name:a.client,taxNo:a.taxId,taxOffice:a.taxOffice,address:a.address,email:a.email,phone:a.phone}})}if(!e)return v.NextResponse.json({error:"Sipariş bulunamadı."},{status:404});let f=[];try{f=await (0,w.w)(w.prisma.order.findMany({orderBy:{date:"asc"}}),2e3,[])}catch(a){}f.length||(f=(0,B.readLocalOrders)());let g=e.date?new Date(e.date).getFullYear():new Date().getFullYear(),h=f.findIndex(a=>a.id===e.id)+1,i=String(h).padStart(4,"0"),j=e.id.replace(/^ORD-/,""),k=(j.length>8?j.slice(-8):j).toUpperCase(),l=`${g}-${k}-${i}`,m=e.date?new Date(e.date).toISOString().split("T")[0]:new Date().toISOString().split("T")[0],n=(0,z.A)(),o=`NEX${new Date().getFullYear()}${Math.floor(9e8*Math.random()+1e8)}`,p="PEKEFE İSPİR Y\xd6RESEL \xdcR\xdcNLER",q="3250088534",r="İspir Vergi Dairesi",s="\xc7amlıca Mah. No:00 İspir / Erzurum";try{let a=await w.prisma.cMSData.findUnique({where:{id:"singleton"}});if(a){if(a.companyName&&a.companyName.trim().startsWith("{"))try{let b=JSON.parse(a.companyName);p=b.name||p,q=b.vkn||q,r=b.taxOffice||r}catch(a){}else a.companyName?p=a.companyName:a.siteName&&(p=`${a.siteName.toUpperCase()} LİMİTED ŞİRKETİ`);a.contactAddress&&(s=a.contactAddress)}}catch(a){}let t=(0,B.readLocalOrders)().find(a=>a.id===e.id||a.orderNumber===e.id),u="function"==typeof e.total?.toNumber?e.total.toNumber():Number(e.total||0),A=Math.max(0,"function"==typeof e.shippingFee?.toNumber?e.shippingFee.toNumber():Number(e.shippingFee??t?.shippingFee??0)),C=await (0,y.sh)(e.summary||t?.summary||"",u,t?.items,A),D=C.length>0?C.map(a=>({name:a.name,quantity:a.quantity,unitCode:"C62",price:a.price,taxRate:a.taxRate})):[{name:e.summary||"PEKEFE Sipariş İ\xe7eriği",quantity:1,unitCode:"C62",price:Math.round(Math.max(0,u-A)/1.01*100)/100,taxRate:1},...A>0?[{name:"Kargo / Sevkiyat Bedeli",quantity:1,unitCode:"C62",price:Math.round(A/1.2*100)/100,taxRate:20}]:[]],E=Math.round(100*D.reduce((a,b)=>a+b.price*b.quantity*(b.taxRate/100),0))/100,F={id:o,uuid:n,issueDate:new Date().toISOString().split("T")[0],issueTime:new Date().toLocaleTimeString("tr-TR"),invoiceTypeCode:"e-İrsaliye"===d?"SEVK":"SATIS",currencyCode:"TRY",orderNumber:l,orderDate:m,supplier:{name:p,taxId:q,taxOffice:r,address:s,city:"Erzurum",country:"T\xfcrkiye"},customer:{name:e.currentAccount.name,taxId:e.currentAccount.taxId||"2222222222",taxOffice:e.currentAccount.taxOffice||"Vergi Dairesi",address:e.currentAccount.address||"M\xfcşteri Adres Bilgisi Kayıtlı Değil",city:"İstanbul",country:"T\xfcrkiye"},items:D},G=(0,x.K)(F),{savedInvoice:H}=await w.prisma.$transaction(async a=>{let c=await a.invoice.create({data:{id:o,orderId:e.id,currentAccountId:e.currentAccountId,date:new Date,dueDate:new Date(Date.now()+6048e5),totalAmount:e.total,taxAmount:E,status:"G\xf6nderildi",type:d,externalLink:`/api/invoices/download/${o}`,items:JSON.stringify(F.items)}});"e-İrsaliye"!==d&&await a.currentAccount.update({where:{id:e.currentAccountId},data:{balance:{increment:e.total}}});let f="Satış Faturası";return"e-Arşiv"===d?f="e-Arşiv Satış Faturası":"e-İrsaliye"===d&&(f="Sevk İrsaliyesi"),await a.transaction.create({data:{currentAccountId:e.currentAccountId,type:f,amount:"e-İrsaliye"===d?0:e.total,description:`Sipariş #${l} i\xe7in ${d} oluşturuldu. Document ID: ${o}`,date:new Date}}),await a.order.update({where:{id:b},data:{status:"Kargolandı"}}),{savedInvoice:c}},{maxWait:1e4,timeout:3e4});return v.NextResponse.json({success:!0,invoiceId:H.id,xml:G})}catch(a){return console.error("Invoice Generation Error:",a),v.NextResponse.json({error:"Fatura oluşturulurken bir hata oluştu."},{status:500})}}let D=new e.AppRouteRouteModule({definition:{kind:f.RouteKind.APP_ROUTE,page:"/api/invoices/generate/route",pathname:"/api/invoices/generate",filename:"route",bundlePath:"app/api/invoices/generate/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\invoices\\generate\\route.ts",nextConfigOutput:"",userland:d,...{}}),{workAsyncStorage:E,workUnitAsyncStorage:F,serverHooks:G}=D;function H(){return(0,g.patchFetch)({workAsyncStorage:E,workUnitAsyncStorage:F})}async function I(a,b,c){c.requestMeta&&(0,h.setRequestMeta)(a,c.requestMeta),D.isDev&&(0,h.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/invoices/generate/route";"/index"===d&&(d="/");let e=await D.prepare(a,b,{srcPage:d,multiZoneDraftMode:!1});if(!e)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:g,deploymentId:v,params:w,nextConfig:x,parsedUrl:y,isDraftMode:z,prerenderManifest:A,routerServerContext:B,isOnDemandRevalidate:C,revalidateOnlyGenerated:E,resolvedPathname:F,clientReferenceManifest:G,serverActionsManifest:H}=e,I=(0,k.normalizeAppPath)(d),J=!!(A.dynamicRoutes[I]||A.routes[F]),K=async()=>((null==B?void 0:B.render404)?await B.render404(a,b,y,!1):b.end("This page could not be found"),null);if(J&&!z){let a=!!A.routes[F],b=A.dynamicRoutes[I];if(b&&!1===b.fallback&&!a){if(x.adapterPath)return await K();throw new t.NoFallbackError}}let L=null;!J||D.isDev||z||(L="/index"===(L=F)?"/":L);let M=!0===D.isDev||!J,N=J&&!M;H&&G&&(0,j.setManifestsSingleton)({page:d,clientReferenceManifest:G,serverActionsManifest:H});let O=a.method||"GET",P=(0,i.getTracer)(),Q=P.getActiveScopeSpan(),R=!!(null==B?void 0:B.isWrappedByNextServer),S=!!(0,h.getRequestMeta)(a,"minimalMode"),T=(0,h.getRequestMeta)(a,"incrementalCache")||await D.getIncrementalCache(a,x,A,S);null==T||T.resetRequestCache(),globalThis.__incrementalCache=T;let U={params:w,previewProps:A.preview,renderOpts:{experimental:{authInterrupts:!!x.experimental.authInterrupts},cacheComponents:!!x.cacheComponents,supportsDynamicResponse:M,incrementalCache:T,cacheLifeProfiles:x.cacheLife,waitUntil:c.waitUntil,onClose:a=>{b.on("close",a)},onAfterTaskError:void 0,onInstrumentationRequestError:(b,c,d,e)=>D.onRequestError(a,b,d,e,B)},sharedContext:{buildId:g,deploymentId:v}},V=new l.NodeNextRequest(a),W=new l.NodeNextResponse(b),X=m.NextRequestAdapter.fromNodeNextRequest(V,(0,m.signalFromNodeResponse)(b));try{let e,g=async a=>D.handle(X,U).finally(()=>{if(!a)return;a.setAttributes({"http.status_code":b.statusCode,"next.rsc":!1});let c=P.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==n.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let f=c.get("next.route");if(f){let b=`${O} ${f}`;a.setAttributes({"next.route":f,"http.route":f,"next.span_name":b}),a.updateName(b),e&&e!==a&&(e.setAttribute("http.route",f),e.updateName(b))}else a.updateName(`${O} ${d}`)}),h=async e=>{var h,i;let j=async({previousCacheEntry:f})=>{try{if(!S&&C&&E&&!f)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=await g(e);a.fetchMetrics=U.renderOpts.fetchMetrics;let h=U.renderOpts.pendingWaitUntil;h&&c.waitUntil&&(c.waitUntil(h),h=void 0);let i=U.renderOpts.collectedTags;if(!J)return await (0,p.I)(V,W,d,U.renderOpts.pendingWaitUntil),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);i&&(b[s.NEXT_CACHE_TAGS_HEADER]=i),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==U.renderOpts.collectedRevalidate&&!(U.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&U.renderOpts.collectedRevalidate,e=void 0===U.renderOpts.collectedExpire||U.renderOpts.collectedExpire>=s.INFINITE_CACHE?void 0:U.renderOpts.collectedExpire;return{value:{kind:u.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==f?void 0:f.isStale)&&await D.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),b}},k=await D.handleResponse({req:a,nextConfig:x,cacheKey:L,routeKind:f.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:A,isRoutePPREnabled:!1,isOnDemandRevalidate:C,revalidateOnlyGenerated:E,responseGenerator:j,waitUntil:c.waitUntil,isMinimalMode:S});if(!J)return null;if((null==k||null==(h=k.value)?void 0:h.kind)!==u.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==k||null==(i=k.value)?void 0:i.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});S||b.setHeader("x-nextjs-cache",C?"REVALIDATED":k.isMiss?"MISS":k.isStale?"STALE":"HIT"),z&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let l=(0,q.fromNodeOutgoingHttpHeaders)(k.value.headers);return S&&J||l.delete(s.NEXT_CACHE_TAGS_HEADER),!k.cacheControl||b.getHeader("Cache-Control")||l.get("Cache-Control")||l.set("Cache-Control",(0,r.getCacheControlHeader)(k.cacheControl)),await (0,p.I)(V,W,new Response(k.value.body,{headers:l,status:k.value.status||200})),null};R&&Q?await h(Q):(e=P.getActiveScopeSpan(),await P.withPropagatedContext(a.headers,()=>P.trace(n.BaseServerSpan.handleRequest,{spanName:`${O} ${d}`,kind:i.SpanKind.SERVER,attributes:{"http.method":O,"http.target":a.url}},h),void 0,!R))}catch(b){if(b instanceof t.NoFallbackError||await D.onRequestError(a,b,{routerKind:"App Router",routePath:I,routeType:"route",revalidateReason:(0,o.c)({isStaticGeneration:N,isOnDemandRevalidate:C})},!1,B),J)throw b;return await (0,p.I)(V,W,new Response(null,{status:500})),null}}},61288:(a,b,c)=>{c.d(b,{K:()=>d});function d(a){let b=a.items.reduce((a,b)=>a+b.price*b.quantity*b.taxRate/100,0),c=a.items.reduce((a,b)=>a+b.price*b.quantity,0),d=c+b,e=a.orderNumber?`
    <cac:OrderReference>
        <cbc:ID>${a.orderNumber}</cbc:ID>
        <cbc:IssueDate>${a.orderDate||a.issueDate}</cbc:IssueDate>
    </cac:OrderReference>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2 http://www.oasis-open.org/committees/ubl/schema/xsd/UBL-Invoice-2.1.xsd">
    <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
    <cbc:CustomizationID>TR1.2</cbc:CustomizationID>
    <cbc:ProfileID>TEMELFATURA</cbc:ProfileID>
    <cbc:ID>${a.id}</cbc:ID>
    <cbc:UUID>${a.uuid}</cbc:UUID>
    <cbc:IssueDate>${a.issueDate}</cbc:IssueDate>
    <cbc:IssueTime>${a.issueTime}</cbc:IssueTime>
    <cbc:InvoiceTypeCode>${a.invoiceTypeCode}</cbc:InvoiceTypeCode>
    <cbc:DocumentCurrencyCode>${a.currencyCode}</cbc:DocumentCurrencyCode>${e}
    
    <cac:AccountingSupplierParty>
        <cac:Party>
            <cbc:WebsiteURI>https://www.pekefe.com</cbc:WebsiteURI>
            <cac:PartyIdentification>
                <cbc:ID schemeID="VKN">${a.supplier.taxId}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyName>
                <cbc:Name>${a.supplier.name}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                <cbc:StreetName>${a.supplier.address}</cbc:StreetName>
                <cbc:CityName>${a.supplier.city}</cbc:CityName>
                <cbc:Country>
                    <cbc:Name>${a.supplier.country}</cbc:Name>
                </cbc:Country>
            </cac:PostalAddress>
            <cac:PartyTaxScheme>
                <cac:TaxScheme>
                    <cbc:Name>${a.supplier.taxOffice}</cbc:Name>
                </cac:TaxScheme>
            </cac:PartyTaxScheme>
        </cac:Party>
    </cac:AccountingSupplierParty>

    <cac:AccountingCustomerParty>
        <cac:Party>
            <cac:PartyIdentification>
                <cbc:ID schemeID="VKN">${a.customer.taxId}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyName>
                <cbc:Name>${a.customer.name}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                <cbc:StreetName>${a.customer.address}</cbc:StreetName>
                <cbc:CityName>${a.customer.city}</cbc:CityName>
                <cbc:Country>
                    <cbc:Name>${a.customer.country}</cbc:Name>
                </cbc:Country>
            </cac:PostalAddress>
        </cac:Party>
    </cac:AccountingCustomerParty>

    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="${a.currencyCode}">${b.toFixed(2)}</cbc:TaxAmount>
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="${a.currencyCode}">${c.toFixed(2)}</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="${a.currencyCode}">${b.toFixed(2)}</cbc:TaxAmount>
            <cac:TaxCategory>
                <cac:TaxScheme>
                    <cbc:Name>KDV</cbc:Name>
                    <cbc:TaxTypeCode>0015</cbc:TaxTypeCode>
                </cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>
    </cac:TaxTotal>

    <cac:LegalMonetaryTotal>
        <cbc:LineExtensionAmount currencyID="${a.currencyCode}">${c.toFixed(2)}</cbc:LineExtensionAmount>
        <cbc:TaxExclusiveAmount currencyID="${a.currencyCode}">${c.toFixed(2)}</cbc:TaxExclusiveAmount>
        <cbc:TaxInclusiveAmount currencyID="${a.currencyCode}">${d.toFixed(2)}</cbc:TaxInclusiveAmount>
        <cbc:PayableAmount currencyID="${a.currencyCode}">${d.toFixed(2)}</cbc:PayableAmount>
    </cac:LegalMonetaryTotal>

    ${a.items.map((b,c)=>`
    <cac:InvoiceLine>
        <cbc:ID>${c+1}</cbc:ID>
        <cbc:InvoicedQuantity unitCode="${b.unitCode}">${b.quantity}</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="${a.currencyCode}">${(b.price*b.quantity).toFixed(2)}</cbc:LineExtensionAmount>
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="${a.currencyCode}">${(b.price*b.quantity*b.taxRate/100).toFixed(2)}</cbc:TaxAmount>
        </cac:TaxTotal>
        <cac:Item>
            <cbc:Name>${b.name}</cbc:Name>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="${a.currencyCode}">${b.price.toFixed(2)}</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>
    `).join("")}
</Invoice>`}},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},74075:a=>{a.exports=require("zlib")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},78796:(a,b,c)=>{c.d(b,{A:()=>f});let d=new Uint8Array(16),e=[];for(let a=0;a<256;++a)e.push((a+256).toString(16).slice(1));let f=function(a,b,c){return b||a||!crypto.randomUUID?function(a,b,c){let f=(a=a||{}).random??a.rng?.()??crypto.getRandomValues(d);if(f.length<16)throw Error("Random bytes length must be >= 16");if(f[6]=15&f[6]|64,f[8]=63&f[8]|128,b){if((c=c||0)<0||c+16>b.length)throw RangeError(`UUID byte range ${c}:${c+15} is out of buffer bounds`);for(let a=0;a<16;++a)b[c+a]=f[a];return b}return function(a,b=0){return(e[a[b+0]]+e[a[b+1]]+e[a[b+2]]+e[a[b+3]]+"-"+e[a[b+4]]+e[a[b+5]]+"-"+e[a[b+6]]+e[a[b+7]]+"-"+e[a[b+8]]+e[a[b+9]]+"-"+e[a[b+10]]+e[a[b+11]]+e[a[b+12]]+e[a[b+13]]+e[a[b+14]]+e[a[b+15]]).toLowerCase()}(f)}(a,b,c):crypto.randomUUID()}},79428:a=>{a.exports=require("buffer")},79646:a=>{a.exports=require("child_process")},81630:a=>{a.exports=require("http")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")},91645:a=>{a.exports=require("net")},94735:a=>{a.exports=require("events")}};var b=require("../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[3445,5592,4013,5573,8914,9663,3061,3365,4135,7325],()=>b(b.s=60435));module.exports=c})();