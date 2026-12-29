import { useLayoutEffect, useState } from "react";

function readFitScale(viewport, grid) {
  const widthScale = viewport.clientWidth / Math.max(grid.offsetWidth, 1);
  const heightScale = viewport.clientHeight / Math.max(grid.scrollHeight, 1);
  const nextFit = Math.min(widthScale, heightScale, 1.08);
  return Number(Math.max(0.55, nextFit).toFixed(3));
}

export function useFitColumns(viewportRef, gridRef, enabled, zoom, revision) {
  const [fitScale, setFitScale] = useState(1);

  useLayoutEffect(() => {
    if (!enabled) {
      setFitScale(1);
      return undefined;
    }

    let frame = 0;
    let timer = 0;

    const measure = () => {
      if (document.hidden) return;

      const viewport = viewportRef.current;
      const grid = gridRef.current;
      if (!viewport || !grid) return;
      if (viewport.clientWidth < 8 || viewport.clientHeight < 8) return;

      const previousTransform = grid.style.transform;
      grid.style.transform = "none";
      const nextFit = readFitScale(viewport, grid);
      grid.style.transform = previousTransform;
      setFitScale(nextFit);
    };

    const scheduleMeasure = () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      frame = window.requestAnimationFrame(() => {
        measure();
        timer = window.setTimeout(measure, 80);
      });
    };

    measure();

    const observer = new ResizeObserver(scheduleMeasure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener("resize", scheduleMeasure);
    document.addEventListener("visibilitychange", scheduleMeasure);
    document.addEventListener("fullscreenchange", scheduleMeasure);
    document.addEventListener("webkitfullscreenchange", scheduleMeasure);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      document.removeEventListener("visibilitychange", scheduleMeasure);
      document.removeEventListener("fullscreenchange", scheduleMeasure);
      document.removeEventListener("webkitfullscreenchange", scheduleMeasure);
    };
  }, [enabled, gridRef, revision, viewportRef, zoom]);

  return fitScale;
}
