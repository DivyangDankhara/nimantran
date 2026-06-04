"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTRPC } from "@/lib/trpc";

/** Reads an image's natural pixel size in the browser (drives the card's aspect ratio). */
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

/** Uploads a background straight to storage via a presigned URL, then records it on the card. */
export function BackgroundUploader({
  projectId,
  onUploaded,
}: {
  projectId: string;
  onUploaded: () => void;
}) {
  const trpc = useTRPC();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createUploadUrl = useMutation(trpc.editor.createUploadUrl.mutationOptions());
  const setBackground = useMutation(trpc.editor.setBackground.mutationOptions());

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const dims = await readImageSize(file);
      const { uploadUrl, objectKey } = await createUploadUrl.mutateAsync({
        projectId,
        contentType: file.type,
      });
      const put = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "content-type": file.type },
      });
      if (!put.ok) throw new Error(`Upload failed (${put.status}).`);
      await setBackground.mutateAsync({
        projectId,
        objectKey,
        naturalWidth: dims.width,
        naturalHeight: dims.height,
      });
      onUploaded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-cream-300 bg-white p-10 text-center">
      <p className="font-serif text-xl font-semibold text-maroon-900">
        Upload your invitation background
      </p>
      <p className="mt-1 text-sm text-stone-600">
        A flat JPG or PNG — you&apos;ll place bound fields on top of it.
      </p>
      <label className="mt-6 inline-block cursor-pointer rounded-lg bg-maroon-800 px-4 py-2 text-sm font-medium text-cream-50 transition hover:bg-maroon-700">
        {busy ? "Uploading…" : "Choose image"}
        <input
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
      </label>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
