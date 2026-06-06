import { chromium, type Browser } from "playwright";

// Shared browser — launch is expensive; reuse across jobs, one page per render (docs/engineering/06).
let browserPromise: Promise<Browser> | null = null;

function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = chromium
      .launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] })
      .then((browser) => {
        // If it crashes/disconnects, drop the cache so the next render relaunches.
        browser.on("disconnected", () => {
          browserPromise = null;
        });
        return browser;
      })
      .catch((err: unknown) => {
        // Don't cache a failed launch — let the next job retry (e.g. after deps are installed).
        browserPromise = null;
        throw err;
      });
  }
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
    // Background is an inline data URI and fonts are system-installed, so there's no network to
    // idle on — "load" is enough and avoids networkidle's ~500ms quiet-period wait per page.
    await page.setContent(html, { waitUntil: "load" });
    // Wait for fonts so Indic glyphs are shaped before printing.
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
