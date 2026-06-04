import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Convert an RGB PDF to CMYK via Ghostscript, keeping fonts embedded + subset (docs/engineering/06).
 * NOTE: uses Ghostscript's default device CMYK conversion. A proper ICC profile (FOGRA39) is the
 * follow-up refinement validated by the printed-proof gate (PRODUCT_SCOPE §14).
 */
export async function toCmyk(pdfBytes: Buffer): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), "nim-cmyk-"));
  const inPath = join(dir, "in.pdf");
  const outPath = join(dir, "out.pdf");
  try {
    await writeFile(inPath, pdfBytes);
    await runGhostscript([
      "-q",
      "-dBATCH",
      "-dNOPAUSE",
      "-dSAFER",
      "-sDEVICE=pdfwrite",
      "-dProcessColorModel=/DeviceCMYK",
      "-sColorConversionStrategy=CMYK",
      "-dEmbedAllFonts=true",
      "-dSubsetFonts=true",
      `-sOutputFile=${outPath}`,
      inPath,
    ]);
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function runGhostscript(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("gs", args);
    let stderr = "";
    proc.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`ghostscript exited ${String(code)}: ${stderr.slice(-300)}`)),
    );
  });
}
