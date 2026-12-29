import DisplayControls from "./DisplayControls";
import { LightningLeft, LightningRight } from "./Icons";

export default function Header({
  status,
  pollMs,
  isFullscreen,
  zoom,
  onToggleFullscreen,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) {
  const liveLabel =
    status.source === "sheets" ? "Live from Google Sheets" : "Demo data";

  return (
    <header className="board-header">
      <div className="header-brand">
        <img src="/brainiax-logo.png" alt="Brainiax" />
      </div>

      <div className="header-decor header-decor-left" aria-hidden="true">
        <span className="dot-grid" />
        <span className="plus plus-a">+</span>
        <span className="ring ring-a" />
        <span className="ring ring-b" />
      </div>

      <div className="title-wrap">
        <span className="bolt bolt-left">
          <LightningLeft />
        </span>
        <h1 className="board-title">
          <span>Game</span>
          <em>ON</em>
          <span className="hai">hai</span>
        </h1>
        <span className="bolt bolt-right">
          <LightningRight />
        </span>
      </div>

      <div className="header-decor header-decor-right" aria-hidden="true">
        <span className="ring ring-c" />
        <span className="ring ring-d" />
        <span className="plus plus-b">+</span>
      </div>

      <div className="header-tools">
        <div className={`live-chip ${status.source === "sheets" ? "is-live" : ""}`}>
          <span className="live-dot" />
          <span>{liveLabel}</span>
          <span className="live-meta">sync {Math.round(pollMs / 1000)}s</span>
        </div>
        <DisplayControls
          isFullscreen={isFullscreen}
          zoom={zoom}
          onToggleFullscreen={onToggleFullscreen}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onResetZoom={onResetZoom}
        />
      </div>
    </header>
  );
}
