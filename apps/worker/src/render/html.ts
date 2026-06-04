import type { Card } from "@nimantran/manifest";

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[c] ?? c;
  });

/**
 * Build the printable HTML for one card. Geometry mirrors the manifest (mm units); Chromium
 * does the Indic shaping with the embedded Noto fonts (docs/engineering/06). The page is sized
 * to trim + bleed; the background fills it and bound fields sit on top by their mm box.
 */
export function buildCardHtml(
  card: Card,
  values: Record<string, string>,
  backgroundDataUri: string,
): string {
  const fullW = card.size.width + card.bleedMm * 2;
  const fullH = card.size.height + card.bleedMm * 2;

  const fields = card.fields
    .map((f) => {
      const text = values[f.key] && values[f.key]!.length > 0 ? values[f.key]! : "";
      const justify =
        f.align === "center" ? "center" : f.align === "right" ? "flex-end" : "flex-start";
      return `<div style="position:absolute;left:${f.box.x}mm;top:${f.box.y}mm;width:${f.box.width}mm;height:${f.box.height}mm;display:flex;align-items:center;justify-content:${justify};overflow:hidden;font-family:'${f.fontFamily}','Noto Serif','Noto Serif Devanagari','Noto Serif Gujarati',serif;font-size:${f.fontPt}pt;color:${f.color};text-align:${f.align};line-height:1.1;">${escapeHtml(text)}</div>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: ${fullW}mm ${fullH}mm; margin: 0; }
    html, body { margin: 0; padding: 0; }
    .card { position: relative; width: ${fullW}mm; height: ${fullH}mm; overflow: hidden; }
    .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  </style></head><body><div class="card">
    <img class="bg" src="${backgroundDataUri}" alt="" />${fields}
  </div></body></html>`;
}
