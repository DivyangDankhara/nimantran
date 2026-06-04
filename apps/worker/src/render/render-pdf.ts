import { chromium, type Browser } from "playwright";

// Shared browser — launch is expensive; reuse across jobs, one page per render (docs/engineering/06).
let browserPromise: Promise<Browser> | null = null;

function getBrowser(): Promise<Browser> {
  browserPromise ??= chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  return browserPromise;
}

/** Render the card HTML to a vector PDF (RGB) at the exact card+bleed size. */
export async function renderHtmlToPdf(
  html: string,
  widthMm: number,
  heightMm: number,
): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: "networkidle" });
    // Wait for webfonts so Indic glyphs are shaped before printing.
    await page.evaluate("document.fonts ? document.fonts.ready : Promise.resolve()");
    const pdf = await page.pdf({
      width: `${widthMm}mm`,
      height: `${heightMm}mm`,
      printBackground: true,
      pageRanges: "1",
      margin: { top: "0", bottom: "0", left: "0", right: "0" },
    });
    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
}

export async function closeBrowser(): Promise<void> {
  if (!browserPromise) return;
  const browser = await browserPromise.catch(() => null);
  browserPromise = null;
  if (browser) await browser.close();
}
