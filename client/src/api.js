const apiBase = String(import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/$/, "");

export function apiUrl(path) {
  return `${apiBase}${path}`;
}
