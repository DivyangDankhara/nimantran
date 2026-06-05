"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type Konva from "konva";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Image as KonvaImage, Layer, Rect, Stage, Text, Transformer } from "react-konva";
import type { Card, TemplateField } from "@nimantran/manifest";
import { useTRPC } from "@/lib/trpc";
import {
  CARD_PRESETS,
  FONT_GROUPS,
  cardGeometry,
  clamp,
  clampFieldToBounds,
  fieldFontPx,
  resolveFieldText,
  round2,
} from "./card-geometry";
import { useCanvasFontsReady } from "./use-canvas-fonts";

const FIELD_KEYS = ["guest_name", "family", "date", "venue", "honorific"];

export type CardDto = { id: string; name: string; manifest: Card; backgroundUrl: string | null };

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

/** The Konva template editor: background + draggable/resizable bound fields, persisted to the manifest. */
export function CardEditor({ projectId, card }: { projectId: string; card: CardDto }) {
  const trpc = useTRPC();
  const [manifest, setManifest] = useState<Card>(card.manifest);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const bgImage = useImage(card.backgroundUrl);

  const geo = cardGeometry(manifest);
  const { scale, fullW, fullH, stageW, stageH, mm } = geo;

  const trRef = useRef<Konva.Transformer | null>(null);
  const nodeRefs = useRef<Map<string, Konva.Text>>(new Map());
  const layerRef = useRef<Konva.Layer | null>(null);

  // Load the selected fonts, then redraw so the canvas shows the real family (not a fallback).
  const fontSample = manifest.fields.map((f) => resolveFieldText(f)).join(" ");
  const fontsReady = useCanvasFontsReady(
    manifest.fields.map((f) => f.fontFamily),
    fontSample,
  );
  useEffect(() => {
    if (fontsReady) layerRef.current?.draw();
  }, [fontsReady, fontSample]);

  // attach the transformer to the selected text node
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const node = selectedId ? (nodeRefs.current.get(selectedId) ?? null) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, manifest.fields.length, stageW, stageH]);

  const queryClient = useQueryClient();
  const save = useMutation(
    trpc.editor.saveManifest.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: trpc.editor.load.queryKey({ projectId }) }),
    }),
  );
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
        height: 16,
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
    nodeRefs.current.delete(id);
    setManifest((m) => ({ ...m, fields: m.fields.filter((f) => f.id !== id) }));
    setSelectedId(null);
  }

  function applyPreset(width: number, height: number) {
    setManifest((m) => {
      const next = { ...m, size: { width, height } };
      return { ...next, fields: next.fields.map((f) => clampFieldToBounds(f, next)) };
    });
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="shrink-0">
        <div className="overflow-hidden rounded-xl border border-cream-300 shadow-sm">
          <Stage
            width={stageW}
            height={stageH}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.getClassName() === "Image") {
                setSelectedId(null);
              }
            }}
          >
            <Layer ref={layerRef}>
              {bgImage ? (
                <KonvaImage image={bgImage} width={stageW} height={stageH} />
              ) : (
                <Rect width={stageW} height={stageH} fill="#fbf6ec" />
              )}
              {/* trim guide (gold) marks the bleed margin */}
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
                  ref={(node) => {
                    if (node) nodeRefs.current.set(f.id, node);
                    else nodeRefs.current.delete(f.id);
                  }}
                  x={mm(f.box.x)}
                  y={mm(f.box.y)}
                  width={mm(f.box.width)}
                  height={mm(f.box.height)}
                  text={resolveFieldText(f)}
                  fontSize={fieldFontPx(f, scale)}
                  fontFamily={f.fontFamily}
                  fill={f.color}
                  align={f.align}
                  verticalAlign="middle"
                  draggable
                  onClick={() => setSelectedId(f.id)}
                  onTap={() => setSelectedId(f.id)}
                  onDragEnd={(e) => {
                    const node = e.target;
                    patchField(f.id, (fld) => ({
                      ...fld,
                      box: {
                        ...fld.box,
                        x: round2(clamp(node.x() / scale, 0, Math.max(0, fullW - fld.box.width))),
                        y: round2(clamp(node.y() / scale, 0, Math.max(0, fullH - fld.box.height))),
                      },
                    }));
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    const widthMm = round2((node.width() * node.scaleX()) / scale);
                    const heightMm = round2((node.height() * node.scaleY()) / scale);
                    node.scaleX(1);
                    node.scaleY(1);
                    patchField(f.id, (fld) =>
                      clampFieldToBounds(
                        {
                          ...fld,
                          box: {
                            x: round2(node.x() / scale),
                            y: round2(node.y() / scale),
                            width: Math.max(1, widthMm),
                            height: Math.max(1, heightMm),
                          },
                        },
                        manifest,
                      ),
                    );
                  }}
                />
              ))}
              <Transformer
                ref={trRef}
                rotateEnabled={false}
                keepRatio={false}
                boundBoxFunc={(oldBox, newBox) =>
                  newBox.width < 12 || newBox.height < 10 ? oldBox : newBox
                }
              />
            </Layer>
          </Stage>
        </div>
        <p className="mt-2 text-xs text-stone-500">
          {manifest.size.width}×{manifest.size.height} mm + {manifest.bleedMm} mm bleed · gold line
          = trim · drag fields, drag handles to resize.
        </p>
      </div>

      {/* panel */}
      <div className="flex-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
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

        <Labeled label="Card size">
          <select
            value={`${manifest.size.width}×${manifest.size.height}`}
            onChange={(e) => {
              const preset = CARD_PRESETS.find((p) => `${p.width}×${p.height}` === e.target.value);
              if (preset) applyPreset(preset.width, preset.height);
            }}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          >
            {!CARD_PRESETS.some(
              (p) => `${p.width}×${p.height}` === `${manifest.size.width}×${manifest.size.height}`,
            ) && (
              <option value={`${manifest.size.width}×${manifest.size.height}`}>
                Custom ({manifest.size.width}×{manifest.size.height} mm)
              </option>
            )}
            {CARD_PRESETS.map((p) => (
              <option key={p.label} value={`${p.width}×${p.height}`}>
                {p.label} ({p.width}×{p.height} mm)
              </option>
            ))}
          </select>
        </Labeled>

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
              patchField(selected.id, (f) =>
                clampFieldToBounds({ ...f, box: { ...f.box, ...patch } }, manifest),
              )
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
  const num = (v: string, min: number) => Math.max(min, Number(v) || min);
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
        <Labeled label="Font family">
          <select
            value={field.fontFamily}
            onChange={(e) => onChange({ fontFamily: e.target.value })}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          >
            {FONT_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.fonts.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Labeled>
        <Labeled label="Font size (pt)">
          <input
            type="number"
            min={4}
            value={field.fontPt}
            onChange={(e) => onChange({ fontPt: num(e.target.value, 4) })}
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
            onChange={(e) => onChangeBox({ width: num(e.target.value, 1) })}
            className="w-full rounded border border-cream-300 px-2 py-1 text-sm"
          />
        </Labeled>
        <Labeled label="Height (mm)">
          <input
            type="number"
            min={1}
            value={field.box.height}
            onChange={(e) => onChangeBox({ height: num(e.target.value, 1) })}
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
