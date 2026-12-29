const configuredBase = String(import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/$/, "");
const apiBase =
  configuredBase ||
  (import.meta.env.PROD ? "https://live-stats-p6wh.onrender.com" : "");

export function apiUrl(path) {
  return `${apiBase}${path}`;
}
