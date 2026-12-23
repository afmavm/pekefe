import { NextRequest, NextResponse } from 'next/server';
import { getSocialMediaConfig, GeneratedSocialPack } from '@/lib/social-media-engine';
import { getVisualTemplateSpec, type VisualTemplateSpec } from '@/lib/visual-templates';
import { getCommentKeywordFunnelForProduct } from '@/lib/social-reach-algorithm';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SharpOverlayItem = Parameters<ReturnType<typeof sharp>['composite']>[0][number];

type VisualFormat =
  | 'ig-post'
  | 'ig-story-1'
  | 'ig-story-2'
  | 'ig-story-3'
  | 'ig-reels'
  | 'fb-post'
  | 'wa-card'
  | 'yt-shorts'
  | 'gbp-post';

interface VisualOverrides {
  template?: VisualTemplateSpec | null;
  headline?: string;
  subtitle?: string;
  eyebrow?: string;
  cta?: string;
  imageUrl?: string;
  showLogo?: boolean;
}

const DIMENSIONS: Record<VisualFormat, { width: number; height: number }> = {
  'ig-post': { width: 1080, height: 1350 },
  'ig-story-1': { width: 1080, height: 1920 },
  'ig-story-2': { width: 1080, height: 1920 },
  'ig-story-3': { width: 1080, height: 1920 },
  'ig-reels': { width: 1080, height: 1920 },
  'fb-post': { width: 1200, height: 630 },
  'wa-card': { width: 1080, height: 1080 },
  'yt-shorts': { width: 1080, height: 1920 },
  'gbp-post': { width: 1200, height: 900 },
};

interface VisualTheme {
  name: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  cardBg: string;
  cardStroke: string;
  hairline: string;
  titleColor: string;
  subColor: string;
  accentBg: string;
  accentText: string;
  pillBg: string;
  pillText: string;
  ctaBg: string;
  ctaText: string;
  footerText: string;
  imgBorder: string;
  glowColor: string;
}

// PEKEFE VISUAL BRAND BOOK RESMÎ 5 TEMA PALETİ
// Kestane Kahvesi #493326 · Güneş Kehribarı #C58B32 · Keten Kremi #F2EBDD · Koyu Antrasit #292A28 · Toprak #B69A76
const THEMES: VisualTheme[] = [
  // 0: Kestane Editoryal (Kestane Kahvesi #493326 + Güneş Kehribarı #C58B32 + Keten Kremi #F2EBDD)
  {
    name: 'Kestane Editoryal',
    bgStart: '#36241a',
    bgMid: '#493326',
    bgEnd: '#261912',
    cardBg: 'rgba(26, 17, 12, 0.50)',
    cardStroke: 'rgba(197, 139, 50, 0.34)',
    hairline: 'rgba(242, 235, 221, 0.18)',
    titleColor: '#F2EBDD',
    subColor: '#e4d6c2',
    accentBg: '#C58B32',
    accentText: '#261912',
    pillBg: 'rgba(197, 139, 50, 0.18)',
    pillText: '#f5d494',
    ctaBg: '#F2EBDD',
    ctaText: '#493326',
    footerText: '#e6c17a',
    imgBorder: 'rgba(197, 139, 50, 0.58)',
    glowColor: '#C58B32',
  },
  // 1: Keten Kremi (Ferah Ana Yüzey #F2EBDD + Kestane Kahvesi #493326 + Toprak #B69A76)
  {
    name: 'Keten Kremi',
    bgStart: '#f8f4ec',
    bgMid: '#F2EBDD',
    bgEnd: '#e6d8c3',
    cardBg: '#fdfbf7',
    cardStroke: 'rgba(73, 51, 38, 0.18)',
    hairline: 'rgba(182, 154, 118, 0.45)',
    titleColor: '#493326',
    subColor: '#5b4a3f',
    accentBg: '#C58B32',
    accentText: '#ffffff',
    pillBg: 'rgba(73, 51, 38, 0.09)',
    pillText: '#493326',
    ctaBg: '#493326',
    ctaText: '#F2EBDD',
    footerText: '#493326',
    imgBorder: 'rgba(182, 154, 118, 0.65)',
    glowColor: '#C58B32',
  },
  // 2: Koyu Antrasit (Koyu Antrasit #292A28 + Güneş Kehribarı #C58B32 + Keten Kremi #F2EBDD)
  {
    name: 'Koyu Antrasit',
    bgStart: '#1d1e1c',
    bgMid: '#292A28',
    bgEnd: '#151614',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardStroke: 'rgba(197, 139, 50, 0.34)',
    hairline: 'rgba(182, 154, 118, 0.22)',
    titleColor: '#F2EBDD',
    subColor: '#d7cfc3',
    accentBg: '#C58B32',
    accentText: '#1d1e1c',
    pillBg: 'rgba(197, 139, 50, 0.16)',
    pillText: '#f3d28f',
    ctaBg: '#C58B32',
    ctaText: '#1d1e1c',
    footerText: '#B69A76',
    imgBorder: 'rgba(197, 139, 50, 0.48)',
    glowColor: '#C58B32',
  },
  // 3: Toprak & Kehribar (Doğal Toprak #B69A76 + Kestane Kahvesi #493326)
  {
    name: 'Toprak & Kehribar',
    bgStart: '#c7ae8d',
    bgMid: '#B69A76',
    bgEnd: '#987c58',
    cardBg: 'rgba(242, 235, 221, 0.92)',
    cardStroke: 'rgba(73, 51, 38, 0.24)',
    hairline: 'rgba(73, 51, 38, 0.22)',
    titleColor: '#292A28',
    subColor: '#493326',
    accentBg: '#493326',
    accentText: '#F2EBDD',
    pillBg: 'rgba(73, 51, 38, 0.14)',
    pillText: '#493326',
    ctaBg: '#493326',
    ctaText: '#F2EBDD',
    footerText: '#292A28',
    imgBorder: 'rgba(73, 51, 38, 0.36)',
    glowColor: '#F2EBDD',
  },
  // 4: Yayla Orman (Yardımcı İkincil Ton #234232 + Keten Kremi #F2EBDD + Kehribar #C58B32)
  {
    name: 'Yayla Orman',
    bgStart: '#183024',
    bgMid: '#234232',
    bgEnd: '#102118',
    cardBg: 'rgba(12, 26, 19, 0.48)',
    cardStroke: 'rgba(197, 139, 50, 0.30)',
    hairline: 'rgba(242, 235, 221, 0.18)',
    titleColor: '#F2EBDD',
    subColor: '#d9e5dc',
    accentBg: '#C58B32',
    accentText: '#183024',
    pillBg: 'rgba(197, 139, 50, 0.18)',
    pillText: '#f5d494',
    ctaBg: '#F2EBDD',
    ctaText: '#234232',
    footerText: '#e6c17a',
    imgBorder: 'rgba(197, 139, 50, 0.46)',
    glowColor: '#C58B32',
  },
];

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const clean = escapeXml(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? last.slice(0, maxCharsPerLine - 1) + '…' : last;
  }
  return lines;
}

function renderMultilineSvgText(
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number,
  fontSize: number,
  fill: string,
  fontWeight: number | string = 800,
  anchor: 'start' | 'middle' | 'end' = 'start'
): string {
  if (lines.length === 0) return '';
  const fontFamily =
    fontSize >= 32
      ? "Playfair Display, Georgia, DejaVu Serif, Times New Roman, serif"
      : "Manrope, Inter, DejaVu Sans, Segoe UI, Arial, Helvetica, sans-serif";
  const tspans = lines
    .map((line, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lineHeight}">${line}</tspan>`)
    .join('');
  return `<text x="${x}" y="${startY}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" fill="${fill}" text-anchor="${anchor}">${tspans}</text>`;
}

function stripPricesFromText(str: string): string {
  return String(str || '')
    .replace(/\b\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?\s*(?:TL|₺)\b/gi, '')
    .replace(/₺\s*\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getHookKicker(pack: GeneratedSocialPack): string {
  const lower = `${pack.productName} ${pack.productCategory}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir helva)/i.test(lower)) return 'HER HELVA TATLI DEĞİLDİR';
  if (/(kaymak|tereyağ|peynir)/i.test(lower)) return 'SIRADAN KAHVALTILARI UNUTUN';
  if (/(fasulye|bakliyat)/i.test(lower)) return 'KABUK ATMAYAN COĞRAFİ İŞARETLİ LEZZET';
  if (/(reyhan|kekik|baharat)/i.test(lower)) return 'GÖLGEDE KURUYAN İSPİR AROMASI';
  if (/(aşma|kayısı|kurusu)/i.test(lower)) return 'KÜKÜRTSÜZ · GERÇEK GÜNEŞ KURUSU';
  if (/(pekmez)/i.test(lower)) return 'ATEŞTE YAKMADAN · GÜNEŞLE YOĞUNLAŞTIRILDI';
  if (/(pestil|köme|kome|muska|sarma)/i.test(lower)) return 'RAFİNE ŞEKER YOK · %100 SAF DUT ŞIRASI';
  return 'GERÇEK İSPİR LEZZETİNİ HİÇ DENEDİNİZ Mİ?';
}

function getCleanProductEyebrow(pack: GeneratedSocialPack): string {
  const lower = `${pack.productName} ${pack.productCategory}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir helva)/i.test(lower)) return 'ERZURUM İSPİR · TUZLU PEYNİR HELVASI';
  if (/(kaymak|tereyağ|peynir)/i.test(lower)) return 'İSPİR YAYLASI · DOĞAL SÜT ÜRÜNÜ';
  if (/(fasulye|bakliyat)/i.test(lower)) return 'COĞRAFİ İŞARETLİ · İSPİR FASULYESİ';
  if (/(reyhan|kekik|baharat)/i.test(lower)) return 'İSPİR YAYLASI · GÖLGE KURUSU';
  if (/(aşma|kayısı|kurusu)/i.test(lower)) return 'ERZURUM İSPİR · GÜNEŞ KURUSU';
  if (/(pekmez)/i.test(lower)) return 'İSPİR GÜN PEKMEZİ · %100 KATKISIZ';
  if (/(pestil|köme|kome)/i.test(lower)) return 'ERZURUM İSPİR · GLİKOZSUZ & DOĞAL';
  return 'ERZURUM İSPİR · 2014’TEN BERİ';
}

async function loadProductImageBuffer(rawUrl: string): Promise<Buffer | null> {
  if (rawUrl) {
    try {
      let relPath = rawUrl;
      if (relPath.startsWith('https://www.pekefe.com/')) {
        relPath = relPath.replace('https://www.pekefe.com', '');
      } else if (relPath.startsWith('https://pekefe.com/')) {
        relPath = relPath.replace('https://pekefe.com', '');
      }

      if (relPath.startsWith('/')) {
        const cleanRel = relPath.split('?')[0].replace(/^\/+/, '');
        const localPath = path.join(process.cwd(), 'public', cleanRel);
        if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
          return fs.readFileSync(localPath);
        }
      }

      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        const res = await fetch(rawUrl, { signal: AbortSignal.timeout(4000) });
        if (res.ok) {
          return Buffer.from(await res.arrayBuffer());
        }
      }
    } catch (err) {
      console.warn('[SOCIAL VISUAL] Product image load warning:', err);
    }
  }

  for (const fallbackFile of ['premium-pekefe-kavanoz.png', 'pekefe-dut-pekmezi-kavanoz-tr.jpg', 'logo.png']) {
    const p = path.join(process.cwd(), 'public', fallbackFile);
    if (fs.existsSync(p)) return fs.readFileSync(p);
  }
  return null;
}

async function makeRoundedImage(
  imgBuf: Buffer,
  width: number,
  height: number,
  radius: number
): Promise<Buffer> {
  const maskSvg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`
  );

  return sharp(imgBuf)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function renderVisualPng(
  pack: GeneratedSocialPack,
  format: VisualFormat,
  variantIndex: number
): Promise<Buffer> {
  const { width, height } = DIMENSIONS[format];
  const defaultThemeIdx =
    format === 'wa-card' ? 3 : format === 'ig-post' ? 1 : format === 'yt-shorts' ? 2 : 0;
  const theme = THEMES[(defaultThemeIdx + variantIndex) % THEMES.length];

  const rawImgBuf = await loadProductImageBuffer(pack.productImage);
  const hookKicker = getHookKicker(pack);
  const eyebrow = getCleanProductEyebrow(pack);

  let svgOverlay = '';
  let imgBox = { x: 140, y: 420, w: 800, h: 620, r: 36 };

  if (format === 'ig-post') {
    // 1080 x 1350 (4:5) — Luxury Hook Editorial Feed Poster (FİYATSIZ + KANCA ODAKLI)
    imgBox = { x: 118, y: 468, w: 844, h: 604, r: 32 };
    const cleanHook = stripPricesFromText(pack.instagram.post.hook);
    const hookLines = wrapLines(cleanHook, 28, 3);
    const titleLines = wrapLines(pack.productName, 36, 1);

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="56%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="26" y="26" width="${width - 52}" height="${height - 52}" rx="34" fill="none" stroke="${theme.hairline}" stroke-width="2"/>
        <rect x="38" y="38" width="${width - 76}" height="${height - 76}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1" stroke-opacity="0.5"/>

        <!-- Top Editorial Brand & Origin Strip -->
        <rect x="64" y="64" width="590" height="48" rx="24" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="359" y="95" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.6">${escapeXml(eyebrow)}</text>
        <text x="1016" y="98" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="30" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="6">PEKEFE</text>

        <!-- Scroll-Stopping Hook (Kanca) Block -->
        <rect x="64" y="138" width="952" height="292" rx="28" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <rect x="96" y="172" width="7" height="222" rx="3.5" fill="${theme.accentBg}"/>
        <text x="128" y="198" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="900" fill="${theme.footerText}" letter-spacing="2.2">${escapeXml(hookKicker)}</text>
        ${renderMultilineSvgText(hookLines, 128, 256, 56, 40, theme.titleColor, 900, 'start')}

        <!-- Framed Product Pedestal -->
        <rect x="${imgBox.x - 6}" y="${imgBox.y - 6}" width="${imgBox.w + 12}" height="${imgBox.h + 12}" rx="${imgBox.r + 6}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <!-- Bottom Curiosity CTA Dock (ZERO PRICE!) -->
        <rect x="64" y="1110" width="952" height="172" rx="28" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        ${renderMultilineSvgText(titleLines, 102, 1170, 34, 26, theme.titleColor, 900, 'start')}
        <text x="102" y="1212" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="19" font-weight="600" fill="${theme.subColor}">%100 Katkısız · Doğrudan İspir’den · Aynı Gün Kargo</text>

        <rect x="102" y="1228" width="876" height="40" rx="14" fill="none"/>
        <rect x="650" y="1142" width="334" height="106" rx="22" fill="${theme.ctaBg}"/>
        <text x="817" y="1186" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="900" fill="${theme.ctaText}" text-anchor="middle">KEŞFET &amp; İNCELE</text>
        <text x="817" y="1220" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="700" fill="${theme.ctaText}" fill-opacity="0.78" text-anchor="middle" letter-spacing="1">www.pekefe.com</text>
      </svg>`;
  } else if (format === 'wa-card') {
    // 1080 x 1080 (1:1) — Clean WhatsApp Channel & Broadcast Card (FİYATSIZ + KANCA)
    imgBox = { x: 64, y: 196, w: 452, h: 632, r: 30 };
    const titleLines = wrapLines(pack.productName, 19, 3);
    const captionLines = wrapLines(stripPricesFromText(pack.whatsapp.statusCaption), 26, 4);

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="50%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="28%" cy="50%" r="45%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="32" fill="none" stroke="${theme.hairline}" stroke-width="2"/>

        <rect x="64" y="64" width="540" height="50" rx="25" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="334" y="96" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">${escapeXml(eyebrow)}</text>
        <text x="1016" y="100" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="30" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="6">PEKEFE</text>

        <rect x="${imgBox.x - 5}" y="${imgBox.y - 5}" width="${imgBox.w + 10}" height="${imgBox.h + 10}" rx="${imgBox.r + 5}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <!-- Right Hook & Storytelling Column -->
        <rect x="556" y="206" width="6" height="440" rx="3" fill="${theme.accentBg}"/>
        <text x="582" y="232" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="900" fill="${theme.footerText}" letter-spacing="1.8">${escapeXml(hookKicker)}</text>
        ${renderMultilineSvgText(titleLines, 582, 294, 50, 38, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(captionLines, 582, 486, 38, 24, theme.subColor, 500, 'start')}

        <!-- Curiosity Trust Badge (ZERO PRICE!) -->
        <rect x="556" y="704" width="460" height="114" rx="22" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="786" y="752" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="900" fill="${theme.footerText}" text-anchor="middle">DOĞRUDAN İSPİR’DEN SOFRANIZA</text>
        <text x="786" y="788" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="600" fill="${theme.subColor}" text-anchor="middle">%100 Katkısız · Taze Üretim · Aynı Gün Kargo</text>

        <!-- Footer CTA -->
        <rect x="64" y="886" width="952" height="122" rx="24" fill="${theme.ctaBg}"/>
        <text x="108" y="957" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="24" font-weight="900" fill="${theme.ctaText}">Detaylar &amp; Sipariş: +90 534 270 91 40</text>
        <text x="972" y="957" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="24" font-weight="900" fill="${theme.ctaText}" text-anchor="end">pekefe.com →</text>
      </svg>`;
  } else if (format === 'fb-post' || format === 'gbp-post') {
    // 1200 x 630 (Facebook Link/Feed) or 1200 x 900 (Google Business Profile) — FİYATSIZ + KANCA ODAKLI
    const isGbp = format === 'gbp-post';
    imgBox = isGbp
      ? { x: 54, y: 108, w: 468, h: 684, r: 28 }
      : { x: 46, y: 48, w: 446, h: 534, r: 26 };
    const badge = isGbp ? 'ERZURUM İSPİR · GOOGLE İŞLETME' : hookKicker;
    const headlineRaw = stripPricesFromText(isGbp ? pack.productName : pack.facebook.hook);
    const bodyRaw = stripPricesFromText(
      isGbp
        ? pack.googleBusiness.summary
        : pack.facebook.questionForEngagement || pack.facebook.postText
    );

    const headLines = wrapLines(headlineRaw, 26, 3);
    const bodyLines = wrapLines(bodyRaw, 40, isGbp ? 5 : 3);
    const rx = isGbp ? 566 : 534;
    const rw = width - rx - 50;

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="24%" cy="50%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="20" y="20" width="${width - 40}" height="${height - 40}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="2"/>
        <rect x="${imgBox.x - 5}" y="${imgBox.y - 5}" width="${imgBox.w + 10}" height="${imgBox.h + 10}" rx="${imgBox.r + 5}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <!-- Hook Kicker Pill + Brand -->
        <rect x="${rx}" y="${isGbp ? 108 : 50}" width="${rw}" height="46" rx="23" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="${rx + 24}" y="${isGbp ? 137 : 79}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="900" fill="${theme.pillText}" letter-spacing="1.4">${escapeXml(badge.slice(0, 42))}</text>
        <text x="${rx + rw - 24}" y="${isGbp ? 137 : 79}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="3">PEKEFE</text>

        <!-- Vertical Gold Accent + Viral Hook Headline -->
        <rect x="${rx}" y="${isGbp ? 186 : 124}" width="6" height="${isGbp ? 210 : 162}" rx="3" fill="${theme.accentBg}"/>
        ${renderMultilineSvgText(headLines, rx + 24, isGbp ? 232 : 164, isGbp ? 54 : 46, isGbp ? 40 : 35, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(bodyLines, rx + 24, isGbp ? 438 : 332, 34, 22, theme.subColor, 500, 'start')}

        <!-- Editorial Trust Strip + Full-Width Curiosity CTA (ZERO PRICE!) -->
        <text x="${rx}" y="${height - 158}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="700" fill="${theme.footerText}" letter-spacing="1">%100 KATKISIZ · ERZURUM İSPİR · AYNI GÜN KARGO</text>

        <rect x="${rx}" y="${height - 134}" width="${rw}" height="82" rx="22" fill="${theme.ctaBg}"/>
        <text x="${rx + rw / 2}" y="${height - 84}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="25" font-weight="900" fill="${theme.ctaText}" text-anchor="middle" letter-spacing="0.5">Ürünü &amp; Hikayeyi Keşfet → pekefe.com</text>
      </svg>`;
  } else {
    // 1080 x 1920 (9:16) — Instagram Story (1/2/3), Reels Cover, YouTube Shorts Cover (FİYATSIZ + KANCA)
    const isStory = format.startsWith('ig-story-');
    const slideIdx = format === 'ig-story-1' ? 0 : format === 'ig-story-2' ? 1 : 2;
    const slide = pack.instagram.story.slides?.[slideIdx];

    const badge =
      format === 'ig-reels'
        ? 'INSTAGRAM REELS · İSPİR YÖRESEL'
        : format === 'yt-shorts'
          ? 'YOUTUBE SHORTS · PEKEFE İSPİR'
          : `HİKAYE ${slideIdx + 1} / 3 · PEKEFE İSPİR`;

    const headlineRaw = stripPricesFromText(
      format === 'ig-reels'
        ? pack.instagram.reels.hook0_3s
        : format === 'yt-shorts'
          ? pack.youtube.shortsTitle.replace(/#shorts/gi, '').trim()
          : slide?.headline || pack.instagram.post.hook
    );

    const subRaw = stripPricesFromText(
      format === 'ig-reels'
        ? pack.instagram.reels.cta15_25s
        : format === 'yt-shorts'
          ? `${pack.productName} · Erzurum İspir Yöresel Üretim`
          : slide?.body || pack.productName
    );

    // ZERO PRICE — Curiosity & Action CTAs only!
    const ctaRaw =
      format === 'ig-story-1'
        ? 'FARKI GÖRMEK İÇİN KAYDIR →'
        : format === 'ig-story-2'
          ? '%100 DOĞAL · KATKISIZ İSPİR ÜRETİMİ'
          : format === 'ig-reels'
            ? 'İZLE & KAYDET · WWW.PEKEFE.COM'
            : format === 'yt-shorts'
              ? 'KEŞFETMEK İÇİN: WWW.PEKEFE.COM'
              : 'ÜRÜNÜ İNCELE → WWW.PEKEFE.COM';

    imgBox = { x: 110, y: 740, w: 860, h: 760, r: 38 };
    const headLines = wrapLines(headlineRaw, 24, 3);
    const subLines = wrapLines(subRaw, 35, 3);

    const progressBars = isStory
      ? [0, 1, 2]
          .map(
            (i) =>
              `<rect x="${64 + i * 324}" y="58" width="304" height="8" rx="4" fill="${
                i <= slideIdx ? theme.footerText : 'rgba(255,255,255,0.22)'
              }"/>`
          )
          .join('')
      : '';

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="50%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="58%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="40" fill="none" stroke="${theme.hairline}" stroke-width="2"/>
        ${progressBars}

        <!-- Top Badge & Brand (Safe-zone aligned) -->
        <rect x="64" y="114" width="520" height="54" rx="27" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="324" y="148" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="20" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">${badge}</text>
        <text x="1016" y="152" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="32" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="6">PEKEFE</text>

        <!-- Editorial Hook (Kanca) Card -->
        <rect x="64" y="206" width="952" height="482" rx="34" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <rect x="98" y="246" width="8" height="402" rx="4" fill="${theme.accentBg}"/>
        <text x="132" y="274" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="19" font-weight="900" fill="${theme.footerText}" letter-spacing="2">${escapeXml(hookKicker)}</text>
        ${renderMultilineSvgText(headLines, 132, 344, 62, 46, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(subLines, 132, 548, 42, 28, theme.subColor, 500, 'start')}

        <!-- Product Image Pedestal -->
        <rect x="${imgBox.x - 6}" y="${imgBox.y - 6}" width="${imgBox.w + 12}" height="${imgBox.h + 12}" rx="${imgBox.r + 6}" fill="none" stroke="${theme.imgBorder}" stroke-width="3.5"/>

        <!-- Editorial Trust Pill + Clean Curiosity CTA inside Safe Zone (ZERO PRICE!) -->
        <rect x="190" y="1540" width="700" height="62" rx="31" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="540" y="1579" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="20" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.8">%100 KATKISIZ · ERZURUM İSPİR · AYNI GÜN KARGO</text>

        <rect x="96" y="1632" width="888" height="108" rx="28" fill="${theme.ctaBg}"/>
        <text x="540" y="1697" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="28" font-weight="900" fill="${theme.ctaText}" text-anchor="middle" letter-spacing="1">${escapeXml(ctaRaw.slice(0, 44))}</text>

        <!-- Footer -->
        <text x="64" y="1844" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="21" font-weight="700" fill="${theme.footerText}">ERZURUM İSPİR · 2014’TEN BERİ</text>
        <text x="1016" y="1844" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="21" font-weight="700" fill="${theme.footerText}" text-anchor="end">www.pekefe.com</text>
      </svg>`;
  }

  const composites: SharpOverlayItem[] = [];
  if (rawImgBuf) {
    try {
      const roundedImg = await makeRoundedImage(rawImgBuf, imgBox.w, imgBox.h, imgBox.r);
      composites.push({ input: roundedImg, left: imgBox.x, top: imgBox.y });
    } catch (imgErr) {
      console.warn('[SOCIAL VISUAL] Image composite skipped:', imgErr);
    }
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderChecklistCardPng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  variantIndex: number,
  overrides: VisualOverrides,
  activeDot = 1
): Promise<Buffer> {
  const { width, height } = template; // 1080 x 1350
  const theme = THEMES[variantIndex % THEMES.length];
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);

  const headline = stripPricesFromText(
    overrides.headline ||
      pack.contentIntelligence?.hook ||
      pack.instagram?.post?.hook ||
      pack.productName
  );
  const eyebrow = escapeXml(overrides.eyebrow || template.defaultEyebrow).toUpperCase();
  const cta = escapeXml(overrides.cta || `Yoruma "${commentFunnel.keyword}" yaz, rehberi gönderelim`);

  // 3 kısa check-list maddesi: "|" veya ";" ile verilmişse onu al, yoksa pack'in doğrulanmış maddelerinden kur
  const rawSubtitle = stripPricesFromText(overrides.subtitle || '');
  let checklistItems: string[] = [];
  if (rawSubtitle.includes('|') || rawSubtitle.includes(';')) {
    checklistItems = rawSubtitle
      .split(/[|;]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
  } else if (rawSubtitle) {
    checklistItems = [
      rawSubtitle,
      'Erzurum İspir geleneksel üretim standardı',
      '%100 katkısız · ilave şeker ve koruyucu yok',
    ];
  } else {
    const proofClean = stripPricesFromText(pack.contentIntelligence?.proof || '').split('.')[0]?.trim();
    const valueClean = stripPricesFromText(pack.contentIntelligence?.value || '').split('.')[0]?.trim();
    checklistItems = [
      proofClean || `${pack.productName} · İspir köken garantisi`,
      valueClean || 'İlave şeker ve yapay katkı içermeyen gerçek üretim',
      'Korumalı özel ambalajla İspir’den doğrudan gönderim',
    ];
  }

  const clampedDot = Math.max(1, Math.min(7, activeDot));
  const dotsSvg = [1, 2, 3, 4, 5, 6, 7]
    .map((dotNo) => {
      const cx = 812 + (dotNo - 1) * 32;
      const active = dotNo === clampedDot;
      return `<circle cx="${cx}" cy="92" r="${active ? 10 : 6}" fill="${
        active ? theme.accentBg : theme.hairline
      }"/>`;
    })
    .join('');

  const headLines = wrapLines(headline, 26, 2);
  const imgBox = { x: 616, y: 544, w: 392, h: 492, r: 28 };

  const rowsSvg = checklistItems
    .slice(0, 3)
    .map((item, idx) => {
      const rowY = 560 + idx * 164;
      const lines = wrapLines(item, 24, 3);
      return `
        <rect x="72" y="${rowY}" width="510" height="142" rx="22" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <circle cx="114" cy="${rowY + 46}" r="18" fill="${theme.accentBg}"/>
        <path d="M105 ${rowY + 46} L111 ${rowY + 52} L124 ${rowY + 39}" stroke="${theme.accentText}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        ${renderMultilineSvgText(lines, 148, rowY + 46, 30, 22, theme.titleColor, 700, 'start')}
      `;
    })
    .join('');

  const svgOverlay = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${theme.bgStart}"/>
          <stop offset="52%" stop-color="${theme.bgMid}"/>
          <stop offset="100%" stop-color="${theme.bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)"/>
      <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="36" fill="none" stroke="${theme.hairline}" stroke-width="2"/>

      <!-- Eyebrow pill + 7-Dot Reel Progress Indicator -->
      <rect x="72" y="66" width="520" height="52" rx="26" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
      <text x="332" y="99" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.8">${eyebrow}</text>
      ${dotsSvg}

      <!-- Bold Question / Hook Card -->
      <rect x="72" y="156" width="936" height="338" rx="30" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
      <rect x="104" y="190" width="8" height="270" rx="4" fill="${theme.accentBg}"/>
      <text x="134" y="220" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="900" fill="${theme.footerText}" letter-spacing="2">${escapeXml(pack.productName.toUpperCase().slice(0, 42))}</text>
      ${renderMultilineSvgText(headLines, 134, 294, 58, 44, theme.titleColor, 900, 'start')}
      <text x="134" y="440" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="600" fill="${theme.subColor}">Kaydet &amp; 3 Temel Gerçeği İncele</text>

      <!-- 3 Checklist Cards (Left) -->
      ${rowsSvg}

      <!-- Product Photo Frame (Right) -->
      <rect x="${imgBox.x - 5}" y="${imgBox.y - 5}" width="${imgBox.w + 10}" height="${imgBox.h + 10}" rx="${imgBox.r + 5}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

      <!-- Comment-Keyword Lead Magnet CTA Pill -->
      <rect x="72" y="1090" width="936" height="96" rx="24" fill="${theme.ctaBg}"/>
      <text x="540" y="1147" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="24" font-weight="900" fill="${theme.ctaText}" text-anchor="middle">${cta}</text>

      <!-- Footer -->
      ${showLogo ? `<text x="72" y="1266" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="900" fill="${theme.footerText}" letter-spacing="4">PEKEFE · İSPİR 2014</text>` : ''}
      <text x="1008" y="1266" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="20" font-weight="700" fill="${theme.footerText}" text-anchor="end">www.pekefe.com</text>
    </svg>`;

  const composites: SharpOverlayItem[] = [];
  if (rawImgBuf) {
    try {
      const roundedImg = await makeRoundedImage(rawImgBuf, imgBox.w, imgBox.h, imgBox.r);
      composites.push({ input: roundedImg, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderTemplateSpecialPng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  variantIndex: number,
  overrides: VisualOverrides
): Promise<Buffer> {
  const { width, height } = template;
  const theme = THEMES[variantIndex % THEMES.length];
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;

  const baseHeadline = stripPricesFromText(
    overrides.headline ||
      pack.contentIntelligence?.hook ||
      pack.instagram?.post?.hook ||
      pack.productName
  );
  const headline = template.maxHeadlineWords
    ? baseHeadline.split(/\s+/).filter(Boolean).slice(0, template.maxHeadlineWords).join(' ')
    : baseHeadline;
  const subtitle = stripPricesFromText(
    overrides.subtitle || pack.contentIntelligence?.story || pack.productName
  );
  const eyebrow = escapeXml(overrides.eyebrow || template.defaultEyebrow).toUpperCase();
  const cta = escapeXml(overrides.cta || template.defaultCta);

  let svgOverlay = '';
  let imgBox = { x: 0, y: 0, w: 0, h: 0, r: 28 };

  if (template.layoutKind === 'youtube-thumb') {
    const scale = width / 1280;
    imgBox = {
      x: Math.round(700 * scale),
      y: Math.round(64 * scale),
      w: Math.round(516 * scale),
      h: Math.round(592 * scale),
      r: Math.round(28 * scale),
    };
    const headLines = wrapLines(headline, 16, 2);
    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="55%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect x="${Math.round(24 * scale)}" y="${Math.round(24 * scale)}" width="${width - Math.round(48 * scale)}" height="${height - Math.round(48 * scale)}" rx="${Math.round(26 * scale)}" fill="none" stroke="${theme.hairline}" stroke-width="${Math.max(1.5, 2 * scale)}"/>
        <rect x="${Math.round(68 * scale)}" y="${Math.round(72 * scale)}" width="${Math.round(340 * scale)}" height="${Math.round(44 * scale)}" rx="${Math.round(22 * scale)}" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="${Math.round(238 * scale)}" y="${Math.round(100 * scale)}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="${Math.round(17 * scale)}" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="2">${eyebrow}</text>
        <rect x="${Math.round(68 * scale)}" y="${Math.round(186 * scale)}" width="${Math.round(10 * scale)}" height="${Math.round(220 * scale)}" rx="5" fill="${theme.accentBg}"/>
        ${renderMultilineSvgText(headLines, Math.round(102 * scale), Math.round(262 * scale), Math.round(92 * scale), Math.round(72 * scale), theme.titleColor, 900, 'start')}
        <text x="${Math.round(68 * scale)}" y="${Math.round(528 * scale)}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="${Math.round(24 * scale)}" font-weight="700" fill="${theme.subColor}">${escapeXml(pack.productName.slice(0, 38))}</text>
        ${showLogo ? `<text x="${Math.round(68 * scale)}" y="${Math.round(628 * scale)}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="${Math.round(24 * scale)}" font-weight="900" fill="${theme.footerText}" letter-spacing="5">PEKEFE · ${cta}</text>` : ''}
        <rect x="${imgBox.x - 5}" y="${imgBox.y - 5}" width="${imgBox.w + 10}" height="${imgBox.h + 10}" rx="${imgBox.r + 5}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>
      </svg>`;
  } else {
    // Pinterest Pin (1000x1500, 2:3)
    imgBox = { x: 80, y: 500, w: 840, h: 720, r: 30 };
    const headLines = wrapLines(headline, 24, 3);
    const subLines = wrapLines(subtitle, 42, 2);
    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="50%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect x="26" y="26" width="${width - 52}" height="${height - 52}" rx="34" fill="none" stroke="${theme.hairline}" stroke-width="2"/>
        <rect x="64" y="64" width="440" height="46" rx="23" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="284" y="93" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.8">${eyebrow}</text>
        ${showLogo ? `<text x="936" y="96" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="26" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>` : ''}
        <rect x="64" y="142" width="872" height="320" rx="28" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <rect x="92" y="172" width="7" height="260" rx="3.5" fill="${theme.accentBg}"/>
        ${renderMultilineSvgText(headLines, 120, 232, 54, 40, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(subLines, 120, 396, 32, 22, theme.subColor, 500, 'start')}
        <rect x="${imgBox.x - 5}" y="${imgBox.y - 5}" width="${imgBox.w + 10}" height="${imgBox.h + 10}" rx="${imgBox.r + 5}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>
        <rect x="80" y="1272" width="840" height="84" rx="22" fill="${theme.ctaBg}"/>
        <text x="500" y="1323" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="24" font-weight="900" fill="${theme.ctaText}" text-anchor="middle">${cta}</text>
        <text x="500" y="1426" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="${theme.footerText}" text-anchor="middle" letter-spacing="1.5">PEKEFE İSPİR · 2014’TEN BERİ · WWW.PEKEFE.COM</text>
      </svg>`;
  }

  const composites: SharpOverlayItem[] = [];
  if (rawImgBuf) {
    try {
      const roundedImg = await makeRoundedImage(rawImgBuf, imgBox.w, imgBox.h, imgBox.r);
      composites.push({ input: roundedImg, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const packId = searchParams.get('packId') || '';
    const templateParam = searchParams.get('template') || '';
    const formatParam = (searchParams.get('format') || 'ig-post') as VisualFormat;
    const variantRaw = Number(searchParams.get('v') || searchParams.get('variant') || 0);
    const variantIndex = Number.isFinite(variantRaw) ? Math.abs(Math.floor(variantRaw)) : 0;
    const download = searchParams.get('download') === '1';

    const templateSpec = getVisualTemplateSpec(templateParam);
    const overrides: VisualOverrides = {
      template: templateSpec,
      headline: searchParams.get('headline') || undefined,
      subtitle: searchParams.get('subtitle') || undefined,
      eyebrow: searchParams.get('eyebrow') || undefined,
      cta: searchParams.get('cta') || undefined,
      imageUrl: searchParams.get('imageUrl') || undefined,
      showLogo: searchParams.get('showLogo') !== '0',
    };

    const config = await getSocialMediaConfig();
    const pack = config.packs.find((p) => p.id === packId) || config.packs[0];

    if (!pack) {
      return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
    }

    // Düzenlenebilir query override'ları varsa geçici bir pack kopyası üzerinden uygula (gerçek kaydı bozmaz)
    const effectivePack: GeneratedSocialPack = {
      ...pack,
      productImage: overrides.imageUrl || pack.productImage,
      instagram: {
        ...pack.instagram,
        post: {
          ...pack.instagram.post,
          hook: overrides.headline ? stripPricesFromText(overrides.headline) : pack.instagram.post.hook,
          cta: overrides.cta ? stripPricesFromText(overrides.cta) : pack.instagram.post.cta,
        },
      },
      facebook: {
        ...pack.facebook,
        hook: overrides.headline ? stripPricesFromText(overrides.headline) : pack.facebook.hook,
        questionForEngagement: overrides.subtitle
          ? stripPricesFromText(overrides.subtitle)
          : pack.facebook.questionForEngagement,
      },
    };

    let pngBuffer: Buffer;
    let fileTag = formatParam;

    if (templateSpec && templateSpec.layoutKind === 'checklist-card') {
      const dotRaw = Number(searchParams.get('dot') || 1);
      const activeDot = Number.isFinite(dotRaw) ? dotRaw : 1;
      pngBuffer = await renderChecklistCardPng(effectivePack, templateSpec, variantIndex, overrides, activeDot);
      fileTag = templateSpec.id as any;
    } else if (
      templateSpec &&
      (templateSpec.layoutKind === 'youtube-thumb' || templateSpec.layoutKind === 'pinterest-vertical')
    ) {
      pngBuffer = await renderTemplateSpecialPng(effectivePack, templateSpec, variantIndex, overrides);
      fileTag = templateSpec.id as any;
    } else {
      const mappedFormat: VisualFormat = templateSpec
        ? templateSpec.layoutKind === 'story-vertical'
          ? templateSpec.id === 'reels-cover'
            ? 'ig-reels'
            : 'ig-story-1'
          : templateSpec.layoutKind === 'landscape-split'
            ? 'fb-post'
            : 'ig-post'
        : DIMENSIONS[formatParam]
          ? formatParam
          : 'ig-post';
      fileTag = (templateSpec?.id || mappedFormat) as any;
      pngBuffer = await renderVisualPng(effectivePack, mappedFormat, variantIndex);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    };
    if (download) {
      const safeSlug = (pack.productSlug || 'pekefe-urun').replace(/[^a-z0-9-_]/gi, '');
      headers['Content-Disposition'] = `attachment; filename="pekefe-${safeSlug}-${fileTag}-v${variantIndex + 1}.png"`;
    }

    return new NextResponse(new Uint8Array(pngBuffer), { status: 200, headers });
  } catch (error: any) {
    console.error('[SOCIAL VISUAL ERROR]', error);
    return NextResponse.json({ error: error?.message || 'Görsel oluşturulamadı.' }, { status: 500 });
  }
}
