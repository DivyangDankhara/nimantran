// Copies the installed pdf.js worker into /public so it is self-hosted (no CDN) and always
// matches the pinned pdfjs-dist version. Runs before `dev` and `build` (see package.json).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const src = require.resolve("pdfjs-dist/build/pdf.worker.min.mjs");
const here = dirname(fileURLToPath(import.meta.url));
const dest = join(here, "..", "public", "pdf.worker.min.mjs");

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log("[pdf-worker] copied -> public/pdf.worker.min.mjs");
