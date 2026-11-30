import { NextRequest, NextResponse } from 'next/server';
import { getSocialMediaConfig, GeneratedSocialPack } from '@/lib/social-media-engine';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

const THEMES: VisualTheme[] = [
  // 0: İmza Bordo & Altın (PEKEFE Editorial Signature)
  {
    name: 'İmza Bordo',
    bgStart: '#2a0811',
    bgMid: '#561526',
    bgEnd: '#1a040a',
    cardBg: 'rgba(15, 3, 7, 0.42)',
    cardStroke: 'rgba(245, 208, 122, 0.28)',
    hairline: 'rgba(245, 208, 122, 0.20)',
    titleColor: '#ffffff',
    subColor: '#f3e4e7',
    accentBg: '#eab308',
    accentText: '#1c050b',
    pillBg: 'rgba(234, 179, 8, 0.16)',
    pillText: '#fde68a',
    ctaBg: '#fdfaf6',
    ctaText: '#561526',
    footerText: '#f5d07a',
    imgBorder: 'rgba(245, 208, 122, 0.55)',
    glowColor: '#eab308',
  },
  // 1: Sıcak Traverten & Bordo (2026 Modern Organic Luxury)
  {
    name: 'Sıcak Traverten',
    bgStart: '#fbf8f3',
    bgMid: '#f3ece1',
    bgEnd: '#e8dccb',
    cardBg: '#ffffff',
    cardStroke: 'rgba(107, 29, 47, 0.16)',
    hairline: 'rgba(107, 29, 47, 0.14)',
    titleColor: '#2d0c15',
    subColor: '#5c4b46',
    accentBg: '#6b1d2f',
    accentText: '#fffbeb',
    pillBg: 'rgba(107, 29, 47, 0.09)',
    pillText: '#6b1d2f',
    ctaBg: '#6b1d2f',
    ctaText: '#ffffff',
    footerText: '#6b1d2f',
    imgBorder: 'rgba(107, 29, 47, 0.22)',
    glowColor: '#d97706',
  },
  // 2: Gece Editoryal & Şampanya Altın (High-Fashion Dark)
  {
    name: 'Gece Editoryal',
    bgStart: '#0b0f19',
    bgMid: '#151419',
    bgEnd: '#070709',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardStroke: 'rgba(251, 191, 36, 0.30)',
    hairline: 'rgba(251, 191, 36, 0.16)',
    titleColor: '#fef3c7',
    subColor: '#d4d4d8',
    accentBg: '#f59e0b',
    accentText: '#0b0f19',
    pillBg: 'rgba(245, 158, 11, 0.15)',
    pillText: '#fde68a',
    ctaBg: '#f59e0b',
    ctaText: '#0b0f19',
    footerText: '#e2e8f0',
    imgBorder: 'rgba(251, 191, 36, 0.45)',
    glowColor: '#f59e0b',
  },
  // 3: İspir Yayla Zümrüt & Altın (Botanical Heritage)
  {
    name: 'Yayla Zümrüt',
    bgStart: '#04382c',
    bgMid: '#06503f',
    bgEnd: '#022119',
    cardBg: 'rgba(2, 24, 18, 0.42)',
    cardStroke: 'rgba(167, 243, 208, 0.25)',
    hairline: 'rgba(167, 243, 208, 0.18)',
    titleColor: '#ffffff',
    subColor: '#d1fae5',
    accentBg: '#f59e0b',
    accentText: '#141210',
    pillBg: 'rgba(167, 243, 208, 0.14)',
    pillText: '#a7f3d0',
    ctaBg: '#ffffff',
    ctaText: '#04382c',
    footerText: '#a7f3d0',
    imgBorder: 'rgba(110, 231, 183, 0.45)',
    glowColor: '#10b981',
  },
  // 4: Kehribar Hasat & Bordo (Warm Artisanal)
  {
    name: 'Kehribar Hasat',
    bgStart: '#5c280a',
    bgMid: '#7c370f',
    bgEnd: '#351404',
    cardBg: 'rgba(30, 10, 2, 0.40)',
    cardStroke: 'rgba(254, 243, 199, 0.28)',
    hairline: 'rgba(254, 243, 199, 0.18)',
    titleColor: '#fffbeb',
    subColor: '#fde68a',
    accentBg: '#6b1d2f',
    accentText: '#ffffff',
    pillBg: 'rgba(255, 251, 235, 0.15)',
    pillText: '#fef3c7',
    ctaBg: '#fffbeb',
    ctaText: '#5c280a',
    footerText: '#fde68a',
    imgBorder: 'rgba(253, 230, 138, 0.48)',
    glowColor: '#fbbf24',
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
  const tspans = lines
    .map((line, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lineHeight}">${line}</tspan>`)
    .join('');
  return `<text x="${x}" y="${startY}" font-family="DejaVu Sans, Segoe UI, Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="${fill}" text-anchor="${anchor}">${tspans}</text>`;
}

function formatPrice(price: number): string {
  if (!price || price <= 0) return 'TAZE ÜRETİM';
  return `${Number(price).toLocaleString('tr-TR')} TL`;
}

function getCleanProductEyebrow(pack: GeneratedSocialPack): string {
  const lower = `${pack.productName} ${pack.productCategory}`.toLocaleLowerCase('tr-TR');
  if (/(horis|hores|peynir helva)/i.test(lower)) return 'İSPİR YÖRESEL · TUZLU PEYNİR HELVASI';
  if (/(kaymak|tereyağ|peynir)/i.test(lower)) return 'İSPİR YAYLASI · %100 DOĞAL SÜT ÜRÜNÜ';
  if (/(bal\b|balı|karakovan)/i.test(lower)) return '2200M YAYLA · HAM & KATKISIZ BAL';
  if (/(fasulye|bakliyat)/i.test(lower)) return 'COĞRAFİ İŞARETLİ · İSPİR FASULYESİ';
  if (/(reyhan|kekik|baharat)/i.test(lower)) return 'GÖLGEDE KURUTMA · İSPİR DAĞ BİTKİSİ';
  if (/(aşma|kayısı|kurusu)/i.test(lower)) return 'KÜKÜRTSÜZ · GÜNEŞ KURUSU MEYVE';
  if (/(sirke)/i.test(lower)) return 'CANLI SİRKE ANALI · DOĞAL FERMANTASYON';
  if (/(pekmez)/i.test(lower)) return 'GÜNEŞTE YOĞUNLAŞTIRMA · İSPİR PEKMEZİ';
  return 'ERZURUM İSPİR · %100 DOĞAL & KATKISIZ';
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
  const priceText = formatPrice(pack.productPrice);
  const eyebrow = getCleanProductEyebrow(pack);

  let svgOverlay = '';
  let imgBox = { x: 140, y: 420, w: 800, h: 620, r: 36 };

  if (format === 'ig-post') {
    // 1080 x 1350 (4:5) — Editorial Magazine Feed Card
    imgBox = { x: 110, y: 430, w: 860, h: 640, r: 32 };
    const hookLines = wrapLines(pack.instagram.post.hook, 30, 3);
    const titleLines = wrapLines(pack.productName, 32, 1);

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
        <circle cx="980" cy="110" r="260" fill="${theme.glowColor}" fill-opacity="0.09"/>
        <circle cx="90" cy="1260" r="240" fill="${theme.glowColor}" fill-opacity="0.07"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="34" fill="none" stroke="${theme.hairline}" stroke-width="2"/>

        <!-- Top Editorial Header -->
        <rect x="64" y="60" width="560" height="48" rx="24" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="344" y="91" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">${escapeXml(eyebrow)}</text>
        <text x="1016" y="94" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="30" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>

        <!-- Headline Area -->
        <rect x="64" y="136" width="952" height="256" rx="28" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        ${renderMultilineSvgText(hookLines, 108, 214, 58, 42, theme.titleColor, 900, 'start')}

        <!-- Soft Pedestal Rim -->
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <!-- Bottom Editorial Dock -->
        <rect x="64" y="1116" width="952" height="164" rx="28" fill="${theme.ctaBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        ${renderMultilineSvgText(titleLines, 104, 1184, 38, 29, theme.ctaText, 900, 'start')}
        <text x="104" y="1234" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="21" font-weight="600" fill="${theme.ctaText}" fill-opacity="0.78">Katkısız · Geleneksel İspir Üretimi · www.pekefe.com</text>

        <!-- Price Badge -->
        <rect x="752" y="1142" width="234" height="112" rx="22" fill="${theme.accentBg}"/>
        <text x="869" y="1182" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="${theme.accentText}" text-anchor="middle" letter-spacing="1">TAZE ÜRETİM</text>
        <text x="869" y="1232" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="38" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${escapeXml(priceText)}</text>
      </svg>`;
  } else if (format === 'wa-card') {
    // 1080 x 1080 (1:1) — Clean WhatsApp Channel & Broadcast Card
    imgBox = { x: 64, y: 196, w: 460, h: 620, r: 30 };
    const titleLines = wrapLines(pack.productName, 19, 3);
    const captionLines = wrapLines(pack.whatsapp.statusCaption, 26, 4);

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
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="32" fill="none" stroke="${theme.hairline}" stroke-width="2"/>

        <rect x="64" y="64" width="520" height="50" rx="25" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="324" y="96" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">WHATSAPP KANAL · YENİ MAHSUL DUYURUSU</text>
        <text x="1016" y="100" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="30" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>

        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <!-- Right Text Column -->
        ${renderMultilineSvgText(titleLines, 566, 268, 52, 40, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(captionLines, 566, 468, 38, 25, theme.subColor, 500, 'start')}

        <!-- Price Badge -->
        <rect x="566" y="692" width="300" height="104" rx="22" fill="${theme.accentBg}"/>
        <text x="716" y="758" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="42" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${escapeXml(priceText)}</text>

        <!-- Footer CTA -->
        <rect x="64" y="886" width="952" height="122" rx="24" fill="${theme.ctaBg}"/>
        <text x="108" y="957" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="25" font-weight="900" fill="${theme.ctaText}">Sipariş Hattı: +90 534 270 91 40</text>
        <text x="972" y="957" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="25" font-weight="900" fill="${theme.ctaText}" text-anchor="end">www.pekefe.com</text>
      </svg>`;
  } else if (format === 'fb-post' || format === 'gbp-post') {
    // 1200 x 630 (Facebook Link/Feed) or 1200 x 900 (Google Business Profile)
    const isGbp = format === 'gbp-post';
    imgBox = isGbp
      ? { x: 56, y: 112, w: 472, h: 676, r: 28 }
      : { x: 48, y: 52, w: 452, h: 526, r: 26 };
    const badge = isGbp ? 'ERZURUM İSPİR · GOOGLE İŞLETME' : 'PEKEFE İSPİR · YENİ ÜRÜN';
    const headlineRaw = isGbp ? pack.productName : pack.facebook.hook;
    const bodyRaw = isGbp
      ? pack.googleBusiness.summary
      : pack.facebook.questionForEngagement || pack.facebook.postText;

    const headLines = wrapLines(headlineRaw, 25, 3);
    const bodyLines = wrapLines(bodyRaw, 38, isGbp ? 5 : 4);
    const rx = isGbp ? 574 : 542;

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
        <rect x="22" y="22" width="${width - 44}" height="${height - 44}" rx="28" fill="none" stroke="${theme.hairline}" stroke-width="1.5"/>
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="3"/>

        <rect x="${rx}" y="${isGbp ? 112 : 54}" width="450" height="46" rx="23" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="${rx + 225}" y="${isGbp ? 142 : 83}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">${badge}</text>

        ${renderMultilineSvgText(headLines, rx, isGbp ? 230 : 166, isGbp ? 56 : 48, isGbp ? 42 : 36, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(bodyLines, rx, isGbp ? 430 : 340, 36, 23, theme.subColor, 500, 'start')}

        <!-- Price + CTA -->
        <rect x="${rx}" y="${height - 138}" width="224" height="82" rx="20" fill="${theme.accentBg}"/>
        <text x="${rx + 112}" y="${height - 85}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="34" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${escapeXml(priceText)}</text>

        <rect x="${rx + 244}" y="${height - 138}" width="352" height="82" rx="20" fill="${theme.ctaBg}"/>
        <text x="${rx + 420}" y="${height - 87}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="24" font-weight="900" fill="${theme.ctaText}" text-anchor="middle">Sipariş Ver · pekefe.com</text>
      </svg>`;
  } else {
    // 1080 x 1920 (9:16) — Instagram Story (1/2/3), Reels Cover, YouTube Shorts Cover
    // Designed with strict 9:16 Safe Zones (top >= 150px, bottom >= 260px clear for native platform UI & interactive stickers!)
    const isStory = format.startsWith('ig-story-');
    const slideIdx = format === 'ig-story-1' ? 0 : format === 'ig-story-2' ? 1 : 2;
    const slide = pack.instagram.story.slides?.[slideIdx];

    const badge =
      format === 'ig-reels'
        ? 'INSTAGRAM REELS · İSPİR YÖRESEL'
        : format === 'yt-shorts'
          ? 'YOUTUBE SHORTS · PEKEFE İSPİR'
          : `HİKAYE ${slideIdx + 1} / 3 · PEKEFE İSPİR`;

    const headlineRaw =
      format === 'ig-reels'
        ? pack.instagram.reels.hook0_3s
        : format === 'yt-shorts'
          ? pack.youtube.shortsTitle.replace(/#shorts/gi, '').trim()
          : slide?.headline || pack.instagram.post.hook;

    const subRaw =
      format === 'ig-reels'
        ? pack.instagram.reels.cta15_25s
        : format === 'yt-shorts'
          ? `${pack.productName} · Erzurum İspir Yöresel Üretim`
          : slide?.body || pack.productName;

    // Clean, publishable editorial CTA — NEVER prints raw "Anket Sticker:" or "Emoji Slider Sticker" developer instructions!
    const ctaRaw =
      format === 'ig-story-1'
        ? 'İSPİR\'DEN SOFRANIZA · KEŞFEDİN'
        : format === 'ig-story-2'
          ? '%100 DOĞAL · KATKISIZ ÜRETİM'
          : format === 'ig-reels'
            ? 'İZLE & KAYDET · WWW.PEKEFE.COM'
            : format === 'yt-shorts'
              ? 'SİPARİŞ İÇİN: WWW.PEKEFE.COM'
              : `ŞİMDİ İNCELE · ${priceText}`;

    imgBox = { x: 110, y: 740, w: 860, h: 740, r: 38 };
    const headLines = wrapLines(headlineRaw, 25, 3);
    const subLines = wrapLines(subRaw, 36, 3);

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
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <circle cx="960" cy="220" r="280" fill="${theme.glowColor}" fill-opacity="0.08"/>
        <circle cx="120" cy="1720" r="260" fill="${theme.glowColor}" fill-opacity="0.07"/>
        <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="40" fill="none" stroke="${theme.hairline}" stroke-width="2"/>
        ${progressBars}

        <!-- Top Badge & Brand (Safe-zone aligned) -->
        <rect x="64" y="114" width="520" height="54" rx="27" fill="${theme.pillBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        <text x="324" y="148" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="20" font-weight="800" fill="${theme.pillText}" text-anchor="middle" letter-spacing="1.5">${badge}</text>
        <text x="1016" y="152" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="32" font-weight="900" fill="${theme.footerText}" text-anchor="end" letter-spacing="5">PEKEFE</text>

        <!-- Editorial Hook Card -->
        <rect x="64" y="210" width="952" height="476" rx="34" fill="${theme.cardBg}" stroke="${theme.cardStroke}" stroke-width="1.5"/>
        ${renderMultilineSvgText(headLines, 112, 304, 66, 48, theme.titleColor, 900, 'start')}
        ${renderMultilineSvgText(subLines, 112, 526, 44, 29, theme.subColor, 500, 'start')}

        <!-- Product Image Pedestal -->
        <rect x="${imgBox.x - 4}" y="${imgBox.y - 4}" width="${imgBox.w + 8}" height="${imgBox.h + 8}" rx="${imgBox.r + 4}" fill="none" stroke="${theme.imgBorder}" stroke-width="3.5"/>

        <!-- Price Badge + Clean CTA inside Safe Zone -->
        <rect x="330" y="1528" width="420" height="86" rx="24" fill="${theme.accentBg}"/>
        <text x="540" y="1586" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="40" font-weight="900" fill="${theme.accentText}" text-anchor="middle">${escapeXml(priceText)}</text>

        <rect x="96" y="1646" width="888" height="104" rx="28" fill="${theme.ctaBg}"/>
        <text x="540" y="1709" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="28" font-weight="900" fill="${theme.ctaText}" text-anchor="middle" letter-spacing="1">${escapeXml(ctaRaw.slice(0, 44))}</text>

        <!-- Footer -->
        <text x="64" y="1844" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="21" font-weight="700" fill="${theme.footerText}">ERZURUM İSPİR · %100 DOĞAL</text>
        <text x="1016" y="1844" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="21" font-weight="700" fill="${theme.footerText}" text-anchor="end">www.pekefe.com</text>
      </svg>`;
  }

  const composites: sharp.OverlayOptions[] = [];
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const packId = searchParams.get('packId') || '';
    const formatParam = (searchParams.get('format') || 'ig-post') as VisualFormat;
    const variantRaw = Number(searchParams.get('v') || searchParams.get('variant') || 0);
    const variantIndex = Number.isFinite(variantRaw) ? Math.abs(Math.floor(variantRaw)) : 0;
    const download = searchParams.get('download') === '1';

    const format: VisualFormat = DIMENSIONS[formatParam] ? formatParam : 'ig-post';

    const config = await getSocialMediaConfig();
    const pack = config.packs.find((p) => p.id === packId) || config.packs[0];

    if (!pack) {
      return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
    }

    const pngBuffer = await renderVisualPng(pack, format, variantIndex);

    const headers: Record<string, string> = {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    };
    if (download) {
      const safeSlug = (pack.productSlug || 'pekefe-urun').replace(/[^a-z0-9-_]/gi, '');
      headers['Content-Disposition'] = `attachment; filename="pekefe-${safeSlug}-${format}-v${variantIndex + 1}.png"`;
    }

    return new NextResponse(new Uint8Array(pngBuffer), { status: 200, headers });
  } catch (error: any) {
    console.error('[SOCIAL VISUAL ERROR]', error);
    return NextResponse.json({ error: error?.message || 'Görsel oluşturulamadı.' }, { status: 500 });
  }
}
