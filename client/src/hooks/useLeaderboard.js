import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl } from "../api";
import { fallbackLeaderboard } from "../data/fallback";

const POLL_MS = 5000;

function snapshotStats(board) {
  const stats = {};
  board?.factions?.forEach((faction) => {
    faction.teams?.forEach((team) => {
      team.members?.forEach((member) => {
        stats[member.id] = { xfers: member.xfers, sales: member.sales };
      });
    });
  });
  return stats;
}

function indexMembers(board) {
  const members = {};
  board?.factions?.forEach((faction) => {
    faction.teams?.forEach((team) => {
      team.members?.forEach((member) => {
        members[member.id] = {
          ...member,
          factionId: faction.id,
          factionName: faction.name,
          theme: faction.theme,
          teamId: team.id,
          teamTitle: team.title,
        };
      });
    });
  });
  return members;
}

function diffStats(previous, next) {
  const flashes = {};
  Object.keys(next).forEach((id) => {
    const before = previous[id];
    if (!before) return;
    const salesChanged = before.sales !== next[id].sales;
    if (salesChanged) {
      flashes[id] = {
        sales: true,
        salesDelta: next[id].sales - before.sales,
      };
    }
  });
  return flashes;
}

function collectSaleEvents(previousBoard, nextBoard) {
  const previousMembers = indexMembers(previousBoard);
  const nextMembers = indexMembers(nextBoard);
  const events = [];

  Object.values(nextMembers).forEach((member) => {
    const before = previousMembers[member.id];
    if (!before) return;
    const delta = member.sales - before.sales;
    if (delta > 0) {
      events.push({
        id: `${member.id}-${member.sales}-${Date.now()}`,
        memberId: member.id,
        memberName: member.name,
        factionId: member.factionId,
        factionName: member.factionName,
        teamId: member.teamId,
        teamTitle: member.teamTitle,
        theme: member.theme || "titans",
        delta,
        sales: member.sales,
      });
    }
  });

  return events;
}

export function useLeaderboard() {
  const [board, setBoard] = useState(fallbackLeaderboard);
  const [status, setStatus] = useState({
    loading: true,
    error: "",
    warning: "",
    lastSync: null,
    source: "demo",
  });
  const [flashes, setFlashes] = useState({});
  const [saleEvents, setSaleEvents] = useState([]);
  const previousStats = useRef(snapshotStats(fallbackLeaderboard));
  const previousBoard = useRef(fallbackLeaderboard);
  const flashTimer = useRef(null);
  const primed = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(apiUrl("/api/leaderboard"));
        const payload = await response.json();
        const nextBoard = payload?.factions ? payload : payload?.fallback;

        if (!nextBoard?.factions) {
          throw new Error(payload?.error || "Leaderboard data is unavailable.");
        }

        if (cancelled) return;

        const nextStats = snapshotStats(nextBoard);
        const nextFlashes = diffStats(previousStats.current, nextStats);
        const nextSales = primed.current
          ? collectSaleEvents(previousBoard.current, nextBoard)
          : [];

        previousStats.current = nextStats;
        previousBoard.current = nextBoard;
        primed.current = true;

        setBoard(nextBoard);
        setStatus({
          loading: false,
          error: "",
          warning: nextBoard.warning || payload.warning || "",
          lastSync: new Date(),
          source: nextBoard.source || "demo",
        });

        if (Object.keys(nextFlashes).length) {
          setFlashes(nextFlashes);
          window.clearTimeout(flashTimer.current);
          flashTimer.current = window.setTimeout(() => setFlashes({}), 1800);
        }

        if (nextSales.length) {
          setSaleEvents((current) => [...current, ...nextSales]);
        }
      } catch (error) {
        if (cancelled) return;
        setStatus((current) => ({
          ...current,
          loading: false,
          error: error.message,
          source: current.source || "demo",
        }));
      }
    }

    const onVisible = () => {
      if (!document.hidden) load();
    };

    load();
    const interval = window.setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(flashTimer.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const consumeSaleEvent = useCallback(() => {
    setSaleEvents((current) => current.slice(1));
  }, []);

  return { board, status, flashes, saleEvents, consumeSaleEvent, pollMs: POLL_MS };
}
