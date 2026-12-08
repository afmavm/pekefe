export interface BlogTocItem {
  id: string;
  text: string;
  level: 'h2' | 'h3';
}

export interface NormalizedBlogResult {
  html: string;
  toc: BlogTocItem[];
  wordCount: number;
  readTimeLabel: string;
}

function stripTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForCompare(input: string): string {
  return stripTags(input)
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9çğıöşü]/gi, '');
}

/**
 * Blogger / Google Docs / Word kaynaklı bozuk inline stilleri temizler.
 * Yalnızca zararsız olan genişlik/yükseklik gibi görsel özelliklerini korur.
 */
function cleanInlineStyles(html: string): string {
  return html.replace(/\sstyle=(["'])([\s\S]*?)\1/gi, (_full, _q, styleBody: string) => {
    // Blogger & Google Docs'tan gelen font, renk, justify, satır aralığı stillerini tamamen at
    const allowedProps = styleBody
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((decl) => {
        const prop = decl.split(':')[0]?.trim().toLowerCase() || '';
        return prop === 'max-width' || prop === 'aspect-ratio';
      });

    if (allowedProps.length === 0) return '';
    return ` style="${allowedProps.join('; ')}"`;
  });
}

/**
 * Bir metnin gerçek bir başlık (h2/h3) mı yoksa yanlışlıkla heading içine sarılmış
 * gövde paragrafı mı olduğunu belirler.
 */
function isRealHeading(innerHtml: string): boolean {
  // İçinde blok etiketler varsa (ul, ol, table, p, div, blockquote) bu kesinlikle başlık değildir
  if (/<(ul|ol|li|table|tr|td|th|p|blockquote|section|article|div)\b/i.test(innerHtml)) {
    return false;
  }

  const text = stripTags(innerHtml);
  if (text.length < 3 || text.length > 115) {
    return false;
  }

  // Birden fazla cümle içeriyorsa gövde paragrafıdır
  const sentenceBreaks = text.match(/[.!?]\s+[A-ZÇĞİÖŞÜ]/g);
  if (sentenceBreaks && sentenceBreaks.length >= 1) {
    // "1. Sade Pestil" gibi numaralı başlıkları hariç tut
    const withoutLeadingNumber = text.replace(/^\d+\.\s+/, '');
    if (/[.!?]\s+[A-ZÇĞİÖŞÜ]/.test(withoutLeadingNumber)) {
      return false;
    }
  }

  // Uzun ve sonu nokta ile biten cümleler genellikle paragraftır (numaralı değilse)
  if (text.length > 75 && /\.\s*$/.test(text) && !/^\d+\.\s+/.test(text)) {
    return false;
  }

  return true;
}

/**
 * Blog HTML içeriğini profesyonel dergi/e-ticaret standartlarına göre normalize eder:
 * 1. Google Docs / Blogger'dan gelen inline style, font, justify ve span kirliliğini temizler.
 * 2. Tablo hücrelerindeki (<td>/<th>) hatalı h1-h6 başlık etiketlerini düz metne/paragrafa çevirir.
 * 3. Paragrafları yanlışlıkla saran h1-h6 etiketlerini <p> veya <div>'e dönüştürür.
 * 4. Altı çizili (<u>) veya kalın (<p><b>...</b></p>) bağımsız bölüm başlıklarını gerçek <h2>/<h3>'e yükseltir.
 * 5. Yazı başında tekrar eden ana başlığı temizler.
 * 6. Tabloları mobil uyumlu .pekefe-table-wrap konteynerine sarar.
 * 7. Temiz İçindekiler (TOC) listesi ve gerçek okuma süresini üretir.
 */
export function normalizeBlogHtml(rawContent: string, postTitle: string): NormalizedBlogResult {
  let html = String(rawContent || '').trim();

  const plainForStats = stripTags(html);
  const wordCount = plainForStats ? plainForStats.split(/\s+/).filter(Boolean).length : 0;
  const readTimeLabel = `${Math.max(2, Math.ceil(wordCount / 190))} dk okuma`;

  if (!html || !/<[a-z][\s\S]*>/i.test(html)) {
    return {
      html,
      toc: [],
      wordCount,
      readTimeLabel,
    };
  }

  // 1. Blogger/Docs inline style, class ve gereksiz attribute temizliği
  html = cleanInlineStyles(html);
  html = html.replace(/\s(align|bgcolor|border|cellpadding|cellspacing|face|size|color)=(["'])[^"']*\2/gi, '');
  html = html.replace(/\sclass=(["'])[^"']*(Mso|gmail|separator|tr-caption)[^"']*\1/gi, '');

  // 2. Gereksiz <font> etiketlerini soy ve blok etiketleri saran hatalı <b>/<strong> etiketlerini çöz
  html = html.replace(/<\/?font[^>]*>/gi, '');
  html = html.replace(/<(b|strong)[^>]*>([\s\S]*?)<\/\1>/gi, (full, _tag, inner) => {
    // Eğer <b>/<strong> içinde blok etiket (p, div, ul, ol, li, table, h1-h6) varsa veya 120 karakterden uzun bir paragrafı sarıyorsa soy
    if (/<(p|div|ul|ol|li|table|tr|td|th|h[1-6])\b/i.test(inner)) {
      return inner;
    }
    if (stripTags(inner).length > 120) {
      return inner;
    }
    return full;
  });

  // 3. Tablo hücreleri (<td>, <th>) ve liste öğeleri (<li>) içindeki hatalı <h1>-<h6> etiketlerini temizle
  html = html.replace(/<(td|th)([^>]*)>([\s\S]*?)<\/\1>/gi, (_m, cellTag, attrs, inner) => {
    let cleanInner = String(inner || '')
      .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, '$1')
      .replace(/<\/?span[^>]*>/gi, '')
      .replace(/^\s*<p[^>]*>([\s\S]*?)<\/p>\s*$/i, '$1')
      .replace(/^\s*<div[^>]*>([\s\S]*?)<\/div>\s*$/i, '$1')
      .trim();

    // Hücrenin tamamı yanlışlıkla <b> veya <strong> ile sarılıysa (Blogger tablo hatası), yalnızca th dışındakileri düzelt
    if (cellTag.toLowerCase() === 'td') {
      const wholeBold = cleanInner.match(/^<(b|strong)[^>]*>([\s\S]*?)<\/\1>$/i);
      if (wholeBold && stripTags(wholeBold[2]).length > 18) {
        cleanInner = wholeBold[2].trim();
      }
    }
    return `<${cellTag}${attrs}>${cleanInner}</${cellTag}>`;
  });

  html = html.replace(/<li([^>]*)>([\s\S]*?)<\/li>/gi, (_m, attrs, inner) => {
    const cleanInner = String(inner || '')
      .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, '$1')
      .replace(/<\/?p[^>]*>/gi, '')
      .trim();
    return `<li${attrs}>${cleanInner}</li>`;
  });

  // 4. Yanlışlıkla paragraf veya blok saran <h1>-<h6> etiketlerini <p> / <div>'e indirge
  // İç içe/ardışık durumlar için 2 geçiş yap
  for (let pass = 0; pass < 2; pass++) {
    html = html.replace(/<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
      const tagLower = String(tag).toLowerCase();
      if (!isRealHeading(inner)) {
        const hasBlock = /<(ul|ol|table|p|div|blockquote)\b/i.test(inner);
        return hasBlock ? `<div>${inner}</div>` : `<p>${inner}</p>`;
      }
      // Gerçek başlıksa içindeki gereksiz <u>, <b>, <strong>, <span> etiketlerini temizle (çift alt çizgiyi önler)
      const cleanedHeadingInner = inner
        .replace(/<\/?(u|b|strong|span)[^>]*>/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      // h1 makale içinde olmamalı, h2'ye çek
      const targetTag = tagLower === 'h1' ? 'h2' : tagLower;
      return `<${targetTag}${attrs}>${cleanedHeadingInner}</${targetTag}>`;
    });
  }

  // 5. Blogger/Docs'ta <p><u><b>Başlık</b></u></p> veya <div><b>1. Sade Pestil</b></div> şeklinde gelen
  // gerçek başlıkları semantik <h2> / <h3> etiketine yükselt
  html = html.replace(/<(p|div)([^>]*)>([\s\S]*?)<\/\1>/gi, (full, _tag, _attrs, inner) => {
    const trimmed = String(inner || '').trim();
    if (!trimmed) return '';
    if (/<(ul|ol|table|img|iframe|p|div|h[1-6])\b/i.test(trimmed)) return full;

    const text = stripTags(trimmed);
    if (text.length < 4 || text.length > 105) return full;

    // Tüm içerik <u> ile sarılıysa (örn: <u><b>İspir Dut Pestili Çeşitleri Nasıl Yenir?</b></u>) -> H2
    const isAllUnderlined =
      /^<(?:b|strong|span)[^>]*>\s*<u[^>]*>[\s\S]*?<\/u>\s*<\/(?:b|strong|span)>$/i.test(trimmed) ||
      /^<u[^>]*>[\s\S]*?<\/u>$/i.test(trimmed);

    if (isAllUnderlined && isRealHeading(trimmed)) {
      const clean = trimmed.replace(/<\/?(u|b|strong|span)[^>]*>/gi, '').trim();
      return `<h2>${clean}</h2>`;
    }

    // Tüm içerik <b> veya <strong> ile sarılı ve numaralı başlık (1. Sade Pestil...) veya soru başlığı (...?) ise
    const isAllBold =
      /^<(b|strong)[^>]*>[\s\S]*?<\/\1>$/i.test(trimmed) ||
      /^<span[^>]*>\s*<(b|strong)[^>]*>[\s\S]*?<\/\1>\s*<\/span>$/i.test(trimmed);

    if (isAllBold && isRealHeading(trimmed)) {
      const clean = trimmed.replace(/<\/?(u|b|strong|span)[^>]*>/gi, '').trim();
      if (/^\d+\.\s+/.test(clean)) {
        return `<h3>${clean}</h3>`;
      }
      if (/\?\s*$/.test(clean) || (clean.length <= 75 && !/[.:,;]\s*$/.test(clean))) {
        return `<h2>${clean}</h2>`;
      }
    }

    // Düz metin ama net numaralı alt başlık formatında (örn: "1. Sade Pestil (Yaprak Pestil)")
    if (/^\d+\.\s+[A-ZÇĞİÖŞÜ]/.test(text) && text.length <= 70 && !/[.:;]$/.test(text)) {
      const clean = trimmed.replace(/<\/?(u|b|strong|span)[^>]*>/gi, '').trim();
      return `<h3>${clean}</h3>`;
    }

    return full;
  });

  // 6. Boş paragraf/div ve aşırı <br> yığınlarını temizle
  html = html
    .replace(/<(p|div)[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/\1>/gi, '')
    .replace(/(<br\s*\/?>\s*){3,}/gi, '<br /><br />');

  // 7. Yazı içeriğinin en başında tekrar eden ana başlığı temizle
  const normTitle = normalizeForCompare(postTitle);
  if (normTitle) {
    const firstBlockMatch = html.match(/^\s*<(h1|h2|h3|p|div)[^>]*>([\s\S]*?)<\/\1>\s*/i);
    if (firstBlockMatch) {
      const firstTextNorm = normalizeForCompare(firstBlockMatch[2]);
      if (
        firstTextNorm &&
        (firstTextNorm === normTitle ||
          firstTextNorm.includes(normTitle) ||
          normTitle.includes(firstTextNorm)) &&
        firstTextNorm.length >= Math.min(20, normTitle.length)
      ) {
        html = html.slice(firstBlockMatch[0].length).trim();
      }
    }
  }

  // 8. Tabloları responsive konteynere sar ve ilk satırı thead/th değilse stil uyumlu tut
  html = html.replace(/<table([^>]*)>([\s\S]*?)<\/table>/gi, (_m, attrs, inner) => {
    return `<div class="pekefe-table-wrap"><table${attrs}>${inner}</table></div>`;
  });

  // 9. Temiz <h2> ve <h3> başlıklarından İçindekiler (TOC) çıkar ve anchor id ekle
  const toc: BlogTocItem[] = [];
  let tocIdx = 0;

  html = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
    const cleanLabel = stripTags(inner);
    if (!cleanLabel || cleanLabel.length < 4 || cleanLabel.length > 105) {
      return full;
    }
    tocIdx += 1;
    const existingIdMatch = String(attrs || '').match(/\bid=(["'])([^"']+)\1/i);
    const anchorId = existingIdMatch ? existingIdMatch[2] : `bolum-${tocIdx}`;
    toc.push({
      id: anchorId,
      text: cleanLabel,
      level: tag.toLowerCase() === 'h3' ? 'h3' : 'h2',
    });
    if (existingIdMatch) return full;
    return `<${tag}${attrs} id="${anchorId}">${inner}</${tag}>`;
  });

  return {
    html,
    toc,
    wordCount,
    readTimeLabel,
  };
}
