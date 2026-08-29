import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { FilterState } from "../types";

const KEYS: (keyof FilterState)[] = [
  "severity",
  "owner",
  "text",
  "lastDays",
  "startDate",
  "endDate",
];

function parse(params: URLSearchParams): FilterState {
  const out: FilterState = {};
  for (const key of KEYS) {
    const v = params.get(key);
    if (v === null || v === "") continue;
    if (key === "lastDays") out.lastDays = Number(v);
    else (out as Record<string, string>)[key] = v;
  }
  const exclude = params.getAll("exclude");
  if (exclude.length > 0) out.excludeKaiStatus = exclude;
  return out;
}

function serialize(filters: FilterState): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const v = filters[key];
    if (v === undefined || v === null || v === "") continue;
    params.set(key, String(v));
  }
  (filters.excludeKaiStatus ?? []).forEach((status) => params.append("exclude", status));
  return params;
}

/**
 * Drop-in replacement for `useState<FilterState>({})` that persists the
 * filter state in the URL query string instead of local component state.
 * This makes filtered views bookmarkable and shareable, and survives a page
 * reload — neither of which worked when filters lived in useState.
 *
 * Uses `{ replace: true }` so typing in the search box doesn't spam browser
 * history with one entry per keystroke.
 */
export function useUrlFilterState(): [FilterState, (next: FilterState) => void] {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parse(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: FilterState) => {
      setSearchParams(serialize(next), { replace: true });
    },
    [setSearchParams],
  );

  return [filters, setFilters];
}
