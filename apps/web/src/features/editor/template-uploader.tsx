"use client";

import { useState } from "react";
import { useProjectData } from "@/lib/data/project-data";
import { rasterizePdf } from "./parse-pdf";

/** A flat image is a single 5" page; PDF pages carry their own physical size. */
const DEFAULT_IMAGE_WIDTH_MM = 127;

interface PendingPage {
  blob: Blob;
  widthMm: number;
  heightMm: number;
  contentType: string;
}

function readImageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    img.src = url;
  });
}

/**
 * Uploads an invitation template — a flat image (1 page) or a multi-page PDF (one card per page).
 * PDF pages are rasterized to print-resolution backgrounds in the browser, then handed to the active
 * data source (local for guests, server for signed-in) which stores each page and records the cards.
 */
export function TemplateUploader({
  projectId,
  onUploaded,
  onCancel,
}: {
  projectId: string;
  onUploaded: () => void;
  onCancel?: () => void;
}) {
  const data = useProjectData();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function imageAsPage(file: File): Promise<PendingPage[]> {
    const { width, height } = await readImageSize(file);
    const heightMm = Math.round(DEFAULT_IMAGE_WIDTH_MM * (height / width) * 100) / 100;
    return [{ blob: file, widthMm: DEFAULT_IMAGE_WIDTH_MM, heightMm, contentType: file.type }];
  }

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    setStatus("Reading…");
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const pages: PendingPage[] = isPdf
        ? (await rasterizePdf(file)).map((p) => ({ ...p, contentType: "image/png" }))
        : await imageAsPage(file);
      if (pages.length === 0) throw new Error("No pages found in that file.");

      const uploaded: { objectKey: string; widthMm: number; heightMm: number; name: string }[] = [];
      for (let i = 0; i < pages.length; i++) {
        setStatus(`Uploading page ${String(i + 1)} of ${String(pages.length)}…`);
        const page = pages[i]!;
        const { objectKey } = await data.uploadBackground(projectId, page.blob, page.contentType);
        uploaded.push({
          objectKey,
          widthMm: page.widthMm,
          heightMm: page.heightMm,
          name: pages.length > 1 ? `Page ${String(i + 1)}` : "Invitation",
        });
      }

      setStatus("Saving template…");
      await data.setPages(projectId, uploaded);
      onUploaded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-cream-300 bg-white p-10 text-center">
      <p className="font-serif text-xl font-semibold text-maroon-900">
        Upload your invitation template
      </p>
      <p className="mt-1 text-sm text-stone-600">
        A flat JPG/PNG, or a multi-page PDF — each PDF page becomes an editable page.
      </p>
      <label className="mt-6 inline-block cursor-pointer rounded-lg bg-maroon-800 px-4 py-2 text-sm font-medium text-cream-50 transition hover:bg-maroon-700">
        {busy ? (status ?? "Working…") : "Choose image or PDF"}
        <input
          type="file"
          accept=".pdf,application/pdf,image/png,image/jpeg"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </label>
      {onCancel && !busy && (
        <button onClick={onCancel} className="ml-3 text-sm text-stone-500 hover:underline">
          Cancel
        </button>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
