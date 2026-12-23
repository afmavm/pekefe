/**
 * HTML escaping and allowlist-based HTML sanitization helpers.
 * Zero external runtime dependencies so they work safely in both RSC and browser bundles.
 */

export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BLOCKED_CONTENT_TAGS = [
  "script",
  "iframe",
  "object",
  "embed",
  "applet",
  "style",
  "svg",
  "math",
  "noscript",
  "template",
  "textarea",
  "title",
];

const ALLOWED_TAGS = new Set([
  "p", "br", "hr", "div", "span",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "u", "s", "sub", "sup", "small", "mark",
  "blockquote", "code", "pre",
  "ul", "ol", "li",
  "a", "img", "figure", "figcaption",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",
]);

const VOID_TAGS = new Set(["br", "hr", "img", "col"]);

const GLOBAL_ATTRS = new Set(["class", "id", "dir", "lang", "title", "role", "style"]);

const TAG_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height", "loading"]),
  td: new Set(["colspan", "rowspan", "align", "valign", "width", "scope"]),
  th: new Set(["colspan", "rowspan", "align", "valign", "width", "scope"]),
  col: new Set(["span", "width"]),
  colgroup: new Set(["span", "width"]),
  table: new Set(["border", "cellpadding", "cellspacing", "width"]),
};

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16) || 0))
    .replace(/&#([0-9]+);?/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10) || 0))
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "\t")
    .replace(/&newline;/gi, "\n")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function isSafeUrl(rawUrl: string, allowImageDataUri: boolean): boolean {
  const decoded = decodeHtmlEntities(rawUrl)
    .replace(/[\u0000-\u0020\u007f]/g, "")
    .trim();

  if (!decoded) return false;
  if (decoded.startsWith("/") && !decoded.startsWith("//")) return true;
  if (decoded.startsWith("#")) return true;

  const lower = decoded.toLowerCase();
  if (lower.startsWith("http://") || lower.startsWith("https://") || lower.startsWith("mailto:") || lower.startsWith("tel:")) {
    return true;
  }

  if (allowImageDataUri && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(decoded)) {
    return true;
  }

  return false;
}

function sanitizeCssStyle(rawStyle: string): string {
  const decoded = decodeHtmlEntities(rawStyle);
  const safeDecls = decoded
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((decl) => {
      const lower = decl.toLowerCase().replace(/\/\*[\s\S]*?\*\//g, "");
      if (
        lower.includes("expression") ||
        lower.includes("javascript:") ||
        lower.includes("vbscript:") ||
        lower.includes("-moz-binding") ||
        lower.includes("behavior:") ||
        lower.includes("@import") ||
        lower.includes("url(")
      ) {
        return false;
      }
      return /^[a-z-]+\s*:\s*.+$/i.test(decl);
    });

  return safeDecls.join("; ");
}

function parseAttributes(attrString: string): Array<{ name: string; value: string }> {
  const attrs: Array<{ name: string; value: string }> = [];
  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrString)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    attrs.push({ name, value });
  }
  return attrs;
}

function sanitizeTagAttributes(tagName: string, rawAttrs: string): string {
  if (!rawAttrs.trim()) return "";
  const allowedSpecific = TAG_ATTRS[tagName];
  const out: string[] = [];
  let hasTargetBlank = false;
  let hasRel = false;

  for (const { name, value } of parseAttributes(rawAttrs)) {
    if (name.startsWith("on")) continue;

    const isAllowed =
      GLOBAL_ATTRS.has(name) ||
      name.startsWith("aria-") ||
      name.startsWith("data-") ||
      Boolean(allowedSpecific?.has(name));

    if (!isAllowed) continue;

    if (name === "style") {
      const cleanStyle = sanitizeCssStyle(value);
      if (cleanStyle) out.push(`style="${escapeHtml(cleanStyle)}"`);
      continue;
    }

    if (name === "href" || name === "src") {
      const allowImgData = tagName === "img" && name === "src";
      out.push(`${name}="${isSafeUrl(value, allowImgData) ? escapeHtml(value.trim()) : "#"}"`);
      continue;
    }

    if (name === "target" && value.trim().toLowerCase() === "_blank") {
      hasTargetBlank = true;
      out.push(`target="_blank"`);
      continue;
    }

    if (name === "rel") {
      hasRel = true;
      out.push(`rel="${escapeHtml(value.trim())}"`);
      continue;
    }

    out.push(value ? `${name}="${escapeHtml(value)}"` : name);
  }

  if (tagName === "a" && hasTargetBlank && !hasRel) {
    out.push(`rel="noopener noreferrer"`);
  }

  return out.length ? ` ${out.join(" ")}` : "";
}

export function sanitizeRichHtml(input: unknown): string {
  let html = String(input ?? "");
  if (!html) return "";

  // Remove HTML comments and blocked tags together with their contents
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  for (const tag of BLOCKED_CONTENT_TAGS) {
    const pairRe = new RegExp(`<\\s*${tag}\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*${tag}\\s*>`, "gi");
    html = html.replace(pairRe, "");
    const openOnlyRe = new RegExp(`<\\s*${tag}\\b[^>]*\\/?>`, "gi");
    html = html.replace(openOnlyRe, "");
  }

  // Filter every remaining tag via an explicit allowlist and safe attribute parser
  return html.replace(/<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g, (_full, closingSlash: string, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";

    if (closingSlash) {
      return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
    }

    const cleanAttrs = sanitizeTagAttributes(tag, rawAttrs || "");
    const selfClosing = rawAttrs.trim().endsWith("/") || VOID_TAGS.has(tag);
    return `<${tag}${cleanAttrs}${selfClosing ? " /" : ""}>`;
  });
}
