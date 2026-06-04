"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Image as KonvaImage, Layer, Rect, Stage, Text } from "react-konva";
import type { Card, TemplateField } from "@nimantran/manifest";
import { useTRPC } from "@/lib/trpc";

const DISPLAY_MAX_WIDTH = 520; // px the card's trim+bleed is scaled to fit
const PT_TO_MM = 0.352778; // 1 point = 1/72 inch
const FIELD_KEYS = ["guest_name", "family", "date", "venue", "honorific"];

type CardDto = { id: string; name: string; manifest: Card; backgroundUrl: string | null };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Loads an <img> for Konva (display only — no crossOrigin needed). */
function useImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    const image = new window.Image();
    image.src = src;
    const onLoad = () => setImg(image);
    image.addEventListener("load", onLoad);
    return () => image.removeEventListener("load", onLoad);
  }, [src]);
  return img;
}

/** The Konva template editor: background + draggable bound fields, persisted to the manifest. */
export function CardEditor({ projectId, card }: { projectId: string; card: CardDto }) {
  const trpc = useTRPC();
  const [manifest, setManifest] = useState<Card>(card.manifest);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const bgImage = useImage(card.backgroundUrl);

  // total drawable area = trim + bleed on every edge
  const fullW = manifest.size.width + manifest.bleedMm * 2;
  const fullH = manifest.size.height + manifest.bleedMm * 2;
  const scale = DISPLAY_MAX_WIDTH / fullW;
  const stageW = Math.round(fullW * scale);
  const stageH = Math.round(fullH * scale);
  const mm = (v: number) => v * scale;

  const save = useMutation(trpc.editor.saveManifest.mutationOptions());

  const selected = manifest.fields.find((f) => f.id === selectedId) ?? null;

  function patchField(id: string, patch: (f: TemplateField) => TemplateField) {
    setManifest((m) => ({ ...m, fields: m.fields.map((f) => (f.id === id ? patch(f) : f)) }));
  }

  function addField() {
    const id = crypto.randomUUID();
    const field: TemplateField = {
      id,
      key: "guest_name",
      box: {
        x: round2(manifest.size.width * 0.2),
        y: round2(manifest.size.height * 0.45),
        width: round2(manifest.size.width * 0.6),
        height: 18,
      },
      fontFamily: "Noto Serif",
      fontPt: 18,
      color: "#3a0c18",
      align: "center",
      fit: { mode: "shrink-to-fit", minFontPt: 8 },
    };
    setManifest((m) => ({ ...m, fields: [...m.fields, field] }));
    setSelectedId(id);
  }

  function deleteField(id: string) {
    setManifest((m) => ({ ...m, fields: m.fields.filter((f) => f.id !== id) }));
    setSelectedId(null);
  }

  function onDragEnd(field: TemplateField, xPx: number, yPx: number) {
    const maxX = Math.max(0, fullW - field.box.width);
    const maxY = Math.max(0, fullH - field.box.height);
    patchField(field.id, (f) => ({
      ...f,
      box: {
        ...f.box,
        x: round2(clamp(xPx / scale, 0, maxX)),
        y: round2(clamp(yPx / scale, 0, maxY)),
      },
    }));
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* canvas */}
      <div className="shrink-0">
        <div
          className="overflow-hidden rounded-xl border border-cream-300 shadow-sm"
          style={{ width: stageW, height: stageH }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          <Stage width={stageW} height={stageH}>
            <Layer>
              {bgImage ? (
                <KonvaImage image={bgImage} width={stageW} height={stageH} />
              ) : (
                <Rect width={stageW} height={stageH} fill="#fbf6ec" />
              )}
              {/* trim guide (bleed margin) */}
              <Rect
                x={mm(manifest.bleedMm)}
                y={mm(manifest.bleedMm)}
                width={mm(manifest.size.width)}
                height={mm(manifest.size.height)}
                stroke="#d4a437"
                dash={[6, 4]}
                listening={false}
              />
              {manifest.fields.map((f) => (
                <Text
                  key={f.id}
                  x={mm(f.box.x)}
                  y={mm(f.box.y)}
                  width={mm(f.box.width)}
                  text={`{{${f.key}}}`}
                  fontSize={f.fontPt * PT_TO_MM * scale}
                  fontFamily={f.fontFamily}
                  fill={f.color}
                  align={f.align}
                  draggable
                  onClick={() => setSelectedId(f.id)}
                  onTap={() => setSelectedId(f.id)}
                  onDragEnd={(e) => onDragEnd(f, e.target.x(), e.target.y())}
                />
              ))}
              {selected && (
                <Rect
                  x={mm(selected.box.x)}
                  y={mm(selected.box.y)}
                  width={mm(selected.box.width)}
                  height={mm(selected.box.height)}
                  stroke="#c2284e"
                  dash={[4, 3]}
                  listening={false}
                />
              )}
            </Layer>
          </Stage>
        </div>
        <p className="mt-2 text-xs text-stone-500">
          Card {manifest.size.width}×{manifest.size.height} mm + {manifest.bleedMm} mm bleed (gold
          line = trim).
        </p>
      </div>

      {/* panel */}
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={addField}
            className="rounded-lg bg-maroon-800 px-3 py-2 text-sm font-medium text-cream-50 hover:bg-maroon-700"
          >
            + Add field
          </button>
          <button
            onClick={() => save.mutate({ projectId, cardId: card.id, manifest })}
            disabled={save.isPending}
            className="rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-maroon-950 hover:bg-gold-300 disabled:opacity-50"
          >
            {save.isPending ? "Saving…" : "Save layout"}
          </button>
        </div>
        {save.error && <p className="text-sm text-red-600">Save failed: {save.error.message}</p>}
        {save.isSuccess && <p className="text-sm text-green-700">Saved ✓</p>}

        {!selected ? (
          <p className="rounded-lg border border-dashed border-cream-300 p-4 text-sm text-stone-500">
            {manifest.fields.length === 0
              ? "Add a bound field, then drag it onto the design."
              : "Select a field on the canvas to edit it."}
          </p>
        ) : (
          <FieldPanel
            field={selected}
            onChange={(patch) => patchField(selected.id, (f) => ({ ...f, ...patch }))}
            onChangeBox={(patch) =>
              patchField(selected.id, (f) => ({ ...f, box: { ...f.box, ...patch } }))
            }
            onDelete={() => deleteField(selected.id)}
          />
        )}
      </div>
    </div>
  );
}

function FieldPanel({
  field,
  onChange,
  onChangeBox,
  onDelete,
}: {
  field: TemplateField;
  onChange: (patch: Partial<TemplateField>) => void;
  onChangeBox: (patch: Partial<TemplateField["box"]>) => void;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-cream-300 bg-white p-4">
      <Labeled label="Bound field">
        <input
          list="field-keys"
          value={field.key}
          onChange={(e) => onChange({ key: e.target.value })}
          className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
        />
        <datalist id="field-keys">
          {FIELD_KEYS.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
      </Labeled>

      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Font size (pt)">
          <input
            type="number"
            min={4}
            value={field.fontPt}
            onChange={(e) => onChange({ fontPt: Math.max(4, Number(e.target.value) || 4) })}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          />
        </Labeled>
        <Labeled label="Colour">
          <input
            type="color"
            value={field.color}
            onChange={(e) => onChange({ color: e.target.value })}
            className="h-8 w-full rounded border border-cream-300"
          />
        </Labeled>
        <Labeled label="Align">
          <select
            value={field.align}
            onChange={(e) => onChange({ align: e.target.value as TemplateField["align"] })}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </Labeled>
        <Labeled label="Width (mm)">
          <input
            type="number"
            min={1}
            value={field.box.width}
            onChange={(e) => onChangeBox({ width: Math.max(1, Number(e.target.value) || 1) })}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          />
        </Labeled>
      </div>

      <button onClick={onDelete} className="text-sm text-red-600 hover:underline">
        Delete field
      </button>
    </div>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-stone-500">{label}</span>
      {children}
    </label>
  );
}
