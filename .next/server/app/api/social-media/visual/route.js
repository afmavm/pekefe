"use strict";(()=>{var a={};a.id=3495,a.ids=[3495],a.modules={261:a=>{a.exports=require("next/dist/shared/lib/router/utils/app-paths")},1708:a=>{a.exports=require("node:process")},3295:a=>{a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},7066:a=>{a.exports=require("node:tty")},8128:a=>{a.exports=require("next/dist/server/runtime-reacts.external.js")},10846:a=>{a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},16698:a=>{a.exports=require("node:async_hooks")},19121:a=>{a.exports=require("next/dist/server/app-render/action-async-storage.external.js")},23801:(a,b,c)=>{c.a(a,async(a,d)=>{try{c.r(b),c.d(b,{GET:()=>v,dynamic:()=>x,runtime:()=>w});var e=c(23211),f=c(86267),g=c(23899),h=c(7744),i=c(42482),j=c(29021),k=c.n(j),l=c(33873),m=c.n(l),n=a([i]);i=(n.then?(await n)():n)[0];let w="nodejs",x="force-dynamic",y={"ig-post":{width:1080,height:1350},"ig-story-1":{width:1080,height:1920},"ig-story-2":{width:1080,height:1920},"ig-story-3":{width:1080,height:1920},"ig-reels":{width:1080,height:1920},"fb-post":{width:1200,height:630},"wa-card":{width:1080,height:1080},"yt-shorts":{width:1080,height:1920},"gbp-post":{width:1200,height:900}},z=[{name:"Kestane Editoryal",isLight:!1,bgStart:"#3A261B",bgMid:"#493326",bgEnd:"#241710",cardBg:"rgba(26, 17, 12, 0.42)",cardStroke:"rgba(197, 139, 50, 0.36)",hairline:"rgba(242, 235, 221, 0.20)",titleColor:"#F2EBDD",subColor:"#E5D8C5",accentBg:"#C58B32",accentText:"#241710",pillBg:"rgba(242, 235, 221, 0.10)",pillText:"#F5D89B",ctaBg:"#F2EBDD",ctaText:"#493326",footerText:"#E8C57B",imgBorder:"rgba(197, 139, 50, 0.48)",pedestalBg:"#FBF7EE",glowColor:"#C58B32"},{name:"Keten Kremi",isLight:!0,bgStart:"#F9F5EC",bgMid:"#F2EBDD",bgEnd:"#E8DBC5",cardBg:"#FDFBF6",cardStroke:"rgba(73, 51, 38, 0.14)",hairline:"rgba(182, 154, 118, 0.42)",titleColor:"#493326",subColor:"#5B4A3F",accentBg:"#C58B32",accentText:"#FFFFFF",pillBg:"rgba(73, 51, 38, 0.07)",pillText:"#493326",ctaBg:"#493326",ctaText:"#F2EBDD",footerText:"#493326",imgBorder:"rgba(182, 154, 118, 0.55)",pedestalBg:"#FFFFFF",glowColor:"#C58B32"},{name:"Koyu Antrasit",isLight:!1,bgStart:"#1C1D1B",bgMid:"#292A28",bgEnd:"#141513",cardBg:"rgba(255, 255, 255, 0.05)",cardStroke:"rgba(197, 139, 50, 0.34)",hairline:"rgba(182, 154, 118, 0.24)",titleColor:"#F2EBDD",subColor:"#D8D0C4",accentBg:"#C58B32",accentText:"#1C1D1B",pillBg:"rgba(197, 139, 50, 0.15)",pillText:"#F3D28F",ctaBg:"#C58B32",ctaText:"#1C1D1B",footerText:"#C58B32",imgBorder:"rgba(197, 139, 50, 0.46)",pedestalBg:"#F9F5EC",glowColor:"#C58B32"},{name:"Toprak & Kehribar",isLight:!0,bgStart:"#CEB695",bgMid:"#B69A76",bgEnd:"#9E815D",cardBg:"rgba(242, 235, 221, 0.94)",cardStroke:"rgba(73, 51, 38, 0.20)",hairline:"rgba(73, 51, 38, 0.20)",titleColor:"#292A28",subColor:"#493326",accentBg:"#493326",accentText:"#F2EBDD",pillBg:"rgba(242, 235, 221, 0.72)",pillText:"#493326",ctaBg:"#493326",ctaText:"#F2EBDD",footerText:"#292A28",imgBorder:"rgba(73, 51, 38, 0.34)",pedestalBg:"#FBF7EE",glowColor:"#F2EBDD"},{name:"Yayla Orman",isLight:!1,bgStart:"#183024",bgMid:"#234232",bgEnd:"#102118",cardBg:"rgba(12, 26, 19, 0.46)",cardStroke:"rgba(197, 139, 50, 0.30)",hairline:"rgba(242, 235, 221, 0.18)",titleColor:"#F2EBDD",subColor:"#D9E5DC",accentBg:"#C58B32",accentText:"#183024",pillBg:"rgba(197, 139, 50, 0.18)",pillText:"#F5D494",ctaBg:"#F2EBDD",ctaText:"#234232",footerText:"#E6C17A",imgBorder:"rgba(197, 139, 50, 0.44)",pedestalBg:"#FBF7EE",glowColor:"#C58B32"}];function o(a){return String(a||"").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;").replace(/\s+/g," ").trim()}function p(a,b,c){let d=o(a);if(!d)return[];let e=d.split(" "),f=[],g="";for(let a of e){let d=g?`${g} ${a}`:a;if(d.length<=b)g=d;else if(g&&f.push(g),g=a,f.length>=c)break}if(g&&f.length<c&&f.push(g),f.length===c&&e.join(" ").length>f.join(" ").length){let a=f[c-1];f[c-1]=a.length>3?a.slice(0,b-1)+"…":a}return f}function q(a,b,c,d,e,f,g=800,h="start",i=!1){if(0===a.length)return"";let j=a.map((a,c)=>`<tspan x="${b}" dy="${0===c?0:d}">${a}</tspan>`).join("");return`<text x="${b}" y="${c}" font-family="${i||e>=36?"Georgia, DejaVu Serif, Times New Roman, serif":"DejaVu Sans, Segoe UI, Arial, Helvetica, sans-serif"}" font-size="${e}" font-weight="${g}" fill="${f}" text-anchor="${h}">${j}</text>`}function r(a){return String(a||"").replace(/\b\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?\s*(?:TL|₺)\b/gi,"").replace(/₺\s*\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?/gi,"").replace(/ayn[ıi]\s*g[üu]n\s*kargo/gi,"İspir’den \xd6zenli Paketleme").replace(/\s{2,}/g," ").trim()}async function s(a){if(a)try{let b=a.trim();if(b.startsWith("https://www.pekefe.com/")?b=b.replace("https://www.pekefe.com",""):b.startsWith("https://pekefe.com/")&&(b=b.replace("https://pekefe.com","")),b.startsWith("/api/uploads/")&&(b=b.replace(/^\/api\/uploads\//,"/uploads/")),b.startsWith("/")){let a=b.split("?")[0].replace(/^\/+/,""),c=m().join(process.cwd(),"public",a);if(k().existsSync(c)&&k().statSync(c).isFile())return k().readFileSync(c)}if(a.startsWith("http://")||a.startsWith("https://")){let b=await fetch(a,{signal:AbortSignal.timeout(4500)});if(b.ok)return Buffer.from(await b.arrayBuffer())}}catch(a){console.warn("[SOCIAL VISUAL] Product image load warning:",a)}for(let a of["premium-pekefe-kavanoz-tr.png","pekefe-dut-pekmezi-kavanoz-tr.jpg","logo.png"]){let b=m().join(process.cwd(),"public",a);if(k().existsSync(b))return k().readFileSync(b)}return null}async function t(a=56){for(let b of["logo-transparent.png","logo.png"]){let c=m().join(process.cwd(),"public",b);if(k().existsSync(c))try{let b=await (0,i.default)(c).trim().resize({height:a,fit:"inside"}).png().toBuffer({resolveWithObject:!0});return{buffer:b.data,width:b.info.width,height:b.info.height}}catch{}}return null}async function u(a,b,c,d,e){let f=Buffer.from(`<svg width="${b}" height="${c}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${b}" height="${c}" rx="${d}" ry="${d}" fill="#ffffff"/></svg>`),g=!1;try{let b=await (0,i.default)(a).ensureAlpha().resize(24,24,{fit:"fill"}).raw().toBuffer(),c=0;for(let a of[0,92,2208,2300]){let d=b[a],e=b[a+1],f=b[a+2];(b[a+3]<235||d>236&&e>234&&f>230)&&c++}c>=2&&(g=!0)}catch{g=!1}if(g){let d=Math.round(.08*b),g=Math.round(.07*c),h=Math.max(64,b-2*d),j=Math.max(64,c-2*g),k=await (0,i.default)(a).resize(h,j,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer(),l=await (0,i.default)({create:{width:b,height:c,channels:4,background:e}}).composite([{input:k,gravity:"center"}]).png().toBuffer();return(0,i.default)(l).composite([{input:f,blend:"dest-in"}]).png().toBuffer()}return(0,i.default)(a).resize(b,c,{fit:"cover",position:"centre"}).composite([{input:f,blend:"dest-in"}]).png().toBuffer()}async function v(a){try{let b,{searchParams:c}=new URL(a.url),d=c.get("packId")||"",j=c.get("template")||"",k=c.get("format")||"ig-post",l=Number(c.get("v")||c.get("variant")||0),m=Number.isFinite(l)?Math.abs(Math.floor(l)):0,n="1"===c.get("download"),v=(0,g.wu)(j),w={template:v,headline:c.get("headline")||void 0,subtitle:c.get("subtitle")||void 0,eyebrow:c.get("eyebrow")||void 0,cta:c.get("cta")||void 0,imageUrl:c.get("imageUrl")||void 0,showLogo:"0"!==c.get("showLogo")},x=await (0,f._t)(),A={id:"preview-pekefe",productId:"preview-pekefe",productName:"İspir Dut G\xfcn Pekmezi",productSlug:"ispir-dut-gun-pekmezi",productUrl:"https://www.pekefe.com",productImage:"/pekefe-dut-pekmezi-kavanoz-tr.jpg",productPrice:0,productCategory:"Dut Pekmezi",generatedBy:"template",createdAt:new Date().toISOString(),contentIntelligence:{pillar:"product_spotlight",title:"İspir Dut G\xfcn Pekmezi",hook:"Ger\xe7ek dut pekmezi boğazı yakmaz; ateşi değil, İspir g\xfcneşini taşır.",story:"Keten hasavan bezine toplanan beyaz dutların saf şırası y\xfcksek alevde kaynatılmadan İspir g\xfcneşinde sabırla yoğunlaşır.",proof:"%100 saf İspir beyaz dut şırası ve ilave şekersiz geleneksel \xfcretim.",value:"Kahvaltıda seramik veya tahta kaşıkla sade ya da tahinle sunulur.",mainCopy:"",cta:"pekefe.com",seoKeywords:["ispir dut pekmezi"],visualBrief:"",videoBrief:"",alternativeCopy:"",publishingRecommendation:"",brandBrainSources:[]},instagram:{post:{hook:"Ger\xe7ek dut pekmezi boğazı yakmaz; ateşi değil, İspir g\xfcneşini taşır.",caption:"",hashtags:["#pekefe","#ispir"],cta:"Yoruma PEKMEZ yaz, sofra rehberini g\xf6nderelim."},story:{slides:[{slideNo:1,type:"hook",headline:"Ger\xe7ek dut pekmezi neden yanık kokmaz?",body:"Y\xfcksek alevde değil İspir g\xfcneşinde sabırla yoğunlaşır.",stickerSuggestion:""},{slideNo:2,type:"benefit",headline:"%100 Saf Beyaz Dut Şırası",body:"Keten hasavan hasadı \xb7 İlave şekersiz.",stickerSuggestion:""},{slideNo:3,type:"cta",headline:"İspir Sofrası Sizi Bekliyor",body:"Detaylar pekefe.com adresinde.",stickerSuggestion:""}]},reels:{hook0_3s:"İspir g\xfcneşinde yoğunlaşan ger\xe7ek dut pekmezi",body3_15s:"Keten hasavan bezine toplanan beyaz dutların saf şırası.",cta15_25s:"Kaydet & yoruma PEKMEZ yaz",visualDirection:"",caption:"",hashtags:[]}},facebook:{hook:"Ger\xe7ek dut pekmezi boğazı yakmaz; ateşi değil, İspir g\xfcneşini taşır.",postText:"",questionForEngagement:"Kahvaltıda pekmezi nasıl tercih edersiniz?",hashtags:[],linkUrl:"https://www.pekefe.com"},whatsapp:{broadcastText:"",statusCaption:"İspir g\xfcneşinde sabırla yoğunlaşan ger\xe7ek dut g\xfcn pekmezi.",waShareUrl:""},youtube:{shortsTitle:"Ateşsiz G\xfcneş Pekmezi Sırrı",seoDescription:"",script0_30s:"",tags:[]},googleBusiness:{summary:"Erzurum İspir dut g\xfcn pekmezi.",ctaType:"LEARN_MORE",ctaUrl:"https://www.pekefe.com",localKeywords:[]},publishStatus:{}},B=x.packs.find(a=>a.id===d)||x.packs[0]||A,C={...B,productImage:w.imageUrl||B.productImage,instagram:{...B.instagram,post:{...B.instagram.post,hook:w.headline?r(w.headline):B.instagram.post.hook,cta:w.cta?r(w.cta):B.instagram.post.cta}},facebook:{...B.facebook,hook:w.headline?r(w.headline):B.facebook.hook,questionForEngagement:w.subtitle?r(w.subtitle):B.facebook.questionForEngagement}},D=k;if(v&&"desktop-mobile-split"===v.layoutKind)b=await async function(a,b,c,d){let{width:e,height:f}=b,g=z[c%z.length],j=await s(d.imageUrl||a.productImage),k=!1!==d.showLogo?await t(42):null,l=(0,h.$l)(a.productName,a.productCategory),m=r(d.headline||a.contentIntelligence?.hook||a.instagram?.post?.hook||a.productName),n=o(d.eyebrow||b.defaultEyebrow).toUpperCase(),v=o(r(d.cta||`Yoruma "${l.keyword}" yaz`)),w=p(m,26,2),x=[];k&&x.push({input:k.buffer,left:68,top:44});let y=o((a.productSlug||"ispir-lezzetleri").slice(0,28)),A=`
    <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${g.bgStart}"/>
          <stop offset="52%" stop-color="${g.bgMid}"/>
          <stop offset="100%" stop-color="${g.bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="${e}" height="${f}" fill="url(#bg)"/>
      <rect x="26" y="26" width="${e-52}" height="${f-52}" rx="28" fill="none" stroke="${g.hairline}" stroke-width="1.5"/>

      \x3c!-- Top Pill Strip (Desktop + Mobile Build Header) --\x3e
      <rect x="200" y="48" width="144" height="34" rx="17" fill="${g.pillBg}" stroke="${g.cardStroke}" stroke-width="1"/>
      <text x="272" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${g.pillText}" text-anchor="middle">DOĞAL \xdcRETİM</text>
      <rect x="356" y="48" width="136" height="34" rx="17" fill="${g.pillBg}" stroke="${g.cardStroke}" stroke-width="1"/>
      <text x="424" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${g.pillText}" text-anchor="middle">WEB + MOBİL</text>
      <rect x="504" y="48" width="136" height="34" rx="17" fill="${g.pillBg}" stroke="${g.cardStroke}" stroke-width="1"/>
      <text x="572" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${g.pillText}" text-anchor="middle">İSPİR 2014</text>

      <rect x="780" y="46" width="232" height="38" rx="19" fill="${g.accentBg}"/>
      <text x="896" y="71" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="900" fill="${g.accentText}" text-anchor="middle">@pekefeispir</text>

      \x3c!-- Centered Showcase Capsule --\x3e
      <rect x="310" y="108" width="460" height="48" rx="24" fill="${g.cardBg}" stroke="${g.cardStroke}" stroke-width="1.5"/>
      <circle cx="348" cy="132" r="7" fill="${g.accentBg}"/>
      <text x="556" y="139" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="900" fill="${g.titleColor}" text-anchor="middle" letter-spacing="1.6">${n.slice(0,30)}</text>

      \x3c!-- UPPER DESKTOP BROWSER FRAME --\x3e
      <rect x="96" y="182" width="888" height="492" rx="26" fill="${g.cardBg}" stroke="${g.imgBorder}" stroke-width="2"/>
      <rect x="96" y="182" width="888" height="58" rx="26" fill="${g.pillBg}"/>
      <circle cx="136" cy="211" r="7" fill="${g.accentBg}"/>
      <circle cx="160" cy="211" r="7" fill="${g.hairline}"/>
      <circle cx="184" cy="211" r="7" fill="${g.hairline}"/>
      <rect x="290" y="196" width="500" height="30" rx="15" fill="${g.bgMid}" stroke="${g.cardStroke}" stroke-width="1"/>
      <text x="540" y="216" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="${g.subColor}" text-anchor="middle">pekefe.com/urun/${y}</text>
      <rect x="${116}" y="${272}" width="${848}" height="${364}" rx="16" fill="none" stroke="${g.hairline}" stroke-width="1"/>

      \x3c!-- Left & Right Editorial Callouts flanking Mobile Device --\x3e
      <text x="68" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${g.footerText}">\xdcretimden Sofraya</text>
      <text x="68" y="868" font-family="Georgia, DejaVu Serif, serif" font-size="42" font-weight="700" fill="${g.titleColor}">KATKISIZ</text>
      <text x="68" y="902" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="600" fill="${g.subColor}">%0 İlave Şeker &amp; Glikoz</text>

      \x3c!-- Tilted Keyword Comment Sticker Card --\x3e
      <g transform="translate(68 955) rotate(-4)">
        <rect x="0" y="0" width="268" height="148" rx="24" fill="${g.ctaBg}" stroke="${g.accentBg}" stroke-width="3"/>
        <circle cx="34" cy="34" r="9" fill="${g.accentBg}"/>
        <text x="54" y="40" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="900" fill="${g.ctaText}" letter-spacing="1.4">YORUMA YAZ</text>
        <rect x="24" y="58" width="220" height="46" rx="14" fill="${g.accentBg}"/>
        <text x="134" y="89" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="900" fill="${g.accentText}" text-anchor="middle">“${o(l.keyword)}”</text>
        <text x="134" y="130" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="${g.ctaText}" text-anchor="middle">${v.slice(0,28)}</text>
      </g>

      <text x="1012" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${g.footerText}" text-anchor="end">Coğrafi Miras</text>
      <text x="1012" y="868" font-family="Georgia, DejaVu Serif, serif" font-size="40" font-weight="700" fill="${g.titleColor}" text-anchor="end">2200M</text>
      <text x="1012" y="902" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="600" fill="${g.subColor}" text-anchor="end">Erzurum \xb7 İspir Yaylası</text>

      <rect x="746" y="968" width="266" height="96" rx="20" fill="${g.cardBg}" stroke="${g.cardStroke}" stroke-width="1.2"/>
      <text x="879" y="1008" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${g.footerText}" text-anchor="middle" letter-spacing="1.4">İŞLETME KAYIT NO</text>
      <text x="879" y="1044" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="900" fill="${g.titleColor}" text-anchor="middle">TR-25-K-006126</text>

      \x3c!-- LOWER SMARTPHONE MOCKUP FRAME (CENTERED) --\x3e
      <rect x="356" y="694" width="368" height="584" rx="44" fill="#18120E" stroke="${g.accentBg}" stroke-width="3"/>
      <rect x="486" y="712" width="108" height="16" rx="8" fill="#0B0806"/>
      <rect x="${374}" y="${740}" width="${332}" height="${274}" rx="18" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>

      \x3c!-- Morphing Boarding-Pass Card inside Mobile Screen --\x3e
      <rect x="376" y="1032" width="328" height="218" rx="22" fill="#FDFAF5" stroke="${g.accentBg}" stroke-width="1.5"/>
      <text x="396" y="1066" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" font-weight="900" fill="#493326" letter-spacing="1.4">İSPİR  →  SOFRANIZ</text>
      <rect x="610" y="1046" width="76" height="28" rx="14" fill="#493326"/>
      <text x="648" y="1065" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="900" fill="#F2EBDD" text-anchor="middle">2014</text>
      <line x1="396" y1="1086" x2="684" y2="1086" stroke="rgba(73,51,38,0.16)" stroke-width="1" stroke-dasharray="4 4"/>
      ${q(w,396,1122,30,21,"#493326",700,"start",!0)}
      <rect x="396" y="1186" width="288" height="46" rx="23" fill="#493326"/>
      <text x="540" y="1215" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="#F2EBDD" text-anchor="middle">${o(a.productName.slice(0,28))}</text>

      <text x="540" y="1312" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="${g.footerText}" text-anchor="middle">www.pekefe.com \xb7 İspir Y\xf6resel \xdcr\xfcnler</text>
    </svg>`;if(j)try{let a=await u(j,844,360,16,g.pedestalBg),b=await u(j,328,270,18,g.pedestalBg);x.unshift({input:a,left:118,top:274},{input:b,left:376,top:742})}catch{}return(0,i.default)(Buffer.from(A)).composite(x).png({compressionLevel:8}).toBuffer()}(C,v,m,w),D=v.id;else if(v&&"illustrated-3-stages"===v.layoutKind){let a=Number(c.get("slide")||c.get("dot")||1),d=Number.isFinite(a)?a:1;b=await async function(a,b,c,d=1){let{width:e,height:f}=b,g=Math.max(1,Math.min(3,Math.floor(d))),j="#3E2A1E",k="#7A5438",l="#C58B32",m=await s(c.imageUrl||a.productImage),n=!1!==c.showLogo?await t(44):null,v=(0,h.$l)(a.productName,a.productCategory),w=a.contentIntelligence,x={1:{title:"Hasavan Hasadı",subtitle:r(c.headline||w?.hook||a.instagram?.post?.hook||"")||`${a.productName}, Erzurum İspir'in 2000-2200m yaylalarında sezonunda hasat edilir.`,badge:c.eyebrow||"İSPİR \xb7 DOĞRUDAN K\xd6KEN"},2:{title:"Geleneksel \xdcretim",subtitle:r(c.subtitle||w?.story||"")||"Y\xfcksek alevde yakılmadan İspir g\xfcneşi ve geleneksel ustalıkla sabırla hazırlanır.",badge:c.eyebrow||"KATKISIZ \xb7 YAVAŞ İŞLEM"},3:{title:"Sofranıza G\xfcvenle",subtitle:r(c.cta||w?.proof||w?.value||"")||`Sıfır glikoz ve ilave şekersiz \xb7 Yoruma "${v.keyword}" yazın, detayları g\xf6nderelim.`,badge:c.eyebrow||"TR-25-K-006126 \xb7 PEKEFE"}}[g],y=p(x.subtitle,34,3),z=[];n&&z.push({input:n.buffer,left:78,top:64});let A=[0,1,2,3,4].map(a=>{let b=230+185*a,c=310+145*a;return`<line x1="20" y1="${b}" x2="210" y2="${c}" stroke="${k}" stroke-width="2.5" opacity="0.55"/>
              <line x1="870" y1="${c}" x2="1060" y2="${b}" stroke="${k}" stroke-width="2.5" opacity="0.55"/>`}).join(""),B=1===g?`
        \x3c!-- 1/3 Archive & Pantry Hallway Perspective --\x3e
        <polygon points="0,0 220,160 220,1190 0,1350" fill="#DEC8A4" opacity="0.65"/>
        <polygon points="1080,0 860,160 860,1190 1080,1350" fill="#DEC8A4" opacity="0.65"/>
        <line x1="220" y1="160" x2="220" y2="1190" stroke="${j}" stroke-width="2.2" opacity="0.45"/>
        <line x1="860" y1="160" x2="860" y2="1190" stroke="${j}" stroke-width="2.2" opacity="0.45"/>
        ${A}
        <line x1="220" y1="1190" x2="860" y2="1190" stroke="${j}" stroke-width="2" opacity="0.3"/>
      `:2===g?`
        \x3c!-- 2/3 Warm Oak Production Workshop Perspective --\x3e
        <line x1="0" y1="150" x2="1080" y2="150" stroke="${k}" stroke-width="3" opacity="0.42"/>
        <line x1="150" y1="150" x2="150" y2="1180" stroke="${k}" stroke-width="2.4" opacity="0.35"/>
        <line x1="930" y1="150" x2="930" y2="1180" stroke="${k}" stroke-width="2.4" opacity="0.35"/>
        <path d="M 60 1160 L 1020 1160 L 960 1290 L 120 1290 Z" fill="#D5BC94" opacity="0.55" stroke="${j}" stroke-width="1.8"/>
        <line x1="240" y1="1160" x2="190" y2="1290" stroke="${j}" stroke-width="1.5" opacity="0.25"/>
        <line x1="540" y1="1160" x2="540" y2="1290" stroke="${j}" stroke-width="1.5" opacity="0.25"/>
        <line x1="840" y1="1160" x2="890" y2="1290" stroke="${j}" stroke-width="1.5" opacity="0.25"/>
      `:`
        \x3c!-- 3/3 Minimalist Tasting Gallery & Track Lighting --\x3e
        <line x1="120" y1="138" x2="960" y2="138" stroke="${j}" stroke-width="3" opacity="0.48"/>
        <rect x="280" y="138" width="22" height="24" rx="4" fill="${j}" opacity="0.72"/>
        <rect x="529" y="138" width="22" height="24" rx="4" fill="${j}" opacity="0.72"/>
        <rect x="778" y="138" width="22" height="24" rx="4" fill="${j}" opacity="0.72"/>
        <polygon points="291,162 180,440 402,440" fill="url(#lampGlow)" opacity="0.38"/>
        <polygon points="789,162 678,440 900,440" fill="url(#lampGlow)" opacity="0.38"/>
        <rect x="64" y="470" width="128" height="260" rx="8" fill="#EFE4CE" stroke="${j}" stroke-width="2" opacity="0.78"/>
        <rect x="888" y="470" width="128" height="260" rx="8" fill="#EFE4CE" stroke="${j}" stroke-width="2" opacity="0.78"/>
      `,C=Math.max(108,46+40*y.length),D=`
    <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="parchment" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#F6EFE2"/>
          <stop offset="58%" stop-color="#EADCC4"/>
          <stop offset="100%" stop-color="#DFCEA8"/>
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="18%" r="60%">
          <stop offset="0%" stop-color="#F6C86E" stop-opacity="0.75"/>
          <stop offset="55%" stop-color="${l}" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="${l}" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <rect width="${e}" height="${f}" fill="url(#parchment)"/>
      <rect width="${e}" height="${f}" fill="url(#lampGlow)"/>
      ${B}

      \x3c!-- Outer Hand-Inked Archival Frame --\x3e
      <rect x="30" y="30" width="${e-60}" height="${f-60}" rx="28" fill="none" stroke="${j}" stroke-width="2.5" opacity="0.82"/>
      <rect x="42" y="42" width="${e-84}" height="${f-84}" rx="20" fill="none" stroke="${k}" stroke-width="1" opacity="0.45"/>

      \x3c!-- Warm Brass Sconce Accent (Top Left) --\x3e
      <path d="M 150 180 Q 190 154 222 182" fill="none" stroke="${j}" stroke-width="3"/>
      <polygon points="196,178 242,178 256,214 182,214" fill="#D59A42" stroke="${j}" stroke-width="2.5"/>

      \x3c!-- Iconic Framed 1/3 \xb7 2/3 \xb7 3/3 Counter Badge + Top Eyebrow --\x3e
      <rect x="478" y="64" width="124" height="54" rx="14" fill="#FFFDF8" stroke="${j}" stroke-width="3"/>
      <text x="540" y="102" font-family="Georgia, DejaVu Serif, serif" font-size="32" font-weight="700" fill="${j}" text-anchor="middle">${g}/3</text>

      <rect x="752" y="68" width="250" height="44" rx="22" fill="#FFFDF8" stroke="${j}" stroke-width="2"/>
      <text x="877" y="96" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${j}" text-anchor="middle" letter-spacing="1">${o(x.badge.slice(0,24))}</text>

      \x3c!-- Vintage Serif Chapter Title + Subtle Product Tag --\x3e
      <text x="540" y="264" font-family="Georgia, DejaVu Serif, serif" font-size="68" font-weight="700" fill="${j}" text-anchor="middle">${o(x.title)}</text>
      <text x="540" y="322" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${k}" text-anchor="middle">${o(a.productName.slice(0,40))}</text>
      <line x1="360" y1="354" x2="720" y2="354" stroke="${j}" stroke-width="2" opacity="0.35"/>

      \x3c!-- Gallery Mat Frame Around Authentic Product Image --\x3e
      <rect x="${224}" y="${392}" width="${632}" height="${524}" rx="${32}" fill="#FFFDF8" stroke="${j}" stroke-width="3"/>
      <rect x="${236}" y="${404}" width="${608}" height="${500}" rx="24" fill="none" stroke="${l}" stroke-width="2"/>

      \x3c!-- Signature Translucent White Pill Subtitle Overlay --\x3e
      <rect x="114" y="936" width="852" height="${C}" rx="28" fill="#FFFFFF" fill-opacity="0.93" stroke="${j}" stroke-width="2.8"/>
      ${q(y,540,988,40,28,"#1E1611",700,"middle")}

      \x3c!-- Footer Signature + Keyword Funnel Pill --\x3e
      <rect x="260" y="1188" width="560" height="58" rx="29" fill="${j}"/>
      <text x="540" y="1225" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#F6EFE2" text-anchor="middle">
        ${3===g?`Yoruma “${o(v.keyword)}” yazın \xb7 pekefe.com`:`@pekefeispir \xb7 Sahne ${g}/3 — Kaydır →`}
      </text>
      <text x="540" y="1288" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${k}" text-anchor="middle">PEKEFE İSPİR 2014 \xb7 TR-25-K-006126</text>
    </svg>`;if(m)try{let a=await u(m,600,492,24,"#FFFFFF");z.unshift({input:a,left:240,top:408})}catch{}return(0,i.default)(Buffer.from(D)).composite(z).png({compressionLevel:8}).toBuffer()}(C,v,w,d),D=`${v.id}-s${Math.max(1,Math.min(3,Math.floor(d)))}`}else if(v&&"cream-grid-7"===v.layoutKind){let a=Number(c.get("slide")||c.get("dot")||1),d=Number.isFinite(a)?a:1;b=await async function(a,b,c,d=1){let{width:e,height:f}=b,g=Math.max(1,Math.min(7,Math.floor(d))),j="#FAF8F3",k="#18181B",l="#524B44",m="#D96B27",n="#FFFFFF",v=await s(c.imageUrl||a.productImage),w=!1!==c.showLogo?await t(42):null,x=(0,h.$l)(a.productName,a.productCategory),y=a.contentIntelligence,z=`
    <pattern id="creamSquareGrid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(73,51,38,0.06)" stroke-width="1"/>
    </pattern>
  `,A=[1,2,3,4,5,6,7].map(a=>{let b=a<=g?m:"rgba(24, 24, 27, 0.14)";return`<rect x="${374+(a-1)*44}" y="1270" width="32" height="7" rx="3.5" fill="${b}"/>`}).join(""),B=[],C="",D=null;if(w&&B.push({input:w.buffer,left:78,top:1244}),1===g){let b=r(c.headline||y?.hook||a.instagram?.post?.hook||a.productName),d=p(b,42,2);D={x:132,y:656,w:816,h:420,r:18};let g=["K\xf6ken","İşlem","Saflık","Saklama","G\xfcvence"].map((a,b)=>{let c=132+166*b;return`
          <rect x="${c}" y="582" width="152" height="44" rx="12" fill="${j}" stroke="rgba(24,24,27,0.16)" stroke-width="1.2"/>
          <circle cx="${c+24}" cy="604" r="9" fill="${m}"/>
          <text x="${c+24}" y="609" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="${c+42}" y="610" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${k}">${a}</text>
        `}).join("");C=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>${z}</defs>
        <rect width="${e}" height="${f}" fill="${j}"/>
        <rect width="${e}" height="${f}" fill="url(#creamSquareGrid)"/>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${m}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${k}" letter-spacing="1.6">PEKEFE + \xdcRETİM</text>
        <text x="1002" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${l}" text-anchor="end">@pekefeispir</text>

        <text x="78" y="196" font-family="DejaVu Sans, Arial, sans-serif" font-size="66" font-weight="900" fill="${k}" letter-spacing="-1">Sofranıza yakışan</text>
        <text x="78" y="280" font-family="Georgia, DejaVu Serif, serif" font-size="72" font-style="italic" font-weight="700" fill="${m}">5 İspir ger\xe7eği.</text>
        <line x1="78" y1="296" x2="540" y2="296" stroke="${m}" stroke-width="5" stroke-linecap="round"/>

        ${q(d,78,356,36,25,l,600,"start")}

        \x3c!-- Hard Offset Shadow Neo-Brutalist Card --\x3e
        <rect x="88" y="476" width="912" height="670" rx="26" fill="${k}"/>
        <rect x="78" y="466" width="912" height="670" rx="26" fill="${n}" stroke="${k}" stroke-width="2.5"/>

        <text x="132" y="528" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="${k}" letter-spacing="1.5">DOĞRULANMIŞ KOLEKSİYON \xb7 5/5</text>
        <rect x="758" y="502" width="190" height="36" rx="18" fill="${k}"/>
        <text x="853" y="526" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="#FAF8F3" text-anchor="middle">${o(a.productName.slice(0,18))}</text>
        ${g}

        <rect x="${D.x-2}" y="${D.y-2}" width="${D.w+4}" height="${D.h+4}" rx="${D.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
        <text x="132" y="1114" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${l}">TR-25-K-006126 \xb7 2014&apos;ten Beri İspir</text>

        <circle cx="964" cy="1272" r="24" fill="${m}"/>
        <text x="964" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="900" fill="#FFFFFF" text-anchor="middle">→</text>
        ${A}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${l}">01 / 07</text>
      </svg>`}else if(g>=2&&g<=6){let b=g-1,c={2:{title:"İspir Rakımı & K\xf6ken",cmd:'$ mensei --ilce "Erzurum / İspir" --rakim 2200m',desc:`${a.productName}, Erzurum İspir’in \xc7oruh Vadisi yaylalarında kendi sezonunda toplanır.`,bullets:["2000-2200m yayla","Keten hasavan hasadı","Yerli ham madde","B\xf6lge \xfcreticisi","Coğrafi miras"]},3:{title:"Ateşsiz Yavaş İşlem",cmd:'$ uretim --yontem "gunes-yogunlastirma"',desc:r(y?.story||"")||"Y\xfcksek alevde kaynatılmadan g\xfcneşin doğal sıcaklığıyla sabırla hazırlanır.",bullets:["Meyve şekeri yanmaz","Doğal kehribar renk","Besin değeri korunur","Ağır ağır demleme","Yanık koku sıfır"]},4:{title:"%0 İlave Şeker & Saflık",cmd:"$ analiz --glikoz 0 --koruyucu yok",desc:r(y?.proof||"")||"İlave rafine şeker, glikoz şurubu, kıvam artırıcı veya yapay renklendirici i\xe7ermez.",bullets:["%100 saf i\xe7erik","Sıfır glikoz şurubu","Koruyucu madde yok","Renklendirici i\xe7ermez","Katkısız form\xfcl"]},5:{title:"Doğru Saklama & Sunum",cmd:'$ saklama --ortam "serin-ve-kuru"',desc:r(y?.value||"")||"Serin ve g\xfcneş g\xf6rmeyen ortamda kapağı kapalı muhafaza edilerek sofralarda keyifle sunulur.",bullets:["Serin & kuru ortam","Doğrudan g\xfcneşten uzak","Kahvaltı & ikramlık","Tahta/seramik kaşık","Doğal lezzet dengesi"]},6:{title:"TR-25-K-006126 G\xfcvencesi",cmd:'$ tesis --kayit "TR-25-K-006126"',desc:"T.C. Tarım ve Orman Bakanlığı kayıtlı tesisimizde nem ve sızma korumalı ambalajla hazırlanır.",bullets:["Bakanlık kayıtlı tesis","Hafta i\xe7i 15:00 kargo","Korumalı paketleme","Doğrudan \xfcreticiden","2014’ten beri PEKEFE"]}}[g],d=p(c.desc,48,2);D={x:132,y:500,w:816,h:430,r:18};let h=c.bullets,i=[{x:78,y:1034,w:452,text:h[0]},{x:548,y:1034,w:452,text:h[1]},{x:78,y:1104,w:452,text:h[2]},{x:548,y:1104,w:452,text:h[3]},{x:78,y:1174,w:452,text:h[4]}].map(a=>`
          <rect x="${a.x}" y="${a.y}" width="${a.w}" height="52" rx="16" fill="${n}" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
          <circle cx="${a.x+28}" cy="${a.y+26}" r="11" fill="${m}"/>
          <text x="${a.x+28}" y="${a.y+31}" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="${a.x+52}" y="${a.y+33}" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="${k}">${o(a.text)}</text>
        `).join("");C=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>${z}</defs>
        <rect width="${e}" height="${f}" fill="${j}"/>
        <rect width="${e}" height="${f}" fill="url(#creamSquareGrid)"/>

        \x3c!-- Giant Subtle Cream Watermark Index --\x3e
        <text x="1006" y="240" font-family="DejaVu Sans, Arial, sans-serif" font-size="210" font-weight="900" fill="rgba(24,24,27,0.055)" text-anchor="end">0${b}</text>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${m}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${m}" letter-spacing="1.6">GER\xc7EK 0${b} / 05</text>

        <text x="78" y="176" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${k}">${o(c.title)}</text>

        \x3c!-- Dark CLI Command Badge --\x3e
        <rect x="78" y="210" width="924" height="50" rx="14" fill="${k}"/>
        <text x="104" y="242" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#F5D89B">${o(c.cmd)}</text>

        \x3c!-- Neo-Brutalist Hard Shadow Main Showcase Card --\x3e
        <rect x="88" y="302" width="914" height="690" rx="26" fill="${k}"/>
        <rect x="78" y="292" width="914" height="690" rx="26" fill="${n}" stroke="${k}" stroke-width="2.5"/>
        ${q(d,132,356,36,24,k,700,"start")}
        <line x1="132" y1="444" x2="948" y2="444" stroke="rgba(24,24,27,0.12)" stroke-width="1.5"/>

        <rect x="${D.x-2}" y="${D.y-2}" width="${D.w+4}" height="${D.h+4}" rx="${D.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>

        ${i}
        ${A}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${l}">0${g} / 07</text>
      </svg>`}else{D={x:132,y:420,w:300,h:300,r:22};let a=["01 \xb7 İspir Rakım & K\xf6ken","02 \xb7 Ateşsiz Yavaş İşlem","03 \xb7 %0 İlave Şeker & Saflık","04 \xb7 Saklama & Sunum","05 \xb7 TR-25-K-006126 G\xfcvencesi"].map((a,b)=>`
          <circle cx="484" cy="${468+52*b}" r="10" fill="${m}"/>
          <text x="484" y="${473+52*b}" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="508" y="${475+52*b}" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${k}">${a}</text>
        `).join("");C=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>${z}</defs>
        <rect width="${e}" height="${f}" fill="${j}"/>
        <rect width="${e}" height="${f}" fill="url(#creamSquareGrid)"/>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${m}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${k}" letter-spacing="1.6">REHBERİ AL</text>
        <text x="1002" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${l}" text-anchor="end">@pekefeispir</text>

        <text x="78" y="196" font-family="DejaVu Sans, Arial, sans-serif" font-size="64" font-weight="900" fill="${k}">\xdcr\xfcn\xfc yerinde</text>
        <text x="78" y="280" font-family="Georgia, DejaVu Serif, serif" font-size="70" font-style="italic" font-weight="700" fill="${m}">detaylı inceleyin.</text>
        <line x1="78" y1="296" x2="620" y2="296" stroke="${m}" stroke-width="5" stroke-linecap="round"/>

        \x3c!-- Guide Summary Card with Hard Offset Shadow --\x3e
        <rect x="88" y="366" width="914" height="440" rx="26" fill="${k}"/>
        <rect x="78" y="356" width="914" height="440" rx="26" fill="${n}" stroke="${k}" stroke-width="2.5"/>
        <text x="474" y="408" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="${l}">PEKEFE-URETIM-REHBERI.md</text>
        ${a}
        <rect x="${D.x-2}" y="${D.y-2}" width="${D.w+4}" height="${D.h+4}" rx="${D.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
        <text x="282" y="756" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${l}" text-anchor="middle">www.pekefe.com</text>

        \x3c!-- High-Conversion Orange Pill CTA --\x3e
        <rect x="78" y="868" width="924" height="106" rx="53" fill="${m}"/>
        <text x="540" y="934" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="900" fill="#FFFFFF" text-anchor="middle">YORUMA “${o(x.keyword)}” YAZ →</text>

        <text x="540" y="1032" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${k}" text-anchor="middle">\xdcr\xfcn bağlantısını ve \xfcretim notlarını DM’den g\xf6nderelim.</text>
        <text x="540" y="1078" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="${l}" text-anchor="middle">Kaydedin \xb7 Ger\xe7ek İspir lezzeti arayan sevdiklerinizle paylaşın.</text>

        ${A}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${l}">07 / 07</text>
      </svg>`}if(v&&D)try{let a=await u(v,D.w,D.h,D.r,"#FFFFFF");B.unshift({input:a,left:D.x,top:D.y})}catch{}return(0,i.default)(Buffer.from(C)).composite(B).png({compressionLevel:8}).toBuffer()}(C,v,w,d),D=`${v.id}-s${Math.max(1,Math.min(7,Math.floor(d)))}`}else if(v&&"grid-carousel-7"===v.layoutKind){let a=Number(c.get("slide")||c.get("dot")||1),d=Number.isFinite(a)?a:1;b=await async function(a,b,c,d=1){let{width:e,height:f}=b,g=Math.max(1,Math.min(7,Math.floor(d))),j=1===g||2===g||4===g||6===g,k=j?"#1D1B19":"#F4EEE2",l=j?"rgba(242, 235, 221, 0.06)":"rgba(73, 51, 38, 0.07)",m=j?"#272320":"#FDFAF5",n=j?"rgba(197, 139, 50, 0.35)":"rgba(73, 51, 38, 0.16)",v=j?"#F2EBDD":"#292A28",w=j?"#C7BCB0":"#5B4A3F",x="#C58B32",y=j?"rgba(197, 139, 50, 0.16)":"#EAE0CE",z=j?"#F5D89B":"#493326",A=await s(c.imageUrl||a.productImage),B=!1!==c.showLogo?await t(7===g?74:44):null,C=(0,h.$l)(a.productName,a.productCategory),D=o((a.productSlug||"ispir-lezzetleri").slice(0,30)),E=`
    <pattern id="archGrid" width="54" height="54" patternUnits="userSpaceOnUse">
      <path d="M 54 0 L 0 0 0 54" fill="none" stroke="${l}" stroke-width="1"/>
    </pattern>
  `,F=[1,2,3,4,5,6,7].map(a=>{let b=444+(a-1)*32;return a===g?`<rect x="${b-10}" y="1282" width="24" height="10" rx="5" fill="${x}"/>`:`<circle cx="${b}" cy="1287" r="5" fill="${j?"rgba(242,235,221,0.22)":"rgba(73,51,38,0.20)"}"/>`}).join(""),G=[],H="",I=null;if(1===g){let b=r(c.headline||a.contentIntelligence?.hook||a.instagram?.post?.hook||a.productName),d=p(b,18,2);I={x:130,y:550,w:820,h:550,r:22},B&&G.push({input:B.buffer,left:Math.round((e-B.width)/2),top:54}),H=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          ${E}
          <linearGradient id="amberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#F5D89B"/>
            <stop offset="100%" stop-color="#C58B32"/>
          </linearGradient>
        </defs>
        <rect width="${e}" height="${f}" fill="${k}"/>
        <rect width="${e}" height="${f}" fill="url(#archGrid)"/>

        <rect x="345" y="132" width="390" height="40" rx="20" fill="${y}" stroke="${n}" stroke-width="1"/>
        <text x="540" y="157" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${z}" text-anchor="middle" letter-spacing="1.8">GER\xc7EK İSPİR SERİSİ \xb7 01/07</text>

        <text x="540" y="256" font-family="Georgia, DejaVu Serif, serif" font-size="58" font-weight="700" fill="url(#amberGrad)" text-anchor="middle">${o(a.productName.toUpperCase().slice(0,22))}</text>
        ${q(d,540,336,56,44,v,700,"middle",!0)}

        \x3c!-- Dark MacBook / Browser Window Preview --\x3e
        <rect x="92" y="458" width="896" height="680" rx="28" fill="${m}" stroke="${n}" stroke-width="2"/>
        <circle cx="136" cy="496" r="7" fill="#C58B32"/>
        <circle cx="160" cy="496" r="7" fill="rgba(242,235,221,0.24)"/>
        <circle cx="184" cy="496" r="7" fill="rgba(242,235,221,0.24)"/>
        <rect x="310" y="480" width="460" height="32" rx="16" fill="#181614" stroke="${n}" stroke-width="1"/>
        <text x="540" y="501" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="${w}" text-anchor="middle">www.pekefe.com</text>
        <rect x="${I.x-2}" y="${I.y-2}" width="${I.w+4}" height="${I.h+4}" rx="${I.r}" fill="none" stroke="${n}" stroke-width="1.2"/>

        <text x="540" y="1212" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="${w}" text-anchor="middle">@pekefeispir \xb7 Kaydet &amp; Kaydır ›</text>
        ${F}
      </svg>`}else if(g>=2&&g<=6){let b=a.contentIntelligence,c={2:{title:"01 \xb7 Doğrudan İspir Yaylası",copy:`${a.productName}, Erzurum İspir’in 2000–2200m yaylalarında sezonunda hasat edilir.`,domain:`pekefe.com/urun/${D}`},3:{title:"02 \xb7 Geleneksel Yavaş \xdcretim",copy:r(b?.story||"")||"Y\xfcksek alevde yakılmadan geleneksel ustalıkla hazırlanır.",domain:"pekefe.com/hikayemiz"},4:{title:"03 \xb7 Katkısız & Sıfır Glikoz",copy:r(b?.proof||"")||"İlave rafine şeker, glikoz şurubu ve yapay renklendirici i\xe7ermez.",domain:"pekefe.com/mensei-dogrulama"},5:{title:"04 \xb7 Sofradaki \xd6zg\xfcn Sunum",copy:r(b?.value||"")||"Kahvaltı ve ikram sofralarında doğal eşlik\xe7ilerle t\xfcketilir.",domain:"pekefe.com/tadim-odasi"},6:{title:"05 \xb7 TR-25-K-006126 G\xfcvencesi",copy:"Tarım ve Orman Bakanlığı kayıtlı tesisimizde nem bariyerli hijyenik paketleme ile hazırlanır.",domain:"pekefe.com/tesisimiz"}}[g],d=p(c.copy,44,2);I={x:130,y:526,w:820,h:610,r:22},B&&G.push({input:B.buffer,left:72,top:52}),H=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>${E}</defs>
        <rect width="${e}" height="${f}" fill="${k}"/>
        <rect width="${e}" height="${f}" fill="url(#archGrid)"/>

        <rect x="850" y="54" width="158" height="44" rx="22" fill="${x}"/>
        <text x="929" y="82" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="#1D1B19" text-anchor="middle">0${g-1} / 05</text>

        <text x="540" y="198" font-family="Georgia, DejaVu Serif, serif" font-size="48" font-weight="700" fill="${v}" text-anchor="middle">${o(c.title)}</text>
        ${q(d,540,266,38,25,w,500,"middle")}

        <rect x="330" y="348" width="420" height="42" rx="21" fill="${y}" stroke="${n}" stroke-width="1"/>
        <text x="540" y="375" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${z}" text-anchor="middle">${c.domain}</text>

        \x3c!-- Clean macOS Browser Window --\x3e
        <rect x="92" y="432" width="896" height="740" rx="28" fill="${m}" stroke="${n}" stroke-width="2"/>
        <circle cx="136" cy="474" r="7" fill="${x}"/>
        <circle cx="160" cy="474" r="7" fill="${l}"/>
        <circle cx="184" cy="474" r="7" fill="${l}"/>
        <line x1="92" y1="504" x2="988" y2="504" stroke="${n}" stroke-width="1"/>
        <rect x="${I.x-2}" y="${I.y-2}" width="${I.w+4}" height="${I.h+4}" rx="${I.r}" fill="none" stroke="${n}" stroke-width="1"/>

        <text x="540" y="1228" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="${w}" text-anchor="middle">@pekefeispir</text>
        ${F}
      </svg>`}else I={x:430,y:186,w:220,h:220,r:110},B&&G.push({input:B.buffer,left:Math.round((e-B.width)/2),top:82}),H=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>${E}</defs>
        <rect width="${e}" height="${f}" fill="${k}"/>
        <rect width="${e}" height="${f}" fill="url(#archGrid)"/>

        <circle cx="540" cy="296" r="122" fill="none" stroke="${x}" stroke-width="4"/>

        <text x="540" y="482" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${w}" text-anchor="middle">Bizi Takip Edin</text>
        <rect x="292" y="512" width="320" height="58" rx="29" fill="${m}" stroke="${n}" stroke-width="1.5"/>
        <text x="452" y="549" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="800" fill="${v}" text-anchor="middle">@pekefeispir</text>
        <rect x="630" y="512" width="158" height="58" rx="29" fill="#493326"/>
        <text x="709" y="549" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#F2EBDD" text-anchor="middle">Takip Et</text>

        <rect x="92" y="624" width="896" height="436" rx="34" fill="${m}" stroke="${n}" stroke-width="2"/>
        <text x="540" y="728" font-family="Georgia, DejaVu Serif, serif" font-size="48" font-weight="700" fill="${v}" text-anchor="middle">Yoruma</text>
        <rect x="256" y="764" width="568" height="104" rx="28" fill="${x}"/>
        <text x="540" y="834" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="#1D1B19" text-anchor="middle">“${o(C.keyword)}”</text>
        <text x="540" y="944" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="${v}" text-anchor="middle">yazın, \xfcr\xfcn ve re\xe7ete</text>
        <text x="540" y="988" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="${w}" text-anchor="middle">rehberini DM’den g\xf6nderelim.</text>

        <rect x="190" y="1116" width="700" height="62" rx="31" fill="${y}" stroke="${n}" stroke-width="1"/>
        <text x="540" y="1154" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${z}" text-anchor="middle">Pekmez \xb7 Pestil \xb7 K\xf6me \xb7 İspir Fasulyesi \xb7 Horis</text>
        ${F}
      </svg>`;if(A&&I)try{let a=await u(A,I.w,I.h,I.r,j?"#2F2A26":"#FFFFFF");G.unshift({input:a,left:I.x,top:I.y})}catch{}return(0,i.default)(Buffer.from(H)).composite(G).png({compressionLevel:8}).toBuffer()}(C,v,w,d),D=`${v.id}-s${Math.max(1,Math.min(7,Math.floor(d)))}`}else if(v&&"editorial-carousel-8"===v.layoutKind){let a=Number(c.get("slide")||c.get("dot")||1),d=Number.isFinite(a)?a:1;b=await async function(a,b,c,d=1){let e=Math.max(1,Math.min(8,Math.floor(d))),f=z[b%z.length],g=await s(c.imageUrl||a.productImage),j=!1!==c.showLogo?await t(1===e||8===e?54:46):null,k=(0,h.$l)(a.productName,a.productCategory),l=[1,2,3,4,5,6,7,8].map(a=>{let b=426+(a-1)*32;return a===e?`<rect x="${b-10}" y="1282" width="24" height="10" rx="5" fill="${f.accentBg}"/>`:`<circle cx="${b}" cy="1287" r="5" fill="${f.hairline}"/>`}).join(""),m=[],n="",v=null,w=r(c.headline||a.contentIntelligence?.hook||a.instagram?.post?.hook||a.productName);if(1===e){let a=o(c.eyebrow||"İSPİR RE\xc7ETE REHBERİ \xb7 01/08").toUpperCase(),b=p(w,20,3),d=r(c.cta||"Kaydet & Kaydır →");v={x:150,y:492,w:780,h:616,r:30},j&&m.push({input:j.buffer,left:1008-j.width,top:58}),n=`
      <svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${f.bgStart}"/>
            <stop offset="52%" stop-color="${f.bgMid}"/>
            <stop offset="100%" stop-color="${f.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="56%" r="48%">
            <stop offset="0%" stop-color="${f.glowColor}" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="${f.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1080" height="1350" fill="url(#bg)"/>
        <rect width="1080" height="1350" fill="url(#aura)"/>
        <rect x="28" y="28" width="1024" height="1294" rx="30" fill="none" stroke="${f.hairline}" stroke-width="1.5"/>

        <text x="72" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${f.footerText}" letter-spacing="1.4">@pekefeispir</text>
        <rect x="72" y="114" width="320" height="32" rx="16" fill="${f.pillBg}" stroke="${f.cardStroke}" stroke-width="1"/>
        <text x="232" y="135" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${f.pillText}" text-anchor="middle" letter-spacing="1.6">${a.slice(0,34)}</text>

        <text x="540" y="220" font-family="Georgia, DejaVu Serif, serif" font-size="34" font-style="italic" font-weight="700" fill="${f.accentBg}" text-anchor="middle">Ger\xe7ek İspir Farkı</text>
        ${q(b,540,290,62,48,f.titleColor,700,"middle",!0)}

        <rect x="${v.x-4}" y="${v.y-4}" width="${v.w+8}" height="${v.h+8}" rx="${v.r+4}" fill="none" stroke="${f.imgBorder}" stroke-width="2"/>

        <text x="954" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="900" fill="${f.accentBg}" opacity="0.88">›››</text>

        <rect x="290" y="1150" width="500" height="82" rx="41" fill="${f.ctaBg}"/>
        <text x="540" y="1199" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="${f.ctaText}" text-anchor="middle">${o(d.slice(0,34))}</text>
        ${l}
      </svg>`}else if(e>=2&&e<=6){let b=`0${e-1} / 05`,d=a.contentIntelligence,g={2:{kicker:"k\xf6ken",title:"İspir & \xc7oruh",boxTitle:"MENŞEİ & HASAT GER\xc7EĞİ",body:`${a.productName} — Erzurum İspir 2000m–2200m yayla havzasında sezonunda \xf6zenle toplanan se\xe7kin mahsullerden hazırlanır.`},3:{kicker:"y\xf6ntem",title:"Geleneksel Zanaat",boxTitle:"\xdcRETİM S\xdcRECİ NOTU",body:r(d?.story||"")||"Y\xfcksek ateşte yakılmadan, geleneksel ustalıkla doğal aroma ve rengi korunarak \xfcretilir."},4:{kicker:"saflık",title:"Katkısız Re\xe7ete",boxTitle:"TEMİZ İ\xc7ERİK KARTI",body:r(d?.proof||"")||"İlave rafine şeker, glikoz şurubu, kıvam artırıcı veya yapay renklendirici i\xe7ermez."},5:{kicker:"sofra",title:"Sunum Rit\xfceli",boxTitle:"SOFRADA KULLANIM REHBERİ",body:r(d?.value||"")||"Kahvaltı sofralarında tahta veya seramik kaşıkla, sade ya da doğal eşlik\xe7ilerle sunulur."},6:{kicker:"muhafaza",title:"Doğal Tazelik",boxTitle:"SAKLAMA & G\xdcVENCE NOTU",body:"Doğrudan g\xfcneş ışığı almayan, serin ve kuru bir mutfak ortamında kapağı kapalı şekilde saklayınız. İşletme Kayıt: TR-25-K-006126."}}[e],h=r(c.headline||g.title),i=r(2===e&&c.subtitle?c.subtitle:g.body),k=p(i,50,4);v={x:88,y:210,w:904,h:586,r:28},j&&m.push({input:j.buffer,left:72,top:64}),n=`
      <svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${f.bgStart}"/>
            <stop offset="52%" stop-color="${f.bgMid}"/>
            <stop offset="100%" stop-color="${f.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="1080" height="1350" fill="url(#bg)"/>
        <rect x="28" y="28" width="1024" height="1294" rx="30" fill="none" stroke="${f.hairline}" stroke-width="1.5"/>

        <text x="${j?72+j.width+18:72}" y="94" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="800" fill="${f.footerText}">@pekefeispir</text>
        <text x="540" y="96" font-family="Georgia, DejaVu Serif, serif" font-size="30" font-style="italic" fill="${f.accentBg}" text-anchor="middle">${o(g.kicker)}</text>
        <text x="540" y="142" font-family="Georgia, DejaVu Serif, serif" font-size="40" font-weight="700" fill="${f.titleColor}" text-anchor="middle">${o(h.slice(0,28))}</text>

        <rect x="876" y="64" width="132" height="50" rx="25" fill="${f.accentBg}"/>
        <text x="942" y="96" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="900" fill="${f.accentText}" text-anchor="middle">${b}</text>

        <rect x="${v.x-4}" y="${v.y-4}" width="${v.w+8}" height="${v.h+8}" rx="${v.r+4}" fill="none" stroke="${f.imgBorder}" stroke-width="2"/>

        \x3c!-- Bottom Verified Proof Snippet Card (Prompt-Box Architecture) --\x3e
        <rect x="88" y="838" width="904" height="398" rx="26" fill="${f.cardBg}" stroke="${f.cardStroke}" stroke-width="1.5"/>
        <rect x="122" y="870" width="214" height="34" rx="17" fill="${f.pillBg}" stroke="${f.cardStroke}" stroke-width="1"/>
        <text x="229" y="892" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${f.pillText}" text-anchor="middle" letter-spacing="1.4">${g.boxTitle}</text>
        <text x="954" y="893" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="${f.footerText}" text-anchor="end">TR-25-K-006126 \xb7 PEKEFE</text>
        <line x1="122" y1="924" x2="958" y2="924" stroke="${f.hairline}" stroke-width="1"/>

        ${q(k,122,982,42,26,f.titleColor,600,"start")}

        <line x1="122" y1="1152" x2="958" y2="1152" stroke="${f.hairline}" stroke-width="1"/>
        <text x="122" y="1196" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${f.footerText}">pekefe.com \xb7 %100 Katkısız Y\xf6resel \xdcretim</text>
        <rect x="756" y="1168" width="202" height="44" rx="22" fill="${f.ctaBg}"/>
        <text x="857" y="1196" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${f.ctaText}" text-anchor="middle">Kaydet &amp; İlerle →</text>
        ${l}
      </svg>`}else if(7===e){j&&m.push({input:j.buffer,left:1008-j.width,top:58});let a=[{n:"01",title:"Hasavan Bezine Se\xe7kin Hasat",desc:"Dutlar ve meyveler toprağa değmeden dokuma keten bezle toplanır."},{n:"02",title:"Ateşte Yakılmadan Doğal İşlem",desc:"Geleneksel İspir y\xf6ntemiyle renk, koku ve meyve \xf6z\xfc korunur."},{n:"03",title:"Sıfır Glikoz & İlave Şekersiz",desc:"Rafine şeker, glikoz şurubu veya kimyasal koruyucu eklenmez."},{n:"04",title:"\xc7oruh’tan Sofranıza Korumalı Paket",desc:"TR-25-K-006126 kayıtlı tesisten \xf6zenle kargolanır \xb7 pekefe.com"}].map((a,b)=>{let c=326+224*b;return`
          <rect x="84" y="${c}" width="912" height="194" rx="26" fill="${f.cardBg}" stroke="${f.cardStroke}" stroke-width="1.5"/>
          <rect x="118" y="${c+36}" width="72" height="72" rx="20" fill="${f.accentBg}"/>
          <text x="154" y="${c+83}" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="900" fill="${f.accentText}" text-anchor="middle">${a.n}</text>
          <text x="220" y="${c+72}" font-family="Georgia, DejaVu Serif, serif" font-size="31" font-weight="700" fill="${f.titleColor}">${o(a.title)}</text>
          ${q(p(a.desc,48,2),220,c+120,34,23,f.subColor,500,"start")}
        `}).join("");n=`
      <svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${f.bgStart}"/>
            <stop offset="52%" stop-color="${f.bgMid}"/>
            <stop offset="100%" stop-color="${f.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="1080" height="1350" fill="url(#bg)"/>
        <rect x="28" y="28" width="1024" height="1294" rx="30" fill="none" stroke="${f.hairline}" stroke-width="1.5"/>
        <text x="84" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${f.footerText}">@pekefeispir</text>
        <text x="540" y="168" font-family="Georgia, DejaVu Serif, serif" font-size="34" font-style="italic" fill="${f.accentBg}" text-anchor="middle">4 Adımda</text>
        <text x="540" y="236" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${f.titleColor}" text-anchor="middle">GER\xc7EK İSPİR SOFRASI</text>
        <line x1="220" y1="274" x2="860" y2="274" stroke="${f.hairline}" stroke-width="1"/>
        ${a}
        ${l}
      </svg>`}else{let a=r(c.cta||"Rehber ve \xfcr\xfcn bilgisini DM’den g\xf6nderelim");v={x:350,y:866,w:380,h:270,r:24},j&&m.push({input:j.buffer,left:1008-j.width,top:58}),n=`
      <svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${f.bgStart}"/>
            <stop offset="52%" stop-color="${f.bgMid}"/>
            <stop offset="100%" stop-color="${f.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stop-color="${f.glowColor}" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="${f.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1080" height="1350" fill="url(#bg)"/>
        <rect width="1080" height="1350" fill="url(#aura)"/>
        <rect x="28" y="28" width="1024" height="1294" rx="30" fill="none" stroke="${f.hairline}" stroke-width="1.5"/>

        <text x="84" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${f.footerText}">@pekefeispir</text>
        <rect x="356" y="246" width="368" height="44" rx="22" fill="${f.pillBg}" stroke="${f.cardStroke}" stroke-width="1"/>
        <text x="540" y="274" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${f.pillText}" text-anchor="middle" letter-spacing="2">B\xd6L\xdcM 08/08 \xb7 HIZLI REHBER</text>

        <text x="540" y="388" font-family="Georgia, DejaVu Serif, serif" font-size="60" font-weight="700" fill="${f.titleColor}" text-anchor="middle">YORUMA</text>
        <text x="540" y="510" font-family="Georgia, DejaVu Serif, serif" font-size="96" font-weight="700" fill="${f.accentBg}" text-anchor="middle">“${o(k.keyword)}”</text>
        <text x="540" y="608" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${f.titleColor}" text-anchor="middle">YAZIN</text>

        <rect x="130" y="676" width="820" height="96" rx="48" fill="${f.ctaBg}"/>
        <text x="540" y="734" font-family="DejaVu Sans, Arial, sans-serif" font-size="25" font-weight="800" fill="${f.ctaText}" text-anchor="middle">${o(a.slice(0,46))}</text>

        <rect x="${v.x-4}" y="${v.y-4}" width="${v.w+8}" height="${v.h+8}" rx="${v.r+4}" fill="none" stroke="${f.imgBorder}" stroke-width="2"/>
        <text x="540" y="1212" font-family="DejaVu Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="${f.footerText}" text-anchor="middle">Beğen &amp; Sonrası İ\xe7in Kaydet \xb7 www.pekefe.com</text>
        ${l}
      </svg>`}if(g&&v)try{let a=await u(g,v.w,v.h,v.r,f.pedestalBg);m.unshift({input:a,left:v.x,top:v.y})}catch{}return(0,i.default)(Buffer.from(n)).composite(m).png({compressionLevel:8}).toBuffer()}(C,m,w,d),D=`${v.id}-s${Math.max(1,Math.min(8,Math.floor(d)))}`}else if(v&&"checklist-card"===v.layoutKind){let a=Number(c.get("dot")||1),d=Number.isFinite(a)?a:1;b=await async function(a,b,c,d,e=1){let{width:f,height:g}=b,j=z[c%z.length],k=await s(d.imageUrl||a.productImage),l=!1!==d.showLogo,m=l?await t(52):null,n=(0,h.$l)(a.productName,a.productCategory),v=Math.max(1,Math.min(7,e)),w=2===v?"İspir’in Geleneksel \xdcretim K\xfclt\xfcr\xfc":3===v?"Sofra, Saklama ve Doğrulanan Kanıtlar":v>=4?"Ger\xe7ek İspir Farkını Keşfedin":a.contentIntelligence?.hook||a.instagram?.post?.hook||a.productName,x=r(d.headline||w),y=v>=2&&v<=4?`0${v} \xb7 ${a.productName.slice(0,28)}`:b.defaultEyebrow,A=o(d.eyebrow||y).toUpperCase(),B=o(d.cta||`Yoruma "${n.keyword}" yaz, rehberi g\xf6nderelim`),C=r(d.subtitle||""),D=[];if(C.includes("|")||C.includes(";"))D=C.split(/[|;]/).map(a=>a.trim()).filter(Boolean).slice(0,3);else if(C)D=[C,"Erzurum İspir geleneksel \xfcretim standardı","%100 katkısız \xb7 ilave şeker ve koruyucu yok"];else{let b=r(a.contentIntelligence?.story||"").split(".")[0]?.trim(),c=r(a.contentIntelligence?.proof||"").split(".")[0]?.trim(),d=r(a.contentIntelligence?.value||"").split(".")[0]?.trim();D=2===v?[b||`${a.productName} \xb7 İspir y\xfcksek yayla mirası`,"2014’ten beri değişmeyen geleneksel hazırlık","Doğal aroma ve doku korunarak \xf6zenli paketleme"]:[c||`${a.productName} \xb7 İspir k\xf6ken garantisi`,d||"İlave şeker ve yapay katkı i\xe7ermeyen ger\xe7ek \xfcretim","Serin ve g\xfcneş g\xf6rmeyen ortamda muhafaza \xf6nerisi"]}let E=[1,2,3,4].map(a=>{let b=a===Math.min(4,v);return`<circle cx="${860+(a-1)*34}" cy="88" r="${b?8:5}" fill="${b?j.accentBg:j.hairline}"/>`}).join(""),F=p(x,24,2),G=D.slice(0,3).map((a,b)=>{let c=516+170*b,d=p(a,25,3);return`
        <rect x="72" y="${c}" width="510" height="146" rx="20" fill="${j.cardBg}" stroke="${j.cardStroke}" stroke-width="1.2"/>
        <circle cx="114" cy="${c+46}" r="16" fill="${j.accentBg}"/>
        <path d="M106 ${c+46} L111 ${c+51} L123 ${c+40}" stroke="${j.accentText}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        ${q(d,146,c+46,30,21,j.titleColor,600,"start")}
      `}).join(""),H=[];m&&H.push({input:m.buffer,left:72,top:1206});let I=`
    <svg width="${f}" height="${g}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${j.bgStart}"/>
          <stop offset="52%" stop-color="${j.bgMid}"/>
          <stop offset="100%" stop-color="${j.bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="${f}" height="${g}" fill="url(#bg)"/>
      <rect x="30" y="30" width="${f-60}" height="${g-60}" rx="28" fill="none" stroke="${j.hairline}" stroke-width="1.5"/>

      <text x="72" y="94" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${j.footerText}" letter-spacing="2">${A}</text>
      ${E}
      <line x1="72" y1="128" x2="1008" y2="128" stroke="${j.hairline}" stroke-width="1"/>

      <rect x="72" y="168" width="52" height="4" rx="2" fill="${j.accentBg}"/>
      <text x="140" y="176" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${j.footerText}" letter-spacing="2">${o(a.productName.toUpperCase().slice(0,38))}</text>
      ${q(F,72,246,58,44,j.titleColor,700,"start",!0)}
      <text x="72" y="424" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="500" fill="${j.subColor}">Kaydet &amp; 3 Temel Ger\xe7eği İncele</text>

      ${G}

      <rect x="${612}" y="${496}" width="${400}" height="${528}" rx="${28}" fill="none" stroke="${j.imgBorder}" stroke-width="2"/>

      <rect x="72" y="1076" width="936" height="88" rx="44" fill="${j.ctaBg}"/>
      <text x="540" y="1129" font-family="DejaVu Sans, Arial, sans-serif" font-size="23" font-weight="800" fill="${j.ctaText}" text-anchor="middle">${B}</text>

      ${!m&&l?`<text x="72" y="1248" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${j.footerText}" letter-spacing="4">PEKEFE \xb7 İSPİR 2014</text>`:""}
      <text x="1008" y="1248" font-family="DejaVu Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="${j.footerText}" text-anchor="end">www.pekefe.com</text>
    </svg>`;if(k)try{let a=await u(k,392,520,24,j.pedestalBg);H.unshift({input:a,left:616,top:500})}catch{}return(0,i.default)(Buffer.from(I)).composite(H).png({compressionLevel:8}).toBuffer()}(C,v,m,w,d),D=v.id}else if(v&&("youtube-thumb"===v.layoutKind||"pinterest-vertical"===v.layoutKind))b=await async function(a,b,c,d){let{width:e,height:f}=b,g=z[c%z.length],h=await s(d.imageUrl||a.productImage),j=!1!==d.showLogo?await t(52):null,k="youtube-thumb"===b.layoutKind?a.youtube?.thumbnailText||a.productName:a.contentIntelligence?.hook||a.instagram?.post?.hook||a.productName,l=r(d.headline||k),m=b.maxHeadlineWords?l.split(/\s+/).filter(Boolean).slice(0,b.maxHeadlineWords).join(" "):l,n=r(d.subtitle||a.contentIntelligence?.story||a.productName),v=o(d.eyebrow||b.defaultEyebrow).toUpperCase(),w=o(d.cta||b.defaultCta),x="",y={x:0,y:0,w:0,h:0,r:24},A=[];if("youtube-thumb"===b.layoutKind){let b=e/1280;y={x:Math.round(700*b),y:Math.round(58*b),w:Math.round(522*b),h:Math.round(604*b),r:Math.round(24*b)};let c=p(m,15,2);j&&A.push({input:j.buffer,left:Math.round(68*b),top:Math.round(590*b)}),x=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${g.bgStart}"/>
            <stop offset="55%" stop-color="${g.bgMid}"/>
            <stop offset="100%" stop-color="${g.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${e}" height="${f}" fill="url(#bg)"/>
        <rect x="${Math.round(24*b)}" y="${Math.round(24*b)}" width="${e-Math.round(48*b)}" height="${f-Math.round(48*b)}" rx="${Math.round(22*b)}" fill="none" stroke="${g.hairline}" stroke-width="${Math.max(1.5,2*b)}"/>
        <text x="${Math.round(68*b)}" y="${Math.round(98*b)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(17*b)}" font-weight="800" fill="${g.footerText}" letter-spacing="2.4">${v}</text>
        <rect x="${Math.round(68*b)}" y="${Math.round(186*b)}" width="${Math.round(8*b)}" height="${Math.round(220*b)}" rx="4" fill="${g.accentBg}"/>
        ${q(c,Math.round(102*b),Math.round(256*b),Math.round(94*b),Math.round(74*b),g.titleColor,700,"start",!0)}
        <text x="${Math.round(68*b)}" y="${Math.round(528*b)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(24*b)}" font-weight="600" fill="${g.subColor}">${o(a.productName.slice(0,38))}</text>
        <text x="${Math.round((j?148:68)*b)}" y="${Math.round(632*b)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(22*b)}" font-weight="800" fill="${g.footerText}" letter-spacing="3">${w}</text>
        <rect x="${y.x-4}" y="${y.y-4}" width="${y.w+8}" height="${y.h+8}" rx="${y.r+4}" fill="none" stroke="${g.imgBorder}" stroke-width="2"/>
      </svg>`}else{y={x:80,y:500,w:840,h:720,r:26};let a=p(m,23,3),b=p(n,42,2);j&&A.push({input:j.buffer,left:e-72-j.width,top:54}),x=`
      <svg width="${e}" height="${f}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${g.bgStart}"/>
            <stop offset="50%" stop-color="${g.bgMid}"/>
            <stop offset="100%" stop-color="${g.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${e}" height="${f}" fill="url(#bg)"/>
        <rect x="28" y="28" width="${e-56}" height="${f-56}" rx="28" fill="none" stroke="${g.hairline}" stroke-width="1.5"/>
        <text x="72" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${g.footerText}" letter-spacing="2">${v}</text>
        <line x1="72" y1="124" x2="928" y2="124" stroke="${g.hairline}" stroke-width="1"/>
        <rect x="72" y="168" width="52" height="4" rx="2" fill="${g.accentBg}"/>
        ${q(a,72,236,56,42,g.titleColor,700,"start",!0)}
        ${q(b,72,412,32,22,g.subColor,500,"start")}
        <rect x="${y.x-4}" y="${y.y-4}" width="${y.w+8}" height="${y.h+8}" rx="${y.r+4}" fill="none" stroke="${g.imgBorder}" stroke-width="2"/>
        <rect x="80" y="1272" width="840" height="84" rx="42" fill="${g.ctaBg}"/>
        <text x="500" y="1323" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${g.ctaText}" text-anchor="middle">${w}</text>
        <text x="500" y="1426" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="700" fill="${g.footerText}" text-anchor="middle" letter-spacing="2">PEKEFE İSPİR \xb7 2014’TEN BERİ \xb7 WWW.PEKEFE.COM</text>
      </svg>`}if(h)try{let a=await u(h,y.w,y.h,y.r,g.pedestalBg);A.unshift({input:a,left:y.x,top:y.y})}catch{}return(0,i.default)(Buffer.from(x)).composite(A).png({compressionLevel:8}).toBuffer()}(C,v,m,w),D=v.id;else{let a=v?"story-vertical"===v.layoutKind?"reels-cover"===v.id?"ig-reels":"ig-story-1":"landscape-split"===v.layoutKind?"fb-post":"ig-post":y[k]?k:"ig-post";D=v?.id||a,b=await async function(a,b,c,d={},e=null){let f,g,{width:h,height:j}=y[b],k=z[(("wa-card"===b?3:"ig-post"===b?1:2*("yt-shorts"===b))+c)%z.length],l=await s(d.imageUrl||a.productImage),m=!1!==d.showLogo,n=m?await t("fb-post"===b?48:58):null,v=o((f=`${a.productName} ${a.productCategory}`.toLocaleLowerCase("tr-TR"),/(horis|hores|peynir helva)/i.test(f)?"HER HELVA TATLI DEĞİLDİR":/(kaymak|tereyağ|peynir)/i.test(f)?"YAYLADAN SOFRAYA":/(fasulye|bakliyat)/i.test(f)?"COĞRAFİ İŞARETLİ LEZZET":/(reyhan|kekik|baharat)/i.test(f)?"G\xd6LGEDE KURUYAN AROMA":/(aşma|kayısı|kurusu)/i.test(f)?"G\xdcNEŞ KURUSU GELENEĞİ":/(pekmez)/i.test(f)?"İSPİR G\xdcNEŞİNDE YOĞUNLAŞTI":/(pestil|köme|kome|muska|sarma)/i.test(f)?"%100 SAF DUT ŞIRASI":"İSPİR’DEN GELEN GELENEK")).toUpperCase(),w=o(d.eyebrow||e?.defaultEyebrow||(g=`${a.productName} ${a.productCategory}`.toLocaleLowerCase("tr-TR"),/(horis|hores|peynir helva)/i.test(g)?"ERZURUM İSPİR \xb7 TUZLU PEYNİR HELVASI":/(kaymak|tereyağ|peynir)/i.test(g)?"İSPİR YAYLASI \xb7 DOĞAL S\xdcT \xdcR\xdcN\xdc":/(fasulye|bakliyat)/i.test(g)?"COĞRAFİ İŞARETLİ \xb7 İSPİR ŞEKER FASULYESİ":/(reyhan|kekik|baharat)/i.test(g)?"İSPİR DAĞLARI \xb7 G\xd6LGE KURUSU":/(aşma|kayısı|kurusu)/i.test(g)?"ERZURUM İSPİR \xb7 K\xdcK\xdcRTS\xdcZ KURUTMA":/(pekmez)/i.test(g)?"İSPİR G\xdcN PEKMEZİ \xb7 %0 İLAVE ŞEKER":/(pestil|köme|kome|muska|sarma)/i.test(g)?"ERZURUM İSPİR \xb7 KETEN HASAVAN":"ERZURUM İSPİR \xb7 2014’TEN BERİ")).toUpperCase(),x="",A={x:140,y:420,w:800,h:620,r:32},B=[];if("ig-post"===b){let b=e?.id==="customer-testimonial",c=r(d.headline||(e?.id==="brand-story"?"2014'ten Beri İspir'den Gelen Değişmeyen Zanaat":e?.id==="ispir-heritage"?"\xc7oruh Vadisi ve Y\xfcksek İspir Yaylalarının Mirası":e?.id==="traditional-production"&&a.contentIntelligence?.story||a.instagram.post.hook)),f=r(d.subtitle||(e?.id==="product-carousel"?"01 / 04 \xb7 Ger\xe7ek İspir Farkını Kaydırarak Keşfedin":e?.id==="educational-infographic"?a.contentIntelligence?.proof||"%100 Katkısız \xb7 Doğal Geleneksel \xdcretim":a.productName)),g=r(d.cta||e?.defaultCta||"Keşfet \xb7 pekefe.com");A=b?{x:310,y:690,w:460,h:430,r:28}:{x:120,y:474,w:840,h:642,r:28};let i=p(c,b?28:26,3),l=p(f,46,2),s=240+58*Math.max(1,i.length)+12,t=n?h-72-n.width:h-72;n&&B.push({input:n.buffer,left:t,top:58}),x=`
      <svg width="${h}" height="${j}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${k.bgStart}"/>
            <stop offset="52%" stop-color="${k.bgMid}"/>
            <stop offset="100%" stop-color="${k.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="58%" r="48%">
            <stop offset="0%" stop-color="${k.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${k.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${h}" height="${j}" fill="url(#bg)"/>
        <rect width="${h}" height="${j}" fill="url(#aura)"/>
        <rect x="30" y="30" width="${h-60}" height="${j-60}" rx="28" fill="none" stroke="${k.hairline}" stroke-width="1.5"/>

        \x3c!-- Top Editorial Header Strip --\x3e
        <text x="72" y="88" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="${k.footerText}" letter-spacing="2.2">${w.slice(0,44)}</text>
        ${!n&&m?`<text x="1008" y="90" font-family="Georgia, DejaVu Serif, serif" font-size="26" font-weight="700" fill="${k.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>`:""}
        <line x1="72" y1="126" x2="1008" y2="126" stroke="${k.hairline}" stroke-width="1"/>

        ${b?`<text x="540" y="232" font-family="Georgia, DejaVu Serif, serif" font-size="110" fill="${k.accentBg}" text-anchor="middle" opacity="0.55">“</text>
               ${q(i,540,290,56,40,k.titleColor,700,"middle",!0)}
               ${q(l,540,505,34,22,k.subColor,600,"middle")}
               <rect x="390" y="592" width="300" height="38" rx="19" fill="${k.pillBg}" stroke="${k.cardStroke}" stroke-width="1"/>
               <text x="540" y="617" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${k.pillText}" text-anchor="middle" letter-spacing="1.6">DOĞRULANMIŞ SOFRA DENEYİMİ</text>`:`<rect x="72" y="168" width="54" height="4" rx="2" fill="${k.accentBg}"/>
               <text x="142" y="176" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="${k.footerText}" letter-spacing="2.4">${o(v.slice(0,42))}</text>
               ${q(i,72,240,58,44,k.titleColor,700,"start",!0)}
               ${q(l,72,s,32,21,k.subColor,500,"start")}`}

        \x3c!-- Framed Editorial Pedestal --\x3e
        <rect x="${A.x-4}" y="${A.y-4}" width="${A.w+8}" height="${A.h+8}" rx="${A.r+4}" fill="none" stroke="${k.imgBorder}" stroke-width="2"/>

        \x3c!-- Refined Gallery Footer --\x3e
        <line x1="72" y1="1156" x2="1008" y2="1156" stroke="${k.hairline}" stroke-width="1"/>
        <text x="72" y="1212" font-family="Georgia, DejaVu Serif, serif" font-size="25" font-weight="700" fill="${k.titleColor}">${o(a.productName.slice(0,34))}</text>
        <text x="72" y="1248" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="600" fill="${k.subColor}">Erzurum İspir \xb7 2014&apos;ten Beri Doğal \xdcretim</text>

        <rect x="646" y="1182" width="362" height="78" rx="39" fill="${k.ctaBg}"/>
        <text x="827" y="1227" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${k.ctaText}" text-anchor="middle">${o(g.slice(0,28))}</text>
      </svg>`}else if("wa-card"===b){A={x:64,y:186,w:452,h:650,r:28};let b=p(d.headline||a.productName,19,3),c=p(r(d.subtitle||a.whatsapp.statusCaption),26,4),e=r(d.cta||"Detaylar & Sipariş: www.pekefe.com");n&&B.push({input:n.buffer,left:h-64-n.width,top:54}),x=`
      <svg width="${h}" height="${j}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${k.bgStart}"/>
            <stop offset="50%" stop-color="${k.bgMid}"/>
            <stop offset="100%" stop-color="${k.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${h}" height="${j}" fill="url(#bg)"/>
        <rect x="28" y="28" width="${h-56}" height="${j-56}" rx="28" fill="none" stroke="${k.hairline}" stroke-width="1.5"/>

        <text x="64" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${k.footerText}" letter-spacing="2">${w.slice(0,40)}</text>
        <line x1="64" y1="128" x2="1016" y2="128" stroke="${k.hairline}" stroke-width="1"/>

        <rect x="${A.x-4}" y="${A.y-4}" width="${A.w+8}" height="${A.h+8}" rx="${A.r+4}" fill="none" stroke="${k.imgBorder}" stroke-width="2"/>

        <rect x="556" y="206" width="5" height="440" rx="2.5" fill="${k.accentBg}"/>
        <text x="582" y="232" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${k.footerText}" letter-spacing="2">${o(v)}</text>
        ${q(b,582,294,50,38,k.titleColor,700,"start",!0)}
        ${q(c,582,486,38,23,k.subColor,500,"start")}

        <text x="556" y="744" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${k.footerText}">DOĞRUDAN İSPİR’DEN SOFRANIZA</text>
        <text x="556" y="782" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="600" fill="${k.subColor}">%100 Katkısız \xb7 Geleneksel Hazırlık</text>

        <rect x="64" y="896" width="952" height="104" rx="52" fill="${k.ctaBg}"/>
        <text x="540" y="958" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${k.ctaText}" text-anchor="middle">${o(e.slice(0,48))}</text>
      </svg>`}else if("fb-post"===b||"gbp-post"===b){let c="gbp-post"===b;A=c?{x:54,y:108,w:468,h:684,r:24}:{x:46,y:48,w:446,h:534,r:24};let e=c?"ERZURUM İSPİR \xb7 GOOGLE İŞLETME":v,f=r(d.headline||(c?a.productName:a.facebook.hook)),g=r(d.subtitle||(c?a.googleBusiness.summary:a.facebook.questionForEngagement||a.facebook.postText)),i=r(d.cta||"\xdcr\xfcn\xfc & Hik\xe2yeyi Keşfet → pekefe.com"),l=p(f,25,3),m=p(g,40,c?5:3),s=c?566:534,t=h-s-50;n&&B.push({input:n.buffer,left:h-54-n.width,top:c?98:42}),x=`
      <svg width="${h}" height="${j}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${k.bgStart}"/>
            <stop offset="52%" stop-color="${k.bgMid}"/>
            <stop offset="100%" stop-color="${k.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${h}" height="${j}" fill="url(#bg)"/>
        <rect x="20" y="20" width="${h-40}" height="${j-40}" rx="24" fill="none" stroke="${k.hairline}" stroke-width="1.5"/>
        <rect x="${A.x-4}" y="${A.y-4}" width="${A.w+8}" height="${A.h+8}" rx="${A.r+4}" fill="none" stroke="${k.imgBorder}" stroke-width="2"/>

        <text x="${s}" y="${c?132:76}" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${k.footerText}" letter-spacing="2">${o(e.slice(0,40))}</text>
        <line x1="${s}" y1="${c?156:100}" x2="${s+t}" y2="${c?156:100}" stroke="${k.hairline}" stroke-width="1"/>

        ${q(l,s,c?218:158,c?54:46,c?40:36,k.titleColor,700,"start",!0)}
        ${q(m,s,c?430:326,34,21,k.subColor,500,"start")}

        <text x="${s}" y="${j-148}" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${k.footerText}" letter-spacing="1.2">%100 KATKISIZ \xb7 ERZURUM İSPİR \xb7 2014</text>

        <rect x="${s}" y="${j-122}" width="${t}" height="74" rx="37" fill="${k.ctaBg}"/>
        <text x="${s+t/2}" y="${j-77}" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="${k.ctaText}" text-anchor="middle">${o(i.slice(0,42))}</text>
      </svg>`}else{let c=b.startsWith("ig-story-"),e="ig-reels"===b,f="yt-shorts"===b,g="ig-story-1"===b?0:"ig-story-2"===b?1:2,i=a.instagram.story.slides?.[g],l=e?"REELS \xb7 İSPİR Y\xd6RESEL":f?"SHORTS \xb7 @PEKEFEISPIR":`HİK\xc2YE 0${g+1} / 03 \xb7 İSPİR`,m=r(d.headline||(e?a.instagram.reels.hook0_3s:f?a.youtube.shortsTitle.replace(/#shorts/gi,"").split(/\s+/).slice(0,4).join(" "):i?.headline||a.instagram.post.hook)),s=r(d.subtitle||(e?a.instagram.reels.cta15_25s:f?a.productName:i?.body||a.productName)),t=r(d.cta||("ig-story-1"===b?"Farkı G\xf6rmek İ\xe7in İlerle →":"ig-story-2"===b?"%100 Doğal İspir \xdcretimi":e?"İzle, Kaydet \xb7 pekefe.com":f?"www.pekefe.com":"\xdcr\xfcn\xfc Keşfet → pekefe.com"));A={x:130,y:740,w:820,h:650,r:30};let u=p(m,22,3),w=p(s,38,2),y=442+64*Math.max(1,u.length)+14,z=c?[0,1,2].map(a=>`<rect x="${76+32*a}" y="276" width="${a===g?26:12}" height="6" rx="3" fill="${a===g?k.accentBg:k.hairline}"/>`).join(""):"";n&&B.push({input:n.buffer,left:h-76-n.width,top:256}),x=`
      <svg width="${h}" height="${j}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${k.bgStart}"/>
            <stop offset="52%" stop-color="${k.bgMid}"/>
            <stop offset="100%" stop-color="${k.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="55%" r="45%">
            <stop offset="0%" stop-color="${k.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${k.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${h}" height="${j}" fill="url(#bg)"/>
        <rect width="${h}" height="${j}" fill="url(#aura)"/>

        \x3c!-- Safe-zone Centered Editorial Border (4:5 Grid Alignment Guide for Reels/Story) --\x3e
        <rect x="44" y="236" width="${h-88}" height="1376" rx="34" fill="none" stroke="${k.hairline}" stroke-width="1.5"/>
        ${z}

        \x3c!-- Top Badge inside Safe Zone (y >= 260) --\x3e
        <text x="${c?186:76}" y="294" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${k.footerText}" letter-spacing="2.2">${o(l)}</text>
        <line x1="76" y1="330" x2="1004" y2="330" stroke="${k.hairline}" stroke-width="1"/>

        \x3c!-- Hook Serif Headline (No Clunky Heavy Box) --\x3e
        <rect x="76" y="370" width="56" height="4" rx="2" fill="${k.accentBg}"/>
        <text x="148" y="378" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${k.footerText}" letter-spacing="2">${o(v)}</text>
        ${q(u,76,442,64,48,k.titleColor,700,"start",!0)}
        ${q(w,76,y,36,24,k.subColor,500,"start")}

        \x3c!-- Framed Product Visual (y=740..1390) --\x3e
        <rect x="${A.x-4}" y="${A.y-4}" width="${A.w+8}" height="${A.h+8}" rx="${A.r+4}" fill="none" stroke="${k.imgBorder}" stroke-width="2"/>

        ${e?`<circle cx="968" cy="378" r="24" fill="${k.pillBg}" stroke="${k.accentBg}" stroke-width="1.5"/>
               <polygon points="962,368 962,388 979,378" fill="${k.accentBg}"/>`:""}

        \x3c!-- CTA Pill strictly inside bottom Safe Zone (y <= 1560, leaves 320px+ clear!) --\x3e
        <rect x="130" y="1446" width="820" height="92" rx="46" fill="${k.ctaBg}"/>
        <text x="540" y="1501" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${k.ctaText}" text-anchor="middle">${o(t.slice(0,42))}</text>
      </svg>`}if(l)try{let a=await u(l,A.w,A.h,A.r,k.pedestalBg);B.unshift({input:a,left:A.x,top:A.y})}catch(a){console.warn("[SOCIAL VISUAL] Image composite skipped:",a)}return(0,i.default)(Buffer.from(x)).composite(B).png({compressionLevel:8}).toBuffer()}(C,a,m,w,v)}let E={"Content-Type":"image/png","Cache-Control":"no-cache, no-store, must-revalidate"};if(n){let a=(B.productSlug||"pekefe-urun").replace(/[^a-z0-9-_]/gi,"");E["Content-Disposition"]=`attachment; filename="pekefe-${a}-${D}-v${m+1}.png"`}return new e.NextResponse(new Uint8Array(b),{status:200,headers:E})}catch(a){return console.error("[SOCIAL VISUAL ERROR]",a),e.NextResponse.json({error:a?.message||"G\xf6rsel oluşturulamadı."},{status:500})}}d()}catch(a){d(a)}})},23899:(a,b,c)=>{c.d(b,{oP:()=>d,wu:()=>e});let d=[{id:"premium-product-post",name:"Premium Product Post",turkishName:"Premium \xdcr\xfcn Vitrini",platform:"Instagram Feed",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"PEKEFE \xb7 İSPİR 2014",defaultCta:"Keşfet \xb7 pekefe.com",layoutKind:"portrait-card",description:"Ana \xfcr\xfcn vitrini, kanca başlığı ve ger\xe7ek \xfcr\xfcn fotoğrafı kompozisyonu."},{id:"product-carousel",name:"Product Carousel",turkishName:"\xdcr\xfcn Karusel Slaytı",platform:"Instagram Carousel",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"KAYDIR & KEŞFET \xb7 01",defaultCta:"Detaylar i\xe7in kaydır →",layoutKind:"portrait-card",description:"\xc7ok slaytlı \xfcr\xfcn hik\xe2yesi ve fark anlatımı i\xe7in d\xfczenli karusel şablonu."},{id:"editorial-8-carousel",name:"8-Slide Editorial Carousel",turkishName:"8 Slaytlı Viral Rehber",platform:"Instagram 8-Slayt Carousel",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"İSPİR RE\xc7ETE REHBERİ \xb7 01/08",defaultCta:"Kaydet & Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"editorial-carousel-8",description:"Kapak kancası, 5 kanıt kartı (01/05–05/05), 4 adımlı \xf6zet ve yorum DM kapanışından oluşan 8 slaytlık Instagram serisi."},{id:"desktop-mobile-showcase",name:"Desktop + Mobile Build Showcase",turkishName:"Masa\xfcst\xfc + Mobil Vitrin",platform:"Instagram Reels / Post",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"MASA\xdcST\xdc + MOBİL VİTRİN \xb7 PEKEFE.COM",defaultCta:"Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"desktop-mobile-split",description:"Masa\xfcst\xfc tarayıcı ve mobil telefon \xe7er\xe7evesini eşzamanlı sunan, bilet/k\xfcnye \xf6zetli ve \xe7ıkartma rozetli vitrin şablonu."},{id:"grid-carousel-7",name:"7-Slide Dark/Light Grid Carousel",turkishName:"7 Slaytlı Dark/Light Grid",platform:"Instagram 7-Slayt Carousel",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"PEKEFE \xb7 İSPİR 2014",defaultCta:"Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"grid-carousel-7",description:"Koyu ve a\xe7ık ızgara zeminde macOS tarayıcı maketleriyle \xfcr\xfcn kanıtlarını sunan, 7. slaytta takip & DM CTA ile biten seri."},{id:"illustrated-3-stages",name:"3-Stage Illustrated Editorial Series",turkishName:"3 Aşamada İspir (İll\xfcstrasyon)",platform:"Instagram 3-Slayt Carousel / Reels",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"İSPİR \xdcRETİM HİK\xc2YESİ",defaultCta:"Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"illustrated-3-stages",description:"El \xe7izimi m\xfcrekkep & suluboya oda perspektifi, 1/3–3/3 saya\xe7 rozeti ve beyaz hap altyazı diliyle 3 aşamalı İspir serisi."},{id:"cream-grid-7",name:"7-Slide Cream Grid 5-Pillars Carousel",turkishName:"5 Fark \xb7 7 Slayt (Krem Izgara)",platform:"Instagram 7-Slayt Carousel",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"İSPİR \xdcRETİM REHBERİ",defaultCta:"Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"cream-grid-7",description:"Krem kare ızgara, b\xfcy\xfck filigran saya\xe7 (01–05), sert g\xf6lgeli vitrin kartı ve 5 tikli rozetle 7 slaytlık rehber."},{id:"checklist-reel-card",name:"Checklist Progress Card",turkishName:"7 Noktalı Bilgi & İtiraz Kartı",platform:"Instagram Carousel / Reels",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"1 \xb7 GER\xc7EK İSPİR REHBERİ",defaultCta:"Kaydet & Yoruma Anahtar Kelimeyi Yaz →",layoutKind:"checklist-card",description:"\xdcstte 7 noktalı ilerleme \xe7ubuğu, tek soru kancası, 3 onaylı check-list maddesi ve yorum CTA’sı."},{id:"brand-story",name:"Brand Story",turkishName:"Marka Hik\xe2yesi",platform:"Instagram / Facebook",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"İSPİR’DEN GELEN GELENEK \xb7 2014",defaultCta:"Hik\xe2yemizi Keşfet → pekefe.com",layoutKind:"portrait-card",description:"PEKEFE 2014 kuruluş felsefesi, aile ustalığı ve k\xfclt\xfcrel miras anlatımı."},{id:"ispir-heritage",name:"Ispir Heritage",turkishName:"İspir & \xc7oruh Mirası",platform:"Instagram / Pinterest",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"\xc7ORUH VADİSİ \xb7 COĞRAFİ MİRAS",defaultCta:"Coğrafyanın İzinde → pekefe.com",layoutKind:"portrait-card",description:"İspir coğrafyası, y\xfcksek rakım, iklim ve y\xf6resel gastronomi k\xfclt\xfcr\xfc."},{id:"traditional-production",name:"Traditional Production",turkishName:"Geleneksel \xdcretim Ger\xe7eği",platform:"Instagram / Facebook",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"DOĞRULANMIŞ \xdcRETİM S\xdcRECİ",defaultCta:"\xdcretim K\xfclt\xfcr\xfcm\xfcz\xfc İncele →",layoutKind:"portrait-card",description:"Visual Truth uyumlu, ger\xe7ek \xfcretim aşamasını anlatan belgesel kart."},{id:"artisan-portrait",name:"Artisan Portrait",turkishName:"Ustalık & Emek Portresi",platform:"Instagram / LinkedIn",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"USTALIK VE EMEK \xb7 PEKEFE",defaultCta:"Emeğin Hik\xe2yesi → pekefe.com",layoutKind:"portrait-card",description:"Ger\xe7ek \xfcretici ve zanaatk\xe2r anlatımı i\xe7in sıcak editoryal portre kartı."},{id:"educational-infographic",name:"Educational Infographic",turkishName:"Bilgilendirici İnfografik",platform:"Instagram / Pinterest",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"GASTRONOMİ REHBERİ \xb7 BİLİYOR MUYDUNUZ?",defaultCta:"Kaydet & Paylaş \xb7 pekefe.com",layoutKind:"portrait-card",description:"Brix, HMF, saklama koşulları ve \xfcr\xfcn farkları i\xe7in y\xfcksek kaydetmeli infografik."},{id:"customer-testimonial",name:"Customer Testimonial",turkishName:"Ger\xe7ek M\xfcşteri Deneyimi",platform:"Instagram / Facebook",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"DOĞRULANMIŞ SOFRA DENEYİMİ",defaultCta:"Siz de Keşfedin → pekefe.com",layoutKind:"portrait-card",description:"Yalnızca ger\xe7ek ve doğrulanmış m\xfcşteri yorumları i\xe7in sade alıntı tasarımı."},{id:"product-launch",name:"Product Launch",turkishName:"Yeni \xdcr\xfcn / İlk Hasat",platform:"Instagram / WhatsApp",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"YENİ MAHSUL \xb7 İLK HASAT",defaultCta:"İlk Hasadı Keşfet → pekefe.com",layoutKind:"portrait-card",description:"Yeni \xfcr\xfcn veya sezonun ilk hasadı i\xe7in premium lansman kartı (fiyatsız)."},{id:"seasonal-campaign",name:"Seasonal Campaign",turkishName:"Sezonluk \xd6zel Se\xe7ki",platform:"Instagram / Facebook",width:1080,height:1350,aspect:"4:5",defaultEyebrow:"SEZONLUK SE\xc7Kİ \xb7 PEKEFE İSPİR",defaultCta:"Se\xe7kiyi İncele → pekefe.com",layoutKind:"portrait-card",description:"Bayram, kış sofrası veya \xf6zel g\xfcn se\xe7kileri i\xe7in pazaryeri dili olmayan l\xfcks kart."},{id:"instagram-story",name:"Instagram Story",turkishName:"Instagram Hik\xe2ye (9:16)",platform:"Instagram Story",width:1080,height:1920,aspect:"9:16",defaultEyebrow:"PEKEFE \xb7 HİK\xc2YE",defaultCta:"Bağlantıya Dokun & Keşfet →",layoutKind:"story-vertical",description:"\xdcst/alt g\xfcvenli alan korumalı 9:16 dikey hik\xe2ye tasarımı."},{id:"reels-cover",name:"Reels Cover",turkishName:"Reels / TikTok Kapak",platform:"Instagram Reels / TikTok",width:1080,height:1920,aspect:"9:16",defaultEyebrow:"İSPİR’DEN KISA HİK\xc2YE \xb7 REELS",defaultCta:"İzlemek İ\xe7in Dokun →",layoutKind:"story-vertical",description:"4:5 profil ızgarasında ortalanan g\xfcvenli alanlı dikey video kapağı."},{id:"youtube-thumbnail",name:"YouTube Thumbnail",turkishName:"YouTube Kapak (Maks. 4 Kelime)",platform:"YouTube (@pekefeispir)",width:1280,height:720,aspect:"16:9",defaultEyebrow:"PEKEFE İSPİR",defaultCta:"@pekefeispir",maxHeadlineWords:4,layoutKind:"youtube-thumb",description:"Abartısız, sıfır clickbait, en fazla 3–4 kelimelik sinematik YouTube kapağı."},{id:"youtube-documentary-cover",name:"YouTube Documentary Cover",turkishName:"YouTube Belgesel Kapağı",platform:"YouTube (@pekefeispir)",width:1920,height:1080,aspect:"16:9",defaultEyebrow:"BELGESEL \xb7 \xc7ORUH VADİSİ",defaultCta:"PEKEFE BELGESEL SERİSİ",maxHeadlineWords:4,layoutKind:"youtube-thumb",description:"Uzun metraj \xfcretim hik\xe2yesi ve r\xf6portajlar i\xe7in 1920\xd71080 sinematik kapak."},{id:"pinterest-pin",name:"Pinterest Pin",turkishName:"Pinterest Gastronomi Pini",platform:"Pinterest",width:1e3,height:1500,aspect:"2:3",defaultEyebrow:"ANADOLU GASTRONOMİSİ \xb7 İSPİR",defaultCta:"Tarif & \xdcr\xfcn Detayı → pekefe.com",layoutKind:"pinterest-vertical",description:"2:3 dikey arama odaklı tarif, servis fikri ve y\xf6resel \xfcr\xfcn pini."},{id:"corporate-announcement",name:"Corporate Announcement",turkishName:"Kurumsal & B2B Duyuru",platform:"LinkedIn / Facebook",width:1200,height:627,aspect:"1.91:1",defaultEyebrow:"PEKEFE KURUMSAL \xb7 2014’TEN BERİ",defaultCta:"Kurumsal Hik\xe2yemiz → pekefe.com",layoutKind:"landscape-split",description:"LinkedIn ve kurumsal iş ortaklıkları i\xe7in vakur yatay duyuru kartı."}];function e(a){return a&&d.find(b=>b.id===a)||null}},29021:a=>{a.exports=require("fs")},29294:a=>{a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{a.exports=require("node:child_process")},33873:a=>{a.exports=require("path")},39192:(a,b,c)=>{c.r(b),c.d(b,{handler:()=>B,patchFetch:()=>A,routeModule:()=>w,serverHooks:()=>z,workAsyncStorage:()=>x,workUnitAsyncStorage:()=>y});var d=c(19225),e=c(84006),f=c(8317),g=c(99373),h=c(34775),i=c(24235),j=c(261),k=c(54365),l=c(90771),m=c(73461),n=c(67798),o=c(92280),p=c(63739),q=c(62018),r=c(45696),s=c(47929),t=c(86439),u=c(10246),v=c(37527);let w=new d.AppRouteRouteModule({definition:{kind:e.RouteKind.APP_ROUTE,page:"/api/social-media/visual/route",pathname:"/api/social-media/visual",filename:"route",bundlePath:"app/api/social-media/visual/route"},distDir:".next",relativeProjectDir:"",resolvedPagePath:"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\api\\social-media\\visual\\route.tsx",nextConfigOutput:"",userland:()=>c(23801),...{}}),{workAsyncStorage:x,workUnitAsyncStorage:y,serverHooks:z}=w;function A(){return(0,f.patchFetch)({workAsyncStorage:x,workUnitAsyncStorage:y})}async function B(a,b,c){c.requestMeta&&(0,g.setRequestMeta)(a,c.requestMeta),w.isDev&&(0,g.addRequestMeta)(a,"devRequestTimingInternalsEnd",process.hrtime.bigint());let d="/api/social-media/visual/route";"/index"===d&&(d="/");let{instrumentation:f}=await w.ensureInstrumentation(a,{deferSpans:!0});return w.traceRequest(a,{tracer:(0,h.getTracer)(),spanName:`${a.method||"GET"} ${d}`,httpTarget:a.url,instrumentation:f},(f,x)=>(async function(a,b,c,d,f,x,y){let z=await w.prepare(a,b,{srcPage:d,multiZoneDraftMode:f});if(!z)return b.statusCode=400,b.end("Bad Request"),null==c.waitUntil||c.waitUntil.call(c,Promise.resolve()),null;let{buildId:A,deploymentId:B,params:C,nextConfig:D,parsedUrl:E,isDraftMode:F,prerenderManifest:G,routerServerContext:H,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,resolvedPathname:K,clientReferenceManifest:L,serverActionsManifest:M,previewProps:N}=z,O=(0,j.normalizeAppPath)(d),P=!!G.routes[K]&&(w.isDev||(0,u.isRouteCacheOwner)(K,w.cacheOwner,G.routes[K])),Q=!!(G.dynamicRoutes[O]||P);if(Q&&!F){let c=G.dynamicRoutes[O];if(c&&!1===c.fallback&&!P){if(D.adapterPath)return await (async()=>((null==H?void 0:H.render404)?await H.render404(a,b,E,!1):b.end("This page could not be found"),null))();throw new t.NoFallbackError}}let R=null;!Q||w.isDev||F||(R="/index"===(R=K)?"/":R),M&&L&&(0,i.setManifestsSingleton)({page:d,clientReferenceManifest:L,serverActionsManifest:M});let S=a.method||"GET",T=(0,h.getTracer)(),U=!!(null==H?void 0:H.isWrappedByNextServer),V=!!(0,g.getRequestMeta)(a,"minimalMode"),W=(0,g.getRequestMeta)(a,"incrementalCache")||await w.getIncrementalCache(a,D,N,G,V);null==W||W.resetRequestCache(),globalThis.__incrementalCache=W;let X={params:C,previewProps:N,renderOpts:{experimental:{authInterrupts:!!D.experimental.authInterrupts,useCacheTimeout:D.experimental.useCacheTimeout,durableUseCacheEntries:!!D.experimental.durableUseCacheEntries},cacheComponents:!!D.cacheComponents,validationLevel:D.experimental.instantInsights.validationLevel,isDraftMode:F,incrementalCache:W,hmrRefreshHash:(0,g.getRequestMeta)(a,"hmrRefreshHash"),cacheLifeProfiles:D.cacheLife,staticPageGenerationTimeout:D.staticPageGenerationTimeout,waitUntil:c.waitUntil,onClose:a=>{b.closed?a():b.once("close",a)},onAfterTaskError:void 0},sharedContext:{buildId:A,deploymentId:B}},Y=new k.NodeNextRequest(a),Z=new k.NodeNextResponse(b),$=l.NextRequestAdapter.fromNodeNextRequest(Y,(0,l.signalFromNodeResponse)(b)),_=async({previousCacheEntry:e})=>{try{if(!V&&I&&J&&!e)return b.statusCode=404,b.setHeader("x-nextjs-cache","REVALIDATED"),b.end("This page could not be found"),null;let d=null===R?await w.handle($,X):await w.prerender($,X);a.fetchMetrics=X.renderOpts.fetchMetrics;let f=X.renderOpts.pendingWaitUntil;f&&c.waitUntil&&(c.waitUntil(f),f=void 0);let g=X.renderOpts.collectedTags;if(!Q)return await (0,o.I)(Y,Z,d,f),null;{let a=await d.blob(),b=(0,q.toNodeOutgoingHttpHeaders)(d.headers);g&&(b[s.NEXT_CACHE_TAGS_HEADER]=g),!b["content-type"]&&a.type&&(b["content-type"]=a.type);let c=void 0!==X.renderOpts.collectedRevalidate&&!(X.renderOpts.collectedRevalidate>=s.INFINITE_CACHE)&&X.renderOpts.collectedRevalidate,e=void 0===X.renderOpts.collectedExpire||X.renderOpts.collectedExpire>=s.INFINITE_CACHE?!1!==c&&c>0?D.expireTime:void 0:X.renderOpts.collectedExpire;return{value:{kind:v.CachedRouteKind.APP_ROUTE,status:d.status,body:Buffer.from(await a.arrayBuffer()),headers:b},cacheControl:{revalidate:c,expire:e}}}}catch(b){throw(null==e?void 0:e.isStale)&&await w.onRequestError(a,b,{routerKind:"App Router",routePath:d,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),b}};U||void 0===a.url||null==x||x.setAttribute("http.target",a.url),await (async d=>{try{var f,g;let d=await w.handleResponse({req:a,nextConfig:D,cacheKey:R,routeKind:e.RouteKind.APP_ROUTE,isFallback:!1,previewProps:N,prerenderManifest:G,isRoutePPREnabled:!1,isOnDemandRevalidate:I,revalidateOnlyGenerated:J,responseGenerator:_,waitUntil:c.waitUntil,isMinimalMode:V});if(null!==d&&"error"in d)throw d.error;if(!Q)return;if((null==d||null==(f=d.value)?void 0:f.kind)!==v.CachedRouteKind.APP_ROUTE)throw Error(`Invariant: app-route received invalid cache entry ${null==d||null==(g=d.value)?void 0:g.kind}`);V||b.setHeader("x-nextjs-cache",I?"REVALIDATED":d.isMiss?"MISS":d.isStale?"STALE":"HIT"),F&&b.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let h=(0,q.fromNodeOutgoingHttpHeaders)(d.value.headers);V&&Q||h.delete(s.NEXT_CACHE_TAGS_HEADER),!d.cacheControl||b.getHeader("Cache-Control")||h.get("Cache-Control")||h.set("Cache-Control",(0,r.getCacheControlHeader)(d.cacheControl));let i=d.value.status||200,j=(0,p.isNullBodyStatus)(i)?null:d.value.body;await (0,o.I)(Y,Z,new Response(j,{headers:h,status:i}));return}catch(c){if(c instanceof t.NoFallbackError||await w.onRequestError(a,c,{routerKind:"App Router",routePath:O,routeType:"route",revalidateReason:(0,n.getRevalidateReason)({isStaticGeneration:null!==R,isOnDemandRevalidate:I})},!1,H),Q)throw c;if(b.headersSent){if(d){let a=c instanceof Error?c:Error("Unknown app route error");d.recordException(a),d.setStatus({code:h.SpanStatusCode.ERROR,message:a.message}),d.setAttribute("error.type",a.name)}b.writableEnded||b.destroyed||b.end()}else await (0,o.I)(Y,Z,new Response(null,{status:500}));return}finally{(()=>{if(!d)return;let a=b.statusCode;d.setAttributes({"http.status_code":a,"next.rsc":!1}),a&&a>=500&&(d.setStatus({code:h.SpanStatusCode.ERROR}),d.setAttribute("error.type",a.toString()));let c=T.getRootSpanAttributes();if(!c)return;if(c.get("next.span_type")!==m.BaseServerSpan.handleRequest)return console.warn(`Unexpected root span type '${c.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let e=c.get("next.route")||O,f=`${S} ${e}`;d.setAttributes({"next.route":e,"http.route":e,"next.span_name":f}),d.updateName(f),y&&y!==d&&(y.setAttribute("http.route",e),y.updateName(f))})()}})(x)})(a,b,c,d,!1,f,x))}},42482:a=>{a.exports=import("sharp")},44870:a=>{a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},48161:a=>{a.exports=require("node:os")},55511:a=>{a.exports=require("crypto")},57975:a=>{a.exports=require("node:util")},63033:a=>{a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},73024:a=>{a.exports=require("node:fs")},73836:a=>{a.exports=require("node:fs/promises")},76760:a=>{a.exports=require("node:path")},77598:a=>{a.exports=require("node:crypto")},78474:a=>{a.exports=require("node:events")},84297:a=>{a.exports=require("async_hooks")},86439:a=>{a.exports=require("next/dist/shared/lib/no-fallback-error.external")}};var b=require("../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[7266,5592,7961,6641,4967,6394,3172,4746,9363],()=>b(b.s=39192));module.exports=c})();