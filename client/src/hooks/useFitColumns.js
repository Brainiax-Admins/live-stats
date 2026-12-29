import { useLayoutEffect, useState } from "react";

export function useFitColumns(viewportRef, gridRef, enabled, zoom, revision) {
  const [fitScale, setFitScale] = useState(1);

  useLayoutEffect(() => {
    if (!enabled) {
      setFitScale(1);
      return undefined;
    }

    const measure = () => {
      if (document.hidden) return;

      const viewport = viewportRef.current;
      const grid = gridRef.current;
      if (!viewport || !grid) return;
      if (viewport.clientWidth < 8 || viewport.clientHeight < 8) return;

      const previousTransform = grid.style.transform;
      grid.style.transform = "none";

      const widthScale = viewport.clientWidth / Math.max(grid.offsetWidth, 1);
      const heightScale = viewport.clientHeight / Math.max(grid.scrollHeight, 1);
      let nextFit = Math.min(widthScale, heightScale, 1.08);
      if (Math.abs(nextFit - 1) < 0.012) nextFit = 1;

      const dpr = window.devicePixelRatio || 1;
      nextFit = Math.round(nextFit * dpr) / dpr;

      grid.style.transform = previousTransform;
      setFitScale(Number(Math.max(0.55, nextFit).toFixed(3)));
    };

    measure();

    const observer = new ResizeObserver(measure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", measure);
    };
  }, [enabled, gridRef, revision, viewportRef, zoom]);

  return fitScale;
}
