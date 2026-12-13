import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import { BRAND_DOC_FILES, loadBrandDocument, type BrandDocKey } from '@/lib/brand-brain';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Bağımlılıksız, tüm Node sürümlerinde çalışan store-mode (method 0) ZIP paketleyici.
 */
function buildZipArchive(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(0, 8); // store
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + data.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

/**
 * GET /api/admin/social-media/brand-bundle
 * PEKEFE'nin tüm Brand Brain .md dokümanlarını numaralı (01..11) taşınabilir ZIP olarak indirir.
 */
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const keys = Object.keys(BRAND_DOC_FILES) as BrandDocKey[];
    const entries: Array<{ name: string; data: Buffer }> = [];

    const readmeLines = [
      '# PEKEFE BRAND BRAIN — TAŞINABİLİR AI PROJE PAKETİ',
      '',
      'Bu ZIP arşivindeki numaralı `.md` dosyalarını ChatGPT Projects, Claude Projects veya Google Gemini Gems içerisine doğrudan yükleyebilirsiniz.',
      'Her işin başında PEKEFE markasını, ürün gerçeklerini, müşteri itirazlarını ve Marka Anayasası yasaklarını sıfırdan anlatmanıza gerek kalmaz.',
      '',
      '## İçerik Listesi',
      ...keys.map((k, idx) => {
        const prefix = String(idx + 1).padStart(2, '0');
        return `- ${prefix}_${BRAND_DOC_FILES[k].filename} — ${BRAND_DOC_FILES[k].title}`;
      }),
      '',
      `Oluşturulma: ${new Date().toISOString()}`,
    ].join('\n');

    entries.push({
      name: '00_AI_PROJE_KURULUM_REHBERI.md',
      data: Buffer.from(readmeLines, 'utf8'),
    });

    keys.forEach((key, idx) => {
      const doc = loadBrandDocument(key);
      const prefix = String(idx + 1).padStart(2, '0');
      const filename = `${prefix}_${BRAND_DOC_FILES[key].filename}`;
      entries.push({
        name: filename,
        data: Buffer.from(doc.content || `# ${doc.title}\n`, 'utf8'),
      });
    });

    const zipBuffer = buildZipArchive(entries);

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="pekefe-brand-brain-11-dosya.zip"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Brand Brain ZIP paketi oluşturulamadı.' },
      { status: 500 }
    );
  }
}
