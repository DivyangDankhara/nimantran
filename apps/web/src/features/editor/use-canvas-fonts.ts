"use client";

import { useEffect, useState } from "react";

/**
 * Resolves once the given font families are loaded for `sample`, so the Konva canvas draws the real
 * glyphs instead of a fallback. `sample` should contain the text actually rendered — @fontsource
 * faces are split by unicode-range, so a face only loads when the sample includes its script.
 */
export function useCanvasFontsReady(families: string[], sample: string): boolean {
  const key = Array.from(new Set(families)).sort().join("|");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) {
      setReady(true);
      return;
    }
    setReady(false);
    let cancelled = false;
    const text = sample.length > 0 ? sample : "Aa";
    const unique = key.length > 0 ? key.split("|") : [];
    void Promise.all(
      unique.map((family) => document.fonts.load(`24px '${family}'`, text).catch(() => undefined)),
    ).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [key, sample]);

  return ready;
}
