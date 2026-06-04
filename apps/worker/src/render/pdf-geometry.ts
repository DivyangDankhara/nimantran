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
