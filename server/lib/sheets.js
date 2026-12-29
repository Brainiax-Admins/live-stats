import { parseSheetRows } from "./parseSheet.js";

const SHEETS_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

export function resolveSheetId(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const match = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : raw;
}

function configuredSheetId() {
  return resolveSheetId(process.env.GOOGLE_SHEET_URL || process.env.GOOGLE_SHEET_ID);
}

function sheetNameFromRange(range) {
  const name = String(range || "Leaderboard!A:F").split("!")[0].trim();
  return name.replace(/^'|'$/g, "") || "Leaderboard";
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

export function isSheetsConfigured() {
  return Boolean(configuredSheetId());
}

async function fetchWithApiKey(sheetId, range, apiKey) {
  const url = `${SHEETS_BASE}/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(
    range
  )}?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      payload?.error?.message || `Google Sheets request failed (${response.status})`;
    throw new Error(message);
  }

  return payload.values || [];
}

async function fetchPublicCsv(sheetId, range) {
  const sheetName = sheetNameFromRange(range);
  const urls = [
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      sheetId
    )}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`,
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      sheetId
    )}/export?format=csv`,
  ];

  let lastError = "Could not read the Google Sheet.";

  for (const url of urls) {
    const response = await fetch(url, { redirect: "follow" });
    const text = await response.text();
    const looksLikeHtml = /^\s*</.test(text);

    if (response.ok && text && !looksLikeHtml) {
      return parseCsv(text);
    }

    lastError =
      response.status === 401 || response.status === 403 || looksLikeHtml
        ? "Sheet is private. Share it as Anyone with the link can view."
        : `Google Sheets request failed (${response.status})`;
  }

  throw new Error(lastError);
}

export async function fetchLeaderboardFromSheets() {
  const sheetId = configuredSheetId();
  const range = process.env.GOOGLE_SHEET_RANGE || "Leaderboard!A:F";
  const apiKey = String(process.env.GOOGLE_SHEETS_API_KEY || "").trim();

  if (!sheetId) {
    throw new Error("Add GOOGLE_SHEET_URL or GOOGLE_SHEET_ID in server/.env.");
  }

  const rows = apiKey
    ? await fetchWithApiKey(sheetId, range, apiKey)
    : await fetchPublicCsv(sheetId, range);

  return parseSheetRows(rows);
}
