(()=>{var a={};a.id=6071,a.ids=[6071],a.modules={1640:(a,b,c)=>{"use strict";c.r(b),c.d(b,{default:()=>e,metadata:()=>d});let d={title:"Blog & Tarifler",description:"Anadolu mutfağı \xfczerine makaleler, geleneksel tarifler, hasat g\xfcnl\xfckleri ve İspir'den hikayeler. PEKEFE i\xe7erik arşivi.",keywords:["pekefe blog","anadolu mutfağı","y\xf6resel tarifler","ispir","pekmez tarifi","hasat"],openGraph:{title:"Blog & Tarifler | Pekefe",description:"Anadolu mutfağı \xfczerine makaleler, geleneksel tarifler ve İspir'den hikayeler.",url:"https://www.pekefe.com/blog"},alternates:{canonical:"https://www.pekefe.com/blog"}};function e({children:a}){return a}},1708:a=>{"use strict";a.exports=require("node:process")},3295:a=>{"use strict";a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},4712:(a,b,c)=>{"use strict";c.d(b,{default:()=>d});let d=(0,c(77943).registerClientReference)(function(){throw Error("Attempted to call the default export of \"C:\\\\Users\\\\ETicaret\\\\Desktop\\\\PEKEFE\\\\webtasarim\\\\pekefe-app\\\\src\\\\components\\\\blog\\\\BlogShareActions.tsx\" from the server, but it's on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.")},"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\components\\blog\\BlogShareActions.tsx","default")},7066:a=>{"use strict";a.exports=require("node:tty")},8128:a=>{"use strict";a.exports=require("next/dist/server/runtime-reacts.external.js")},9990:(a,b,c)=>{"use strict";function d(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}c.d(b,{B:()=>k,Z:()=>d});let e=["script","iframe","object","embed","applet","style","svg","math","noscript","template","textarea","title"],f=new Set(["p","br","hr","div","span","h1","h2","h3","h4","h5","h6","strong","b","em","i","u","s","sub","sup","small","mark","blockquote","code","pre","ul","ol","li","a","img","figure","figcaption","table","thead","tbody","tfoot","tr","th","td","colgroup","col"]),g=new Set(["br","hr","img","col"]),h=new Set(["class","id","dir","lang","title","role","style"]),i={a:new Set(["href","target","rel"]),img:new Set(["src","alt","width","height","loading"]),td:new Set(["colspan","rowspan","align","valign","width","scope"]),th:new Set(["colspan","rowspan","align","valign","width","scope"]),col:new Set(["span","width"]),colgroup:new Set(["span","width"]),table:new Set(["border","cellpadding","cellspacing","width"])};function j(a){return a.replace(/&#x([0-9a-f]+);?/gi,(a,b)=>String.fromCodePoint(parseInt(b,16)||0)).replace(/&#([0-9]+);?/g,(a,b)=>String.fromCodePoint(parseInt(b,10)||0)).replace(/&colon;/gi,":").replace(/&tab;/gi,"	").replace(/&newline;/gi,"\n").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'")}function k(a){let b=String(a??"");if(!b)return"";for(let a of(b=b.replace(/<\x21--[\s\S]*?--\x3e/g,""),e)){let c=RegExp(`<\\s*${a}\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*${a}\\s*>`,"gi");b=b.replace(c,"");let d=RegExp(`<\\s*${a}\\b[^>]*\\/?>`,"gi");b=b.replace(d,"")}return b.replace(/<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g,(a,b,c,e)=>{let k=c.toLowerCase();if(!f.has(k))return"";if(b)return g.has(k)?"":`</${k}>`;let l=function(a,b){if(!b.trim())return"";let c=i[a],e=[],f=!1,g=!1;for(let{name:i,value:k}of function(a){let b,c=[],d=/([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;for(;null!==(b=d.exec(a));){let a=b[1].toLowerCase(),d=b[2]??b[3]??b[4]??"";c.push({name:a,value:d})}return c}(b))if(!i.startsWith("on")&&(h.has(i)||i.startsWith("aria-")||i.startsWith("data-")||c?.has(i))){if("style"===i){let a=j(k).split(";").map(a=>a.trim()).filter(Boolean).filter(a=>{let b=a.toLowerCase().replace(/\/\*[\s\S]*?\*\//g,"");return!(b.includes("expression")||b.includes("javascript:")||b.includes("vbscript:")||b.includes("-moz-binding")||b.includes("behavior:")||b.includes("@import")||b.includes("url("))&&/^[a-z-]+\s*:\s*.+$/i.test(a)}).join("; ");a&&e.push(`style="${d(a)}"`);continue}if("href"===i||"src"===i){let b="img"===a&&"src"===i;e.push(`${i}="${!function(a,b){let c=j(a).replace(/[\u0000-\u0020\u007f]/g,"").trim();if(!c)return!1;if(c.startsWith("/")&&!c.startsWith("//")||c.startsWith("#"))return!0;let d=c.toLowerCase();return!!(d.startsWith("http://")||d.startsWith("https://")||d.startsWith("mailto:")||d.startsWith("tel:")||b&&/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(c))}(k,b)?"#":d(k.trim())}"`);continue}if("target"===i&&"_blank"===k.trim().toLowerCase()){f=!0,e.push('target="_blank"');continue}if("rel"===i){g=!0,e.push(`rel="${d(k.trim())}"`);continue}e.push(k?`${i}="${d(k)}"`:i)}return"a"===a&&f&&!g&&e.push('rel="noopener noreferrer"'),e.length?` ${e.join(" ")}`:""}(k,e||""),m=e.trim().endsWith("/")||g.has(k);return`<${k}${l}${m?" /":""}>`})}},10381:(a,b)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0}),Object.defineProperty(b,"ReadonlyURLSearchParams",{enumerable:!0,get:function(){return d}});class c extends Error{constructor(){super("Method unavailable on `ReadonlyURLSearchParams`. Read more: https://nextjs.org/docs/app/api-reference/functions/use-search-params#updating-searchparams")}}class d extends URLSearchParams{append(){throw new c}delete(){throw new c}set(){throw new c}sort(){throw new c}}("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},10846:a=>{"use strict";a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},16698:a=>{"use strict";a.exports=require("node:async_hooks")},19121:a=>{"use strict";a.exports=require("next/dist/server/app-render/action-async-storage.external.js")},28354:a=>{"use strict";a.exports=require("util")},29021:a=>{"use strict";a.exports=require("fs")},29294:a=>{"use strict";a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},31421:a=>{"use strict";a.exports=require("node:child_process")},32171:(a,b,c)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0});var d={getRedirectError:function(){return i},getRedirectStatusCodeFromError:function(){return n},getRedirectTypeFromError:function(){return m},getURLFromRedirectError:function(){return l},permanentRedirect:function(){return k},redirect:function(){return j}};for(var e in d)Object.defineProperty(b,e,{enumerable:!0,get:d[e]});let f=c(81494),g=c(52220),h=c(73565);function i(a,b,c=f.RedirectStatusCode.TemporaryRedirect){let d=Error(g.REDIRECT_ERROR_CODE);return d.digest=`${g.REDIRECT_ERROR_CODE};${b};${a};${c};`,d}function j(a,b){throw i(a,b??=h.actionAsyncStorage?.getStore()?.isAction?"push":"replace",f.RedirectStatusCode.TemporaryRedirect)}function k(a,b="replace"){throw i(a,b,f.RedirectStatusCode.PermanentRedirect)}function l(a){return(0,g.isRedirectError)(a)?a.digest.split(";").slice(2,-2).join(";"):null}function m(a){if(!(0,g.isRedirectError)(a))throw Error("Not a redirect error");return a.digest.split(";",2)[1]}function n(a){if(!(0,g.isRedirectError)(a))throw Error("Not a redirect error");return Number(a.digest.split(";").at(-2))}("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},33873:a=>{"use strict";a.exports=require("path")},38522:a=>{"use strict";a.exports=require("node:zlib")},40565:(a,b,c)=>{"use strict";c.d(b,{default:()=>f});var d=c(48249),e=c(67484);function f({title:a,url:b}){let[c,g]=(0,e.useState)(!1),h=`https://wa.me/?text=${encodeURIComponent(`${a}
${b}`)}`;return(0,d.jsxs)("div",{className:"flex items-center gap-2 flex-wrap",children:[(0,d.jsxs)("a",{href:h,target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-xs font-bold transition-colors",title:"WhatsApp ile Paylaş",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-[15px]",children:"share"}),"WhatsApp'ta Paylaş"]}),(0,d.jsxs)("button",{type:"button",onClick:async()=>{try{await navigator.clipboard.writeText(b),g(!0),setTimeout(()=>g(!1),2e3)}catch{}},className:"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer",title:"Bağlantıyı Kopyala",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-[15px]",children:c?"check":"link"}),c?"Kopyalandı":"Linki Kopyala"]})]})}},41025:a=>{"use strict";a.exports=require("next/dist/server/app-render/dynamic-access-async-storage.external.js")},41454:(a,b,c)=>{"use strict";c.d(b,{default:()=>f});var d=c(48249),e=c(67484);function f(){let[a,b]=(0,e.useState)(0);return(0,d.jsx)("div",{"aria-hidden":"true",className:"fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent pointer-events-none",children:(0,d.jsx)("div",{className:"h-full bg-gradient-to-r from-[#6b1d2f] via-[#b45309] to-[#f59e0b] transition-[width] duration-150 ease-out",style:{width:`${a}%`}})})}},44057:(a,b,c)=>{"use strict";function d(){throw Error("`unauthorized()` is experimental and only allowed to be used when `experimental.authInterrupts` is enabled.")}Object.defineProperty(b,"__esModule",{value:!0}),Object.defineProperty(b,"unauthorized",{enumerable:!0,get:function(){return d}}),c(7638).HTTP_ERROR_FALLBACK_ERROR_CODE,("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},46060:a=>{"use strict";a.exports=require("next/dist/shared/lib/no-fallback-error.external.js")},48161:a=>{"use strict";a.exports=require("node:os")},52283:(a,b,c)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0}),Object.defineProperty(b,"notFound",{enumerable:!0,get:function(){return f}});let d=c(7638),e=`${d.HTTP_ERROR_FALLBACK_ERROR_CODE};404`;function f(){let a=Error(e);throw a.digest=e,a}("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},55511:a=>{"use strict";a.exports=require("crypto")},57975:a=>{"use strict";a.exports=require("node:util")},63033:a=>{"use strict";a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},66610:(a,b,c)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0});var d={ReadonlyURLSearchParams:function(){return f.ReadonlyURLSearchParams},RedirectType:function(){return m},forbidden:function(){return i.forbidden},notFound:function(){return h.notFound},permanentRedirect:function(){return g.permanentRedirect},redirect:function(){return g.redirect},unauthorized:function(){return j.unauthorized},unstable_isUnrecognizedActionError:function(){return l},unstable_rethrow:function(){return k.unstable_rethrow}};for(var e in d)Object.defineProperty(b,e,{enumerable:!0,get:d[e]});let f=c(10381),g=c(32171),h=c(52283),i=c(92606),j=c(44057),k=c(98621);function l(){throw Error("`unstable_isUnrecognizedActionError` can only be used on the client.")}let m={push:"push",replace:"replace"};("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},73024:a=>{"use strict";a.exports=require("node:fs")},73341:(a,b,c)=>{Promise.resolve().then(c.t.bind(c,23318,23)),Promise.resolve().then(c.t.bind(c,58637,23)),Promise.resolve().then(c.bind(c,75092)),Promise.resolve().then(c.bind(c,4712))},73565:(a,b,c)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0});var d={actionAsyncStorage:function(){return f.actionAsyncStorage},workAsyncStorage:function(){return g.workAsyncStorage},workUnitAsyncStorage:function(){return h.workUnitAsyncStorage}};for(var e in d)Object.defineProperty(b,e,{enumerable:!0,get:d[e]});let f=c(19121),g=c(29294),h=c(63033);("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},73836:a=>{"use strict";a.exports=require("node:fs/promises")},75092:(a,b,c)=>{"use strict";c.d(b,{default:()=>d});let d=(0,c(77943).registerClientReference)(function(){throw Error("Attempted to call the default export of \"C:\\\\Users\\\\ETicaret\\\\Desktop\\\\PEKEFE\\\\webtasarim\\\\pekefe-app\\\\src\\\\components\\\\blog\\\\BlogReadingProgress.tsx\" from the server, but it's on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.")},"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\components\\blog\\BlogReadingProgress.tsx","default")},76006:(a,b,c)=>{"use strict";c.r(b),c.d(b,{__next_app__:()=>x,handler:()=>z,routeModule:()=>y});var d=c(21635),e=c(86315),f=c(1020),g=c(61287),h={};for(let a in g)0>["default","__next_app__","routeModule","handler"].indexOf(a)&&(h[a]=()=>g[a]);c.d(b,h);let i=(0,d.p)(()=>Promise.resolve().then(c.bind(c,50385))),j=(0,d.p)(()=>Promise.resolve().then(c.bind(c,57353))),k=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,95547,23))),l=(0,d.p)(()=>Promise.resolve().then(c.bind(c,63587))),m=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,45270,23))),n=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,28193,23))),o=(0,d.p)(()=>Promise.resolve().then(c.bind(c,1182))),p=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,95547,23))),q=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,45270,23))),r=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,28193,23))),s=(0,d.p)(()=>Promise.resolve().then(c.bind(c,1640))),t=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,95547,23))),u=(0,d.p)(()=>Promise.resolve().then(c.t.bind(c,95547,23))),v={children:["",{children:["(shop)",{children:["blog",{children:["[slug]",{children:["__PAGE__",{},{page:[(0,d.p)(()=>Promise.resolve().then(c.bind(c,77738))),"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\(shop)\\blog\\[slug]\\page.js"]}]},{"global-error":[u,"next/dist/client/components/builtin/global-error.js"]},["pekmezli-kurabiye"]]},{layout:[s,"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\(shop)\\blog\\layout.js"],"global-error":[t,"next/dist/client/components/builtin/global-error.js"]},[]]},{layout:[o,"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\(shop)\\layout.js"],"global-error":[p,"next/dist/client/components/builtin/global-error.js"],forbidden:[q,"next/dist/client/components/builtin/forbidden.js"],unauthorized:[r,"next/dist/client/components/builtin/unauthorized.js"],metadata:{icon:[async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,70440)))()).default(a),async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,78162)))()).default(a)],apple:[async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,94650)))()).default(a)],openGraph:[],twitter:[],manifest:"/manifest.webmanifest"}},[]]},{layout:[i,"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\layout.js"],error:[j,"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\error.js"],"global-error":[k,"next/dist/client/components/builtin/global-error.js"],"not-found":[l,"C:\\Users\\ETicaret\\Desktop\\PEKEFE\\webtasarim\\pekefe-app\\src\\app\\not-found.js"],forbidden:[m,"next/dist/client/components/builtin/forbidden.js"],unauthorized:[n,"next/dist/client/components/builtin/unauthorized.js"],metadata:{icon:[async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,70440)))()).default(a),async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,78162)))()).default(a)],apple:[async a=>(await (0,d.p)(()=>Promise.resolve().then(c.bind(c,94650)))()).default(a)],openGraph:[],twitter:[],manifest:"/manifest.webmanifest"}},[]]}.children,w=(0,e.H)({tree:v,page:"/(shop)/blog/[slug]/page",pathname:"/blog/[slug]",require:c,loadChunk:()=>Promise.resolve(),interopDefault:f.T}),x=w.__next_app__,y=w.routeModule,z=w.handler},76760:a=>{"use strict";a.exports=require("node:path")},77598:a=>{"use strict";a.exports=require("node:crypto")},77738:(a,b,c)=>{"use strict";c.r(b),c.d(b,{default:()=>u,dynamic:()=>r,generateMetadata:()=>t});var d=c(5735),e=c(93061);c(91970);var f=c(63059),g=c.n(f),h=c(29978),i=c(2836),j=c(74867),k=c(56394);function l(a){return a.replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/\s+/g," ").trim()}function m(a){return l(a).toLocaleLowerCase("tr-TR").replace(/[^a-z0-9çğıöşü]/gi,"")}function n(a){if(/<(ul|ol|li|table|tr|td|th|p|blockquote|section|article|div)\b/i.test(a))return!1;let b=l(a);if(b.length<3||b.length>115)return!1;let c=b.match(/[.!?]\s+[A-ZÇĞİÖŞÜ]/g);if(c&&c.length>=1){let a=b.replace(/^\d+\.\s+/,"");if(/[.!?]\s+[A-ZÇĞİÖŞÜ]/.test(a))return!1}return!(b.length>75&&/\.\s*$/.test(b))||!!/^\d+\.\s+/.test(b)}var o=c(4712),p=c(75092),q=c(9990);let r="force-dynamic",s=(0,j.l)().map(a=>({...a,readTime:"4 dk okuma",createdAt:"2026-11-30T10:00:00.000Z"}));async function t({params:a}){let{slug:b}=await a,c=null;try{c=await e.prisma.blogPost.findUnique({where:{slug:b}})}catch{}if(c||(c=s.find(a=>a.slug===b||a.id===b)),!c)return{title:"Yazı Bulunamadı"};let d=`${c.title} | PEKEFE`,f=/pekefe/i.test(d)?{absolute:d}:d,g=c.metaDesc||c.title,h=`https://www.pekefe.com/blog/${c.slug}`,i=c.image||"/pekefe-dut-pekmezi-kavanoz-tr.jpg",j=i.startsWith("http")?i:`https://www.pekefe.com${i.startsWith("/")?"":"/"}${i}`;return{title:f,description:g,alternates:{canonical:h},openGraph:{title:d,description:g,url:h,siteName:"PEKEFE İspir Y\xf6resel \xdcr\xfcnler",images:[{url:j,width:1200,height:630,alt:c.title}],locale:"tr_TR",type:"article",publishedTime:c.createdAt,authors:["İlhan Efe","PEKEFE"]},twitter:{card:"summary_large_image",title:d,description:g,images:[j]},keywords:[c.category||"ispir y\xf6resel","erzurum ispir","pekefe","ilhan efe","katkısız y\xf6resel \xfcr\xfcnler",...String(c.slug||"").split("-").filter(a=>a.length>3).slice(0,6)]}}async function u({params:a}){let b,{slug:c}=await a,f=null,j=[];try{(f=await e.prisma.blogPost.findFirst({where:{OR:[{slug:c},{id:c}],isActive:!0}}))&&(j=await e.prisma.blogPost.findMany({where:{id:{not:f.id},isActive:!0},take:3,orderBy:{createdAt:"desc"}}))}catch(a){console.warn("DB lookup error in blog post page:",a)}f||((f=s.find(a=>a.slug===c||a.id===c))||(f=s[0]),j=s.filter(a=>a.id!==f.id).slice(0,3));let r=function(a){if(!a)return"30 Ağustos 2026";try{let b=new Date(a);if(isNaN(b.getTime()))return"30 Ağustos 2026";return b.toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"})}catch{return"30 Ağustos 2026"}}(f.createdAt),t="hmf-nedir-pekmez-uretiminde-sicakligin-onemi"===f.slug||"blog-hmf"===f.id,v=`https://www.pekefe.com/blog/${f.slug}`,w=function(a,b){let c=String(a||"").trim(),d=l(c),e=d?d.split(/\s+/).filter(Boolean).length:0,f=`${Math.max(2,Math.ceil(e/190))} dk okuma`;if(!c||!/<[a-z][\s\S]*>/i.test(c))return{html:c,toc:[],wordCount:e,readTimeLabel:f};c=(c=(c=(c=(c=(c=(c=c.replace(/\sstyle=(["'])([\s\S]*?)\1/gi,(a,b,c)=>{let d=c.split(";").map(a=>a.trim()).filter(Boolean).filter(a=>{let b=a.split(":")[0]?.trim().toLowerCase()||"";return"max-width"===b||"aspect-ratio"===b});return 0===d.length?"":` style="${d.join("; ")}"`})).replace(/\s(align|bgcolor|border|cellpadding|cellspacing|face|size|color)=(["'])[^"']*\2/gi,"")).replace(/\sclass=(["'])[^"']*(Mso|gmail|separator|tr-caption)[^"']*\1/gi,"")).replace(/<\/?font[^>]*>/gi,"")).replace(/<(b|strong)[^>]*>([\s\S]*?)<\/\1>/gi,(a,b,c)=>/<(p|div|ul|ol|li|table|tr|td|th|h[1-6])\b/i.test(c)||l(c).length>120?c:a)).replace(/<(td|th)([^>]*)>([\s\S]*?)<\/\1>/gi,(a,b,c,d)=>{let e=String(d||"").replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi,"$1").replace(/<\/?span[^>]*>/gi,"").replace(/^\s*<p[^>]*>([\s\S]*?)<\/p>\s*$/i,"$1").replace(/^\s*<div[^>]*>([\s\S]*?)<\/div>\s*$/i,"$1").trim();if("td"===b.toLowerCase()){let a=e.match(/^<(b|strong)[^>]*>([\s\S]*?)<\/\1>$/i);a&&l(a[2]).length>18&&(e=a[2].trim())}return`<${b}${c}>${e}</${b}>`})).replace(/<li([^>]*)>([\s\S]*?)<\/li>/gi,(a,b,c)=>{let d=String(c||"").replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi,"$1").replace(/<\/?p[^>]*>/gi,"").trim();return`<li${b}>${d}</li>`});for(let a=0;a<2;a++)c=c.replace(/<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi,(a,b,c,d)=>{let e=String(b).toLowerCase();if(!n(d))return/<(ul|ol|table|p|div|blockquote)\b/i.test(d)?`<div>${d}</div>`:`<p>${d}</p>`;let f=d.replace(/<\/?(u|b|strong|span)[^>]*>/gi,"").replace(/\s+/g," ").trim(),g="h1"===e?"h2":e;return`<${g}${c}>${f}</${g}>`});c=(c=c.replace(/<(p|div)([^>]*)>([\s\S]*?)<\/\1>/gi,(a,b,c,d)=>{let e=String(d||"").trim();if(!e)return"";if(/<(ul|ol|table|img|iframe|p|div|h[1-6])\b/i.test(e))return a;let f=l(e);if(f.length<4||f.length>105)return a;if((/^<(?:b|strong|span)[^>]*>\s*<u[^>]*>[\s\S]*?<\/u>\s*<\/(?:b|strong|span)>$/i.test(e)||/^<u[^>]*>[\s\S]*?<\/u>$/i.test(e))&&n(e)){let a=e.replace(/<\/?(u|b|strong|span)[^>]*>/gi,"").trim();return`<h2>${a}</h2>`}if((/^<(b|strong)[^>]*>[\s\S]*?<\/\1>$/i.test(e)||/^<span[^>]*>\s*<(b|strong)[^>]*>[\s\S]*?<\/\1>\s*<\/span>$/i.test(e))&&n(e)){let a=e.replace(/<\/?(u|b|strong|span)[^>]*>/gi,"").trim();if(/^\d+\.\s+/.test(a))return`<h3>${a}</h3>`;if(/\?\s*$/.test(a)||a.length<=75&&!/[.:,;]\s*$/.test(a))return`<h2>${a}</h2>`}if(/^\d+\.\s+[A-ZÇĞİÖŞÜ]/.test(f)&&f.length<=70&&!/[.:;]$/.test(f)){let a=e.replace(/<\/?(u|b|strong|span)[^>]*>/gi,"").trim();return`<h3>${a}</h3>`}return a})).replace(/<(p|div)[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/\1>/gi,"").replace(/(<br\s*\/?>\s*){3,}/gi,"<br /><br />");let g=m(b);if(g){let a=c.match(/^\s*<(h1|h2|h3|p|div)[^>]*>([\s\S]*?)<\/\1>\s*/i);if(a){let b=m(a[2]);b&&(b===g||b.includes(g)||g.includes(b))&&b.length>=Math.min(20,g.length)&&(c=c.slice(a[0].length).trim())}}c=c.replace(/<table([^>]*)>([\s\S]*?)<\/table>/gi,(a,b,c)=>`<div class="pekefe-table-wrap"><table${b}>${c}</table></div>`);let h=[],i=0;return{html:c=c.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,(a,b,c,d)=>{let e=l(d);if(!e||e.length<4||e.length>105)return a;i+=1;let f=String(c||"").match(/\bid=(["'])([^"']+)\1/i),g=f?f[2]:`bolum-${i}`;return(h.push({id:g,text:e,level:"h3"===b.toLowerCase()?"h3":"h2"}),f)?a:`<${b}${c} id="${g}">${d}</${b}>`}),toc:h,wordCount:e,readTimeLabel:f}}(f.content||"",f.title||""),x=w.html,y=w.toc,z=w.readTimeLabel,A=[];try{let a=await (0,k.Wo)();if(Array.isArray(a)&&a.length>0){let b=`${f.title||""} ${f.slug||""} ${f.category||""}`.toLocaleLowerCase("tr-TR"),c=[{match:/pestil/,keys:["pestil","sarma","muska"]},{match:/köme|kome|sucuk/,keys:["k\xf6me","kome","pestil"]},{match:/kaymak|horis|peynir helva|kahvalt/,keys:["kaymak","horis","peynir","tereyağ"]},{match:/fasulye/,keys:["fasulye"]},{match:/reyhan/,keys:["reyhan","pekmez"]},{match:/dut kurusu|aşma|asma|kayısı/,keys:["kurusu","aşma","asma","dut"]},{match:/karadut/,keys:["karadut","ceviz","pekmez"]},{match:/pekmez|hmf|gün pekmez|kargo/,keys:["dut pekmezi","pekmez","pestil","k\xf6me"]},{match:/bal|yayla|kaçkar/,keys:["bal","pekmez","kaymak"]}].find(a=>a.match.test(b));A=a.filter(a=>a&&!1!==a.active&&Number(a.stock??1)>0).map(a=>{let b=`${a.name||""} ${a.category||""}`.toLocaleLowerCase("tr-TR"),d=0;return c&&c.keys.forEach((a,c)=>{b.includes(a)&&(d+=10-2*c)}),(a.featured||a.isFeatured)&&(d+=1),{p:a,score:d}}).sort((a,b)=>b.score-a.score).slice(0,3).map(a=>{let b=a.p,c=Array.isArray(b.variants)&&b.variants.length>0?Number(b.variants[0]?.price||0):0,d=c>0?c:Number(b.sale_price||b.price||0),e=b.image||Array.isArray(b.images)&&b.images[0]?.url||(Array.isArray(b.images)&&"string"==typeof b.images[0]?b.images[0]:"")||"/pekefe-dut-pekmezi-kavanoz-tr.jpg";return{id:b.id,slug:b.slug||b.id,name:b.name,price:d,image:e}})}}catch{}let B=f.image?f.image.startsWith("http")?f.image:`https://www.pekefe.com${f.image.startsWith("/")?"":"/"}${f.image}`:"https://www.pekefe.com/pekefe-dut-pekmezi-kavanoz-tr.jpg",C={"@context":"https://schema.org","@type":"BlogPosting",headline:f.title,description:f.metaDesc||f.title,image:B,datePublished:f.createdAt,dateModified:f.updatedAt||f.createdAt,author:{"@type":"Person",name:"İlhan Efe",jobTitle:"Geleneksel İspir \xdcreticisi"},publisher:{"@type":"Organization",name:"PEKEFE İspir Y\xf6resel \xdcr\xfcnler",logo:{"@type":"ImageObject",url:"https://www.pekefe.com/logo.png"}},mainEntityOfPage:{"@type":"WebPage","@id":`https://www.pekefe.com/blog/${f.slug}`}},D={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Ana Sayfa",item:"https://www.pekefe.com"},{"@type":"ListItem",position:2,name:"Blog",item:"https://www.pekefe.com/blog"},{"@type":"ListItem",position:3,name:f.title,item:`https://www.pekefe.com/blog/${f.slug}`}]},E=[],F=/<h[23][^>]*>([^<]*\?[^<]*)<\/h[23]>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;for(;null!==(b=F.exec(x));){let a=b[1].replace(/<[^>]+>/g,"").trim(),c=b[2].replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();a.length>8&&c.length>15&&E.push({"@type":"Question",name:a,acceptedAnswer:{"@type":"Answer",text:c}})}let G=E.length>=2?{"@context":"https://schema.org","@type":"FAQPage",mainEntity:E}:null;return(0,d.jsxs)("main",{className:"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12",children:[(0,d.jsx)(p.default,{}),(0,d.jsx)("style",{children:`
        .pekefe-blog-content {
          color: #334155;
          font-size: 16.5px;
          line-height: 1.82;
          font-weight: 400;
          text-align: left;
          letter-spacing: -0.005em;
          word-break: break-word;
        }
        .dark .pekefe-blog-content {
          color: #e2e8f0;
        }
        .pekefe-blog-content p,
        .pekefe-blog-content div,
        .pekefe-blog-content li,
        .pekefe-blog-content td,
        .pekefe-blog-content th {
          text-align: left !important;
        }
        .pekefe-blog-content p {
          font-size: 16.5px;
          line-height: 1.82;
          font-weight: 400;
          color: #334155;
          margin-top: 0;
          margin-bottom: 1.2rem;
        }
        .dark .pekefe-blog-content p {
          color: #e2e8f0;
        }
        .pekefe-blog-content h2 {
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.6rem;
          line-height: 1.3;
          font-weight: 800;
          color: #360e17;
          margin-top: 2.5rem;
          margin-bottom: 1rem;
          padding-bottom: 0.55rem;
          border-bottom: 1px solid #efe4dc;
          scroll-margin-top: 105px;
        }
        .dark .pekefe-blog-content h2 {
          color: #fef3c7;
          border-bottom-color: #334155;
        }
        .pekefe-blog-content h3 {
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.22rem;
          line-height: 1.38;
          font-weight: 700;
          color: #6b1d2f;
          margin-top: 1.85rem;
          margin-bottom: 0.65rem;
          scroll-margin-top: 105px;
        }
        .dark .pekefe-blog-content h3 {
          color: #fcd34d;
        }
        .pekefe-blog-content h4 {
          font-size: 1.05rem;
          line-height: 1.45;
          font-weight: 700;
          color: #360e17;
          margin-top: 1.4rem;
          margin-bottom: 0.5rem;
        }
        .pekefe-blog-content div {
          margin-bottom: 0.75rem;
        }
        .pekefe-blog-content ul {
          list-style: none;
          padding-left: 0;
          margin: 1.1rem 0 1.45rem 0;
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }
        .pekefe-blog-content ul li {
          position: relative;
          padding-left: 1.45rem;
          font-size: 16px;
          line-height: 1.78;
          font-weight: 400;
          color: #334155;
        }
        .dark .pekefe-blog-content ul li {
          color: #e2e8f0;
        }
        .pekefe-blog-content ul li::before {
          content: "";
          position: absolute;
          left: 0.25rem;
          top: 0.68rem;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #b45309;
        }
        .pekefe-blog-content ol {
          list-style: decimal;
          padding-left: 1.5rem;
          margin: 1.1rem 0 1.45rem 0;
        }
        .pekefe-blog-content ol li {
          margin-bottom: 0.6rem;
          padding-left: 0.35rem;
          font-size: 16px;
          line-height: 1.78;
          font-weight: 400;
        }
        .pekefe-blog-content strong,
        .pekefe-blog-content b {
          color: #1e293b;
          font-weight: 600;
        }
        .dark .pekefe-blog-content strong,
        .dark .pekefe-blog-content b {
          color: #ffffff;
        }
        .pekefe-blog-content a {
          color: #6b1d2f;
          font-weight: 600;
          text-decoration: underline;
          text-decoration-color: rgba(180, 83, 9, 0.5);
          text-underline-offset: 3px;
          transition: color 0.15s ease, text-decoration-color 0.15s ease;
        }
        .pekefe-blog-content a:hover {
          color: #b45309;
          text-decoration-color: #b45309;
        }
        .pekefe-blog-content u {
          text-decoration: underline;
          text-decoration-color: rgba(180, 83, 9, 0.45);
          text-underline-offset: 3px;
        }
        .pekefe-blog-content blockquote {
          border-left: 4px solid #b45309;
          background: #fdf8f4;
          padding: 1.1rem 1.35rem;
          border-radius: 0 14px 14px 0;
          margin: 1.6rem 0;
          font-style: italic;
          color: #360e17;
        }
        .dark .pekefe-blog-content blockquote {
          background: rgba(30, 41, 59, 0.7);
          color: #fef3c7;
        }
        .pekefe-blog-content img {
          border-radius: 16px;
          max-width: 100%;
          height: auto;
          margin: 1.5rem 0;
        }
        /* Profesyonel Dergi & E-Ticaret Karşılaştırma Tabloları */
        .pekefe-blog-content .pekefe-table-wrap {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          margin: 1.75rem 0 2rem 0;
          border-radius: 16px;
          border: 1px solid #e7dcd4;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(54, 14, 23, 0.04);
        }
        @media (max-width: 640px) {
          .pekefe-blog-content {
            font-size: 15.5px;
            line-height: 1.78;
          }
          .pekefe-blog-content h2 {
            font-size: 1.35rem;
            margin-top: 2rem;
          }
          .pekefe-blog-content h3 {
            font-size: 1.12rem;
          }
          .pekefe-blog-content table {
            min-width: 440px;
          }
          .pekefe-blog-content th,
          .pekefe-blog-content td {
            padding: 10px 12px !important;
            font-size: 13.5px !important;
          }
        }
        .dark .pekefe-blog-content .pekefe-table-wrap {
          border-color: #334155;
          background: #0f172a;
        }
        .pekefe-blog-content table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14.5px;
          line-height: 1.6;
          min-width: 520px;
        }
        .pekefe-blog-content thead tr,
        .pekefe-blog-content tbody tr:first-child:has(th),
        .pekefe-blog-content table > tr:first-child {
          background: #f8efe8;
        }
        .dark .pekefe-blog-content thead tr {
          background: #1e293b;
        }
        .pekefe-blog-content th,
        .pekefe-blog-content tbody tr:first-child td {
          padding: 13px 16px;
          font-size: 13.5px;
          font-weight: 700;
          color: #360e17;
          border-bottom: 1px solid #e7dcd4;
          vertical-align: top;
        }
        .pekefe-blog-content tbody tr:not(:first-child) td,
        .pekefe-blog-content thead + tbody tr td {
          padding: 13px 16px;
          font-size: 14.5px !important;
          font-weight: 400 !important;
          color: #334155;
          border-bottom: 1px solid #f1e9e3;
          vertical-align: top;
        }
        .dark .pekefe-blog-content tbody tr:not(:first-child) td,
        .dark .pekefe-blog-content thead + tbody tr td {
          color: #e2e8f0;
          border-bottom-color: #1e293b;
        }
        .pekefe-blog-content tbody tr:nth-child(even) td {
          background: #fdfaf7;
        }
        .dark .pekefe-blog-content tbody tr:nth-child(even) td {
          background: rgba(30, 41, 59, 0.45);
        }
        .pekefe-blog-content tbody tr:last-child td {
          border-bottom: none;
        }
        .pekefe-blog-content tbody tr:not(:first-child) td:first-child,
        .pekefe-blog-content thead + tbody tr td:first-child {
          font-weight: 700 !important;
          color: #360e17;
          white-space: nowrap;
        }
        .dark .pekefe-blog-content tbody tr:not(:first-child) td:first-child,
        .dark .pekefe-blog-content thead + tbody tr td:first-child {
          color: #fde68a;
        }
        .pekefe-blog-content td p,
        .pekefe-blog-content th p {
          margin: 0 !important;
          font-size: inherit !important;
          line-height: inherit !important;
        }
      `}),(0,d.jsx)(i.A,{data:C}),(0,d.jsx)(i.A,{data:D}),G&&(0,d.jsx)(i.A,{data:G}),(0,d.jsxs)("nav",{"aria-label":"Breadcrumb",className:"mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500",children:[(0,d.jsx)(g(),{href:"/",className:"hover:text-[#6b1d2f] transition-colors",children:"Ana Sayfa"}),(0,d.jsx)("span",{children:"/"}),(0,d.jsx)(g(),{href:"/blog",className:"hover:text-[#6b1d2f] transition-colors",children:"Blog"}),(0,d.jsx)("span",{children:"/"}),(0,d.jsx)("span",{className:"text-[#b45309]",children:f.category||"Rehber"})]}),(0,d.jsxs)("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-10 items-start",children:[(0,d.jsxs)("div",{className:"lg:col-span-8 min-w-0",children:[(0,d.jsxs)("header",{className:"mb-7 space-y-4",children:[(0,d.jsxs)("div",{className:"flex flex-wrap items-center justify-between gap-3",children:[(0,d.jsxs)("div",{className:"flex items-center gap-2.5 flex-wrap",children:[(0,d.jsx)("span",{className:"px-3.5 py-1 bg-amber-100/90 dark:bg-amber-950/80 text-[#b45309] dark:text-amber-300 rounded-full text-[11px] font-bold uppercase tracking-wider border border-amber-200/70 dark:border-amber-800",children:f.category||"Genel"}),(0,d.jsxs)("span",{className:"text-slate-500 text-xs flex items-center gap-1 font-medium",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-[15px]",children:"schedule"}),r," \xb7 ",z]})]}),(0,d.jsx)(o.default,{title:f.title,url:v})]}),(0,d.jsx)("h1",{className:"font-serif text-3xl sm:text-4xl md:text-[2.55rem] font-extrabold text-[#360e17] dark:text-amber-100 leading-[1.16] tracking-tight",children:f.title}),f.metaDesc&&(0,d.jsx)("p",{className:"text-base sm:text-[17px] text-slate-600 dark:text-slate-300 font-normal leading-relaxed border-l-[3px] border-amber-500/80 pl-4",children:f.metaDesc}),(0,d.jsxs)("div",{className:"flex items-center gap-3 pt-2 border-t border-[#efe4dc] dark:border-slate-800",children:[(0,d.jsx)("div",{className:"relative w-9 h-9 rounded-full overflow-hidden bg-white border border-amber-200 shrink-0 p-1",children:(0,d.jsx)(h.A,{src:"/logo.png",alt:"PEKEFE",fill:!0,className:"object-contain p-0.5"})}),(0,d.jsxs)("div",{className:"text-xs",children:[(0,d.jsx)("span",{className:"font-bold text-[#360e17] dark:text-amber-100",children:"İlhan Efe"}),(0,d.jsx)("span",{className:"text-slate-400 mx-1.5",children:"\xb7"}),(0,d.jsx)("span",{className:"text-slate-500 dark:text-slate-400",children:"PEKEFE Erzurum İspir \xdcretim Rehberi"})]})]})]}),f.image&&(0,d.jsx)("div",{className:"relative aspect-[16/9] max-h-[440px] w-full rounded-2xl overflow-hidden mb-8 shadow-sm bg-slate-100 border border-[#ece3de] dark:border-slate-800",children:(0,d.jsx)(h.A,{src:f.image,alt:f.title,fill:!0,className:"object-cover",priority:!0})}),y.length>=2&&(0,d.jsxs)("details",{className:"lg:hidden mb-8 bg-[#fdf8f4] dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-4",children:[(0,d.jsxs)("summary",{className:"flex items-center justify-between cursor-pointer text-xs font-black uppercase tracking-widest text-[#b45309] list-none",children:[(0,d.jsxs)("span",{className:"flex items-center gap-2",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"toc"}),"İ\xe7indekiler (",y.length," B\xf6l\xfcm)"]}),(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"expand_more"})]}),(0,d.jsx)("nav",{className:"mt-3 pt-3 border-t border-[#efe4dc] dark:border-slate-800 space-y-2",children:y.slice(0,10).map(a=>(0,d.jsx)("a",{href:`#${a.id}`,className:`block text-xs leading-snug hover:text-[#6b1d2f] transition-colors ${"h3"===a.level?"pl-3 text-slate-500 dark:text-slate-400 font-medium":"text-slate-800 dark:text-slate-200 font-semibold"}`,children:a.text},a.id))})]}),(0,d.jsxs)("article",{className:"pekefe-blog-content mb-12",children:[/<[a-z][\s\S]*>/i.test(x)?(0,d.jsx)("div",{dangerouslySetInnerHTML:{__html:(0,q.B)(x)}}):x.split("\n\n").map((a,b)=>(0,d.jsx)("p",{children:a},b)),t&&(0,d.jsxs)("div",{className:"not-prose my-10 p-8 sm:p-10 rounded-3xl bg-[#FAF8F5] dark:bg-slate-900 border border-amber-900/10 dark:border-amber-500/20 shadow-sm space-y-8",children:[(0,d.jsxs)("div",{className:"space-y-2",children:[(0,d.jsx)("span",{className:"text-xs font-bold uppercase tracking-[0.2em] text-[#b45309] dark:text-amber-300 block",children:"\xd6ZET BİLİMSEL VE GELENEKSEL BAKIŞ"}),(0,d.jsx)("h3",{className:"font-serif text-2xl font-bold text-[#360e17] dark:text-amber-100 !m-0",children:"4 Temel Maddede HMF ve PEKEFE Yaklaşımı"})]}),(0,d.jsxs)("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-4",children:[(0,d.jsxs)("div",{className:"p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2",children:[(0,d.jsxs)("div",{className:"flex items-center gap-2 text-[#b45309] font-bold text-sm",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"biotech"})," 01 — HMF"]}),(0,d.jsx)("p",{className:"text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0",children:"Şeker i\xe7eren gıdalarda y\xfcksek sıcaklık etkisiyle oluşabilen bir bileşiktir."})]}),(0,d.jsxs)("div",{className:"p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2",children:[(0,d.jsxs)("div",{className:"flex items-center gap-2 text-[#b45309] font-bold text-sm",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"device_thermostat"})," 02 — Sıcaklık"]}),(0,d.jsx)("p",{className:"text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0",children:"Y\xfcksek sıcaklık ve uzun s\xfcreli ısıl işlem HMF oluşumunu artırabilir."})]}),(0,d.jsxs)("div",{className:"p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2",children:[(0,d.jsxs)("div",{className:"flex items-center gap-2 text-[#b45309] font-bold text-sm",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"wb_sunny"})," 03 — PEKEFE Y\xf6ntemi"]}),(0,d.jsx)("p",{className:"text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0",children:"Dut şırasını y\xfcksek ateşte uzun s\xfcre kaynatmak yerine g\xfcneşin doğal sıcaklığından yararlanılır."})]}),(0,d.jsxs)("div",{className:"p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-2",children:[(0,d.jsxs)("div",{className:"flex items-center gap-2 text-[#b45309] font-bold text-sm",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"eco"})," 04 — Ama\xe7"]}),(0,d.jsx)("p",{className:"text-xs text-slate-600 dark:text-slate-300 leading-relaxed !mb-0",children:"Dutun doğal aromasını ve geleneksel \xfcretim karakterini korumaya odaklanılır."})]})]}),(0,d.jsxs)("blockquote",{className:"p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/40 dark:from-slate-800 dark:to-slate-800/60 border-l-4 border-[#b45309] dark:border-amber-400 space-y-3",children:[(0,d.jsx)("p",{className:"font-serif italic text-slate-800 dark:text-amber-50 text-base sm:text-lg leading-relaxed !mb-0",children:"“Şırayı yakmadan, g\xfcneşin doğal sıcaklığından yararlanarak, uzun s\xfcrede yoğunlaştırmak.”"}),(0,d.jsx)("div",{className:"text-xs font-bold text-[#360e17] dark:text-amber-200",children:"— İlhan Efe \xb7 Geleneksel İspir \xdcretim K\xfclt\xfcr\xfc"})]})]})]}),(0,d.jsxs)("div",{className:"mb-14 p-6 rounded-2xl bg-[#fdf8f4] dark:bg-slate-900 border border-[#ece3de] dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-5",children:[(0,d.jsx)("div",{className:"relative w-16 h-16 rounded-2xl overflow-hidden bg-white border border-amber-200 shrink-0 p-1.5 shadow-xs",children:(0,d.jsx)(h.A,{src:"/logo.png",alt:"PEKEFE İspir Y\xf6resel \xdcr\xfcnler",fill:!0,className:"object-contain p-1"})}),(0,d.jsxs)("div",{className:"space-y-1 flex-1",children:[(0,d.jsx)("div",{className:"text-[11px] font-black uppercase tracking-widest text-[#b45309]",children:"PEKEFE \xdcRETİCİ REHBERİ \xb7 2014'TEN BERİ"}),(0,d.jsx)("h3",{className:"font-serif text-lg font-bold text-[#360e17] dark:text-amber-100",children:"İlhan Efe & PEKEFE İspir \xdcretim Ekibi"}),(0,d.jsx)("p",{className:"text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed",children:"Bu rehber, Erzurum İspir’deki kendi \xfcretim tesisimizde 2014’ten bu yana s\xfcrd\xfcrd\xfcğ\xfcm\xfcz geleneksel dut g\xfcn pekmezi, pestil, k\xf6me ve y\xf6resel gıda \xfcretim tecr\xfcbemizle hazırlanmıştır."})]})]})]}),(0,d.jsxs)("aside",{className:"lg:col-span-4 space-y-6 lg:sticky lg:top-24",children:[y.length>=2&&(0,d.jsxs)("div",{className:"hidden lg:block bg-white dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-5 shadow-xs",children:[(0,d.jsxs)("div",{className:"flex items-center justify-between text-xs font-black uppercase tracking-widest text-[#b45309] mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800",children:[(0,d.jsxs)("span",{className:"flex items-center gap-2",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-base",children:"toc"}),"İ\xe7indekiler"]}),(0,d.jsxs)("span",{className:"text-[10px] font-bold text-slate-400",children:[y.length," b\xf6l\xfcm"]})]}),(0,d.jsx)("nav",{className:"space-y-1.5 max-h-72 overflow-y-auto pr-1",children:y.slice(0,12).map(a=>(0,d.jsx)("a",{href:`#${a.id}`,className:`block text-[12.5px] leading-snug py-1 border-l-2 border-transparent hover:border-amber-500 hover:text-[#6b1d2f] transition-all line-clamp-2 ${"h3"===a.level?"pl-4 text-slate-500 dark:text-slate-400 font-normal":"pl-2.5 text-slate-800 dark:text-slate-200 font-semibold"}`,children:a.text},a.id))})]}),A.length>0&&(0,d.jsxs)("div",{className:"bg-white dark:bg-slate-900 rounded-2xl border border-[#ece3de] dark:border-slate-800 p-5 shadow-xs",children:[(0,d.jsxs)("div",{className:"flex items-center justify-between mb-4 pb-2.5 border-b border-slate-100 dark:border-slate-800",children:[(0,d.jsx)("span",{className:"text-xs font-black uppercase tracking-widest text-[#6b1d2f] dark:text-amber-300",children:"Yazıyla İlgili \xdcr\xfcnler"}),(0,d.jsx)(g(),{href:"/kategoriler",className:"text-[11px] font-bold text-[#b45309] hover:underline",children:"T\xfcm\xfc →"})]}),(0,d.jsx)("div",{className:"space-y-3.5",children:A.map(a=>(0,d.jsxs)(g(),{href:`/urun/${a.slug}`,className:"group flex items-center gap-3.5 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-amber-300 hover:bg-[#fdf8f4] dark:hover:bg-slate-800/70 transition-all",children:[(0,d.jsx)("div",{className:"relative w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0",children:(0,d.jsx)(h.A,{src:a.image,alt:a.name,fill:!0,className:"object-cover group-hover:scale-105 transition-transform duration-300"})}),(0,d.jsxs)("div",{className:"min-w-0 flex-1",children:[(0,d.jsx)("h4",{className:"text-xs font-bold text-[#360e17] dark:text-amber-50 line-clamp-2 group-hover:text-[#b45309] transition-colors leading-snug",children:a.name}),(0,d.jsxs)("div",{className:"mt-1.5 flex items-center justify-between gap-2",children:[a.price>0&&(0,d.jsxs)("span",{className:"text-sm font-black text-[#6b1d2f] dark:text-amber-400",children:["₺",a.price.toLocaleString("tr-TR")]}),(0,d.jsx)("span",{className:"text-[11px] font-bold text-[#b45309] group-hover:translate-x-0.5 transition-transform",children:"İncele →"})]})]})]},a.id))})]}),(0,d.jsxs)("div",{className:"rounded-2xl bg-gradient-to-br from-[#360e17] to-[#6b1d2f] text-white p-6 shadow-md space-y-4",children:[(0,d.jsx)("div",{className:"text-[11px] font-black uppercase tracking-widest text-amber-300",children:"İSPİR'DEN DOĞRUDAN SOFRANIZA"}),(0,d.jsx)("h3",{className:"font-serif text-lg font-bold leading-snug",children:"Katkısız & İlave Şekersiz PEKEFE Se\xe7kisi"}),(0,d.jsxs)("ul",{className:"space-y-2 text-xs text-amber-50/90",children:[(0,d.jsxs)("li",{className:"flex items-center gap-2",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-amber-300 text-base",children:"verified"}),"Doğrudan Erzurum İspir tesisimizden g\xf6nderim"]}),(0,d.jsxs)("li",{className:"flex items-center gap-2",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-amber-300 text-base",children:"local_shipping"}),"Hafta i\xe7i 15:00'e kadar aynı g\xfcn korumalı kargo"]}),(0,d.jsxs)("li",{className:"flex items-center gap-2",children:[(0,d.jsx)("span",{className:"material-symbols-outlined text-amber-300 text-base",children:"workspace_premium"}),"5.000 TL \xfczeri siparişlerde \xfccretsiz kargo"]})]}),(0,d.jsx)(g(),{href:"/kategoriler",className:"block w-full text-center bg-amber-400 hover:bg-amber-300 text-[#360e17] font-extrabold text-xs py-3 rounded-xl transition-colors",children:"T\xfcm \xdcr\xfcnleri Keşfet →"})]})]})]}),j.length>0&&(0,d.jsxs)("section",{className:"border-t border-slate-200/80 dark:border-slate-800 pt-12",children:[(0,d.jsx)("h2",{className:"font-serif text-2xl font-bold mb-6 text-[#360e17] dark:text-amber-100",children:"İlginizi \xc7ekebilecek Diğer Yazılar"}),(0,d.jsx)("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-6",children:j.map(a=>(0,d.jsxs)(g(),{href:`/blog/${a.slug}`,className:"group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between",children:[(0,d.jsxs)("div",{children:[(0,d.jsx)("div",{className:"relative aspect-[16/9] rounded-xl overflow-hidden mb-3 bg-slate-100",children:(0,d.jsx)(h.A,{src:a.image||"/ispir-dut-hasadi.png",alt:a.title,fill:!0,className:"object-cover group-hover:scale-105 transition-transform duration-300"})}),(0,d.jsx)("h3",{className:"font-serif font-bold text-sm text-slate-900 dark:text-amber-50 group-hover:text-[#b45309] transition-colors line-clamp-2 mb-2",children:a.title})]}),(0,d.jsxs)("span",{className:"text-xs text-[#b45309] font-bold inline-flex items-center gap-1 mt-2",children:["Oku ",(0,d.jsx)("span",{className:"material-symbols-outlined text-[14px]",children:"east"})]})]},a.id||a.slug))})]})]})}},78474:a=>{"use strict";a.exports=require("node:events")},84297:a=>{"use strict";a.exports=require("async_hooks")},91901:(a,b,c)=>{Promise.resolve().then(c.t.bind(c,2116,23)),Promise.resolve().then(c.t.bind(c,51455,23)),Promise.resolve().then(c.bind(c,41454)),Promise.resolve().then(c.bind(c,40565))},91970:(a,b,c)=>{"use strict";var d=c(66610);c.o(d,"notFound")&&c.d(b,{notFound:function(){return d.notFound}}),c.o(d,"permanentRedirect")&&c.d(b,{permanentRedirect:function(){return d.permanentRedirect}}),c.o(d,"redirect")&&c.d(b,{redirect:function(){return d.redirect}})},92606:(a,b,c)=>{"use strict";function d(){throw Error("`forbidden()` is experimental and only allowed to be enabled when `experimental.authInterrupts` is enabled.")}Object.defineProperty(b,"__esModule",{value:!0}),Object.defineProperty(b,"forbidden",{enumerable:!0,get:function(){return d}}),c(7638).HTTP_ERROR_FALLBACK_ERROR_CODE,("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)},98621:(a,b,c)=>{"use strict";Object.defineProperty(b,"__esModule",{value:!0}),Object.defineProperty(b,"unstable_rethrow",{enumerable:!0,get:function(){return function a(b){if((0,f.isNextRouterError)(b)||(0,e.isBailoutToCSRError)(b)||(0,h.isDynamicServerError)(b)||(0,d.isHangingPromiseRejectionError)(b)||(0,g.isPrerenderInterruptedError)(b))throw b;b instanceof Error&&"cause"in b&&a(b.cause)}}});let d=c(48894),e=c(62880),f=c(76484),g=c(23445),h=c(43449);("function"==typeof b.default||"object"==typeof b.default&&null!==b.default)&&void 0===b.default.__esModule&&(Object.defineProperty(b.default,"__esModule",{value:!0}),Object.assign(b.default,b),a.exports=b.default)}};var b=require("../../../../webpack-runtime.js");b.C(a);var c=b.X(0,[7266,4788,8724,6649,9978,7961,6751,52,4967,9433,6394,4867],()=>b(b.s=76006));module.exports=c})();