import type { Card } from "@nimantran/manifest";
import { PDFDocument } from "pdf-lib";

const MM_TO_PT = 72 / 25.4;

/**
 * Set the PDF's TrimBox/BleedBox (Chromium emits none). MediaBox/BleedBox = full card+bleed;
 * TrimBox = the trim rectangle inset by the bleed. docs/engineering/06.
 */
export async function setPdfBoxes(pdfBytes: Buffer, card: Card): Promise<Buffer> {
  const doc = await PDFDocument.load(pdfBytes);
  const page = doc.getPage(0);

  const bleedPt = card.bleedMm * MM_TO_PT;
  const fullWpt = (card.size.width + card.bleedMm * 2) * MM_TO_PT;
  const fullHpt = (card.size.height + card.bleedMm * 2) * MM_TO_PT;

  page.setMediaBox(0, 0, fullWpt, fullHpt);
  page.setBleedBox(0, 0, fullWpt, fullHpt);
  page.setTrimBox(bleedPt, bleedPt, card.size.width * MM_TO_PT, card.size.height * MM_TO_PT);

  const out = await doc.save();
  return Buffer.from(out);
}

/** Concatenate per-card PDFs (each already boxed) into one multi-page PDF, preserving page boxes. */
export async function mergePdfs(pdfs: Buffer[]): Promise<Buffer> {
  if (pdfs.length === 1) return pdfs[0]!;
  const out = await PDFDocument.create();
  for (const bytes of pdfs) {
    const src = await PDFDocument.load(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const p of pages) out.addPage(p);
  }
  return Buffer.from(await out.save());
}
