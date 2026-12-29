import DisplayControls from "./DisplayControls";
import { LightningLeft, LightningRight } from "./Icons";

export default function Header({
  status,
  isFullscreen,
  zoom,
  onToggleFullscreen,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) {
  const isLive = status.source === "sheets";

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
        <div
          className={`live-chip ${isLive ? "is-live" : ""}`}
          title={isLive ? "Connected" : "Not connected"}
          aria-label={isLive ? "Connected" : "Not connected"}
        >
          <span className="live-dot" />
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
