/**
 * Lightweight, dependency-free HTML sanitizer for trusted/admin CMS rich text.
 * Removes executable tags (<script>, <iframe>, <object>, <embed>, <svg>, <form>, <style>),
 * inline event handlers (on*), and unsafe javascript:/data: URLs before rendering.
 */
export function sanitizeRichHtml(input: unknown): string {
  const html = String(input ?? "");
  if (!html) return "";

  return html
    // Remove dangerous block tags together with their contents
    .replace(/<\s*(script|iframe|object|embed|applet|style|svg|math)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    // Remove standalone dangerous/void tags
    .replace(/<\s*(script|iframe|object|embed|applet|style|svg|math|base|meta|link|form|input|button|textarea|select)\b[^>]*\/?>/gi, "")
    .replace(/<\s*\/\s*(form|input|button|textarea|select)\s*>/gi, "")
    // Strip inline event handlers (onload=, onclick=, onerror=, etc.)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Neutralize javascript:, vbscript:, data: URIs in href/src/xlink:href
    .replace(/(href|src|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data)\s*:[\s\S]*?\2/gi, '$1=$2#$2')
    .replace(/(href|src|xlink:href)\s*=\s*(?:javascript|vbscript|data)\s*:[^\s>]+/gi, '$1="#"');
}
