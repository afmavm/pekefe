import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import {
  getSocialMediaConfig,
  saveSocialMediaConfig,
  AiGeneratedVisualItem,
} from '@/lib/social-media-engine';
import { getProductTruthById } from '@/lib/product-truth';
import { retrieveBrandContext } from '@/lib/brand-brain';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SharpOverlayItem = Parameters<ReturnType<typeof sharp>['composite']>[0][number];

type AiFormat =
  | 'ig-post'
  | 'ig-story'
  | 'wa-card'
  | 'fb-post'
  | 'gbp-post'
  | 'yt-thumb'
  | 'pinterest-pin'
  | 'linkedin-card';
type AiStyle =
  | 'ispir-sunlight'
  | 'marble-studio'
  | 'rustic-table'
  | 'golden-cinematic'
  | 'minimal-cream';

const FORMAT_SPECS: Record<
  AiFormat,
  { width: number; height: number; genW: number; genH: number; aspect: string; label: string }
> = {
  'ig-post': { width: 1080, height: 1350, genW: 896, genH: 1120, aspect: '4:5', label: 'Instagram Post' },
  'ig-story': { width: 1080, height: 1920, genW: 768, genH: 1344, aspect: '9:16', label: 'Story / Reels / Shorts' },
  'wa-card': { width: 1080, height: 1080, genW: 1024, genH: 1024, aspect: '1:1', label: 'WhatsApp Kartı' },
  'fb-post': { width: 1200, height: 630, genW: 1200, genH: 630, aspect: '16:9', label: 'Facebook Görseli' },
  'gbp-post': { width: 1200, height: 900, genW: 1152, genH: 864, aspect: '4:3', label: 'Google İşletme' },
  'yt-thumb': { width: 1280, height: 720, genW: 1280, genH: 720, aspect: '16:9', label: 'YouTube Thumbnail' },
  'pinterest-pin': { width: 1000, height: 1500, genW: 832, genH: 1248, aspect: '2:3', label: 'Pinterest Pin' },
  'linkedin-card': { width: 1200, height: 627, genW: 1200, genH: 627, aspect: '1.91:1', label: 'LinkedIn Kurumsal' },
};

const STYLE_PROMPTS: Record<AiStyle, string> = {
  'ispir-sunlight':
    'sun-drenched Anatolian highland terrace in Ispir Turkey, warm morning golden sunlight filtering through green mulberry leaves, raw stone and aged walnut wood surface, warm linen cream and earth sand tones, editorial gourmet food photography, shallow depth of field, 8k',
  'marble-studio':
    'luxury warm chestnut brown and soft linen cream natural travertine stone podium, soft architectural daylight rim lighting, warm sun amber highlights, high-end Anatolian artisan food commercial backdrop, ultra clean composition, 8k',
  'rustic-table':
    'authentic artisanal Turkish breakfast wooden table made of aged walnut, carved wooden spoon, raw cream linen napkin, natural ceramic bowl, soft window light, cozy heritage culinary magazine photography, rich natural textures, 8k',
  'golden-cinematic':
    'cinematic moody dark editorial documentary photography, dramatic warm golden hour sunbeam from the side, deep chestnut brown and charcoal shadows, warm sun amber natural highlights, luxury artisan food backdrop, 8k',
  'minimal-cream':
    'ultra-clean modern minimalist warm linen cream and travertine stone studio surface, soft diffused daylight, delicate natural botanical shadow of mulberry branch, Scandinavian-meets-Anatolian artisan food aesthetic, 8k',
};

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = escapeXml(text).split(' ').filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxChars) {
      cur = (cur + ' ' + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

async function buildEnrichedPrompt(params: {
  productName: string;
  productCategory: string;
  style: AiStyle;
  mode: 'branded' | 'scene-only';
  customPrompt?: string;
}): Promise<string> {
  const styleDesc = STYLE_PROMPTS[params.style] || STYLE_PROMPTS['ispir-sunlight'];
  const visualBrandBrain = retrieveBrandContext({
    taskType: 'visual',
    productName: params.productName,
    productCategory: params.productCategory,
  });
  const colorHint = `Color palette: chestnut brown (${visualBrandBrain.palette.chestnutBrown}), sun amber (${visualBrandBrain.palette.sunAmber}), linen cream (${visualBrandBrain.palette.linenCream}), earth sand (${visualBrandBrain.palette.earthSand}).`;
  const basePrompt =
    params.mode === 'branded'
      ? `Commercial luxury food photography background scene designed for ${params.productName} (${params.productCategory}), ${styleDesc}. ${colorHint} Leave clean atmospheric breathing room in the center for product placement. Photorealistic, shot on 85mm lens, f/1.8, strictly NO text, NO letters, NO logos, NO watermark.`
      : `Luxury commercial food editorial photograph featuring traditional Turkish ${params.productName} (${params.productCategory}), ${styleDesc}. ${colorHint} Mouthwatering artisan presentation, shot on 85mm lens, f/1.8, strictly NO text, NO letters, NO logos, NO watermark.`;

  const userNote = String(params.customPrompt || '').trim();
  if (!userNote) return basePrompt;

  const apiKey = process.env.GEMINI_API_KEY || '';
  if (apiKey) {
    const promptModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
    for (const modelName of promptModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Convert this Turkish creative direction into a concise, vivid English commercial food photography prompt (max 60 words). Merge it naturally with this style: "${styleDesc}". ${colorHint} Visual Brand Truth constraints (strictly avoid fake wood fire / copper cauldron / medical hints): ${visualBrandBrain.contextBlock.slice(0, 700)}. Product: "${params.productName}". Mode: ${params.mode === 'branded' ? 'clean background backdrop with center negative space' : 'full editorial hero food shot'}. Turkish user request: "${userNote}". Output ONLY the English prompt, no quotes, and end with "strictly no text, no letters, no watermark".`,
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.7, maxOutputTokens: 160 },
            }),
            signal: AbortSignal.timeout(12000),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text && text.length > 20) return text;
        }
      } catch {
        // try next model
      }
    }
  }

  return `${basePrompt} Additional creative detail: ${userNote}.`;
}

async function generateWithGoogleGemini(
  prompt: string,
  aspectRatio?: string
): Promise<{ buffer: Buffer; provider: 'google-gemini' | 'google-imagen' } | null> {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) return null;

  // 1. Google Gemini native image generation models
  const imageModels = [
    'gemini-2.5-flash-image',
    'gemini-2.0-flash-exp-image-generation',
  ];

  for (const modelName of imageModels) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE', 'TEXT'],
            },
          }),
        }
      );
      clearTimeout(timer);

      if (!res.ok) {
        console.warn(`[AI VISUAL] Google ${modelName} status ${res.status}`);
        continue;
      }

      const json = await res.json();
      const parts = json?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        const b64 = part?.inlineData?.data;
        if (b64) {
          return { buffer: Buffer.from(b64, 'base64'), provider: 'google-gemini' };
        }
      }
    } catch (err) {
      console.warn(`[AI VISUAL] Google ${modelName} error:`, err);
    }
  }

  // 2. Google Imagen 3/4 predict endpoint fallback (supports native aspect ratios)
  const imagenRatio = aspectRatio === '4:5' ? '3:4' : aspectRatio === '1.91:1' ? '16:9' : aspectRatio || '1:1';
  const imagenModels = ['imagen-3.0-generate-002', 'imagen-4.0-fast-generate-001'];
  for (const imagenModel of imagenModels) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${imagenModel}:predict?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: { sampleCount: 1, aspectRatio: imagenRatio },
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) {
        return { buffer: Buffer.from(b64, 'base64'), provider: 'google-imagen' };
      }
    } catch {
      // try next
    }
  }

  return null;
}

async function generateWithFreeFlux(
  prompt: string,
  width: number,
  height: number
): Promise<Buffer | null> {
  // Strip # hex codes, slashes and parentheses so URL path encoding never breaks pollinations.ai
  const cleanPrompt = String(prompt || '')
    .replace(/#[0-9a-fA-F]{3,8}/g, '')
    .replace(/[()\/\\#?%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 210);
  const seed = Math.floor(Math.random() * 9999999);
  const safeW = Math.min(768, width);
  const safeH = Math.min(960, height);

  const candidateUrls = [
    `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${safeW}&height=${safeH}&model=flux&nologo=true&seed=${seed}`,
    `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=640&height=800&model=turbo&nologo=true&seed=${seed + 1}`,
    `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt.slice(0, 120))}?width=512&height=512&nologo=true&seed=${seed + 2}`,
  ];

  for (const url of candidateUrls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 35000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'image/jpeg,image/png,image/webp,*/*',
        },
      });
      clearTimeout(timer);

      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) continue;
      const arr = await res.arrayBuffer();
      if (!arr || arr.byteLength < 4000) continue;
      return Buffer.from(arr);
    } catch {
      // try next URL
    }
  }

  return null;
}

async function loadProductImageBuffer(imageUrl?: string): Promise<Buffer | null> {
  if (!imageUrl) return null;
  try {
    const cleaned = imageUrl.replace(/^https?:\/\/(www\.)?pekefe\.com/i, '');
    if (cleaned.startsWith('/')) {
      const rel = cleaned.split('?')[0].replace(/^\/api\/uploads\//, '/uploads/');
      const localPath = path.join(process.cwd(), 'public', rel);
      if (fs.existsSync(localPath)) {
        return fs.readFileSync(localPath);
      }
    }
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      const res = await fetch(imageUrl, { cache: 'no-store' });
      if (res.ok) {
        return Buffer.from(await res.arrayBuffer());
      }
    }
  } catch {
    // ignore
  }
  return null;
}

async function buildBrandedComposite(params: {
  bgBuffer: Buffer;
  productBuffer: Buffer | null;
  width: number;
  height: number;
  productName: string;
  hookText: string;
  format: AiFormat;
}): Promise<Buffer> {
  const { width, height, productName, hookText, format } = params;
  const isLandscape = width > height;
  const cleanHook = String(hookText || '')
    .replace(/₺\s*\d[\d.,]*/g, '')
    .replace(/\b\d[\d.,]*\s*(?:TL|₺)\b/gi, '')
    .trim();

  // 1. Prepare photorealistic AI background
  const baseBg = await sharp(params.bgBuffer)
    .resize(width, height, { fit: 'cover', position: 'center' })
    .png()
    .toBuffer();

  const composites: SharpOverlayItem[] = [];

  // 2. Luxury editorial scrim + hairline frame so hook typography & product pop cleanly
  const scrimSvg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#120508" stop-opacity="0.78"/>
          <stop offset="28%" stop-color="#120508" stop-opacity="0.22"/>
          <stop offset="60%" stop-color="#120508" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#120508" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#topScrim)" />
      <rect x="20" y="20" width="${width - 40}" height="${height - 40}" rx="28" fill="none" stroke="#f5d08a" stroke-opacity="0.32" stroke-width="1.5"/>
    </svg>`;
  composites.push({ input: Buffer.from(scrimSvg), top: 0, left: 0 });

  // 3. Real authentic PEKEFE product card
  if (params.productBuffer) {
    const boxSize = isLandscape
      ? Math.round(height * 0.68)
      : format === 'ig-story'
        ? Math.round(width * 0.60)
        : Math.round(width * 0.50);

    const imgX = isLandscape
      ? Math.round(width - boxSize - 56)
      : Math.round((width - boxSize) / 2);
    const imgY = isLandscape
      ? Math.round((height - boxSize) / 2)
      : format === 'ig-story'
        ? Math.round(height * 0.25)
        : Math.round(height * 0.20);

    const roundedMask = Buffer.from(
      `<svg width="${boxSize}" height="${boxSize}"><rect x="0" y="0" width="${boxSize}" height="${boxSize}" rx="34" ry="34" fill="#fff"/></svg>`
    );

    const framedProduct = await sharp(params.productBuffer)
      .resize(boxSize, boxSize, { fit: 'cover', position: 'center' })
      .composite([{ input: roundedMask, blend: 'dest-in' }])
      .png()
      .toBuffer();

    const frameBorderSvg = `
      <svg width="${boxSize + 24}" height="${boxSize + 24}" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="4" width="${boxSize + 16}" height="${boxSize + 16}" rx="40" ry="40" fill="rgba(255,255,255,0.10)" stroke="#f5d08a" stroke-width="2.5" stroke-opacity="0.88"/>
      </svg>`;

    composites.push({ input: Buffer.from(frameBorderSvg), top: imgY - 12, left: imgX - 12 });
    composites.push({ input: framedProduct, top: imgY, left: imgX });
  }

  // 4. Razor-sharp PEKEFE Visual Brand Book Typography Overlay (ZERO PRICES · Serif Headlines)
  const hookLines = wrapLines(cleanHook || "İspir'den Sofranıza Gerçek Yöresel Fark", isLandscape ? 28 : 32, 3);
  const titleLines = wrapLines(productName, isLandscape ? 34 : 38, 1);

  let textSvg = '';
  if (isLandscape) {
    const leftX = 56;
    const hookY = Math.round(height * 0.30);
    const hookBlockH = hookLines.length * 44;
    textSvg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect x="${leftX}" y="44" width="320" height="42" rx="21" fill="#493326" fill-opacity="0.94" stroke="#C58B32" stroke-width="1.5"/>
        <text x="${leftX + 160}" y="71" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="#F2EBDD" letter-spacing="2.2">PEKEFE · ERZURUM İSPİR</text>
        <rect x="${leftX}" y="${hookY - 32}" width="6" height="${hookBlockH + 8}" rx="3" fill="#C58B32"/>
        ${hookLines
          .map(
            (line, i) =>
              `<text x="${leftX + 22}" y="${hookY + i * 44}" font-family="Playfair Display, Georgia, DejaVu Serif, serif" font-size="34" font-weight="800" fill="#F2EBDD">${line}</text>`
          )
          .join('')}
        ${titleLines
          .map(
            (line, i) =>
              `<text x="${leftX}" y="${hookY + hookBlockH + 26 + i * 28}" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="700" fill="#C58B32">${line}</text>`
          )
          .join('')}
        <text x="${leftX}" y="${height - 134}" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="#F2EBDD" fill-opacity="0.82" letter-spacing="1.4">%100 KATKISIZ  ·  GELENEKSEL ÜRETİM  ·  HIZLI KARGO</text>
        <rect x="${leftX}" y="${height - 108}" width="390" height="56" rx="28" fill="#F2EBDD"/>
        <text x="${leftX + 195}" y="${height - 73}" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="900" fill="#493326">Ürünü &amp; Hikâyeyi Keşfet → pekefe.com</text>
      </svg>`;
  } else {
    const centerX = Math.round(width / 2);
    const bottomHookY = format === 'ig-story' ? Math.round(height * 0.65) : Math.round(height * 0.69);
    textSvg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect x="${centerX - 185}" y="64" width="370" height="50" rx="25" fill="#493326" fill-opacity="0.94" stroke="#C58B32" stroke-width="1.8"/>
        <text x="${centerX}" y="96" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="19" font-weight="800" fill="#F2EBDD" letter-spacing="3">PEKEFE · İSPİR 2014</text>
        ${hookLines
          .map(
            (line, i) =>
              `<text x="${centerX}" y="${bottomHookY + i * 44}" text-anchor="middle" font-family="Playfair Display, Georgia, DejaVu Serif, serif" font-size="34" font-weight="800" fill="#F2EBDD">${line}</text>`
          )
          .join('')}
        ${titleLines
          .map(
            (line, i) =>
              `<text x="${centerX}" y="${bottomHookY + hookLines.length * 44 + 22 + i * 30}" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#C58B32">${line}</text>`
          )
          .join('')}
        <rect x="${centerX - 240}" y="${height - 155}" width="480" height="66" rx="33" fill="#F2EBDD"/>
        <text x="${centerX}" y="${height - 113}" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="900" fill="#493326">KEŞFET &amp; İNCELE → pekefe.com</text>
        <text x="${centerX}" y="${height - 52}" text-anchor="middle" font-family="Manrope, Inter, DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#F2EBDD" fill-opacity="0.85" letter-spacing="1.8">%100 KATKISIZ · ERZURUM İSPİR · AYNI GÜN KARGO</text>
      </svg>`;
  }

  composites.push({ input: Buffer.from(textSvg), top: 0, left: 0 });

  return sharp(baseBg).composite(composites).png({ compressionLevel: 7 }).toBuffer();
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const packId = String(body.packId || '');
    const format: AiFormat = FORMAT_SPECS[body.format as AiFormat] ? body.format : 'ig-post';
    const style: AiStyle = STYLE_PROMPTS[body.style as AiStyle] ? body.style : 'ispir-sunlight';
    const mode: 'branded' | 'scene-only' = body.mode === 'scene-only' ? 'scene-only' : 'branded';
    const engine: 'auto' | 'google' | 'flux' =
      body.engine === 'google' || body.engine === 'flux' ? body.engine : 'auto';
    const customPrompt = typeof body.customPrompt === 'string' ? body.customPrompt.trim() : '';

    const referenceImageUrl =
      typeof body.referenceImageUrl === 'string' && body.referenceImageUrl.trim()
        ? body.referenceImageUrl.trim()
        : '';

    const config = await getSocialMediaConfig();
    const pack = config.packs.find((p) => p.id === packId);
    if (!pack) {
      return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
    }

    const truth = await getProductTruthById(pack.productId).catch(() => null);
    const visualTruthGuard =
      truth?.productGroup === 'ispir-horis'
        ? 'Strictly savory Turkish breakfast table context (warm bread, tea, linen); NEVER depict sweet syrup or dessert toppings.'
        : truth?.productGroup === 'ispir-dag-reyhani'
          ? 'Cool shaded natural highland herb drying aesthetic; NEVER depict direct harsh sun boiling or syrup.'
          : 'Strictly authentic natural daylight Anatolian artisan aesthetic; NEVER depict wood fire, smoke, or copper cauldrons.';

    const spec = FORMAT_SPECS[format];
    const finalPrompt = await buildEnrichedPrompt({
      productName: pack.productName,
      productCategory: pack.productCategory || 'İspir Yöresel Ürünler',
      style,
      mode,
      customPrompt: [customPrompt, visualTruthGuard].filter(Boolean).join(' '),
    });

    let rawImageBuffer: Buffer | null = null;
    let usedProvider: 'google-gemini' | 'google-imagen' | 'flux-free' = 'flux-free';

    if (engine === 'auto' || engine === 'google') {
      const googleRes = await generateWithGoogleGemini(finalPrompt, spec.aspect);
      if (googleRes) {
        rawImageBuffer = googleRes.buffer;
        usedProvider = googleRes.provider;
      }
    }

    if (!rawImageBuffer && (engine === 'auto' || engine === 'flux')) {
      const fluxBuf = await generateWithFreeFlux(finalPrompt, spec.genW, spec.genH);
      if (fluxBuf) {
        rawImageBuffer = fluxBuf;
        usedProvider = 'flux-free';
      }
    }

    if (!rawImageBuffer) {
      return NextResponse.json(
        {
          error:
            'AI görsel servisi şu an yanıt vermedi. Lütfen birkaç saniye sonra tekrar deneyin veya hazır PEKEFE şablonlarını kullanın.',
        },
        { status: 503 }
      );
    }

    let finalPng: Buffer;
    if (mode === 'branded') {
      const productBuf = await loadProductImageBuffer(referenceImageUrl || pack.productImage);
      finalPng = await buildBrandedComposite({
        bgBuffer: rawImageBuffer,
        productBuffer: productBuf,
        width: spec.width,
        height: spec.height,
        productName: pack.productName,
        hookText: pack.instagram?.post?.hook || "İspir Yaylası'ndan Sofranıza",
        format,
      });
    } else {
      finalPng = await sharp(rawImageBuffer)
        .resize(spec.width, spec.height, { fit: 'cover', position: 'center' })
        .png({ compressionLevel: 7 })
        .toBuffer();
    }

    const outDir = path.join(process.cwd(), 'public', 'uploads', 'social-ai');
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    const visualId = `aiv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const filename = `${visualId}-${format}.png`;
    fs.writeFileSync(path.join(outDir, filename), finalPng);

    const publicUrl = `/api/uploads/social-ai/${filename}`;
    const item: AiGeneratedVisualItem = {
      id: visualId,
      url: publicUrl,
      format,
      style,
      mode,
      provider: usedProvider,
      prompt: finalPrompt,
      createdAt: new Date().toISOString(),
    };

    const updatedPacks = config.packs.map((p) => {
      if (p.id !== pack.id) return p;
      return {
        ...p,
        aiGeneratedVisuals: [item, ...(p.aiGeneratedVisuals || [])].slice(0, 12),
      };
    });
    await saveSocialMediaConfig({ packs: updatedPacks });

    return NextResponse.json({
      success: true,
      visual: item,
    });
  } catch (error: any) {
    console.error('[AI VISUAL STUDIO ERROR]:', error);
    return NextResponse.json(
      { error: error?.message || 'AI görsel üretilirken hata oluştu.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const packId = searchParams.get('packId') || '';
    const visualId = searchParams.get('visualId') || '';
    if (!packId || !visualId) {
      return NextResponse.json({ error: 'packId ve visualId zorunludur.' }, { status: 400 });
    }

    const config = await getSocialMediaConfig();
    const pack = config.packs.find((p) => p.id === packId);
    if (!pack) {
      return NextResponse.json({ error: 'Paket bulunamadı.' }, { status: 404 });
    }

    const target = (pack.aiGeneratedVisuals || []).find((v) => v.id === visualId);
    if (target?.url) {
      const filePart = target.url.split('/').pop();
      if (filePart && /^[a-zA-Z0-9_.-]+$/.test(filePart)) {
        const diskPath = path.join(process.cwd(), 'public', 'uploads', 'social-ai', filePart);
        if (fs.existsSync(diskPath)) {
          try {
            fs.unlinkSync(diskPath);
          } catch {}
        }
      }
    }

    const updatedPacks = config.packs.map((p) =>
      p.id === packId
        ? { ...p, aiGeneratedVisuals: (p.aiGeneratedVisuals || []).filter((v) => v.id !== visualId) }
        : p
    );
    await saveSocialMediaConfig({ packs: updatedPacks });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Silme hatası.' }, { status: 500 });
  }
}
