"use client";

import type Konva from "konva";
import { useEffect, useRef, useState } from "react";
import { Image as KonvaImage, Layer, Rect, Stage, Text } from "react-konva";
import type { Card } from "@nimantran/manifest";
import { cardGeometry, fieldFontPx, resolveFieldText } from "@/features/editor/card-geometry";
import { useCanvasFontsReady } from "@/features/editor/use-canvas-fonts";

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

/** Read-only render of the card with a guest's values substituted — the same geometry as the editor. */
export function CardPreview({
  manifest,
  backgroundUrl,
  values,
}: {
  manifest: Card;
  backgroundUrl: string | null;
  values: Record<string, string>;
}) {
  const bg = useImage(backgroundUrl);
  const { scale, stageW, stageH, mm } = cardGeometry(manifest);

  // Load the fonts actually used (with the real values) so the canvas draws the correct script.
  const layerRef = useRef<Konva.Layer>(null);
  const families = manifest.fields.map((f) => f.fontFamily);
  const sample = manifest.fields.map((f) => resolveFieldText(f, values)).join(" ");
  const fontsReady = useCanvasFontsReady(families, sample);
  useEffect(() => {
    if (fontsReady) layerRef.current?.draw();
  }, [fontsReady, sample]);

  return (
    <div
      className="overflow-hidden rounded-xl border border-cream-300 shadow-md"
      style={{ width: stageW, height: stageH }}
    >
      <Stage width={stageW} height={stageH}>
        <Layer listening={false} ref={layerRef}>
          {bg ? (
            <KonvaImage image={bg} width={stageW} height={stageH} />
          ) : (
            <Rect width={stageW} height={stageH} fill="#fbf6ec" />
          )}
          {manifest.fields.map((f) => (
            <Text
              key={f.id}
              x={mm(f.box.x)}
              y={mm(f.box.y)}
              width={mm(f.box.width)}
              height={mm(f.box.height)}
              text={resolveFieldText(f, values)}
              fontSize={fieldFontPx(f, scale)}
              fontFamily={f.fontFamily}
              fill={f.color}
              align={f.align}
              verticalAlign="middle"
            />
          ))}
        </Layer>
      </Stage>
    </div>
  );
}
