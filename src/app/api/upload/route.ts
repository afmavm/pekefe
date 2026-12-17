import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";
import fs from "fs";
import { requireAdmin } from "@/lib/auth-helpers";

const ALLOWED_EXTENSIONS = new Set([
  ".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".jfif", ".bmp", ".heic",
  ".pdf", ".xlsx", ".xls", ".mp4", ".m4v", ".webm", ".ogg", ".mov",
]);

const ALLOWED_MIME_PREFIXES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/bmp",
  "image/heic",
  "image/heif",
  "video/mp4",
  "video/x-m4v",
  "video/webm",
  "video/ogg",
  "video/quicktime",
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const FORBIDDEN_PATTERNS = /\.(php\d?|phtml|phar|html?|xhtml|shtml|js|mjs|cjs|ts|svg|exe|bat|cmd|sh|ps1|jsp|asp|aspx)(\.|$)/i;

function verifyMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  const b0 = buffer[0], b1 = buffer[1], b2 = buffer[2], b3 = buffer[3];
  switch (ext) {
    case ".jpg":
    case ".jpeg":
    case ".jfif":
      return b0 === 0xff && b1 === 0xd8 && b2 === 0xff;
    case ".png":
      return b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47;
    case ".gif":
      return b0 === 0x47 && b1 === 0x49 && b2 === 0x46 && b3 === 0x38;
    case ".bmp":
      return b0 === 0x42 && b1 === 0x4d;
    case ".webp":
      return buffer.length >= 12 && buffer.slice(0, 4).toString("ascii") === "RIFF" && buffer.slice(8, 12).toString("ascii") === "WEBP";
    case ".pdf":
      return buffer.slice(0, 4).toString("ascii") === "%PDF";
    case ".xlsx":
      return b0 === 0x50 && b1 === 0x4b && (b2 === 0x03 || b2 === 0x05);
    case ".xls":
      return b0 === 0xd0 && b1 === 0xcf && b2 === 0x11 && b3 === 0xe0;
    case ".webm":
      return b0 === 0x1a && b1 === 0x45 && b2 === 0xdf && b3 === 0xa3;
    case ".ogg":
      return buffer.slice(0, 4).toString("ascii") === "OggS";
    case ".mp4":
    case ".m4v":
    case ".mov":
    case ".avif":
    case ".heic":
      return buffer.length >= 8 && buffer.slice(4, 8).toString("ascii") === "ftyp";
    default:
      return false;
  }
}

export async function POST(request: NextRequest) {
  // 0. Yetki kontrolü (yalnızca yetkili ERP/Admin kullanıcıları dosya yükleyebilir)
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const data = await request.formData();
    const file: File | null = data.get("file") as unknown as File;

    if (!file) {
      return NextResponse.json(
        { error: "Dosya bulunamadı" },
        { status: 400 }
      );
    }

    // 1. Çift uzantı / tehlikeli dosya adı & uzantı + MIME doğrulaması (HER İKİSİ DE geçerli olmalı!)
    const baseName = path.basename(file.name || "");
    if (!baseName || FORBIDDEN_PATTERNS.test(baseName)) {
      return NextResponse.json(
        { error: "Güvenlik nedeniyle bu dosya türüne izin verilmiyor." },
        { status: 400 }
      );
    }

    const fileExt = path.extname(baseName).toLowerCase();
    const cleanMime = String(file.type || "").toLowerCase().split(";")[0].trim();
    const isExtensionAllowed = ALLOWED_EXTENSIONS.has(fileExt);
    const isMimeAllowed = ALLOWED_MIME_PREFIXES.includes(cleanMime);

    if (!isExtensionAllowed || !isMimeAllowed) {
      return NextResponse.json(
        { error: "Geçersiz dosya türü. Sadece resim (JPEG, PNG, WEBP, AVIF), video, PDF ve Excel dosyaları yüklenebilir." },
        { status: 400 }
      );
    }

    // 2. Dosya boyutu doğrulaması (Videolar için 100 MB, diğerleri için 50 MB)
    const isVideoUpload = cleanMime.startsWith("video/") || [".mp4", ".m4v", ".webm", ".ogg", ".mov"].includes(fileExt);
    const maxSizeBytes = isVideoUpload ? 100 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size <= 0 || file.size > maxSizeBytes) {
      return NextResponse.json(
        { error: `Dosya boyutu ${isVideoUpload ? "100MB" : "50MB"} limitini aşamaz.` },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    let buffer = Buffer.from(bytes);

    // 2.5. Magic-bytes içerik doğrulaması (sahte uzantı/MIME spoofing engeli)
    if (!verifyMagicBytes(buffer, fileExt)) {
      return NextResponse.json(
        { error: "Dosya içeriği bildirilen dosya türüyle uyuşmuyor." },
        { status: 400 }
      );
    }

    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    const originalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "");

    let finalFilename = `${uniqueId}${fileExt}`;
    let isOptimized = false;
    let originalSize = file.size;
    let finalSize = buffer.length;

    // 3. Görselleri %100 Stüdyo Netliğinde 2K/4K UHD WebP Formatına Dönüştür & Optimize Et (Lanczos3 & Sharpening)
    const isImage = file.type.startsWith("image/") || [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".jfif", ".webp", ".avif", ".heic", ".tiff"].includes(fileExt);
    
    if (isImage && !fileExt.endsWith(".svg")) {
      try {
        const sharp = require("sharp");
        const meta = await sharp(buffer).metadata();
        const targetWidth = Math.max(meta.width || 2560, 2560);

        const convertedWebp = await sharp(buffer)
          .resize({
            width: Math.min(targetWidth, 3840),
            fit: "inside",
            withoutEnlargement: false,
            kernel: sharp.kernel.lanczos3,
          })
          .sharpen({
            sigma: 0.8,
            m1: 1.0,
            m2: 0.5,
          })
          .webp({
            quality: 100,
            effort: 6,
            chromaSubsampling: "4:4:4",
            smartSubsample: false,
          })
          .toBuffer();

        buffer = convertedWebp;
        finalFilename = `${uniqueId}.webp`;
        isOptimized = true;
        finalSize = convertedWebp.length;
      } catch (sharpError) {
        console.warn("Sharp WebP dönüştürme uyarısı (orijinal dosya saklandı):", sharpError);
      }
    }
    
    const localUploadDir = path.join(process.cwd(), "public", "uploads");
    
    if (!fs.existsSync(localUploadDir)) {
      fs.mkdirSync(localUploadDir, { recursive: true });
    }

    const localFilePath = path.join(localUploadDir, finalFilename);
    await writeFile(localFilePath, buffer);
    try { fs.chmodSync(localFilePath, 0o644); } catch {}

    // Çoklu proje izolasyonu: Yalnızca PEKEFE canlı DocumentRoot'u altına kopyala (diğer projenin public_html/uploads dizinine dokunma)
    const pekefePublicRoot = "/home/ata3a6icilikcom/public_html/pekefe.com";
    const cpanelDir = path.join(pekefePublicRoot, "uploads");
    if (fs.existsSync(pekefePublicRoot)) {
      if (!fs.existsSync(cpanelDir)) {
        fs.mkdirSync(cpanelDir, { recursive: true });
      }
      const cpanelFilePath = path.join(cpanelDir, finalFilename);
      await writeFile(cpanelFilePath, buffer);
      try { fs.chmodSync(cpanelFilePath, 0o644); } catch {}
    }

    const fileUrl = `/uploads/${finalFilename}`;

    return NextResponse.json({ 
      success: true, 
      url: fileUrl,
      name: originalName,
      optimized: isOptimized,
      format: isOptimized ? "WebP (1920x1080 px)" : fileExt.toUpperCase(),
      originalSize,
      finalSize
    });

  } catch (error: any) {
    console.error("Yükleme hatası:", error);
    return NextResponse.json(
      { error: "Dosya yüklenirken bir hata oluştu" },
      { status: 500 }
    );
  }
}
