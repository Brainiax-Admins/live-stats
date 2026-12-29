import { useEffect, useRef, useState } from "react";
import "./App.css";
import FactionCard from "./components/FactionCard";
import GameOnFlip from "./components/GameOnFlip";
import Header from "./components/Header";
import { LightningLeft } from "./components/Icons";
import SaleCelebration from "./components/SaleCelebration";
import { useDisplayMode } from "./hooks/useDisplayMode";
import { useFitColumns } from "./hooks/useFitColumns";
import { useLeaderboard } from "./hooks/useLeaderboard";
import { useTabVisibility } from "./hooks/useTabVisibility";
import {
  PAIR_ENTER_MS,
  PAIR_EXIT_MS,
  PAIR_FLIP_MS,
  chunkPairs,
  readCycleMs,
  usePairRotation,
} from "./hooks/usePairRotation";

export default function App() {
  const { board, status, flashes, saleEvents, consumeSaleEvent, pollMs } =
    useLeaderboard();
  const {
    isFullscreen,
    isCompact,
    zoom,
    toggleFullscreen,
    zoomIn,
    zoomOut,
    resetZoom,
  } = useDisplayMode();
  useTabVisibility();
  const viewportRef = useRef(null);
  const gridRef = useRef(null);
  const pairs = chunkPairs(board.factions);
  const previewSale =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("salePreview")
      ? {
          id: "preview-sale",
          memberName: "Moiza Fatima",
          factionId: "bullz",
          factionName: "Bullz",
          teamTitle: "Team Moiza (Screeners)",
          theme: "bullz",
          delta: 1,
          sales: 43,
        }
      : null;
  const activeSale = previewSale || saleEvents[0] || null;
  const cycleMs = readCycleMs();
  const { pairIndex, pairCount, phase } = usePairRotation(
    board.factions.length,
    cycleMs,
    Boolean(activeSale)
  );
  const visiblePair = pairs[pairIndex] || [];
  const memberCount = visiblePair.reduce(
    (total, faction) =>
      total + faction.teams.reduce((sum, team) => sum + team.members.length, 0),
    0
  );
  const hasSplitLeads = visiblePair.some((faction) =>
    faction.teams.some((team) => (team.groups?.length || 0) > 1)
  );
  const fitScale = useFitColumns(
    viewportRef,
    gridRef,
    !isCompact && phase !== "flip",
    zoom,
    `${memberCount}-${pairIndex}-${phase}-${hasSplitLeads ? "split" : "stack"}`
  );
  const columnScale = fitScale * zoom;
  const [saleHitId, setSaleHitId] = useState("");

  useEffect(() => {
    if (!activeSale) return undefined;
    setSaleHitId(activeSale.factionId);
    const timer = window.setTimeout(() => setSaleHitId(""), 1200);
    return () => window.clearTimeout(timer);
  }, [activeSale]);

  return (
    <div
      className={`app-shell ${isFullscreen ? "is-fullscreen" : ""} ${
        isCompact ? "is-compact" : "is-stage"
      }`}
      style={{
        "--pair-exit-ms": `${PAIR_EXIT_MS}ms`,
        "--pair-enter-ms": `${PAIR_ENTER_MS}ms`,
        "--flip-ms": `${PAIR_FLIP_MS}ms`,
      }}
    >
      <div className="bg-stage" aria-hidden="true">
        <div className="bg-mesh" />
        <div className="bg-grid" />
        <div className="bg-aurora bg-aurora-a" />
        <div className="bg-aurora bg-aurora-b" />
        <div className="bg-brand" />
        <div className="bg-bolt bg-bolt-a" />
        <div className="bg-bolt bg-bolt-b" />
        <div className="bg-ring bg-ring-a" />
        <div className="bg-ring bg-ring-b" />
        <div className="bg-spark" />
      </div>

      <Header
        status={status}
        pollMs={pollMs}
        isFullscreen={isFullscreen}
        zoom={zoom}
        onToggleFullscreen={toggleFullscreen}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetZoom={resetZoom}
      />

      {status.error ? (
        <p className="board-banner">Showing last available board. {status.error}</p>
      ) : null}
      {status.warning ? <p className="board-banner">{status.warning}</p> : null}

      <div className="stats-viewport" ref={viewportRef}>
        <div className={`pair-stage is-${phase}`}>
          <main
            ref={gridRef}
            className={`board-grid ${visiblePair.length === 1 ? "is-single" : "has-bolt"} ${
              hasSplitLeads ? "has-split" : ""
            }`}
            style={
              isCompact
                ? undefined
                : {
                    transform: `translate3d(0, 0, 0) scale(${columnScale})`,
                  }
            }
          >
            {visiblePair[0] ? (
              <FactionCard
                faction={visiblePair[0]}
                flashes={flashes}
                saleHit={saleHitId === visiblePair[0].id}
              />
            ) : null}
            {visiblePair.length > 1 ? (
              <div className="pair-bolt" aria-hidden="true">
                <span className="pair-bolt-line" />
                <span className="pair-bolt-icon">
                  <LightningLeft />
                </span>
                <span className="pair-bolt-line" />
              </div>
            ) : null}
            {visiblePair[1] ? (
              <FactionCard
                faction={visiblePair[1]}
                flashes={flashes}
                saleHit={saleHitId === visiblePair[1].id}
              />
            ) : null}
          </main>
        </div>

        {pairCount > 1 ? (
          <div className="pair-dots" aria-hidden="true">
            {pairs.map((pair, index) => (
              <span
                key={pair.map((faction) => faction.id).join("-") || index}
                className={`pair-dot ${index === pairIndex ? "is-active" : ""}`}
              />
            ))}
          </div>
        ) : null}
      </div>

      <GameOnFlip active={phase === "flip"} />
      <SaleCelebration event={activeSale} onDone={consumeSaleEvent} />
    </div>
  );
}
