import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".heic": "image/heic",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogg": "video/ogg",
  ".pdf": "application/pdf",
};

function nodeStreamToWebStream(nodeStream: fs.ReadStream): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer | string) => {
        const bytes = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
        controller.enqueue(new Uint8Array(bytes));
      });
      nodeStream.on("end", () => controller.close());
      nodeStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const resolved = await context.params;
    const segments = (resolved?.path || []).filter(
      (seg) => seg && seg !== ".." && seg !== "." && !seg.includes("\\")
    );

    if (segments.length === 0) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const candidateDirs = [
      path.join(process.cwd(), "public", "uploads"),
      path.join(process.cwd(), "uploads"),
      "/home/ata3a6icilikcom/public_html/pekefe.com/uploads",
    ];

    let foundPath: string | null = null;
    for (const baseDir of candidateDirs) {
      const resolvedBase = path.resolve(baseDir);
      const targetPath = path.resolve(resolvedBase, ...segments);
      if (!targetPath.startsWith(resolvedBase + path.sep)) continue;
      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
        foundPath = targetPath;
        break;
      }
    }

    if (!foundPath) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const ext = path.extname(foundPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const stat = fs.statSync(foundPath);
    const totalSize = stat.size;

    const baseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    };
    if (ext === ".svg") {
      baseHeaders["Content-Security-Policy"] = "sandbox";
    }

    // HTTP 206 Partial Content support (required by Safari/iOS/Chrome for MP4/MOV/WebM playback & seeking)
    const rangeHeader = request.headers.get("range");
    if (rangeHeader && totalSize > 0) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (match) {
        const startStr = match[1];
        const endStr = match[2];
        let start = startStr ? parseInt(startStr, 10) : 0;
        let end = endStr ? parseInt(endStr, 10) : totalSize - 1;

        if (!startStr && endStr) {
          // Suffix-byte-range-spec: bytes=-N
          start = Math.max(0, totalSize - parseInt(endStr, 10));
          end = totalSize - 1;
        }
        end = Math.min(end, totalSize - 1);

        if (isNaN(start) || isNaN(end) || start < 0 || start >= totalSize || start > end) {
          return new NextResponse("Requested Range Not Satisfiable", {
            status: 416,
            headers: {
              "Content-Range": `bytes */${totalSize}`,
            },
          });
        }

        const chunkSize = end - start + 1;
        const stream = nodeStreamToWebStream(fs.createReadStream(foundPath, { start, end }));

        return new NextResponse(stream, {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Range": `bytes ${start}-${end}/${totalSize}`,
            "Content-Length": String(chunkSize),
          },
        });
      }
    }

    const fullStream = nodeStreamToWebStream(fs.createReadStream(foundPath));
    return new NextResponse(fullStream, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(totalSize),
      },
    });
  } catch (err) {
    console.error("[API UPLOADS SERVE ERROR]:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
