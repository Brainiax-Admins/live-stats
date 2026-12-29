export default function DisplayControls({
  isFullscreen,
  zoom,
  onToggleFullscreen,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) {
  return (
    <div className="display-controls">
      <button type="button" onClick={onZoomOut} aria-label="Zoom out" title="Zoom out (-)">
        −
      </button>
      <button
        type="button"
        className="zoom-label"
        onClick={onResetZoom}
        aria-label="Reset zoom"
        title="Reset zoom (0)"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" onClick={onZoomIn} aria-label="Zoom in" title="Zoom in (+)">
        +
      </button>
      <button
        type="button"
        className="fullscreen-btn"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
        title={isFullscreen ? "Exit full screen (F)" : "Full screen (F)"}
      >
        {isFullscreen ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 4H5v4M15 4h4v4M9 20H5v-4M19 16v4h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span>{isFullscreen ? "Exit full screen" : "Full screen"}</span>
      </button>
    </div>
  );
}
