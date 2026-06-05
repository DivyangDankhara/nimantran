export interface PageImage {
  blob: Blob;
  widthMm: number;
  heightMm: number;
}

const PT_TO_MM = 25.4 / 72;
const TARGET_DPI = 300; // print-resolution background raster (docs/engineering print-readiness)
const MAX_DIMENSION = 3000; // cap so large/many pages don't exhaust browser memory

/**
 * Rasterize each PDF page to a print-resolution PNG plus its physical size (from the page's points).
 * pdf.js is imported lazily so it never loads during SSR (it's browser-only). The worker is served
 * from /public (scripts/copy-pdf-worker.mjs).
 */
export async function rasterizePdf(file: File): Promise<PageImage[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise;
  try {
    const pages: PageImage[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const unit = page.getViewport({ scale: 1 }); // 1 user unit = 1 pt
      const widthMm = Math.round(unit.width * PT_TO_MM * 100) / 100;
      const heightMm = Math.round(unit.height * PT_TO_MM * 100) / 100;

      let scale = TARGET_DPI / 72;
      const longest = Math.max(unit.width, unit.height) * scale;
      if (longest > MAX_DIMENSION) scale *= MAX_DIMENSION / longest;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const canvasContext = canvas.getContext("2d");
      if (!canvasContext) throw new Error("Could not create a 2D canvas context.");

      await page.render({ canvas, canvasContext, viewport }).promise;
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Could not encode the page image."))),
          "image/png",
        ),
      );
      pages.push({ blob, widthMm, heightMm });
      page.cleanup();
    }
    return pages;
  } finally {
    await loadingTask.destroy();
  }
}
