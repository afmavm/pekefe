/**
 * Saf TypeScript, sıfır bağımlılıklı, gerçek standartlara uygun barkod (Code 128-B)
 * ve QR Kod (ISO/IEC 18004 Byte Mode, Error Correction L) SVG üreteci.
 * Kargo etiketleri el terminalleri ve mobil kameralarla doğrudan okunabilir.
 */

// ─── CODE 128 (ISO/IEC 15417) ────────────────────────────────────────────────
// Her biri 6 bar/space genişliği toplamı 11 modül olan 107 sembol tablosu
const CODE128_PATTERNS: string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312",
  "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222",
  "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131",
  "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321",
  "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121",
  "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321",
  "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224",
  "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114",
  "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112",
  "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113",
  "114311", "411113", "411311", "113141", "114131", "311141", "411131",
  "211412", // 103: Start A
  "211214", // 104: Start B
  "211232", // 105: Start C
  "2331112", // 106: Stop (7 elements, total 13 modules)
];

function sanitizeCode128Text(raw: string): string {
  const mapped = String(raw || "")
    .replace(/ğ/g, "g")
    .replace(/Ğ/g, "G")
    .replace(/ü/g, "u")
    .replace(/Ü/g, "U")
    .replace(/ş/g, "s")
    .replace(/Ş/g, "S")
    .replace(/ı/g, "i")
    .replace(/İ/g, "I")
    .replace(/ö/g, "o")
    .replace(/Ö/g, "O")
    .replace(/ç/g, "c")
    .replace(/Ç/g, "C")
    .replace(/[^\x20-\x7E]/g, "")
    .trim();
  return mapped || "PKF-ORDER";
}

export function generateCode128BSvg(rawText: string, height = 54): string {
  const text = sanitizeCode128Text(rawText);
  const START_B = 104;
  const STOP = 106;

  const codes: number[] = [START_B];
  let checksum = START_B;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 32;
    const safeCode = code >= 0 && code <= 95 ? code : 0;
    codes.push(safeCode);
    checksum += safeCode * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(STOP);

  const quietModules = 10;
  let x = quietModules;
  const rects: string[] = [];

  for (const symCode of codes) {
    const pattern = CODE128_PATTERNS[symCode];
    for (let j = 0; j < pattern.length; j++) {
      const width = Number(pattern[j]);
      const isBar = j % 2 === 0;
      if (isBar && width > 0) {
        rects.push(`<rect x="${x}" y="2" width="${width}" height="${height - 4}" fill="#000"/>`);
      }
      x += width;
    }
  }

  const totalWidth = x + quietModules;
  return `<svg width="100%" height="100%" viewBox="0 0 ${totalWidth} ${height}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="${totalWidth}" height="${height}" fill="#fff"/>${rects.join("")}</svg>`;
}

// ─── ISO/IEC 18004 QR CODE (Byte Mode, Error Correction L) ──────────────────

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// Versiyon 1..6 (EC Level L: tek blok tümü! Sadece Versiyon 6'da 2 blok var — 1..5 tek bloklu, max 106 byte kapasite)
interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewords: number;
  alignment: number[];
}

const QR_VERSIONS_L: QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecCodewords: 7, alignment: [] },
  { version: 2, size: 25, dataCodewords: 34, ecCodewords: 10, alignment: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewords: 15, alignment: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewords: 20, alignment: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewords: 26, alignment: [6, 30] },
];

// Format info bits (EC Level L = 01, Mask 0..7) BCH(15,5) masked with 0x5412
const QR_FORMAT_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];

function encodeQrMatrix(text: string): number[][] {
  const bytes = new TextEncoder().encode(text);
  // 106 byte'a kadar kes (Versiyon 5 kapasitesi)
  const payload = bytes.length > 106 ? bytes.slice(0, 106) : bytes;
  const spec =
    QR_VERSIONS_L.find((v) => v.dataCodewords >= payload.length + 2) ||
    QR_VERSIONS_L[QR_VERSIONS_L.length - 1];

  // Bit akışı: Mode (0100 Byte) + CharCount (8 bit, v1..v9) + Data + Terminator + Pad
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);

  const maxDataBits = spec.dataCodewords * 8;
  for (let i = 0; i < 4 && bits.length < maxDataBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < spec.dataCodewords; i++) {
    if (i * 8 < bits.length) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) byteVal = (byteVal << 1) | (bits[i * 8 + b] || 0);
      dataBytes[i] = byteVal;
    } else {
      const padIdx = i - Math.ceil(bits.length / 8);
      dataBytes[i] = padIdx % 2 === 0 ? 0xec : 0x11;
    }
  }

  const ecBytes = rsRemainder(dataBytes, spec.ecCodewords);
  const fullBytes = new Uint8Array(dataBytes.length + ecBytes.length);
  fullBytes.set(dataBytes);
  fullBytes.set(ecBytes, dataBytes.length);

  const n = spec.size;
  const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setFixed = (r: number, c: number, val: number) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      grid[r][c] = val;
      reserved[r][c] = true;
    }
  };

  const drawFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          setFixed(rr, cc, 0);
        } else if (
          r === 0 || r === 6 || c === 0 || c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          setFixed(rr, cc, 1);
        } else {
          setFixed(rr, cc, 0);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  for (const ar of spec.alignment) {
    for (const ac of spec.alignment) {
      if (
        (ar <= 8 && ac <= 8) ||
        (ar <= 8 && ac >= n - 9) ||
        (ar >= n - 9 && ac <= 8)
      ) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const val = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0;
          setFixed(ar + r, ac + c, val);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0;
    if (!reserved[6][i]) setFixed(6, i, bit);
    if (!reserved[i][6]) setFixed(i, 6, bit);
  }

  // Dark module & reserve format areas
  setFixed(n - 8, 8, 1);
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    if (!reserved[8][n - 1 - i]) reserved[8][n - 1 - i] = true;
    if (!reserved[n - 1 - i][8]) reserved[n - 1 - i][8] = true;
  }

  // Place data bits in zig-zag
  let bitIdx = 0;
  let col = n - 1;
  let goingUp = true;
  const totalBits = fullBytes.length * 8;

  while (col > 0) {
    if (col === 6) col--;
    for (let i = 0; i < n; i++) {
      const row = goingUp ? n - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (!reserved[row][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (fullBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          grid[row][c] = bit;
        }
      }
    }
    col -= 2;
    goingUp = !goingUp;
  }

  // Select best mask (0..7)
  const applyMaskAndScore = (maskId: number) => {
    const mGrid = grid.map((row) => [...row]);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!reserved[r][c]) {
          let flip = false;
          switch (maskId) {
            case 0: flip = (r + c) % 2 === 0; break;
            case 1: flip = r % 2 === 0; break;
            case 2: flip = c % 3 === 0; break;
            case 3: flip = (r + c) % 3 === 0; break;
            case 4: flip = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
            case 5: flip = ((r * c) % 2) + ((r * c) % 3) === 0; break;
            case 6: flip = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
            case 7: flip = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          }
          if (flip) mGrid[r][c] ^= 1;
        }
      }
    }

    // Write format info
    const fmt = QR_FORMAT_L[maskId];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> i) & 1;
      if (i < 6) mGrid[i][8] = bit;
      else if (i < 8) mGrid[i + 1][8] = bit;
      else mGrid[n - 15 + i][8] = bit;

      if (i < 8) mGrid[8][n - 1 - i] = bit;
      else if (i < 9) mGrid[8][7] = bit;
      else mGrid[8][14 - i] = bit;
    }

    // Penalty rule 1 & 2 quick score
    let penalty = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mGrid[r][c] === mGrid[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mGrid[r][c] === mGrid[r - 1][c]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else {
          run = 1;
        }
      }
    }
    return { mGrid, penalty };
  };

  let best = applyMaskAndScore(0);
  for (let m = 1; m < 8; m++) {
    const candidate = applyMaskAndScore(m);
    if (candidate.penalty < best.penalty) best = candidate;
  }

  return best.mGrid;
}

export function generateQrCodeSvg(data: string, sizePx = 64): string {
  const safeData = String(data || "https://www.pekefe.com").trim();
  const matrix = encodeQrMatrix(safeData);
  const n = matrix.length;
  const quiet = 2;
  const total = n + quiet * 2;
  const rects: string[] = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 1) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#000"/>`);
      }
    }
  }

  return `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/>${rects.join("")}</svg>`;
}
