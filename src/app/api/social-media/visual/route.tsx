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
  isLight: boolean;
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
  pedestalBg: string;
  glowColor: string;
}

// PEKEFE VISUAL BRAND BOOK RESMÎ 5 TEMA PALETİ
// Kestane Kahvesi #493326 · Güneş Kehribarı #C58B32 · Keten Kremi #F2EBDD · Koyu Antrasit #292A28 · Toprak #B69A76
const THEMES: VisualTheme[] = [
  // 0: Kestane Editoryal
  {
    name: 'Kestane Editoryal',
    isLight: false,
    bgStart: '#3A261B',
    bgMid: '#493326',
    bgEnd: '#241710',
    cardBg: 'rgba(26, 17, 12, 0.42)',
    cardStroke: 'rgba(197, 139, 50, 0.36)',
    hairline: 'rgba(242, 235, 221, 0.20)',
    titleColor: '#F2EBDD',
    subColor: '#E5D8C5',
    accentBg: '#C58B32',
    accentText: '#241710',
    pillBg: 'rgba(242, 235, 221, 0.10)',
    pillText: '#F5D89B',
    ctaBg: '#F2EBDD',
    ctaText: '#493326',
    footerText: '#E8C57B',
    imgBorder: 'rgba(197, 139, 50, 0.48)',
    pedestalBg: '#FBF7EE',
    glowColor: '#C58B32',
  },
  // 1: Keten Kremi (Ferah Ana Yüzey)
  {
    name: 'Keten Kremi',
    isLight: true,
    bgStart: '#F9F5EC',
    bgMid: '#F2EBDD',
    bgEnd: '#E8DBC5',
    cardBg: '#FDFBF6',
    cardStroke: 'rgba(73, 51, 38, 0.14)',
    hairline: 'rgba(182, 154, 118, 0.42)',
    titleColor: '#493326',
    subColor: '#5B4A3F',
    accentBg: '#C58B32',
    accentText: '#FFFFFF',
    pillBg: 'rgba(73, 51, 38, 0.07)',
    pillText: '#493326',
    ctaBg: '#493326',
    ctaText: '#F2EBDD',
    footerText: '#493326',
    imgBorder: 'rgba(182, 154, 118, 0.55)',
    pedestalBg: '#FFFFFF',
    glowColor: '#C58B32',
  },
  // 2: Koyu Antrasit
  {
    name: 'Koyu Antrasit',
    isLight: false,
    bgStart: '#1C1D1B',
    bgMid: '#292A28',
    bgEnd: '#141513',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardStroke: 'rgba(197, 139, 50, 0.34)',
    hairline: 'rgba(182, 154, 118, 0.24)',
    titleColor: '#F2EBDD',
    subColor: '#D8D0C4',
    accentBg: '#C58B32',
    accentText: '#1C1D1B',
    pillBg: 'rgba(197, 139, 50, 0.15)',
    pillText: '#F3D28F',
    ctaBg: '#C58B32',
    ctaText: '#1C1D1B',
    footerText: '#C58B32',
    imgBorder: 'rgba(197, 139, 50, 0.46)',
    pedestalBg: '#F9F5EC',
    glowColor: '#C58B32',
  },
  // 3: Toprak & Kehribar
  {
    name: 'Toprak & Kehribar',
    isLight: true,
    bgStart: '#CEB695',
    bgMid: '#B69A76',
    bgEnd: '#9E815D',
    cardBg: 'rgba(242, 235, 221, 0.94)',
    cardStroke: 'rgba(73, 51, 38, 0.20)',
    hairline: 'rgba(73, 51, 38, 0.20)',
    titleColor: '#292A28',
    subColor: '#493326',
    accentBg: '#493326',
    accentText: '#F2EBDD',
    pillBg: 'rgba(242, 235, 221, 0.72)',
    pillText: '#493326',
    ctaBg: '#493326',
    ctaText: '#F2EBDD',
    footerText: '#292A28',
    imgBorder: 'rgba(73, 51, 38, 0.34)',
    pedestalBg: '#FBF7EE',
    glowColor: '#F2EBDD',
  },
  // 4: Yayla Orman (Yardımcı İkincil Ton)
  {
    name: 'Yayla Orman',
    isLight: false,
    bgStart: '#183024',
    bgMid: '#234232',
    bgEnd: '#102118',
    cardBg: 'rgba(12, 26, 19, 0.46)',
    cardStroke: 'rgba(197, 139, 50, 0.30)',
    hairline: 'rgba(242, 235, 221, 0.18)',
    titleColor: '#F2EBDD',
    subColor: '#D9E5DC',
    accentBg: '#C58B32',
    accentText: '#183024',
    pillBg: 'rgba(197, 139, 50, 0.18)',
    pillText: '#F5D494',
    ctaBg: '#F2EBDD',
    ctaText: '#234232',
    footerText: '#E6C17A',
    imgBorder: 'rgba(197, 139, 50, 0.44)',
    pedestalBg: '#FBF7EE',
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
  anchor: 'start' | 'middle' | 'end' = 'start',
  preferSerif = false
): string {
  if (lines.length === 0) return '';
  const fontFamily =
    preferSerif || fontSize >= 36
      ? 'Georgia, DejaVu Serif, Times New Roman, serif'
      : 'DejaVu Sans, Segoe UI, Arial, Helvetica, sans-serif';
  const tspans = lines
    .map((line, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lineHeight}">${line}</tspan>`)
    .join('');
  return `<text x="${x}" y="${startY}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" fill="${fill}" text-anchor="${anchor}">${tspans}</text>`;
}

function stripPricesFromText(str: string): string {
  return String(str || '')
    .replace(/\b\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?\s*(?:TL|₺)\b/gi, '')
    .replace(/₺\s*\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?/gi, '')
    .replace(/ayn[ıi]\s*g[üu]n\s*kargo/gi, 'İspir’den Özenli Paketleme')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getHookKicker(pack: GeneratedSocialPack): string {
  const lower = `${pack.productName} ${pack.productCategory}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir helva)/i.test(lower)) return 'HER HELVA TATLI DEĞİLDİR';
  if (/(kaymak|tereyağ|peynir)/i.test(lower)) return 'YAYLADAN SOFRAYA';
  if (/(fasulye|bakliyat)/i.test(lower)) return 'COĞRAFİ İŞARETLİ LEZZET';
  if (/(reyhan|kekik|baharat)/i.test(lower)) return 'GÖLGEDE KURUYAN AROMA';
  if (/(aşma|kayısı|kurusu)/i.test(lower)) return 'GÜNEŞ KURUSU GELENEĞİ';
  if (/(pekmez)/i.test(lower)) return 'İSPİR GÜNEŞİNDE YOĞUNLAŞTI';
  if (/(pestil|köme|kome|muska|sarma)/i.test(lower)) return '%100 SAF DUT ŞIRASI';
  return 'İSPİR’DEN GELEN GELENEK';
}

function getCleanProductEyebrow(pack: GeneratedSocialPack): string {
  const lower = `${pack.productName} ${pack.productCategory}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir helva)/i.test(lower)) return 'ERZURUM İSPİR · TUZLU PEYNİR HELVASI';
  if (/(kaymak|tereyağ|peynir)/i.test(lower)) return 'İSPİR YAYLASI · DOĞAL SÜT ÜRÜNÜ';
  if (/(fasulye|bakliyat)/i.test(lower)) return 'COĞRAFİ İŞARETLİ · İSPİR ŞEKER FASULYESİ';
  if (/(reyhan|kekik|baharat)/i.test(lower)) return 'İSPİR DAĞLARI · GÖLGE KURUSU';
  if (/(aşma|kayısı|kurusu)/i.test(lower)) return 'ERZURUM İSPİR · KÜKÜRTSÜZ KURUTMA';
  if (/(pekmez)/i.test(lower)) return 'İSPİR GÜN PEKMEZİ · %0 İLAVE ŞEKER';
  if (/(pestil|köme|kome|muska|sarma)/i.test(lower)) return 'ERZURUM İSPİR · KETEN HASAVAN';
  return 'ERZURUM İSPİR · 2014’TEN BERİ';
}

async function loadProductImageBuffer(rawUrl: string): Promise<Buffer | null> {
  if (rawUrl) {
    try {
      let relPath = rawUrl.trim();
      if (relPath.startsWith('https://www.pekefe.com/')) {
        relPath = relPath.replace('https://www.pekefe.com', '');
      } else if (relPath.startsWith('https://pekefe.com/')) {
        relPath = relPath.replace('https://pekefe.com', '');
      }

      // `/api/uploads/...` yolunu doğrudan diskteki `public/uploads/...` yoluna çöz
      if (relPath.startsWith('/api/uploads/')) {
        relPath = relPath.replace(/^\/api\/uploads\//, '/uploads/');
      }

      if (relPath.startsWith('/')) {
        const cleanRel = relPath.split('?')[0].replace(/^\/+/, '');
        const localPath = path.join(process.cwd(), 'public', cleanRel);
        if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
          return fs.readFileSync(localPath);
        }
      }

      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        const res = await fetch(rawUrl, { signal: AbortSignal.timeout(4500) });
        if (res.ok) {
          return Buffer.from(await res.arrayBuffer());
        }
      }
    } catch (err) {
      console.warn('[SOCIAL VISUAL] Product image load warning:', err);
    }
  }

  for (const fallbackFile of ['premium-pekefe-kavanoz-tr.png', 'pekefe-dut-pekmezi-kavanoz-tr.jpg', 'logo.png']) {
    const p = path.join(process.cwd(), 'public', fallbackFile);
    if (fs.existsSync(p)) return fs.readFileSync(p);
  }
  return null;
}

async function loadBrandLogoBuffer(targetHeight = 56): Promise<{ buffer: Buffer; width: number; height: number } | null> {
  for (const name of ['logo-transparent.png', 'logo.png']) {
    const p = path.join(process.cwd(), 'public', name);
    if (fs.existsSync(p)) {
      try {
        const trimmed = await sharp(p)
          .trim()
          .resize({ height: targetHeight, fit: 'inside' })
          .png()
          .toBuffer({ resolveWithObject: true });
        return {
          buffer: trimmed.data,
          width: trimmed.info.width,
          height: trimmed.info.height,
        };
      } catch {
        // try next fallback
      }
    }
  }
  return null;
}

/**
 * Ürün fotoğrafını asla kapağı/etiketi kesmeden sunan editoryal galeri kadrajı.
 * Şeffaf PNG veya açık arka planlı stüdyo fotoğraflarını zarif keten paspartu içine contain eder;
 * tam sahne / AI sahneleri yumuşak yuvarlatılmış kenarlı tam kaplama ile oturtur.
 */
async function makeEditorialImageFrame(
  imgBuf: Buffer,
  width: number,
  height: number,
  radius: number,
  pedestalBg: string
): Promise<Buffer> {
  const maskSvg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`
  );

  let isStudioCutout = false;
  try {
    const sample = await sharp(imgBuf).ensureAlpha().resize(24, 24, { fit: 'fill' }).raw().toBuffer();
    const cornerOffsets = [0, 23 * 4, (23 * 24) * 4, (24 * 24 - 1) * 4];
    let lightOrAlphaCorners = 0;
    for (const off of cornerOffsets) {
      const r = sample[off];
      const g = sample[off + 1];
      const b = sample[off + 2];
      const a = sample[off + 3];
      if (a < 235 || (r > 236 && g > 234 && b > 230)) {
        lightOrAlphaCorners++;
      }
    }
    if (lightOrAlphaCorners >= 2) {
      isStudioCutout = true;
    }
  } catch {
    isStudioCutout = false;
  }

  if (isStudioCutout) {
    const padX = Math.round(width * 0.08);
    const padY = Math.round(height * 0.07);
    const innerW = Math.max(64, width - padX * 2);
    const innerH = Math.max(64, height - padY * 2);
    const contained = await sharp(imgBuf)
      .resize(innerW, innerH, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    const base = await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: pedestalBg,
      },
    })
      .composite([{ input: contained, gravity: 'center' }])
      .png()
      .toBuffer();

    return sharp(base)
      .composite([{ input: maskSvg, blend: 'dest-in' }])
      .png()
      .toBuffer();
  }

  return sharp(imgBuf)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function renderVisualPng(
  pack: GeneratedSocialPack,
  format: VisualFormat,
  variantIndex: number,
  overrides: VisualOverrides = {},
  templateSpec: VisualTemplateSpec | null = null
): Promise<Buffer> {
  const { width, height } = DIMENSIONS[format];
  const defaultThemeIdx =
    format === 'wa-card' ? 3 : format === 'ig-post' ? 1 : format === 'yt-shorts' ? 2 : 0;
  const theme = THEMES[(defaultThemeIdx + variantIndex) % THEMES.length];

  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(format === 'fb-post' ? 48 : 58) : null;

  const hookKicker = escapeXml(getHookKicker(pack)).toUpperCase();
  const eyebrow = escapeXml(overrides.eyebrow || templateSpec?.defaultEyebrow || getCleanProductEyebrow(pack)).toUpperCase();

  let svgOverlay = '';
  let imgBox = { x: 140, y: 420, w: 800, h: 620, r: 32 };
  const composites: SharpOverlayItem[] = [];

  if (format === 'ig-post') {
    // 1080 x 1350 (4:5) — Kinfolk / Lüks Editoryal Dergi Kurgusu
    const isTestimonial = templateSpec?.id === 'customer-testimonial';
    const headlineRaw = stripPricesFromText(
      overrides.headline ||
        (templateSpec?.id === 'brand-story'
          ? `2014'ten Beri İspir'den Gelen Değişmeyen Zanaat`
          : templateSpec?.id === 'ispir-heritage'
            ? `Çoruh Vadisi ve Yüksek İspir Yaylalarının Mirası`
            : templateSpec?.id === 'traditional-production'
              ? pack.contentIntelligence?.story || pack.instagram.post.hook
              : pack.instagram.post.hook)
    );
    const subtitleRaw = stripPricesFromText(
      overrides.subtitle ||
        (templateSpec?.id === 'product-carousel'
          ? '01 / 04 · Gerçek İspir Farkını Kaydırarak Keşfedin'
          : templateSpec?.id === 'educational-infographic'
            ? pack.contentIntelligence?.proof || '%100 Katkısız · Doğal Geleneksel Üretim'
            : pack.productName)
    );
    const ctaRaw = stripPricesFromText(
      overrides.cta || templateSpec?.defaultCta || 'Keşfet · pekefe.com'
    );

    imgBox = isTestimonial
      ? { x: 310, y: 690, w: 460, h: 430, r: 28 }
      : { x: 120, y: 474, w: 840, h: 642, r: 28 };

    const hookLines = wrapLines(headlineRaw, isTestimonial ? 28 : 26, 3);
    const subLines = wrapLines(subtitleRaw, 46, 2);
    const subY = 240 + Math.max(1, hookLines.length) * 58 + 12;

    const logoLeft = logoInfo ? width - 72 - logoInfo.width : width - 72;
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: logoLeft, top: 58 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="58%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="30" y="30" width="${width - 60}" height="${height - 60}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

        <!-- Top Editorial Header Strip -->
        <text x="72" y="88" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.footerText}" letter-spacing="2.2">${eyebrow.slice(0, 44)}</text>
        ${!logoInfo && showLogo ? `<text x="1008" y="90" font-family="Georgia, DejaVu Serif, serif" font-size="26" font-weight="700" fill="${theme.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>` : ''}
        <line x1="72" y1="126" x2="1008" y2="126" stroke="${theme.hairline}" stroke-width="1"/>

        ${
          isTestimonial
            ? `<text x="540" y="232" font-family="Georgia, DejaVu Serif, serif" font-size="110" fill="${theme.accentBg}" text-anchor="middle" opacity="0.55">“</text>
               ${renderMultilineSvgText(hookLines, 540, 290, 56, 40, theme.titleColor, 700, 'middle', true)}
               ${renderMultilineSvgText(subLines, 540, 505, 34, 22, theme.subColor, 600, 'middle')}
               <rect x="390" y="592" width="300" height="38" rx="19" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
               <text x="540" y="617" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.6">DOĞRULANMIŞ SOFRA DENEYİMİ</text>`
            : `<rect x="72" y="168" width="54" height="4" rx="2" fill="${theme.accentBg}"/>
               <text x="142" y="176" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.footerText}" letter-spacing="2.4">${escapeXml(hookKicker.slice(0, 42))}</text>
               ${renderMultilineSvgText(hookLines, 72, 240, 58, 44, theme.titleColor, 700, 'start', true)}
               ${renderMultilineSvgText(subLines, 72, subY, 32, 21, theme.subColor, 500, 'start')}`
        }

        <!-- Framed Editorial Pedestal -->
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        <!-- Refined Gallery Footer -->
        <line x1="72" y1="1156" x2="1008" y2="1156" stroke="${theme.hairline}" stroke-width="1"/>
        <text x="72" y="1212" font-family="Georgia, DejaVu Serif, serif" font-size="25" font-weight="700" fill="${theme.titleColor}">${escapeXml(pack.productName.slice(0, 34))}</text>
        <text x="72" y="1248" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="600" fill="${theme.subColor}">Erzurum İspir · 2014&apos;ten Beri Doğal Üretim</text>

        <rect x="646" y="1182" width="362" height="78" rx="39" fill="${theme.ctaBg}"/>
        <text x="827" y="1227" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaRaw.slice(0, 28))}</text>
      </svg>`;
  } else if (format === 'wa-card') {
    // 1080 x 1080 (1:1)
    imgBox = { x: 64, y: 186, w: 452, h: 650, r: 28 };
    const titleLines = wrapLines(overrides.headline || pack.productName, 19, 3);
    const captionLines = wrapLines(stripPricesFromText(overrides.subtitle || pack.whatsapp.statusCaption), 26, 4);
    const ctaRaw = stripPricesFromText(overrides.cta || 'Detaylar & Sipariş: www.pekefe.com');

    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 64 - logoInfo.width, top: 54 });
    }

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
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

        <text x="64" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${eyebrow.slice(0, 40)}</text>
        <line x1="64" y1="128" x2="1016" y2="128" stroke="${theme.hairline}" stroke-width="1"/>

        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        <rect x="556" y="206" width="5" height="440" rx="2.5" fill="${theme.accentBg}"/>
        <text x="582" y="232" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${escapeXml(hookKicker)}</text>
        ${renderMultilineSvgText(titleLines, 582, 294, 50, 38, theme.titleColor, 700, 'start', true)}
        ${renderMultilineSvgText(captionLines, 582, 486, 38, 23, theme.subColor, 500, 'start')}

        <text x="556" y="744" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.footerText}">DOĞRUDAN İSPİR’DEN SOFRANIZA</text>
        <text x="556" y="782" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="600" fill="${theme.subColor}">%100 Katkısız · Geleneksel Hazırlık</text>

        <rect x="64" y="896" width="952" height="104" rx="52" fill="${theme.ctaBg}"/>
        <text x="540" y="958" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaRaw.slice(0, 48))}</text>
      </svg>`;
  } else if (format === 'fb-post' || format === 'gbp-post') {
    const isGbp = format === 'gbp-post';
    imgBox = isGbp
      ? { x: 54, y: 108, w: 468, h: 684, r: 24 }
      : { x: 46, y: 48, w: 446, h: 534, r: 24 };
    const badge = isGbp ? 'ERZURUM İSPİR · GOOGLE İŞLETME' : hookKicker;
    const headlineRaw = stripPricesFromText(overrides.headline || (isGbp ? pack.productName : pack.facebook.hook));
    const bodyRaw = stripPricesFromText(
      overrides.subtitle ||
        (isGbp ? pack.googleBusiness.summary : pack.facebook.questionForEngagement || pack.facebook.postText)
    );
    const ctaRaw = stripPricesFromText(overrides.cta || 'Ürünü & Hikâyeyi Keşfet → pekefe.com');

    const headLines = wrapLines(headlineRaw, 25, 3);
    const bodyLines = wrapLines(bodyRaw, 40, isGbp ? 5 : 3);
    const rx = isGbp ? 566 : 534;
    const rw = width - rx - 50;

    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 54 - logoInfo.width, top: isGbp ? 98 : 42 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect x="20" y="20" width="${width - 40}" height="${height - 40}" rx="24" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        <text x="${rx}" y="${isGbp ? 132 : 76}" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${escapeXml(badge.slice(0, 40))}</text>
        <line x1="${rx}" y1="${isGbp ? 156 : 100}" x2="${rx + rw}" y2="${isGbp ? 156 : 100}" stroke="${theme.hairline}" stroke-width="1"/>

        ${renderMultilineSvgText(headLines, rx, isGbp ? 218 : 158, isGbp ? 54 : 46, isGbp ? 40 : 36, theme.titleColor, 700, 'start', true)}
        ${renderMultilineSvgText(bodyLines, rx, isGbp ? 430 : 326, 34, 21, theme.subColor, 500, 'start')}

        <text x="${rx}" y="${height - 148}" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.footerText}" letter-spacing="1.2">%100 KATKISIZ · ERZURUM İSPİR · 2014</text>

        <rect x="${rx}" y="${height - 122}" width="${rw}" height="74" rx="37" fill="${theme.ctaBg}"/>
        <text x="${rx + rw / 2}" y="${height - 77}" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaRaw.slice(0, 42))}</text>
      </svg>`;
  } else {
    // 1080 x 1920 (9:16) — Instagram Story (Safe-Zone Protected: Top 250px & Bottom 320px clean!)
    //                       & Reels Cover (Centered 4:5 Profile Grid Safe y=285..1635!)
    //                       & YouTube Shorts Cover
    const isStory = format.startsWith('ig-story-');
    const isReels = format === 'ig-reels';
    const isShorts = format === 'yt-shorts';
    const slideIdx = format === 'ig-story-1' ? 0 : format === 'ig-story-2' ? 1 : 2;
    const slide = pack.instagram.story.slides?.[slideIdx];

    const badge = isReels
      ? 'REELS · İSPİR YÖRESEL'
      : isShorts
        ? 'SHORTS · @PEKEFEISPIR'
        : `HİKÂYE 0${slideIdx + 1} / 03 · İSPİR`;

    const headlineRaw = stripPricesFromText(
      overrides.headline ||
        (isReels
          ? pack.instagram.reels.hook0_3s
          : isShorts
            ? pack.youtube.shortsTitle.replace(/#shorts/gi, '').split(/\s+/).slice(0, 4).join(' ')
            : slide?.headline || pack.instagram.post.hook)
    );

    const subRaw = stripPricesFromText(
      overrides.subtitle ||
        (isReels
          ? pack.instagram.reels.cta15_25s
          : isShorts
            ? pack.productName
            : slide?.body || pack.productName)
    );

    const ctaRaw = stripPricesFromText(
      overrides.cta ||
        (format === 'ig-story-1'
          ? 'Farkı Görmek İçin İlerle →'
          : format === 'ig-story-2'
            ? '%100 Doğal İspir Üretimi'
            : isReels
              ? 'İzle, Kaydet · pekefe.com'
              : isShorts
                ? 'www.pekefe.com'
                : 'Ürünü Keşfet → pekefe.com')
    );

    // Tamamen Güvenli Alanda (y=260..1580) konumlandırılmış editoryal yerleşim!
    imgBox = { x: 130, y: 740, w: 820, h: 650, r: 30 };
    const headLines = wrapLines(headlineRaw, 22, 3);
    const subLines = wrapLines(subRaw, 38, 2);
    const storySubY = 442 + Math.max(1, headLines.length) * 64 + 14;

    const stepDots = isStory
      ? [0, 1, 2]
          .map(
            (i) =>
              `<rect x="${76 + i * 32}" y="276" width="${i === slideIdx ? 26 : 12}" height="6" rx="3" fill="${
                i === slideIdx ? theme.accentBg : theme.hairline
              }"/>`
          )
          .join('')
      : '';

    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 76 - logoInfo.width, top: 256 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="55%" r="45%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>

        <!-- Safe-zone Centered Editorial Border (4:5 Grid Alignment Guide for Reels/Story) -->
        <rect x="44" y="236" width="${width - 88}" height="1376" rx="34" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>
        ${stepDots}

        <!-- Top Badge inside Safe Zone (y >= 260) -->
        <text x="${isStory ? 186 : 76}" y="294" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.footerText}" letter-spacing="2.2">${escapeXml(badge)}</text>
        <line x1="76" y1="330" x2="1004" y2="330" stroke="${theme.hairline}" stroke-width="1"/>

        <!-- Hook Serif Headline (No Clunky Heavy Box) -->
        <rect x="76" y="370" width="56" height="4" rx="2" fill="${theme.accentBg}"/>
        <text x="148" y="378" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${escapeXml(hookKicker)}</text>
        ${renderMultilineSvgText(headLines, 76, 442, 64, 48, theme.titleColor, 700, 'start', true)}
        ${renderMultilineSvgText(subLines, 76, storySubY, 36, 24, theme.subColor, 500, 'start')}

        <!-- Framed Product Visual (y=740..1390) -->
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        ${
          isReels
            ? `<circle cx="968" cy="378" r="24" fill="${theme.pillBg}" stroke="${theme.accentBg}" stroke-width="1.5"/>
               <polygon points="962,368 962,388 979,378" fill="${theme.accentBg}"/>`
            : ''
        }

        <!-- CTA Pill strictly inside bottom Safe Zone (y <= 1560, leaves 320px+ clear!) -->
        <rect x="130" y="1446" width="820" height="92" rx="46" fill="${theme.ctaBg}"/>
        <text x="540" y="1501" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaRaw.slice(0, 42))}</text>
      </svg>`;
  }

  if (rawImgBuf) {
    try {
      const framedImg = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        theme.pedestalBg
      );
      composites.unshift({ input: framedImg, left: imgBox.x, top: imgBox.y });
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
  const logoInfo = showLogo ? await loadBrandLogoBuffer(52) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);
  const clampedDot = Math.max(1, Math.min(7, activeDot));

  // Slayt numarasına (dot) göre tutarlı Carousel hikâye akışı
  const defaultHeadlineByDot =
    clampedDot === 2
      ? `İspir’in Geleneksel Üretim Kültürü`
      : clampedDot === 3
        ? `Sofra, Saklama ve Doğrulanan Kanıtlar`
        : clampedDot >= 4
          ? `Gerçek İspir Farkını Keşfedin`
          : pack.contentIntelligence?.hook || pack.instagram?.post?.hook || pack.productName;

  const headline = stripPricesFromText(overrides.headline || defaultHeadlineByDot);
  const defaultEyebrowByDot =
    clampedDot >= 2 && clampedDot <= 4
      ? `0${clampedDot} · ${pack.productName.slice(0, 28)}`
      : template.defaultEyebrow;
  const eyebrow = escapeXml(overrides.eyebrow || defaultEyebrowByDot).toUpperCase();
  const cta = escapeXml(
    overrides.cta || `Yoruma "${commentFunnel.keyword}" yaz, rehberi gönderelim`
  );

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
    const storyClean = stripPricesFromText(pack.contentIntelligence?.story || '').split('.')[0]?.trim();
    const proofClean = stripPricesFromText(pack.contentIntelligence?.proof || '').split('.')[0]?.trim();
    const valueClean = stripPricesFromText(pack.contentIntelligence?.value || '').split('.')[0]?.trim();
    checklistItems =
      clampedDot === 2
        ? [
            storyClean || `${pack.productName} · İspir yüksek yayla mirası`,
            '2014’ten beri değişmeyen geleneksel hazırlık',
            'Doğal aroma ve doku korunarak özenli paketleme',
          ]
        : [
            proofClean || `${pack.productName} · İspir köken garantisi`,
            valueClean || 'İlave şeker ve yapay katkı içermeyen gerçek üretim',
            'Serin ve güneş görmeyen ortamda muhafaza önerisi',
          ];
  }

  const dotsSvg = [1, 2, 3, 4]
    .map((dotNo) => {
      const cx = 860 + (dotNo - 1) * 34;
      const active = dotNo === Math.min(4, clampedDot);
      return `<circle cx="${cx}" cy="88" r="${active ? 8 : 5}" fill="${
        active ? theme.accentBg : theme.hairline
      }"/>`;
    })
    .join('');

  const headLines = wrapLines(headline, 24, 2);
  const imgBox = { x: 616, y: 500, w: 392, h: 520, r: 24 };

  const rowsSvg = checklistItems
    .slice(0, 3)
    .map((item, idx) => {
      const rowY = 516 + idx * 170;
      const lines = wrapLines(item, 25, 3);
      return `
        <rect x="72" y="${rowY}" width="510" height="146" rx="20" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.2"/>
        <circle cx="114" cy="${rowY + 46}" r="16" fill="${theme.accentBg}"/>
        <path d="M106 ${rowY + 46} L111 ${rowY + 51} L123 ${rowY + 40}" stroke="${theme.accentText}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        ${renderMultilineSvgText(lines, 146, rowY + 46, 30, 21, theme.titleColor, 600, 'start')}
      `;
    })
    .join('');

  const composites: SharpOverlayItem[] = [];
  if (logoInfo) {
    composites.push({ input: logoInfo.buffer, left: 72, top: 1206 });
  }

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
      <rect x="30" y="30" width="${width - 60}" height="${height - 60}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

      <text x="72" y="94" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${eyebrow}</text>
      ${dotsSvg}
      <line x1="72" y1="128" x2="1008" y2="128" stroke="${theme.hairline}" stroke-width="1"/>

      <rect x="72" y="168" width="52" height="4" rx="2" fill="${theme.accentBg}"/>
      <text x="140" y="176" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${escapeXml(pack.productName.toUpperCase().slice(0, 38))}</text>
      ${renderMultilineSvgText(headLines, 72, 246, 58, 44, theme.titleColor, 700, 'start', true)}
      <text x="72" y="424" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="500" fill="${theme.subColor}">Kaydet &amp; 3 Temel Gerçeği İncele</text>

      ${rowsSvg}

      <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

      <rect x="72" y="1076" width="936" height="88" rx="44" fill="${theme.ctaBg}"/>
      <text x="540" y="1129" font-family="DejaVu Sans, Arial, sans-serif" font-size="23" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${cta}</text>

      ${!logoInfo && showLogo ? `<text x="72" y="1248" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${theme.footerText}" letter-spacing="4">PEKEFE · İSPİR 2014</text>` : ''}
      <text x="1008" y="1248" font-family="DejaVu Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="${theme.footerText}" text-anchor="end">www.pekefe.com</text>
    </svg>`;

  if (rawImgBuf) {
    try {
      const framedImg = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        theme.pedestalBg
      );
      composites.unshift({ input: framedImg, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderEditorial8CarouselSlidePng(
  pack: GeneratedSocialPack,
  _template: VisualTemplateSpec,
  variantIndex: number,
  overrides: VisualOverrides,
  slideNo = 1
): Promise<Buffer> {
  const width = 1080;
  const height = 1350;
  const slide = Math.max(1, Math.min(8, Math.floor(slideNo)));
  const theme = THEMES[variantIndex % THEMES.length];
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(slide === 1 || slide === 8 ? 54 : 46) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);

  const dotsSvg = [1, 2, 3, 4, 5, 6, 7, 8]
    .map((i) => {
      const x = 426 + (i - 1) * 32;
      const isAct = i === slide;
      return isAct
        ? `<rect x="${x - 10}" y="1282" width="24" height="10" rx="5" fill="${theme.accentBg}"/>`
        : `<circle cx="${x}" cy="1287" r="5" fill="${theme.hairline}"/>`;
    })
    .join('');

  const composites: SharpOverlayItem[] = [];
  let svgOverlay = '';
  let imgBox: { x: number; y: number; w: number; h: number; r: number } | null = null;

  const hookHeadline = stripPricesFromText(
    overrides.headline || pack.contentIntelligence?.hook || pack.instagram?.post?.hook || pack.productName
  );

  if (slide === 1) {
    const eyebrowRaw = escapeXml(overrides.eyebrow || 'İSPİR REÇETE REHBERİ · 01/08').toUpperCase();
    const headLines = wrapLines(hookHeadline, 20, 3);
    const ctaRaw = stripPricesFromText(overrides.cta || 'Kaydet & Kaydır →');
    imgBox = { x: 150, y: 492, w: 780, h: 616, r: 30 };

    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 72 - logoInfo.width, top: 58 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="56%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="30" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

        <text x="72" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.footerText}" letter-spacing="1.4">@pekefeispir</text>
        <rect x="72" y="114" width="320" height="32" rx="16" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
        <text x="232" y="135" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.6">${eyebrowRaw.slice(0, 34)}</text>

        <text x="540" y="220" font-family="Georgia, DejaVu Serif, serif" font-size="34" font-style="italic" font-weight="700" fill="${theme.accentBg}" text-anchor="middle">Gerçek İspir Farkı</text>
        ${renderMultilineSvgText(headLines, 540, 290, 62, 48, theme.titleColor, 700, 'middle', true)}

        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        <text x="954" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="900" fill="${theme.accentBg}" opacity="0.88">›››</text>

        <rect x="290" y="1150" width="500" height="82" rx="41" fill="${theme.ctaBg}"/>
        <text x="540" y="1199" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaRaw.slice(0, 34))}</text>
        ${dotsSvg}
      </svg>`;
  } else if (slide >= 2 && slide <= 6) {
    const featureIndex = slide - 1; // 1..5
    const badgeLabel = `0${featureIndex} / 05`;
    const ci = pack.contentIntelligence;
    const stepConfigs: Record<number, { kicker: string; title: string; boxTitle: string; body: string }> = {
      2: {
        kicker: 'köken',
        title: 'İspir & Çoruh',
        boxTitle: 'MENŞEİ & HASAT GERÇEĞİ',
        body: `${pack.productName} — Erzurum İspir 2000m–2200m yayla havzasında sezonunda özenle toplanan seçkin mahsullerden hazırlanır.`,
      },
      3: {
        kicker: 'yöntem',
        title: 'Geleneksel Zanaat',
        boxTitle: 'ÜRETİM SÜRECİ NOTU',
        body:
          stripPricesFromText(ci?.story || '') ||
          'Yüksek ateşte yakılmadan, geleneksel ustalıkla doğal aroma ve rengi korunarak üretilir.',
      },
      4: {
        kicker: 'saflık',
        title: 'Katkısız Reçete',
        boxTitle: 'TEMİZ İÇERİK KARTI',
        body:
          stripPricesFromText(ci?.proof || '') ||
          'İlave rafine şeker, glikoz şurubu, kıvam artırıcı veya yapay renklendirici içermez.',
      },
      5: {
        kicker: 'sofra',
        title: 'Sunum Ritüeli',
        boxTitle: 'SOFRADA KULLANIM REHBERİ',
        body:
          stripPricesFromText(ci?.value || '') ||
          'Kahvaltı sofralarında tahta veya seramik kaşıkla, sade ya da doğal eşlikçilerle sunulur.',
      },
      6: {
        kicker: 'muhafaza',
        title: 'Doğal Tazelik',
        boxTitle: 'SAKLAMA & GÜVENCE NOTU',
        body:
          'Doğrudan güneş ışığı almayan, serin ve kuru bir mutfak ortamında kapağı kapalı şekilde saklayınız. İşletme Kayıt: TR-25-K-006126.',
      },
    };

    const cfg = stepConfigs[slide];
    const displayTitle = stripPricesFromText(overrides.headline || cfg.title);
    const displayBody = stripPricesFromText(
      slide === 2 && overrides.subtitle ? overrides.subtitle : cfg.body
    );
    const bodyLines = wrapLines(displayBody, 50, 4);
    imgBox = { x: 88, y: 210, w: 904, h: 586, r: 28 };

    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: 72, top: 64 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="30" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

        <text x="${logoInfo ? 72 + logoInfo.width + 18 : 72}" y="94" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="800" fill="${theme.footerText}">@pekefeispir</text>
        <text x="540" y="96" font-family="Georgia, DejaVu Serif, serif" font-size="30" font-style="italic" fill="${theme.accentBg}" text-anchor="middle">${escapeXml(cfg.kicker)}</text>
        <text x="540" y="142" font-family="Georgia, DejaVu Serif, serif" font-size="40" font-weight="700" fill="${theme.titleColor}" text-anchor="middle">${escapeXml(displayTitle.slice(0, 28))}</text>

        <rect x="876" y="64" width="132" height="50" rx="25" fill="${theme.accentBg}"/>
        <text x="942" y="96" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${badgeLabel}</text>

        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>

        <!-- Bottom Verified Proof Snippet Card (Prompt-Box Architecture) -->
        <rect x="88" y="838" width="904" height="398" rx="26" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <rect x="122" y="870" width="214" height="34" rx="17" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
        <text x="229" y="892" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.4">${cfg.boxTitle}</text>
        <text x="954" y="893" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="${theme.footerText}" text-anchor="end">TR-25-K-006126 · PEKEFE</text>
        <line x1="122" y1="924" x2="958" y2="924" stroke="${theme.hairline}" stroke-width="1"/>

        ${renderMultilineSvgText(bodyLines, 122, 982, 42, 26, theme.titleColor, 600, 'start')}

        <line x1="122" y1="1152" x2="958" y2="1152" stroke="${theme.hairline}" stroke-width="1"/>
        <text x="122" y="1196" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.footerText}">pekefe.com · %100 Katkısız Yöresel Üretim</text>
        <rect x="756" y="1168" width="202" height="44" rx="22" fill="${theme.ctaBg}"/>
        <text x="857" y="1196" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">Kaydet &amp; İlerle →</text>
        ${dotsSvg}
      </svg>`;
  } else if (slide === 7) {
    const steps = [
      { n: '01', title: 'Hasavan Bezine Seçkin Hasat', desc: 'Dutlar ve meyveler toprağa değmeden dokuma keten bezle toplanır.' },
      { n: '02', title: 'Ateşte Yakılmadan Doğal İşlem', desc: 'Geleneksel İspir yöntemiyle renk, koku ve meyve özü korunur.' },
      { n: '03', title: 'Sıfır Glikoz & İlave Şekersiz', desc: 'Rafine şeker, glikoz şurubu veya kimyasal koruyucu eklenmez.' },
      { n: '04', title: 'Çoruh’tan Sofranıza Korumalı Paket', desc: 'TR-25-K-006126 kayıtlı tesisten özenle kargolanır · pekefe.com' },
    ];
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 72 - logoInfo.width, top: 58 });
    }
    const stepCardsSvg = steps
      .map((st, idx) => {
        const cy = 326 + idx * 224;
        return `
          <rect x="84" y="${cy}" width="912" height="194" rx="26" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
          <rect x="118" y="${cy + 36}" width="72" height="72" rx="20" fill="${theme.accentBg}"/>
          <text x="154" y="${cy + 83}" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${st.n}</text>
          <text x="220" y="${cy + 72}" font-family="Georgia, DejaVu Serif, serif" font-size="31" font-weight="700" fill="${theme.titleColor}">${escapeXml(st.title)}</text>
          ${renderMultilineSvgText(wrapLines(st.desc, 48, 2), 220, cy + 120, 34, 23, theme.subColor, 500, 'start')}
        `;
      })
      .join('');

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="30" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>
        <text x="84" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.footerText}">@pekefeispir</text>
        <text x="540" y="168" font-family="Georgia, DejaVu Serif, serif" font-size="34" font-style="italic" fill="${theme.accentBg}" text-anchor="middle">4 Adımda</text>
        <text x="540" y="236" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${theme.titleColor}" text-anchor="middle">GERÇEK İSPİR SOFRASI</text>
        <line x1="220" y1="274" x2="860" y2="274" stroke="${theme.hairline}" stroke-width="1"/>
        ${stepCardsSvg}
        ${dotsSvg}
      </svg>`;
  } else {
    // Slide 8: High-conversion Keyword Comment & DM CTA ("YORUMA ... YAZ")
    const ctaPill = stripPricesFromText(
      overrides.cta || 'Rehber ve ürün bilgisini DM’den gönderelim'
    );
    imgBox = { x: 350, y: 866, w: 380, h: 270, r: 24 };
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 72 - logoInfo.width, top: 58 });
    }
    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${theme.bgStart}"/>
            <stop offset="52%" stop-color="${theme.bgMid}"/>
            <stop offset="100%" stop-color="${theme.bgEnd}"/>
          </linearGradient>
          <radialGradient id="aura" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stop-color="${theme.glowColor}" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="${theme.glowColor}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <rect width="${width}" height="${height}" fill="url(#aura)"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="30" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

        <text x="84" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.footerText}">@pekefeispir</text>
        <rect x="356" y="246" width="368" height="44" rx="22" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
        <text x="540" y="274" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="2">BÖLÜM 08/08 · HIZLI REHBER</text>

        <text x="540" y="388" font-family="Georgia, DejaVu Serif, serif" font-size="60" font-weight="700" fill="${theme.titleColor}" text-anchor="middle">YORUMA</text>
        <text x="540" y="510" font-family="Georgia, DejaVu Serif, serif" font-size="96" font-weight="700" fill="${theme.accentBg}" text-anchor="middle">“${escapeXml(commentFunnel.keyword)}”</text>
        <text x="540" y="608" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${theme.titleColor}" text-anchor="middle">YAZIN</text>

        <rect x="130" y="676" width="820" height="96" rx="48" fill="${theme.ctaBg}"/>
        <text x="540" y="734" font-family="DejaVu Sans, Arial, sans-serif" font-size="25" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${escapeXml(ctaPill.slice(0, 46))}</text>

        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>
        <text x="540" y="1212" font-family="DejaVu Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="${theme.footerText}" text-anchor="middle">Beğen &amp; Sonrası İçin Kaydet · www.pekefe.com</text>
        ${dotsSvg}
      </svg>`;
  }

  if (rawImgBuf && imgBox) {
    try {
      const framedImg = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        theme.pedestalBg
      );
      composites.unshift({ input: framedImg, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderDesktopMobileShowcasePng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  variantIndex: number,
  overrides: VisualOverrides
): Promise<Buffer> {
  const { width, height } = template; // 1080 x 1350
  const theme = THEMES[variantIndex % THEMES.length];
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(42) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);

  const headline = stripPricesFromText(
    overrides.headline || pack.contentIntelligence?.hook || pack.instagram?.post?.hook || pack.productName
  );
  const eyebrowRaw = escapeXml(overrides.eyebrow || template.defaultEyebrow).toUpperCase();
  const ctaSticker = escapeXml(
    stripPricesFromText(overrides.cta || `Yoruma "${commentFunnel.keyword}" yaz`)
  );
  const headLines = wrapLines(headline, 26, 2);

  // Desktop viewport photo slot + synchronized mobile viewport photo slot
  const desktopImg = { x: 118, y: 274, w: 844, h: 360, r: 16 };
  const mobileImg = { x: 376, y: 742, w: 328, h: 270, r: 18 };
  const composites: SharpOverlayItem[] = [];

  if (logoInfo) {
    composites.push({ input: logoInfo.buffer, left: 68, top: 44 });
  }

  const slugDisplay = escapeXml((pack.productSlug || 'ispir-lezzetleri').slice(0, 28));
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
      <rect x="26" y="26" width="${width - 52}" height="${height - 52}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>

      <!-- Top Pill Strip (Desktop + Mobile Build Header) -->
      <rect x="200" y="48" width="144" height="34" rx="17" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
      <text x="272" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${theme.pillText}" text-anchor="middle">DOĞAL ÜRETİM</text>
      <rect x="356" y="48" width="136" height="34" rx="17" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
      <text x="424" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${theme.pillText}" text-anchor="middle">WEB + MOBİL</text>
      <rect x="504" y="48" width="136" height="34" rx="17" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1"/>
      <text x="572" y="70" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="${theme.pillText}" text-anchor="middle">İSPİR 2014</text>

      <rect x="780" y="46" width="232" height="38" rx="19" fill="${theme.accentBg}"/>
      <text x="896" y="71" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="900" fill="${theme.accentText}" text-anchor="middle">@pekefeispir</text>

      <!-- Centered Showcase Capsule -->
      <rect x="310" y="108" width="460" height="48" rx="24" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
      <circle cx="348" cy="132" r="7" fill="${theme.accentBg}"/>
      <text x="556" y="139" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="900" fill="${theme.titleColor}" text-anchor="middle" letter-spacing="1.6">${eyebrowRaw.slice(0, 30)}</text>

      <!-- UPPER DESKTOP BROWSER FRAME -->
      <rect x="96" y="182" width="888" height="492" rx="26" fill="${theme.cardBg}" stroke="${theme.imgBorder}" stroke-width="2"/>
      <rect x="96" y="182" width="888" height="58" rx="26" fill="${theme.pillBg}"/>
      <circle cx="136" cy="211" r="7" fill="${theme.accentBg}"/>
      <circle cx="160" cy="211" r="7" fill="${theme.hairline}"/>
      <circle cx="184" cy="211" r="7" fill="${theme.hairline}"/>
      <rect x="290" y="196" width="500" height="30" rx="15" fill="${theme.bgMid}" stroke="${theme.cardStroke}" stroke-width="1"/>
      <text x="540" y="216" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="${theme.subColor}" text-anchor="middle">pekefe.com/urun/${slugDisplay}</text>
      <rect x="${desktopImg.x - 2}" y="${desktopImg.y - 2}" width="${desktopImg.w + 4}" height="${desktopImg.h + 4}" rx="${desktopImg.r}" fill="none" stroke="${theme.hairline}" stroke-width="1"/>

      <!-- Left & Right Editorial Callouts flanking Mobile Device -->
      <text x="68" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.footerText}">Üretimden Sofraya</text>
      <text x="68" y="868" font-family="Georgia, DejaVu Serif, serif" font-size="42" font-weight="700" fill="${theme.titleColor}">KATKISIZ</text>
      <text x="68" y="902" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="600" fill="${theme.subColor}">%0 İlave Şeker &amp; Glikoz</text>

      <!-- Tilted Keyword Comment Sticker Card -->
      <g transform="translate(68 955) rotate(-4)">
        <rect x="0" y="0" width="268" height="148" rx="24" fill="${theme.ctaBg}" stroke="${theme.accentBg}" stroke-width="3"/>
        <circle cx="34" cy="34" r="9" fill="${theme.accentBg}"/>
        <text x="54" y="40" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="900" fill="${theme.ctaText}" letter-spacing="1.4">YORUMA YAZ</text>
        <rect x="24" y="58" width="220" height="46" rx="14" fill="${theme.accentBg}"/>
        <text x="134" y="89" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="900" fill="${theme.accentText}" text-anchor="middle">“${escapeXml(commentFunnel.keyword)}”</text>
        <text x="134" y="130" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="${theme.ctaText}" text-anchor="middle">${ctaSticker.slice(0, 28)}</text>
      </g>

      <text x="1012" y="810" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.footerText}" text-anchor="end">Coğrafi Miras</text>
      <text x="1012" y="868" font-family="Georgia, DejaVu Serif, serif" font-size="40" font-weight="700" fill="${theme.titleColor}" text-anchor="end">2200M</text>
      <text x="1012" y="902" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="600" fill="${theme.subColor}" text-anchor="end">Erzurum · İspir Yaylası</text>

      <rect x="746" y="968" width="266" height="96" rx="20" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.2"/>
      <text x="879" y="1008" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${theme.footerText}" text-anchor="middle" letter-spacing="1.4">İŞLETME KAYIT NO</text>
      <text x="879" y="1044" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="900" fill="${theme.titleColor}" text-anchor="middle">TR-25-K-006126</text>

      <!-- LOWER SMARTPHONE MOCKUP FRAME (CENTERED) -->
      <rect x="356" y="694" width="368" height="584" rx="44" fill="#18120E" stroke="${theme.accentBg}" stroke-width="3"/>
      <rect x="486" y="712" width="108" height="16" rx="8" fill="#0B0806"/>
      <rect x="${mobileImg.x - 2}" y="${mobileImg.y - 2}" width="${mobileImg.w + 4}" height="${mobileImg.h + 4}" rx="${mobileImg.r}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>

      <!-- Morphing Boarding-Pass Card inside Mobile Screen -->
      <rect x="376" y="1032" width="328" height="218" rx="22" fill="#FDFAF5" stroke="${theme.accentBg}" stroke-width="1.5"/>
      <text x="396" y="1066" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" font-weight="900" fill="#493326" letter-spacing="1.4">İSPİR  →  SOFRANIZ</text>
      <rect x="610" y="1046" width="76" height="28" rx="14" fill="#493326"/>
      <text x="648" y="1065" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="900" fill="#F2EBDD" text-anchor="middle">2014</text>
      <line x1="396" y1="1086" x2="684" y2="1086" stroke="rgba(73,51,38,0.16)" stroke-width="1" stroke-dasharray="4 4"/>
      ${renderMultilineSvgText(headLines, 396, 1122, 30, 21, '#493326', 700, 'start', true)}
      <rect x="396" y="1186" width="288" height="46" rx="23" fill="#493326"/>
      <text x="540" y="1215" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="#F2EBDD" text-anchor="middle">${escapeXml(pack.productName.slice(0, 28))}</text>

      <text x="540" y="1312" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="${theme.footerText}" text-anchor="middle">www.pekefe.com · İspir Yöresel Ürünler</text>
    </svg>`;

  if (rawImgBuf) {
    try {
      const desktopFramed = await makeEditorialImageFrame(
        rawImgBuf,
        desktopImg.w,
        desktopImg.h,
        desktopImg.r,
        theme.pedestalBg
      );
      const mobileFramed = await makeEditorialImageFrame(
        rawImgBuf,
        mobileImg.w,
        mobileImg.h,
        mobileImg.r,
        theme.pedestalBg
      );
      composites.unshift(
        { input: desktopFramed, left: desktopImg.x, top: desktopImg.y },
        { input: mobileFramed, left: mobileImg.x, top: mobileImg.y }
      );
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderGridCarousel7SlidePng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  _variantIndex: number,
  overrides: VisualOverrides,
  slideNo = 1
): Promise<Buffer> {
  const { width, height } = template; // 1080 x 1350
  const slide = Math.max(1, Math.min(7, Math.floor(slideNo)));
  const isDarkGrid = slide === 1 || slide === 2 || slide === 4 || slide === 6;

  const bgMain = isDarkGrid ? '#1D1B19' : '#F4EEE2';
  const gridLine = isDarkGrid ? 'rgba(242, 235, 221, 0.06)' : 'rgba(73, 51, 38, 0.07)';
  const cardSurface = isDarkGrid ? '#272320' : '#FDFAF5';
  const cardBorder = isDarkGrid ? 'rgba(197, 139, 50, 0.35)' : 'rgba(73, 51, 38, 0.16)';
  const inkPrimary = isDarkGrid ? '#F2EBDD' : '#292A28';
  const inkMuted = isDarkGrid ? '#C7BCB0' : '#5B4A3F';
  const accentAmber = '#C58B32';
  const pillBg = isDarkGrid ? 'rgba(197, 139, 50, 0.16)' : '#EAE0CE';
  const pillInk = isDarkGrid ? '#F5D89B' : '#493326';
  const pedestalBg = isDarkGrid ? '#2F2A26' : '#FFFFFF';

  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(slide === 7 ? 74 : 44) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);
  const slugDisplay = escapeXml((pack.productSlug || 'ispir-lezzetleri').slice(0, 30));

  const gridPatternDef = `
    <pattern id="archGrid" width="54" height="54" patternUnits="userSpaceOnUse">
      <path d="M 54 0 L 0 0 0 54" fill="none" stroke="${gridLine}" stroke-width="1"/>
    </pattern>
  `;

  const dotsSvg = [1, 2, 3, 4, 5, 6, 7]
    .map((i) => {
      const cx = 444 + (i - 1) * 32;
      const act = i === slide;
      return act
        ? `<rect x="${cx - 10}" y="1282" width="24" height="10" rx="5" fill="${accentAmber}"/>`
        : `<circle cx="${cx}" cy="1287" r="5" fill="${isDarkGrid ? 'rgba(242,235,221,0.22)' : 'rgba(73,51,38,0.20)'}"/>`;
    })
    .join('');

  const composites: SharpOverlayItem[] = [];
  let svgOverlay = '';
  let imgBox: { x: number; y: number; w: number; h: number; r: number } | null = null;

  if (slide === 1) {
    const hookRaw = stripPricesFromText(
      overrides.headline || pack.contentIntelligence?.hook || pack.instagram?.post?.hook || pack.productName
    );
    const headLines = wrapLines(hookRaw, 18, 2);
    imgBox = { x: 130, y: 550, w: 820, h: 550, r: 22 };
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: Math.round((width - logoInfo.width) / 2), top: 54 });
    }
    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          ${gridPatternDef}
          <linearGradient id="amberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#F5D89B"/>
            <stop offset="100%" stop-color="#C58B32"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="${bgMain}"/>
        <rect width="${width}" height="${height}" fill="url(#archGrid)"/>

        <rect x="345" y="132" width="390" height="40" rx="20" fill="${pillBg}" stroke="${cardBorder}" stroke-width="1"/>
        <text x="540" y="157" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${pillInk}" text-anchor="middle" letter-spacing="1.8">GERÇEK İSPİR SERİSİ · 01/07</text>

        <text x="540" y="256" font-family="Georgia, DejaVu Serif, serif" font-size="58" font-weight="700" fill="url(#amberGrad)" text-anchor="middle">${escapeXml(pack.productName.toUpperCase().slice(0, 22))}</text>
        ${renderMultilineSvgText(headLines, 540, 336, 56, 44, inkPrimary, 700, 'middle', true)}

        <!-- Dark MacBook / Browser Window Preview -->
        <rect x="92" y="458" width="896" height="680" rx="28" fill="${cardSurface}" stroke="${cardBorder}" stroke-width="2"/>
        <circle cx="136" cy="496" r="7" fill="#C58B32"/>
        <circle cx="160" cy="496" r="7" fill="rgba(242,235,221,0.24)"/>
        <circle cx="184" cy="496" r="7" fill="rgba(242,235,221,0.24)"/>
        <rect x="310" y="480" width="460" height="32" rx="16" fill="#181614" stroke="${cardBorder}" stroke-width="1"/>
        <text x="540" y="501" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="${inkMuted}" text-anchor="middle">www.pekefe.com</text>
        <rect x="${imgBox.x - 2}" y="${imgBox.y - 2}" width="${imgBox.w + 4}" height="${imgBox.h + 4}" rx="${imgBox.r}" fill="none" stroke="${cardBorder}" stroke-width="1.2"/>

        <text x="540" y="1212" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="${inkMuted}" text-anchor="middle">@pekefeispir · Kaydet &amp; Kaydır ›</text>
        ${dotsSvg}
      </svg>`;
  } else if (slide >= 2 && slide <= 6) {
    const idxNum = slide - 1; // 1..5
    const ci = pack.contentIntelligence;
    const topics: Record<number, { title: string; copy: string; domain: string }> = {
      2: {
        title: '01 · Doğrudan İspir Yaylası',
        copy: `${pack.productName}, Erzurum İspir’in 2000–2200m yaylalarında sezonunda hasat edilir.`,
        domain: `pekefe.com/urun/${slugDisplay}`,
      },
      3: {
        title: '02 · Geleneksel Yavaş Üretim',
        copy: stripPricesFromText(ci?.story || '') || 'Yüksek alevde yakılmadan geleneksel ustalıkla hazırlanır.',
        domain: 'pekefe.com/hikayemiz',
      },
      4: {
        title: '03 · Katkısız & Sıfır Glikoz',
        copy: stripPricesFromText(ci?.proof || '') || 'İlave rafine şeker, glikoz şurubu ve yapay renklendirici içermez.',
        domain: 'pekefe.com/mensei-dogrulama',
      },
      5: {
        title: '04 · Sofradaki Özgün Sunum',
        copy: stripPricesFromText(ci?.value || '') || 'Kahvaltı ve ikram sofralarında doğal eşlikçilerle tüketilir.',
        domain: 'pekefe.com/tadim-odasi',
      },
      6: {
        title: '05 · TR-25-K-006126 Güvencesi',
        copy: 'Tarım ve Orman Bakanlığı kayıtlı tesisimizde nem bariyerli hijyenik paketleme ile hazırlanır.',
        domain: 'pekefe.com/tesisimiz',
      },
    };
    const t = topics[slide];
    const copyLines = wrapLines(t.copy, 44, 2);
    imgBox = { x: 130, y: 526, w: 820, h: 610, r: 22 };
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: 72, top: 52 });
    }

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>${gridPatternDef}</defs>
        <rect width="${width}" height="${height}" fill="${bgMain}"/>
        <rect width="${width}" height="${height}" fill="url(#archGrid)"/>

        <rect x="850" y="54" width="158" height="44" rx="22" fill="${accentAmber}"/>
        <text x="929" y="82" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="#1D1B19" text-anchor="middle">0${idxNum} / 05</text>

        <text x="540" y="198" font-family="Georgia, DejaVu Serif, serif" font-size="48" font-weight="700" fill="${inkPrimary}" text-anchor="middle">${escapeXml(t.title)}</text>
        ${renderMultilineSvgText(copyLines, 540, 266, 38, 25, inkMuted, 500, 'middle')}

        <rect x="330" y="348" width="420" height="42" rx="21" fill="${pillBg}" stroke="${cardBorder}" stroke-width="1"/>
        <text x="540" y="375" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${pillInk}" text-anchor="middle">${t.domain}</text>

        <!-- Clean macOS Browser Window -->
        <rect x="92" y="432" width="896" height="740" rx="28" fill="${cardSurface}" stroke="${cardBorder}" stroke-width="2"/>
        <circle cx="136" cy="474" r="7" fill="${accentAmber}"/>
        <circle cx="160" cy="474" r="7" fill="${gridLine}"/>
        <circle cx="184" cy="474" r="7" fill="${gridLine}"/>
        <line x1="92" y1="504" x2="988" y2="504" stroke="${cardBorder}" stroke-width="1"/>
        <rect x="${imgBox.x - 2}" y="${imgBox.y - 2}" width="${imgBox.w + 4}" height="${imgBox.h + 4}" rx="${imgBox.r}" fill="none" stroke="${cardBorder}" stroke-width="1"/>

        <text x="540" y="1228" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="${inkMuted}" text-anchor="middle">@pekefeispir</text>
        ${dotsSvg}
      </svg>`;
  } else {
    // Slide 7: Light Grid Profile & Keyword DM Closing Card
    imgBox = { x: 430, y: 186, w: 220, h: 220, r: 110 };
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: Math.round((width - logoInfo.width) / 2), top: 82 });
    }
    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>${gridPatternDef}</defs>
        <rect width="${width}" height="${height}" fill="${bgMain}"/>
        <rect width="${width}" height="${height}" fill="url(#archGrid)"/>

        <circle cx="540" cy="296" r="122" fill="none" stroke="${accentAmber}" stroke-width="4"/>

        <text x="540" y="482" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${inkMuted}" text-anchor="middle">Bizi Takip Edin</text>
        <rect x="292" y="512" width="320" height="58" rx="29" fill="${cardSurface}" stroke="${cardBorder}" stroke-width="1.5"/>
        <text x="452" y="549" font-family="DejaVu Sans, Arial, sans-serif" font-size="21" font-weight="800" fill="${inkPrimary}" text-anchor="middle">@pekefeispir</text>
        <rect x="630" y="512" width="158" height="58" rx="29" fill="#493326"/>
        <text x="709" y="549" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#F2EBDD" text-anchor="middle">Takip Et</text>

        <rect x="92" y="624" width="896" height="436" rx="34" fill="${cardSurface}" stroke="${cardBorder}" stroke-width="2"/>
        <text x="540" y="728" font-family="Georgia, DejaVu Serif, serif" font-size="48" font-weight="700" fill="${inkPrimary}" text-anchor="middle">Yoruma</text>
        <rect x="256" y="764" width="568" height="104" rx="28" fill="${accentAmber}"/>
        <text x="540" y="834" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="#1D1B19" text-anchor="middle">“${escapeXml(commentFunnel.keyword)}”</text>
        <text x="540" y="944" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="${inkPrimary}" text-anchor="middle">yazın, ürün ve reçete</text>
        <text x="540" y="988" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="${inkMuted}" text-anchor="middle">rehberini DM’den gönderelim.</text>

        <rect x="190" y="1116" width="700" height="62" rx="31" fill="${pillBg}" stroke="${cardBorder}" stroke-width="1"/>
        <text x="540" y="1154" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${pillInk}" text-anchor="middle">Pekmez · Pestil · Köme · İspir Fasulyesi · Horis</text>
        ${dotsSvg}
      </svg>`;
  }

  if (rawImgBuf && imgBox) {
    try {
      const framed = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        pedestalBg
      );
      composites.unshift({ input: framed, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderIllustrated3StagesSlidePng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  _variantIndex: number,
  overrides: VisualOverrides,
  slideNo = 1
): Promise<Buffer> {
  const { width, height } = template; // 1080 x 1350
  const stage = Math.max(1, Math.min(3, Math.floor(slideNo)));
  const ink = '#3E2A1E';
  const walnut = '#7A5438';
  const amber = '#C58B32';
  const softPaper = '#F6EFE2';
  const midPaper = '#EADCC4';
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(44) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);
  const ci = pack.contentIntelligence;

  const stageSpecs: Record<number, { title: string; subtitle: string; badge: string }> = {
    1: {
      title: 'Hasavan Hasadı',
      subtitle:
        stripPricesFromText(overrides.headline || ci?.hook || pack.instagram?.post?.hook || '') ||
        `${pack.productName}, Erzurum İspir'in 2000-2200m yaylalarında sezonunda hasat edilir.`,
      badge: overrides.eyebrow || 'İSPİR · DOĞRUDAN KÖKEN',
    },
    2: {
      title: 'Geleneksel Üretim',
      subtitle:
        stripPricesFromText(overrides.subtitle || ci?.story || '') ||
        'Yüksek alevde yakılmadan İspir güneşi ve geleneksel ustalıkla sabırla hazırlanır.',
      badge: overrides.eyebrow || 'KATKISIZ · YAVAŞ İŞLEM',
    },
    3: {
      title: 'Sofranıza Güvenle',
      subtitle:
        stripPricesFromText(overrides.cta || ci?.proof || ci?.value || '') ||
        `Sıfır glikoz ve ilave şekersiz · Yoruma "${commentFunnel.keyword}" yazın, detayları gönderelim.`,
      badge: overrides.eyebrow || 'TR-25-K-006126 · PEKEFE',
    },
  };
  const current = stageSpecs[stage];
  const captionLines = wrapLines(current.subtitle, 34, 3);
  const imgBox = { x: 240, y: 408, w: 600, h: 492, r: 24 };
  const composites: SharpOverlayItem[] = [];

  if (logoInfo) {
    composites.push({ input: logoInfo.buffer, left: 78, top: 64 });
  }

  // Hand-drawn ink & watercolor architectural room backdrops
  const shelfLinesLeft = [0, 1, 2, 3, 4]
    .map((r) => {
      const y1 = 230 + r * 185;
      const y2 = 310 + r * 145;
      return `<line x1="20" y1="${y1}" x2="210" y2="${y2}" stroke="${walnut}" stroke-width="2.5" opacity="0.55"/>
              <line x1="870" y1="${y2}" x2="1060" y2="${y1}" stroke="${walnut}" stroke-width="2.5" opacity="0.55"/>`;
    })
    .join('');

  const roomSvg =
    stage === 1
      ? `
        <!-- 1/3 Archive & Pantry Hallway Perspective -->
        <polygon points="0,0 220,160 220,1190 0,1350" fill="#DEC8A4" opacity="0.65"/>
        <polygon points="1080,0 860,160 860,1190 1080,1350" fill="#DEC8A4" opacity="0.65"/>
        <line x1="220" y1="160" x2="220" y2="1190" stroke="${ink}" stroke-width="2.2" opacity="0.45"/>
        <line x1="860" y1="160" x2="860" y2="1190" stroke="${ink}" stroke-width="2.2" opacity="0.45"/>
        ${shelfLinesLeft}
        <line x1="220" y1="1190" x2="860" y2="1190" stroke="${ink}" stroke-width="2" opacity="0.3"/>
      `
      : stage === 2
        ? `
        <!-- 2/3 Warm Oak Production Workshop Perspective -->
        <line x1="0" y1="150" x2="1080" y2="150" stroke="${walnut}" stroke-width="3" opacity="0.42"/>
        <line x1="150" y1="150" x2="150" y2="1180" stroke="${walnut}" stroke-width="2.4" opacity="0.35"/>
        <line x1="930" y1="150" x2="930" y2="1180" stroke="${walnut}" stroke-width="2.4" opacity="0.35"/>
        <path d="M 60 1160 L 1020 1160 L 960 1290 L 120 1290 Z" fill="#D5BC94" opacity="0.55" stroke="${ink}" stroke-width="1.8"/>
        <line x1="240" y1="1160" x2="190" y2="1290" stroke="${ink}" stroke-width="1.5" opacity="0.25"/>
        <line x1="540" y1="1160" x2="540" y2="1290" stroke="${ink}" stroke-width="1.5" opacity="0.25"/>
        <line x1="840" y1="1160" x2="890" y2="1290" stroke="${ink}" stroke-width="1.5" opacity="0.25"/>
      `
        : `
        <!-- 3/3 Minimalist Tasting Gallery & Track Lighting -->
        <line x1="120" y1="138" x2="960" y2="138" stroke="${ink}" stroke-width="3" opacity="0.48"/>
        <rect x="280" y="138" width="22" height="24" rx="4" fill="${ink}" opacity="0.72"/>
        <rect x="529" y="138" width="22" height="24" rx="4" fill="${ink}" opacity="0.72"/>
        <rect x="778" y="138" width="22" height="24" rx="4" fill="${ink}" opacity="0.72"/>
        <polygon points="291,162 180,440 402,440" fill="url(#lampGlow)" opacity="0.38"/>
        <polygon points="789,162 678,440 900,440" fill="url(#lampGlow)" opacity="0.38"/>
        <rect x="64" y="470" width="128" height="260" rx="8" fill="#EFE4CE" stroke="${ink}" stroke-width="2" opacity="0.78"/>
        <rect x="888" y="470" width="128" height="260" rx="8" fill="#EFE4CE" stroke="${ink}" stroke-width="2" opacity="0.78"/>
      `;

  const subtitleBoxH = Math.max(108, 46 + captionLines.length * 40);
  const subtitleBoxY = 936;

  const svgOverlay = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="parchment" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${softPaper}"/>
          <stop offset="58%" stop-color="${midPaper}"/>
          <stop offset="100%" stop-color="#DFCEA8"/>
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="18%" r="60%">
          <stop offset="0%" stop-color="#F6C86E" stop-opacity="0.75"/>
          <stop offset="55%" stop-color="${amber}" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="${amber}" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <rect width="${width}" height="${height}" fill="url(#parchment)"/>
      <rect width="${width}" height="${height}" fill="url(#lampGlow)"/>
      ${roomSvg}

      <!-- Outer Hand-Inked Archival Frame -->
      <rect x="30" y="30" width="${width - 60}" height="${height - 60}" rx="28" fill="none" stroke="${ink}" stroke-width="2.5" opacity="0.82"/>
      <rect x="42" y="42" width="${width - 84}" height="${height - 84}" rx="20" fill="none" stroke="${walnut}" stroke-width="1" opacity="0.45"/>

      <!-- Warm Brass Sconce Accent (Top Left) -->
      <path d="M 150 180 Q 190 154 222 182" fill="none" stroke="${ink}" stroke-width="3"/>
      <polygon points="196,178 242,178 256,214 182,214" fill="#D59A42" stroke="${ink}" stroke-width="2.5"/>

      <!-- Iconic Framed 1/3 · 2/3 · 3/3 Counter Badge + Top Eyebrow -->
      <rect x="478" y="64" width="124" height="54" rx="14" fill="#FFFDF8" stroke="${ink}" stroke-width="3"/>
      <text x="540" y="102" font-family="Georgia, DejaVu Serif, serif" font-size="32" font-weight="700" fill="${ink}" text-anchor="middle">${stage}/3</text>

      <rect x="752" y="68" width="250" height="44" rx="22" fill="#FFFDF8" stroke="${ink}" stroke-width="2"/>
      <text x="877" y="96" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="${ink}" text-anchor="middle" letter-spacing="1">${escapeXml(current.badge.slice(0, 24))}</text>

      <!-- Vintage Serif Chapter Title + Subtle Product Tag -->
      <text x="540" y="264" font-family="Georgia, DejaVu Serif, serif" font-size="68" font-weight="700" fill="${ink}" text-anchor="middle">${escapeXml(current.title)}</text>
      <text x="540" y="322" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${walnut}" text-anchor="middle">${escapeXml(pack.productName.slice(0, 40))}</text>
      <line x1="360" y1="354" x2="720" y2="354" stroke="${ink}" stroke-width="2" opacity="0.35"/>

      <!-- Gallery Mat Frame Around Authentic Product Image -->
      <rect x="${imgBox.x - 16}" y="${imgBox.y - 16}" width="${imgBox.w + 32}" height="${imgBox.h + 32}" rx="${imgBox.r + 8}" fill="#FFFDF8" stroke="${ink}" stroke-width="3"/>
      <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r}" fill="none" stroke="${amber}" stroke-width="2"/>

      <!-- Signature Translucent White Pill Subtitle Overlay -->
      <rect x="114" y="${subtitleBoxY}" width="852" height="${subtitleBoxH}" rx="28" fill="#FFFFFF" fill-opacity="0.93" stroke="${ink}" stroke-width="2.8"/>
      ${renderMultilineSvgText(captionLines, 540, subtitleBoxY + 52, 40, 28, '#1E1611', 700, 'middle')}

      <!-- Footer Signature + Keyword Funnel Pill -->
      <rect x="260" y="1188" width="560" height="58" rx="29" fill="${ink}"/>
      <text x="540" y="1225" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#F6EFE2" text-anchor="middle">
        ${stage === 3 ? `Yoruma “${escapeXml(commentFunnel.keyword)}” yazın · pekefe.com` : `@pekefeispir · Sahne ${stage}/3 — Kaydır →`}
      </text>
      <text x="540" y="1288" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${walnut}" text-anchor="middle">PEKEFE İSPİR 2014 · TR-25-K-006126</text>
    </svg>`;

  if (rawImgBuf) {
    try {
      const framedImg = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        '#FFFFFF'
      );
      composites.unshift({ input: framedImg, left: imgBox.x, top: imgBox.y });
    } catch {}
  }

  return sharp(Buffer.from(svgOverlay))
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toBuffer();
}

async function renderCreamGrid7SlidePng(
  pack: GeneratedSocialPack,
  template: VisualTemplateSpec,
  _variantIndex: number,
  overrides: VisualOverrides,
  slideNo = 1
): Promise<Buffer> {
  const { width, height } = template; // 1080 x 1350
  const slide = Math.max(1, Math.min(7, Math.floor(slideNo)));
  const bgCream = '#FAF8F3';
  const inkBlack = '#18181B';
  const mutedText = '#524B44';
  const burntAmber = '#D96B27';
  const cardWhite = '#FFFFFF';
  const rawImgBuf = await loadProductImageBuffer(overrides.imageUrl || pack.productImage);
  const showLogo = overrides.showLogo !== false;
  const logoInfo = showLogo ? await loadBrandLogoBuffer(42) : null;
  const commentFunnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);
  const ci = pack.contentIntelligence;

  const gridDef = `
    <pattern id="creamSquareGrid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(73,51,38,0.06)" stroke-width="1"/>
    </pattern>
  `;

  // 7-dash bottom progress indicator (01 / 07 .. 07 / 07)
  const dashesSvg = [1, 2, 3, 4, 5, 6, 7]
    .map((i) => {
      const dx = 374 + (i - 1) * 44;
      const fill = i <= slide ? burntAmber : 'rgba(24, 24, 27, 0.14)';
      return `<rect x="${dx}" y="1270" width="32" height="7" rx="3.5" fill="${fill}"/>`;
    })
    .join('');

  const composites: SharpOverlayItem[] = [];
  let svgOverlay = '';
  let imgBox: { x: number; y: number; w: number; h: number; r: number } | null = null;

  if (logoInfo) {
    composites.push({ input: logoInfo.buffer, left: 78, top: 1244 });
  }

  if (slide === 1) {
    const hookRaw = stripPricesFromText(
      overrides.headline || ci?.hook || pack.instagram?.post?.hook || pack.productName
    );
    const subLines = wrapLines(hookRaw, 42, 2);
    imgBox = { x: 132, y: 656, w: 816, h: 420, r: 18 };
    const toolTags = ['Köken', 'İşlem', 'Saflık', 'Saklama', 'Güvence'];
    const tagRowSvg = toolTags
      .map((lbl, idx) => {
        const px = 132 + idx * 166;
        return `
          <rect x="${px}" y="582" width="152" height="44" rx="12" fill="${bgCream}" stroke="rgba(24,24,27,0.16)" stroke-width="1.2"/>
          <circle cx="${px + 24}" cy="604" r="9" fill="${burntAmber}"/>
          <text x="${px + 24}" y="609" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="${px + 42}" y="610" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${inkBlack}">${lbl}</text>
        `;
      })
      .join('');

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>${gridDef}</defs>
        <rect width="${width}" height="${height}" fill="${bgCream}"/>
        <rect width="${width}" height="${height}" fill="url(#creamSquareGrid)"/>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${burntAmber}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${inkBlack}" letter-spacing="1.6">PEKEFE + ÜRETİM</text>
        <text x="1002" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${mutedText}" text-anchor="end">@pekefeispir</text>

        <text x="78" y="196" font-family="DejaVu Sans, Arial, sans-serif" font-size="66" font-weight="900" fill="${inkBlack}" letter-spacing="-1">Sofranıza yakışan</text>
        <text x="78" y="280" font-family="Georgia, DejaVu Serif, serif" font-size="72" font-style="italic" font-weight="700" fill="${burntAmber}">5 İspir gerçeği.</text>
        <line x1="78" y1="296" x2="540" y2="296" stroke="${burntAmber}" stroke-width="5" stroke-linecap="round"/>

        ${renderMultilineSvgText(subLines, 78, 356, 36, 25, mutedText, 600, 'start')}

        <!-- Hard Offset Shadow Neo-Brutalist Card -->
        <rect x="88" y="476" width="912" height="670" rx="26" fill="${inkBlack}"/>
        <rect x="78" y="466" width="912" height="670" rx="26" fill="${cardWhite}" stroke="${inkBlack}" stroke-width="2.5"/>

        <text x="132" y="528" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="${inkBlack}" letter-spacing="1.5">DOĞRULANMIŞ KOLEKSİYON · 5/5</text>
        <rect x="758" y="502" width="190" height="36" rx="18" fill="${inkBlack}"/>
        <text x="853" y="526" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="#FAF8F3" text-anchor="middle">${escapeXml(pack.productName.slice(0, 18))}</text>
        ${tagRowSvg}

        <rect x="${imgBox.x - 2}" y="${imgBox.y - 2}" width="${imgBox.w + 4}" height="${imgBox.h + 4}" rx="${imgBox.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
        <text x="132" y="1114" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${mutedText}">TR-25-K-006126 · 2014&apos;ten Beri İspir</text>

        <circle cx="964" cy="1272" r="24" fill="${burntAmber}"/>
        <text x="964" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="900" fill="#FFFFFF" text-anchor="middle">→</text>
        ${dashesSvg}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${mutedText}">01 / 07</text>
      </svg>`;
  } else if (slide >= 2 && slide <= 6) {
    const idxNum = slide - 1; // 1..5
    const pillars: Record<
      number,
      {
        title: string;
        cmd: string;
        desc: string;
        bullets: string[];
      }
    > = {
      2: {
        title: 'İspir Rakımı & Köken',
        cmd: `$ mensei --ilce "Erzurum / İspir" --rakim 2200m`,
        desc: `${pack.productName}, Erzurum İspir’in Çoruh Vadisi yaylalarında kendi sezonunda toplanır.`,
        bullets: ['2000-2200m yayla', 'Keten hasavan hasadı', 'Yerli ham madde', 'Bölge üreticisi', 'Coğrafi miras'],
      },
      3: {
        title: 'Ateşsiz Yavaş İşlem',
        cmd: `$ uretim --yontem "gunes-yogunlastirma"`,
        desc: stripPricesFromText(ci?.story || '') || 'Yüksek alevde kaynatılmadan güneşin doğal sıcaklığıyla sabırla hazırlanır.',
        bullets: ['Meyve şekeri yanmaz', 'Doğal kehribar renk', 'Besin değeri korunur', 'Ağır ağır demleme', 'Yanık koku sıfır'],
      },
      4: {
        title: '%0 İlave Şeker & Saflık',
        cmd: `$ analiz --glikoz 0 --koruyucu yok`,
        desc: stripPricesFromText(ci?.proof || '') || 'İlave rafine şeker, glikoz şurubu, kıvam artırıcı veya yapay renklendirici içermez.',
        bullets: ['%100 saf içerik', 'Sıfır glikoz şurubu', 'Koruyucu madde yok', 'Renklendirici içermez', 'Katkısız formül'],
      },
      5: {
        title: 'Doğru Saklama & Sunum',
        cmd: `$ saklama --ortam "serin-ve-kuru"`,
        desc: stripPricesFromText(ci?.value || '') || 'Serin ve güneş görmeyen ortamda kapağı kapalı muhafaza edilerek sofralarda keyifle sunulur.',
        bullets: ['Serin & kuru ortam', 'Doğrudan güneşten uzak', 'Kahvaltı & ikramlık', 'Tahta/seramik kaşık', 'Doğal lezzet dengesi'],
      },
      6: {
        title: 'TR-25-K-006126 Güvencesi',
        cmd: `$ tesis --kayit "TR-25-K-006126"`,
        desc: 'T.C. Tarım ve Orman Bakanlığı kayıtlı tesisimizde nem ve sızma korumalı ambalajla hazırlanır.',
        bullets: ['Bakanlık kayıtlı tesis', 'Hafta içi 15:00 kargo', 'Korumalı paketleme', 'Doğrudan üreticiden', '2014’ten beri PEKEFE'],
      },
    };
    const p = pillars[slide];
    const descLines = wrapLines(p.desc, 48, 2);
    imgBox = { x: 132, y: 500, w: 816, h: 430, r: 18 };

    // 5 checkmark pills in 2-2-1 layout
    const b1 = p.bullets;
    const pillSpecs = [
      { x: 78, y: 1034, w: 452, text: b1[0] },
      { x: 548, y: 1034, w: 452, text: b1[1] },
      { x: 78, y: 1104, w: 452, text: b1[2] },
      { x: 548, y: 1104, w: 452, text: b1[3] },
      { x: 78, y: 1174, w: 452, text: b1[4] },
    ];
    const bulletsSvg = pillSpecs
      .map(
        (ps) => `
          <rect x="${ps.x}" y="${ps.y}" width="${ps.w}" height="52" rx="16" fill="${cardWhite}" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
          <circle cx="${ps.x + 28}" cy="${ps.y + 26}" r="11" fill="${burntAmber}"/>
          <text x="${ps.x + 28}" y="${ps.y + 31}" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="${ps.x + 52}" y="${ps.y + 33}" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="${inkBlack}">${escapeXml(ps.text)}</text>
        `
      )
      .join('');

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>${gridDef}</defs>
        <rect width="${width}" height="${height}" fill="${bgCream}"/>
        <rect width="${width}" height="${height}" fill="url(#creamSquareGrid)"/>

        <!-- Giant Subtle Cream Watermark Index -->
        <text x="1006" y="240" font-family="DejaVu Sans, Arial, sans-serif" font-size="210" font-weight="900" fill="rgba(24,24,27,0.055)" text-anchor="end">0${idxNum}</text>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${burntAmber}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${burntAmber}" letter-spacing="1.6">GERÇEK 0${idxNum} / 05</text>

        <text x="78" y="176" font-family="Georgia, DejaVu Serif, serif" font-size="56" font-weight="700" fill="${inkBlack}">${escapeXml(p.title)}</text>

        <!-- Dark CLI Command Badge -->
        <rect x="78" y="210" width="924" height="50" rx="14" fill="${inkBlack}"/>
        <text x="104" y="242" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#F5D89B">${escapeXml(p.cmd)}</text>

        <!-- Neo-Brutalist Hard Shadow Main Showcase Card -->
        <rect x="88" y="302" width="914" height="690" rx="26" fill="${inkBlack}"/>
        <rect x="78" y="292" width="914" height="690" rx="26" fill="${cardWhite}" stroke="${inkBlack}" stroke-width="2.5"/>
        ${renderMultilineSvgText(descLines, 132, 356, 36, 24, inkBlack, 700, 'start')}
        <line x1="132" y1="444" x2="948" y2="444" stroke="rgba(24,24,27,0.12)" stroke-width="1.5"/>

        <rect x="${imgBox.x - 2}" y="${imgBox.y - 2}" width="${imgBox.w + 4}" height="${imgBox.h + 4}" rx="${imgBox.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>

        ${bulletsSvg}
        ${dashesSvg}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${mutedText}">0${slide} / 07</text>
      </svg>`;
  } else {
    // Slide 7: Guide Card & Keyword Comment DM Closing Card
    imgBox = { x: 132, y: 420, w: 300, h: 300, r: 22 };
    const rows = ['01 · İspir Rakım & Köken', '02 · Ateşsiz Yavaş İşlem', '03 · %0 İlave Şeker & Saflık', '04 · Saklama & Sunum', '05 · TR-25-K-006126 Güvencesi'];
    const rowSvg = rows
      .map(
        (r, i) => `
          <circle cx="484" cy="${468 + i * 52}" r="10" fill="${burntAmber}"/>
          <text x="484" y="${473 + i * 52}" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">✓</text>
          <text x="508" y="${475 + i * 52}" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="${inkBlack}">${r}</text>
        `
      )
      .join('');

    svgOverlay = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>${gridDef}</defs>
        <rect width="${width}" height="${height}" fill="${bgCream}"/>
        <rect width="${width}" height="${height}" fill="url(#creamSquareGrid)"/>

        <rect x="78" y="64" width="12" height="12" rx="2" fill="${burntAmber}"/>
        <text x="102" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${inkBlack}" letter-spacing="1.6">REHBERİ AL</text>
        <text x="1002" y="76" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="700" fill="${mutedText}" text-anchor="end">@pekefeispir</text>

        <text x="78" y="196" font-family="DejaVu Sans, Arial, sans-serif" font-size="64" font-weight="900" fill="${inkBlack}">Ürünü yerinde</text>
        <text x="78" y="280" font-family="Georgia, DejaVu Serif, serif" font-size="70" font-style="italic" font-weight="700" fill="${burntAmber}">detaylı inceleyin.</text>
        <line x1="78" y1="296" x2="620" y2="296" stroke="${burntAmber}" stroke-width="5" stroke-linecap="round"/>

        <!-- Guide Summary Card with Hard Offset Shadow -->
        <rect x="88" y="366" width="914" height="440" rx="26" fill="${inkBlack}"/>
        <rect x="78" y="356" width="914" height="440" rx="26" fill="${cardWhite}" stroke="${inkBlack}" stroke-width="2.5"/>
        <text x="474" y="408" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="900" fill="${mutedText}">PEKEFE-URETIM-REHBERI.md</text>
        ${rowSvg}
        <rect x="${imgBox.x - 2}" y="${imgBox.y - 2}" width="${imgBox.w + 4}" height="${imgBox.h + 4}" rx="${imgBox.r}" fill="none" stroke="rgba(24,24,27,0.16)" stroke-width="1.5"/>
        <text x="282" y="756" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="${mutedText}" text-anchor="middle">www.pekefe.com</text>

        <!-- High-Conversion Orange Pill CTA -->
        <rect x="78" y="868" width="924" height="106" rx="53" fill="${burntAmber}"/>
        <text x="540" y="934" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="900" fill="#FFFFFF" text-anchor="middle">YORUMA “${escapeXml(commentFunnel.keyword)}” YAZ →</text>

        <text x="540" y="1032" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${inkBlack}" text-anchor="middle">Ürün bağlantısını ve üretim notlarını DM’den gönderelim.</text>
        <text x="540" y="1078" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="${mutedText}" text-anchor="middle">Kaydedin · Gerçek İspir lezzeti arayan sevdiklerinizle paylaşın.</text>

        ${dashesSvg}
        <text x="720" y="1280" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${mutedText}">07 / 07</text>
      </svg>`;
  }

  if (rawImgBuf && imgBox) {
    try {
      const framed = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        '#FFFFFF'
      );
      composites.unshift({ input: framed, left: imgBox.x, top: imgBox.y });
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
  const logoInfo = showLogo ? await loadBrandLogoBuffer(52) : null;

  const rawTitleFallback =
    template.layoutKind === 'youtube-thumb'
      ? pack.youtube?.thumbnailText || pack.productName
      : pack.contentIntelligence?.hook || pack.instagram?.post?.hook || pack.productName;
  const baseHeadline = stripPricesFromText(overrides.headline || rawTitleFallback);
  const headline = template.maxHeadlineWords
    ? baseHeadline.split(/\s+/).filter(Boolean).slice(0, template.maxHeadlineWords).join(' ')
    : baseHeadline;
  const subtitle = stripPricesFromText(
    overrides.subtitle || pack.contentIntelligence?.story || pack.productName
  );
  const eyebrow = escapeXml(overrides.eyebrow || template.defaultEyebrow).toUpperCase();
  const cta = escapeXml(overrides.cta || template.defaultCta);

  let svgOverlay = '';
  let imgBox = { x: 0, y: 0, w: 0, h: 0, r: 24 };
  const composites: SharpOverlayItem[] = [];

  if (template.layoutKind === 'youtube-thumb') {
    const scale = width / 1280;
    imgBox = {
      x: Math.round(700 * scale),
      y: Math.round(58 * scale),
      w: Math.round(522 * scale),
      h: Math.round(604 * scale),
      r: Math.round(24 * scale),
    };
    const headLines = wrapLines(headline, 15, 2);
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: Math.round(68 * scale), top: Math.round(590 * scale) });
    }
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
        <rect x="${Math.round(24 * scale)}" y="${Math.round(24 * scale)}" width="${width - Math.round(48 * scale)}" height="${height - Math.round(48 * scale)}" rx="${Math.round(22 * scale)}" fill="none" stroke="${theme.hairline}" stroke-width="${Math.max(1.5, 2 * scale)}"/>
        <text x="${Math.round(68 * scale)}" y="${Math.round(98 * scale)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(17 * scale)}" font-weight="800" fill="${theme.footerText}" letter-spacing="2.4">${eyebrow}</text>
        <rect x="${Math.round(68 * scale)}" y="${Math.round(186 * scale)}" width="${Math.round(8 * scale)}" height="${Math.round(220 * scale)}" rx="4" fill="${theme.accentBg}"/>
        ${renderMultilineSvgText(headLines, Math.round(102 * scale), Math.round(256 * scale), Math.round(94 * scale), Math.round(74 * scale), theme.titleColor, 700, 'start', true)}
        <text x="${Math.round(68 * scale)}" y="${Math.round(528 * scale)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(24 * scale)}" font-weight="600" fill="${theme.subColor}">${escapeXml(pack.productName.slice(0, 38))}</text>
        <text x="${Math.round((logoInfo ? 148 : 68) * scale)}" y="${Math.round(632 * scale)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${Math.round(22 * scale)}" font-weight="800" fill="${theme.footerText}" letter-spacing="3">${cta}</text>
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>
      </svg>`;
  } else {
    // Pinterest Pin (1000x1500, 2:3)
    imgBox = { x: 80, y: 500, w: 840, h: 720, r: 26 };
    const headLines = wrapLines(headline, 23, 3);
    const subLines = wrapLines(subtitle, 42, 2);
    if (logoInfo) {
      composites.push({ input: logoInfo.buffer, left: width - 72 - logoInfo.width, top: 54 });
    }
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
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>
        <text x="72" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.footerText}" letter-spacing="2">${eyebrow}</text>
        <line x1="72" y1="124" x2="928" y2="124" stroke="${theme.hairline}" stroke-width="1"/>
        <rect x="72" y="168" width="52" height="4" rx="2" fill="${theme.accentBg}"/>
        ${renderMultilineSvgText(headLines, 72, 236, 56, 42, theme.titleColor, 700, 'start', true)}
        ${renderMultilineSvgText(subLines, 72, 412, 32, 22, theme.subColor, 500, 'start')}
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="2"/>
        <rect x="80" y="1272" width="840" height="84" rx="42" fill="${theme.ctaBg}"/>
        <text x="500" y="1323" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="${theme.ctaText}" text-anchor="middle">${cta}</text>
        <text x="500" y="1426" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="700" fill="${theme.footerText}" text-anchor="middle" letter-spacing="2">PEKEFE İSPİR · 2014’TEN BERİ · WWW.PEKEFE.COM</text>
      </svg>`;
  }

  if (rawImgBuf) {
    try {
      const framedImg = await makeEditorialImageFrame(
        rawImgBuf,
        imgBox.w,
        imgBox.h,
        imgBox.r,
        theme.pedestalBg
      );
      composites.unshift({ input: framedImg, left: imgBox.x, top: imgBox.y });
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
    const fallbackPreviewPack: GeneratedSocialPack = {
      id: 'preview-pekefe',
      productId: 'preview-pekefe',
      productName: 'İspir Dut Gün Pekmezi',
      productSlug: 'ispir-dut-gun-pekmezi',
      productUrl: 'https://www.pekefe.com',
      productImage: '/pekefe-dut-pekmezi-kavanoz-tr.jpg',
      productPrice: 0,
      productCategory: 'Dut Pekmezi',
      generatedBy: 'template',
      createdAt: new Date().toISOString(),
      contentIntelligence: {
        pillar: 'product_spotlight',
        title: 'İspir Dut Gün Pekmezi',
        hook: 'Gerçek dut pekmezi boğazı yakmaz; ateşi değil, İspir güneşini taşır.',
        story: 'Keten hasavan bezine toplanan beyaz dutların saf şırası yüksek alevde kaynatılmadan İspir güneşinde sabırla yoğunlaşır.',
        proof: '%100 saf İspir beyaz dut şırası ve ilave şekersiz geleneksel üretim.',
        value: 'Kahvaltıda seramik veya tahta kaşıkla sade ya da tahinle sunulur.',
        mainCopy: '',
        cta: 'pekefe.com',
        seoKeywords: ['ispir dut pekmezi'],
        visualBrief: '',
        videoBrief: '',
        alternativeCopy: '',
        publishingRecommendation: '',
        brandBrainSources: [],
      },
      instagram: {
        post: {
          hook: 'Gerçek dut pekmezi boğazı yakmaz; ateşi değil, İspir güneşini taşır.',
          caption: '',
          hashtags: ['#pekefe', '#ispir'],
          cta: 'Yoruma PEKMEZ yaz, sofra rehberini gönderelim.',
        },
        story: {
          slides: [
            { slideNo: 1, type: 'hook', headline: 'Gerçek dut pekmezi neden yanık kokmaz?', body: 'Yüksek alevde değil İspir güneşinde sabırla yoğunlaşır.', stickerSuggestion: '' },
            { slideNo: 2, type: 'benefit', headline: '%100 Saf Beyaz Dut Şırası', body: 'Keten hasavan hasadı · İlave şekersiz.', stickerSuggestion: '' },
            { slideNo: 3, type: 'cta', headline: 'İspir Sofrası Sizi Bekliyor', body: 'Detaylar pekefe.com adresinde.', stickerSuggestion: '' },
          ],
        },
        reels: {
          hook0_3s: 'İspir güneşinde yoğunlaşan gerçek dut pekmezi',
          body3_15s: 'Keten hasavan bezine toplanan beyaz dutların saf şırası.',
          cta15_25s: 'Kaydet & yoruma PEKMEZ yaz',
          visualDirection: '',
          caption: '',
          hashtags: [],
        },
      },
      facebook: {
        hook: 'Gerçek dut pekmezi boğazı yakmaz; ateşi değil, İspir güneşini taşır.',
        postText: '',
        questionForEngagement: 'Kahvaltıda pekmezi nasıl tercih edersiniz?',
        hashtags: [],
        linkUrl: 'https://www.pekefe.com',
      },
      whatsapp: {
        broadcastText: '',
        statusCaption: 'İspir güneşinde sabırla yoğunlaşan gerçek dut gün pekmezi.',
        waShareUrl: '',
      },
      youtube: {
        shortsTitle: 'Ateşsiz Güneş Pekmezi Sırrı',
        seoDescription: '',
        script0_30s: '',
        tags: [],
      },
      googleBusiness: {
        summary: 'Erzurum İspir dut gün pekmezi.',
        ctaType: 'LEARN_MORE',
        ctaUrl: 'https://www.pekefe.com',
        localKeywords: [],
      },
      publishStatus: {},
    };
    const pack = config.packs.find((p) => p.id === packId) || config.packs[0] || fallbackPreviewPack;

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

    if (templateSpec && templateSpec.layoutKind === 'desktop-mobile-split') {
      pngBuffer = await renderDesktopMobileShowcasePng(effectivePack, templateSpec, variantIndex, overrides);
      fileTag = templateSpec.id as any;
    } else if (templateSpec && templateSpec.layoutKind === 'illustrated-3-stages') {
      const slideRaw = Number(searchParams.get('slide') || searchParams.get('dot') || 1);
      const slideNo = Number.isFinite(slideRaw) ? slideRaw : 1;
      pngBuffer = await renderIllustrated3StagesSlidePng(effectivePack, templateSpec, variantIndex, overrides, slideNo);
      fileTag = `${templateSpec.id}-s${Math.max(1, Math.min(3, Math.floor(slideNo)))}` as any;
    } else if (templateSpec && templateSpec.layoutKind === 'cream-grid-7') {
      const slideRaw = Number(searchParams.get('slide') || searchParams.get('dot') || 1);
      const slideNo = Number.isFinite(slideRaw) ? slideRaw : 1;
      pngBuffer = await renderCreamGrid7SlidePng(effectivePack, templateSpec, variantIndex, overrides, slideNo);
      fileTag = `${templateSpec.id}-s${Math.max(1, Math.min(7, Math.floor(slideNo)))}` as any;
    } else if (templateSpec && templateSpec.layoutKind === 'grid-carousel-7') {
      const slideRaw = Number(searchParams.get('slide') || searchParams.get('dot') || 1);
      const slideNo = Number.isFinite(slideRaw) ? slideRaw : 1;
      pngBuffer = await renderGridCarousel7SlidePng(effectivePack, templateSpec, variantIndex, overrides, slideNo);
      fileTag = `${templateSpec.id}-s${Math.max(1, Math.min(7, Math.floor(slideNo)))}` as any;
    } else if (templateSpec && templateSpec.layoutKind === 'editorial-carousel-8') {
      const slideRaw = Number(searchParams.get('slide') || searchParams.get('dot') || 1);
      const slideNo = Number.isFinite(slideRaw) ? slideRaw : 1;
      pngBuffer = await renderEditorial8CarouselSlidePng(effectivePack, templateSpec, variantIndex, overrides, slideNo);
      fileTag = `${templateSpec.id}-s${Math.max(1, Math.min(8, Math.floor(slideNo)))}` as any;
    } else if (templateSpec && templateSpec.layoutKind === 'checklist-card') {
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
      pngBuffer = await renderVisualPng(effectivePack, mappedFormat, variantIndex, overrides, templateSpec);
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
