/**
 * Thin fetch wrapper for the static generated data (public/data/*.json) —
 * this app's only data layer. See scripts/prepare-data.mjs for how those
 * files get generated.
 */

const DATA_BASE = import.meta.env.VITE_DATA_BASE_URL ?? "/data";

async function fetchStatic<T>(path: string): Promise<T> {
  const res = await fetch(`${DATA_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export { fetchStatic };
