import { useMemo, useState } from "react";
import { useParams, useNavigate, Link as RouterLink } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { useImageData } from "../context/dataLoader";
import SeverityChart from "../components/SeverityChart";
import VulnTable from "../components/VulnTable";
import TimeSeriesChart from "../components/TimeSeriesChart";
import FilterControls from "../components/FilterControls";
import SearchAutocomplete from "../components/SearchAutocomplete";
import RiskFactorsChart from "../components/RiskFactorsChart";
import CriticalWatchlist from "../components/CriticalWatchlist";
import AnalysisToggle from "../components/AnalysisToggle";
import {
  flattenVulns,
  groupByOwnerAndSeverity,
  aggregateSeverityCounts,
} from "../utils/dataUtils";
import { useFilteredVulns } from "../utils/useFilteredVulns";
import { useUrlFilterState } from "../utils/useUrlFilterState";
import { usePreferences } from "../context/usePreferences";
import type { Vulnerability } from "../types";
import FilterSummary from "../components/FilterSummary";
import Grow from "@mui/material/Grow";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SettingsIcon from "@mui/icons-material/Settings";
import ComparisonDrawer from "../components/ComparisonDrawer";
import { FONT_MONO } from "../theme";

export default function Dashboard() {
  const { imageId } = useParams<{ imageId: string }>();
  const navigate = useNavigate();
  const { image, loading, error } = useImageData(imageId);
  const { preferences } = usePreferences();

  // Filters live in the URL query string (see useUrlFilterState) rather than
  // local component state, so a filtered/searched view is bookmarkable,
  // shareable, and survives a page reload.
  const [filters, setFilters] = useUrlFilterState();
  const vulns = useMemo(() => flattenVulns(image), [image]);

  const owners = useMemo(() => groupByOwnerAndSeverity(vulns).owners, [vulns]);
  const filteredVulns = useFilteredVulns(vulns, filters);

  // Computed once each here and reused by both SeverityChart (needs the
  // criticalVulns/highVulns/... Metadata shape) and FilterSummary's
  // severity-segmented bar (needs total vs. filtered per severity, to show
  // which severities the active filters are actually hitting).
  const filteredSeverityCounts = useMemo(
    () => aggregateSeverityCounts(filteredVulns),
    [filteredVulns],
  );
  const totalSeverityCounts = useMemo(() => aggregateSeverityCounts(vulns), [vulns]);
  const severityFromFiltered = useMemo(
    () => ({
      criticalVulns: filteredSeverityCounts.critical || 0,
      highVulns: filteredSeverityCounts.high || 0,
      mediumVulns: filteredSeverityCounts.medium || 0,
      lowVulns: filteredSeverityCounts.low || 0,
    }),
    [filteredSeverityCounts],
  );

  const totalCount = vulns.length;
  const filteredCount = filteredVulns.length;

  // The single source of truth for which rows are selected — passed down
  // to VulnTable as a controlled prop rather than letting it own this
  // state internally, so removing an item from ComparisonDrawer (its "×"
  // per column) also unchecks that row in the table instead of the two
  // drifting out of sync. Keyed by rowId, not cve — the same CVE routinely
  // appears more than once in one image against different packages, so a
  // CVE string can't identify which specific row was selected (see rowId's
  // comment in types.ts).
  const [compareSelectedRowIds, setCompareSelectedRowIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const getVulnByRowId = (id: number) => vulns.find((v) => v.rowId === id);
  const selectedVulns = compareSelectedRowIds
    .map((id) => getVulnByRowId(id))
    .filter((v): v is Vulnerability => Boolean(v));

  const excludeSet = new Set(filters.excludeKaiStatus ?? []);
  const toggleExclude = (status: string) => {
    const current = new Set(filters.excludeKaiStatus ?? []);
    if (current.has(status)) current.delete(status);
    else current.add(status);
    setFilters({ ...filters, excludeKaiStatus: Array.from(current) });
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !image) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">
          Failed to load image {imageId}
          {error ? `: ${error}` : ""}.
        </Alert>
        <Button sx={{ mt: 2 }} startIcon={<ArrowBackIcon />} component={RouterLink} to="/">
          Back to overview
        </Button>
      </Container>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Button
            color="inherit"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/")}
            sx={{ mr: 2 }}
          >
            Overview
          </Button>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Vulnerability Visualizer
          </Typography>
          <Typography variant="body2" sx={{ mr: 2 }}>
            {image.name}
          </Typography>
          <Tooltip title="Preferences">
            <IconButton color="inherit" component={RouterLink} to="/preferences">
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 3 }}>
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="h6" sx={{ fontFamily: FONT_MONO, fontWeight: 500 }}>
                {image.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Base: {image.baseImage} • Created: {image.createTime}
              </Typography>
            </Box>
            <Box textAlign="right">
              <Typography variant="body2">Exposed: {image.exposed ? "yes" : "no"}</Typography>
              <Typography variant="body2">
                Ports:{" "}
                {(image.exposedPorts || [])
                  .map((p: { port?: string | number } = {}) => String(p.port ?? ""))
                  .filter((s) => s !== "")
                  .join(", ")}
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Box mb={2}>
          <Box display="flex" gap={2} alignItems="center" justifyContent="space-between" flexWrap="wrap">
            <FilterControls
              owners={owners}
              value={filters}
              onChange={(v) => setFilters(v)}
              onClear={() => setFilters({})}
              searchSlot={
                <SearchAutocomplete
                  value={filters.text || ""}
                  onChange={(text) => setFilters({ ...filters, text })}
                  localVulns={vulns}
                />
              }
            />

            <Stack direction="row" spacing={1} alignItems="center">
              <AnalysisToggle vulns={vulns} excludeSet={excludeSet} onToggle={toggleExclude} />
            </Stack>
          </Box>
          <Box sx={{ my: 2 }}>
            <Grow in={true} key={JSON.stringify(filters)} timeout={300}>
              <div>
                <FilterSummary
                  total={totalCount}
                  filtered={filteredCount}
                  activeFilters={filters}
                  totalBySeverity={totalSeverityCounts}
                  filteredBySeverity={filteredSeverityCounts}
                />
              </div>
            </Grow>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Critical watchlist
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
                  Top {Math.min(5, filteredCount)} of {filteredCount} filtered findings, ranked by a
                  composite risk score (severity + CVSS + exploitability + risk factors) — not just
                  the top rows of the table below.
                </Typography>
                <CriticalWatchlist vulns={filteredVulns} imageId={imageId!} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Severity breakdown
                </Typography>
                <SeverityChart metadata={severityFromFiltered} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Risk factors frequency
                </Typography>
                <RiskFactorsChart vulns={filteredVulns} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={12}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Vulnerabilities over time
                </Typography>
                <TimeSeriesChart vulns={filteredVulns} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Vulnerabilities (filtered)
                </Typography>
                <VulnTable
                  vulnerabilities={filteredVulns}
                  imageId={imageId!}
                  density={preferences.density}
                  selectedRowIds={compareSelectedRowIds}
                  onSelectionChange={setCompareSelectedRowIds}
                  onRequestCompare={() => setCompareOpen(true)}
                />
                <ComparisonDrawer
                  open={compareOpen}
                  onClose={() => setCompareOpen(false)}
                  vulns={selectedVulns}
                  onRemove={(rowId) =>
                    setCompareSelectedRowIds((ids) => ids.filter((id) => id !== rowId))
                  }
                />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
