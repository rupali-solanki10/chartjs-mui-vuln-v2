import { useMemo, useState, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import Table from "@mui/material/Table";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Checkbox from "@mui/material/Checkbox";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { Link as RouterLink } from "react-router-dom";
import TableSortLabel from "@mui/material/TableSortLabel";
import type { Vulnerability } from "../types";
import { FONT_MONO } from "../theme";
import SeverityChip from "./SeverityChip";

type SortKey =
  | "cve"
  | "severity"
  | "cvss"
  | "packageName"
  | "owner"
  | "published";

export default function VulnTable({
  vulnerabilities,
  imageId,
  density = "comfortable",
  selectedRowIds,
  onSelectionChange,
  onRequestCompare,
}: {
  vulnerabilities: Vulnerability[];
  /** Image these vulnerabilities belong to, used to build detail-view links. */
  imageId: string;
  /** From preferences — controls row height. */
  density?: "comfortable" | "compact";
  /**
   * Selection is controlled by the parent (Dashboard.tsx), not owned here —
   * so removing an item from ComparisonDrawer's "×" also unchecks its row
   * here, instead of the two drifting out of sync. Keyed by each row's
   * stable `rowId` (NOT its CVE — the same CVE routinely appears more than
   * once per image against different packages, so a CVE string can't
   * identify a specific row; see the `rowId` field comment in types.ts).
   */
  selectedRowIds: number[];
  onSelectionChange: (selectedRowIds: number[]) => void;
  /** Called when the user clicks Compare in the table toolbar — the
   *  selection itself is already known to the parent via `selectedRowIds`. */
  onRequestCompare?: () => void;
}) {
  const rowHeight = density === "compact" ? 36 : 53;

  // Default to highest-CVSS first rather than CVE id, so the vulnerabilities
  // that actually matter most surface without the user having to sort.
  const [sortKey, setSortKey] = useState<SortKey | null>("cvss");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sorted = useMemo(() => {
    if (!vulnerabilities) return [];
    const arr = [...vulnerabilities];
    if (!sortKey) return arr;

    arr.sort((a: Vulnerability, b: Vulnerability) => {
      const va = (a as Record<string, unknown>)[sortKey];
      const vb = (b as Record<string, unknown>)[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return -1;
      if (vb == null) return 1;
      if (sortKey === "cvss") {
        return Number(va) - Number(vb);
      }
      return String(va).localeCompare(String(vb));
    });

    if (sortDir === "desc") arr.reverse();
    return arr;
  }, [vulnerabilities, sortKey, sortDir]);

  const doSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const parentRef = useRef<HTMLDivElement>(null);

  // Virtualize rows for better performance with large datasets
  const virtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 10, // Number of items to render outside visible area
  });

  if (!vulnerabilities || vulnerabilities.length === 0)
    return (
      <Typography color="text.secondary">No vulnerabilities listed</Typography>
    );

  return (
    <TableContainer component={Paper}>
      <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1, gap: 1 }}>
        <Tooltip
          title={
            selectedRowIds.length < 2
              ? "Select at least 2 vulnerabilities to compare"
              : "Compare selected vulnerabilities"
          }
        >
          <span>
            <Button
              size="small"
              variant={selectedRowIds.length >= 2 ? "contained" : "outlined"}
              color="info"
              onClick={() => onRequestCompare && onRequestCompare()}
              disabled={selectedRowIds.length < 2}
            >
              Compare ({selectedRowIds.length})
            </Button>
          </span>
        </Tooltip>
        <Tooltip title="Export filtered vulnerabilities as CSV">
          <span>
            <Button
              size="small"
              variant="outlined"
              color="primary"
              startIcon={<FileDownloadIcon />}
              onClick={() => {
                // build CSV for visible rows
                const headers = [
                  "cve",
                  "severity",
                  "cvss",
                  "packageName",
                  "packageVersion",
                  "owner",
                  "published",
                  "fixDate",
                  "status",
                ];

                const quote = (v: unknown) => {
                  if (v === null || v === undefined) return "";
                  const s = String(v);
                  return `"${s.replace(/"/g, '""')}"`;
                };

                const rows = sorted.map((r) => [
                  quote(r.cve),
                  quote(r.severity),
                  quote(r.cvss ?? ""),
                  quote(r.packageName),
                  quote(r.packageVersion),
                  quote(r.owner),
                  quote(r.published),
                  quote(r.fixDate ?? ""),
                  quote(r.status ?? ""),
                ]);

                const csv = [
                  headers.map((h) => `"${h}"`).join(","),
                  ...rows.map((r) => r.join(",")),
                ].join("\n");

                const blob = new Blob(["\uFEFF", csv], {
                  type: "text/csv;charset=utf-8;",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "filtered-vulnerabilities.csv";
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
              }}
            >
              Export
            </Button>
          </span>
        </Tooltip>
      </Box>
      <Table size="small" aria-label="vulns table">
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox">
              <Checkbox
                indeterminate={
                  selectedRowIds.length > 0 && selectedRowIds.length < sorted.length
                }
                checked={
                  selectedRowIds.length === sorted.length && sorted.length > 0
                }
                onChange={(e) => {
                  const next = e.target.checked
                    ? sorted.map((s) => s.rowId as number)
                    : [];
                  onSelectionChange(next);
                }}
                inputProps={{ "aria-label": "select all visible" }}
              />
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "cve"}
                direction={sortDir}
                onClick={() => doSort("cve")}
              >
                CVE
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "severity"}
                direction={sortDir}
                onClick={() => doSort("severity")}
              >
                Severity
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "cvss"}
                direction={sortDir}
                onClick={() => doSort("cvss")}
              >
                CVSS
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "packageName"}
                direction={sortDir}
                onClick={() => doSort("packageName")}
              >
                Package
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "owner"}
                direction={sortDir}
                onClick={() => doSort("owner")}
              >
                Owner
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={sortKey === "published"}
                direction={sortDir}
                onClick={() => doSort("published")}
              >
                Published
              </TableSortLabel>
            </TableCell>
            <TableCell>Fix</TableCell>
          </TableRow>
        </TableHead>
      </Table>

      {/* Virtualized table body */}
      <Box
        ref={parentRef}
        sx={{
          height: 600,
          overflow: "auto",
          position: "relative",
        }}
      >
        <Box
          sx={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const v = sorted[virtualRow.index];
            return (
              <Box
                key={virtualRow.key}
                sx={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                  display: "flex",
                  alignItems: "center",
                  borderBottom: "1px solid rgba(224, 224, 224, 1)",
                  "&:hover": {
                    backgroundColor: "rgba(0, 0, 0, 0.04)",
                  },
                }}
              >
                <Box sx={{ width: "64px", textAlign: "center" }}>
                  <Checkbox
                    checked={selectedRowIds.includes(v.rowId as number)}
                    onChange={() => {
                      const id = v.rowId as number;
                      const next = selectedRowIds.includes(id)
                        ? selectedRowIds.filter((p) => p !== id)
                        : [...selectedRowIds, id];
                      onSelectionChange(next);
                    }}
                    inputProps={{ "aria-label": `select ${v.cve} (${v.packageName ?? "package"} ${v.packageVersion ?? ""})` }}
                  />
                </Box>
                <Box sx={{ flex: "1 1 15%", px: 2 }}>
                  <Link
                    component={RouterLink}
                    to={`/image/${imageId}/vuln/${encodeURIComponent(v.cve)}?${new URLSearchParams(
                      { pkg: v.packageName ?? "", ver: v.packageVersion ?? "" },
                    ).toString()}`}
                    underline="hover"
                    sx={{ fontFamily: FONT_MONO, fontSize: "0.85rem" }}
                  >
                    {v.cve}
                  </Link>
                </Box>
                <Box sx={{ flex: "1 1 10%", px: 2 }}>
                  <SeverityChip severity={v.severity} />
                </Box>
                <Box sx={{ flex: "1 1 8%", px: 2 }}>{v.cvss ?? "-"}</Box>
                <Box sx={{ flex: "1 1 20%", px: 2 }}>
                  {v.packageName} {v.packageVersion}
                </Box>
                <Box sx={{ flex: "1 1 12%", px: 2 }}>{v.owner}</Box>
                <Box sx={{ flex: "1 1 12%", px: 2 }}>{v.published}</Box>
                <Box sx={{ flex: "1 1 12%", px: 2 }}>
                  {v.fixDate || v.status || "-"}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </TableContainer>
  );
}
