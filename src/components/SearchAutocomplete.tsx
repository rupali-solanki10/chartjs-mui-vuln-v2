import { useEffect, useMemo, useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import { useCveSearch } from "../api/hooks";
import type { Vulnerability } from "../types";
import SeverityChip from "./SeverityChip";

type Suggestion = {
  key: string;
  cve: string;
  severity?: string;
  cvss?: number;
  group: "This image" | "Ecosystem-wide";
  hint: string;
};

/**
 * Real-time search suggestions, sourced from two places:
 *  - the currently loaded image's own vulnerabilities (instant, no
 *    network — it's already in memory as part of the open image)
 *  - GET /api/cves/search?q=... (server-side search over the whole fleet)
 *
 * This used to filter a static ~2,700-entry cve-index.json array entirely
 * client-side. Now the ecosystem-wide half is a real debounced network
 * request — the search bar behaves like it would against a real backend
 * (a beat of latency, a loading indicator, results that scale past
 * whatever would be reasonable to ship to the browser as one array).
 *
 * Selecting a suggestion sets the free-text filter to that CVE id, which
 * `useFilteredVulns` already matches against cve/description/package/status.
 */
export default function SearchAutocomplete({
  value,
  onChange,
  localVulns,
}: {
  value: string;
  onChange: (text: string | undefined) => void;
  /** The currently open image's vulnerabilities, for "this image" matches. */
  localVulns: Vulnerability[];
}) {
  // Debounce the network half so we're not firing a search request on
  // every keystroke — local (in-memory) matches stay instant either way.
  const [debouncedQuery, setDebouncedQuery] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(value), 250);
    return () => clearTimeout(t);
  }, [value]);

  const { data: searchData, isFetching } = useCveSearch(debouncedQuery);

  const options = useMemo<Suggestion[]>(() => {
    const q = value.trim().toLowerCase();

    const local: Suggestion[] = [];
    const seenLocal = new Set<string>();
    if (q) {
      for (const v of localVulns) {
        if (!v.cve || seenLocal.has(v.cve)) continue;
        if (!v.cve.toLowerCase().includes(q)) continue;
        seenLocal.add(v.cve);
        local.push({
          key: `local-${v.cve}`,
          cve: v.cve,
          severity: v.severity,
          cvss: v.cvss,
          group: "This image",
          hint: v.packageName ? String(v.packageName) : "",
        });
      }
    }

    const global: Suggestion[] = (searchData?.results ?? [])
      .filter((e) => !seenLocal.has(e.cve))
      .map((e) => ({
        key: `global-${e.cve}`,
        cve: e.cve,
        severity: e.severity,
        cvss: e.cvss,
        group: "Ecosystem-wide" as const,
        hint: `${e.affectedImages} image${e.affectedImages === 1 ? "" : "s"} affected`,
      }));

    return [...local, ...global];
  }, [localVulns, value, searchData]);

  return (
    <Autocomplete<Suggestion, false, false, true>
      freeSolo
      options={options}
      loading={isFetching}
      groupBy={(o) => o.group}
      filterOptions={(opts) => opts} // filtering already happened server-side / above
      inputValue={value}
      onInputChange={(_e, newValue) => onChange(newValue || undefined)}
      onChange={(_e, selected) => {
        if (typeof selected === "string") onChange(selected || undefined);
        else if (selected) onChange(selected.cve);
      }}
      getOptionLabel={(o) => (typeof o === "string" ? o : o.cve)}
      renderOption={(props, option) => (
        <Box component="li" {...props} key={option.key} sx={{ gap: 1 }}>
          <SeverityChip severity={option.severity} />
          <Box sx={{ ml: 1, overflow: "hidden" }}>
            <Typography variant="body2" noWrap>
              {option.cve}
              {option.cvss ? ` · CVSS ${option.cvss}` : ""}
            </Typography>
            {option.hint && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {option.hint}
              </Typography>
            )}
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          size="small"
          label="Search CVE, package, keyword…"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {isFetching ? <CircularProgress size={14} sx={{ mr: 1 }} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      sx={{ minWidth: 260 }}
    />
  );
}
