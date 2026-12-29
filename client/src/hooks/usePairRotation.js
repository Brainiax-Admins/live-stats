import { useEffect, useMemo, useRef, useState } from "react";

export const PAIR_SIZE = 2;
export const DEFAULT_CYCLE_MS = 60000;
export const PAIR_EXIT_MS = 720;
export const PAIR_FLIP_MS = 2400;
export const PAIR_ENTER_MS = 720;

function readMotionMs(fullMs) {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return 1;
  }
  return fullMs;
}

export function readCycleMs() {
  if (typeof window === "undefined") return DEFAULT_CYCLE_MS;
  const raw = Number(new URLSearchParams(window.location.search).get("cycleMs"));
  if (Number.isFinite(raw) && raw >= 2000) return raw;
  return DEFAULT_CYCLE_MS;
}

export function chunkPairs(items, size = PAIR_SIZE) {
  const pairs = [];
  for (let index = 0; index < items.length; index += size) {
    pairs.push(items.slice(index, index + size));
  }
  return pairs.length ? pairs : [[]];
}

export function usePairRotation(itemCount, cycleMs, paused = false) {
  const pairCount = Math.max(1, Math.ceil(itemCount / PAIR_SIZE));
  const [pairIndex, setPairIndex] = useState(0);
  const [phase, setPhase] = useState("show");
  const remainingRef = useRef(cycleMs);
  const exitMs = useMemo(() => readMotionMs(PAIR_EXIT_MS), []);
  const flipMs = useMemo(() => readMotionMs(PAIR_FLIP_MS), []);
  const enterMs = useMemo(() => readMotionMs(PAIR_ENTER_MS), []);

  useEffect(() => {
    setPairIndex(0);
    setPhase("show");
    remainingRef.current = cycleMs;
  }, [cycleMs, pairCount]);

  useEffect(() => {
    if (phase !== "show") return undefined;
    remainingRef.current = cycleMs;
    return undefined;
  }, [cycleMs, pairIndex, phase]);

  useEffect(() => {
    if (pairCount <= 1 || phase !== "show" || paused) return undefined;

    const startedAt = Date.now();
    const timer = window.setTimeout(() => setPhase("exit"), remainingRef.current);

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAt)
      );
    };
  }, [cycleMs, pairCount, pairIndex, paused, phase]);

  useEffect(() => {
    if (phase === "exit") {
      const timer = window.setTimeout(() => setPhase("flip"), exitMs);
      return () => window.clearTimeout(timer);
    }

    if (phase === "flip") {
      const timer = window.setTimeout(() => {
        setPairIndex((current) => (current + 1) % pairCount);
        setPhase("enter");
      }, flipMs);
      return () => window.clearTimeout(timer);
    }

    if (phase === "enter") {
      const timer = window.setTimeout(() => setPhase("show"), enterMs);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [enterMs, exitMs, flipMs, pairCount, phase]);

  return {
    pairIndex,
    pairCount,
    phase,
    pairSize: PAIR_SIZE,
  };
}
