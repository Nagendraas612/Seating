// Empty means same origin: Vite proxies /api in development and Express
// serves the built frontend in production. Set VITE_API_BASE when this
// module is placed inside the common department app on another origin.
export const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export async function apiJson(path, options = {}) {
  const res = await fetch(apiUrl(path), options);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status}).`);
  }
  return data;
}

export function jsonOptions(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
