import { useCallback, useEffect, useState } from "react";

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 1.3;
const ZOOM_STEP = 0.05;
const COMPACT_WIDTH = 980;

function clampZoom(value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));
}

function readViewport() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

export function useDisplayMode() {
  const [isFullscreen, setIsFullscreen] = useState(
    Boolean(document.fullscreenElement || document.webkitFullscreenElement)
  );
  const [isKiosk, setIsKiosk] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState(readViewport);

  const toggleFullscreen = useCallback(async () => {
    const root = document.documentElement;
    const active = document.fullscreenElement || document.webkitFullscreenElement;

    try {
      if (!active) {
        if (root.requestFullscreen) {
          await Promise.race([
            root.requestFullscreen(),
            new Promise((_, reject) => {
              window.setTimeout(() => reject(new Error("fullscreen-timeout")), 2500);
            }),
          ]);
        } else if (root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
        } else {
          setIsKiosk(true);
          return;
        }

        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          setIsKiosk(true);
          return;
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      setIsKiosk(false);
    } catch {
      setIsKiosk((current) => !current);
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    }
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((current) => clampZoom(current + ZOOM_STEP));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((current) => clampZoom(current - ZOOM_STEP));
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
  }, []);

  useEffect(() => {
    const updateViewport = () => setViewport(readViewport());

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        setIsKiosk(false);
      }
      updateViewport();
    };

    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        toggleFullscreen();
      }

      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomIn();
      }

      if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        zoomOut();
      }

      if (event.key === "0") {
        event.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener("resize", updateViewport);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", updateViewport);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [resetZoom, toggleFullscreen, zoomIn, zoomOut]);

  return {
    isFullscreen: isFullscreen || isKiosk,
    isCompact: viewport.width <= COMPACT_WIDTH,
    zoom,
    toggleFullscreen,
    zoomIn,
    zoomOut,
    resetZoom,
  };
}
