import type { ReactNode } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import CloseIcon from "@mui/icons-material/Close";
import { useTheme } from "@mui/material/styles";
import SeverityChip from "./SeverityChip";
import { riskFactorNames } from "../utils/dataUtils";
import { FONT_MONO } from "../theme";
import type { Vulnerability } from "../types";

type Row = {
  label: string;
  render: (v: Vulnerability) => ReactNode;
  /** Normalized value used only to check whether this row differs across
   *  the selected findings — not necessarily what's rendered (e.g. risk
   *  factors render as chips but compare as a sorted, joined string). */
  compareValue: (v: Vulnerability) => string;
};

const ROWS: Row[] = [
  {
    label: "Severity",
    render: (v) => <SeverityChip severity={v.severity} />,
    compareValue: (v) => (v.severity ?? "").toLowerCase(),
  },
  {
    label: "CVSS",
    render: (v) => v.cvss ?? "—",
    compareValue: (v) => String(v.cvss ?? ""),
  },
  {
    label: "Package",
    render: (v) => v.packageName ?? "—",
    compareValue: (v) => v.packageName ?? "",
  },
  {
    label: "Version",
    render: (v) => v.packageVersion ?? "—",
    compareValue: (v) => v.packageVersion ?? "",
  },
  {
    label: "Owner",
    render: (v) => v.owner ?? "—",
    compareValue: (v) => v.owner ?? "",
  },
  {
    label: "KAI status",
    render: (v) => v.kaiStatus || v.status || "—",
    compareValue: (v) => v.kaiStatus || v.status || "",
  },
  {
    label: "Published",
    render: (v) => v.published || "—",
    compareValue: (v) => v.published || "",
  },
  {
    label: "Fix",
    render: (v) => v.fixDate || "—",
    compareValue: (v) => v.fixDate || "",
  },
  {
    label: "Risk factors",
    render: (v) => {
      const names = riskFactorNames(v);
      if (names.length === 0) return "—";
      return (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {names.map((f) => (
            <Chip key={f} label={f} size="small" variant="outlined" />
          ))}
        </Stack>
      );
    },
    compareValue: (v) => [...riskFactorNames(v)].sort().join("|"),
  },
  {
    label: "Description",
    render: (v) => v.description || "—",
    compareValue: (v) => v.description || "",
  },
];

/**
 * Side-by-side comparison, rewritten from independent Cards (one per
 * selected finding) to a single table: one row per attribute, one column
 * per finding. The Card layout had two real problems this fixes:
 *   - Each card's height came entirely from its own content (description
 *     length especially varies a lot), so cards never lined up — "Package"
 *     could sit at a different vertical position in every card, making it
 *     hard to actually compare anything at a glance.
 *   - There was no comparison happening beyond "look at these blocks near
 *     each other" — reading "is the CVSS the same?" meant hunting for the
 *     CVSS line in each separate card.
 * A table's rows align by construction, and each attribute is now a
 * single horizontal scan instead of N separate vertical reads.
 *
 * The one addition beyond a plain table: rows where the selected findings
 * DON'T all agree are tinted (see `differs` below) — since the point of
 * comparing is usually to find what's different, not to re-read what's
 * identical.
 */
export default function ComparisonDrawer({
  open,
  onClose,
  vulns,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  vulns: Vulnerability[];
  /** Drop a single finding from the comparison without closing the whole
   *  drawer — lets you swap out one item instead of re-selecting from
   *  scratch. Optional so this component still works if a caller doesn't
   *  wire it up. */
  onRemove?: (rowId: number) => void;
}) {
  const theme = useTheme();
  const diffBg =
    theme.palette.mode === "dark" ? "rgba(45, 212, 191, 0.10)" : "rgba(15, 118, 110, 0.07)";

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: "100vw", sm: "min(92vw, 920px)" } } }}
    >
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box>
          <Typography variant="h6">Compare ({vulns.length})</Typography>
          {vulns.length > 1 && (
            <Typography variant="caption" color="text.secondary">
              Highlighted rows differ across the selected findings.
            </Typography>
          )}
        </Box>
        <IconButton onClick={onClose} aria-label="close">
          <CloseIcon />
        </IconButton>
      </Box>

      <Box sx={{ overflow: "auto" }}>
        {vulns.length === 0 ? (
          <Typography sx={{ p: 2 }}>No vulnerabilities selected</Typography>
        ) : (
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    position: "sticky",
                    left: 0,
                    zIndex: 3,
                    bgcolor: "background.paper",
                    minWidth: 100,
                  }}
                />
                {vulns.map((v) => (
                  <TableCell
                    key={v.rowId ?? v.cve}
                    sx={{ minWidth: 200, verticalAlign: "top" }}
                  >
                    <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
                      <Typography
                        variant="subtitle2"
                        sx={{ fontFamily: FONT_MONO, fontWeight: 600 }}
                      >
                        {v.cve}
                      </Typography>
                      {onRemove && v.rowId !== undefined && (
                        <Tooltip title="Remove from comparison">
                          <IconButton
                            size="small"
                            aria-label={`remove ${v.cve} from comparison`}
                            onClick={() => onRemove(v.rowId as number)}
                            sx={{ mt: -0.5 }}
                          >
                            <CloseIcon fontSize="inherit" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {ROWS.map((row) => {
                const values = vulns.map((v) => row.compareValue(v));
                const differs = values.some((val) => val !== values[0]);
                return (
                  <TableRow key={row.label}>
                    <TableCell
                      sx={{
                        position: "sticky",
                        left: 0,
                        zIndex: 2,
                        bgcolor: differs ? diffBg : "background.paper",
                        fontWeight: 600,
                        color: "text.secondary",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.label}
                    </TableCell>
                    {vulns.map((v, i) => (
                      <TableCell
                        key={v.rowId ?? `${v.cve}-${i}`}
                        sx={{ bgcolor: differs ? diffBg : undefined, verticalAlign: "top" }}
                      >
                        {row.render(v)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Box>
    </Drawer>
  );
}
