import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { dummyLeaderboard } from "./data/dummyLeaderboard.js";
import { fetchLeaderboardFromSheets, isSheetsConfigured } from "./lib/sheets.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 5050;
const CLIENT_ORIGINS = String(process.env.CLIENT_ORIGIN || "http://localhost:5175")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const CACHE_MS = 4000;
let cache = {
  payload: null,
  fetchedAt: 0,
};

app.use(
  cors({
    origin: [
      ...CLIENT_ORIGINS,
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5175",
      "https://live-stats-omega.vercel.app",
    ],
  })
);
app.use(express.json());

function wrapPayload(board, source, extra = {}) {
  return {
    ...board,
    source,
    updatedAt: new Date().toISOString(),
    pollMs: 5000,
    ...extra,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    sheetsConfigured: isSheetsConfigured(),
    pollMs: 5000,
  });
});

app.get("/api/leaderboard", async (_req, res) => {
  if (!isSheetsConfigured()) {
    return res.json(wrapPayload(dummyLeaderboard, "demo"));
  }

  try {
    if (cache.payload && Date.now() - cache.fetchedAt < CACHE_MS) {
      return res.json(wrapPayload(cache.payload, "sheets"));
    }

    const board = await fetchLeaderboardFromSheets();
    cache = { payload: board, fetchedAt: Date.now() };
    return res.json(wrapPayload(board, "sheets"));
  } catch (error) {
    if (cache.payload) {
      return res.json(
        wrapPayload(cache.payload, "sheets", {
          stale: true,
          warning: error.message,
        })
      );
    }

    return res.status(502).json({
      error: error.message,
      fallback: wrapPayload(dummyLeaderboard, "demo", { warning: error.message }),
    });
  }
});

const clientDist = path.join(__dirname, "..", "client", "dist");
app.get("/", (_req, res, next) => {
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (!err) return;
    res.json({
      ok: true,
      service: "live-stats-api",
      health: "/api/health",
      leaderboard: "/api/leaderboard",
    });
  });
});
app.use(express.static(clientDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) next();
  });
});

app.listen(PORT, () => {
  console.log(`Leaderboard API running on http://localhost:${PORT}`);
  console.log(
    isSheetsConfigured()
      ? "Google Sheets is configured. Live data will be served."
      : "Google Sheets is not configured yet. Serving dummy leaderboard data."
  );
});
