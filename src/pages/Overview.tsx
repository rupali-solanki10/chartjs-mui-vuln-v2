import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import SettingsIcon from "@mui/icons-material/Settings";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { useManifest } from "../api/hooks";
import { usePreferences } from "../context/usePreferences";
import { SEVERITY_COLORS, FONT_MONO } from "../theme";
import type { ManifestImage } from "../types";
import TriageCompositionChart from "../components/TriageCompositionChart";

const SEV_COLORS = SEVERITY_COLORS;

function SeverityRail({ img }: { img: ManifestImage }) {
  const total = img.total || 1;
  return (
    <Box sx={{ display: "flex", height: 8, borderRadius: 1, overflow: "hidden", minWidth: 120 }}>
      {(["critical", "high", "medium", "low"] as const).map((k) =>
        img[k] > 0 ? (
          <Box
            key={k}
            sx={{ width: `${(img[k] / total) * 100}%`, bgcolor: SEV_COLORS[k] }}
            title={`${k}: ${img[k]}`}
          />
        ) : null,
      )}
    </Box>
  );
}

export default function Overview() {
  const { data: manifest, isLoading: loading, error } = useManifest();
  const { preferences } = usePreferences();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [sortKey, setSortKey] = useState<keyof ManifestImage>("riskScore");

  const filtered = useMemo(() => {
    const images = manifest?.images ?? [];
    const q = query.trim().toLowerCase();
    return images
      .filter((img) => !groupFilter || img.groupId === groupFilter)
      .filter(
        (img) =>
          !q ||
          img.name.toLowerCase().includes(q) ||
          img.repo.toLowerCase().includes(q) ||
          img.group.toLowerCase().includes(q),
      )
      .sort((a, b) => (b[sortKey] as number) - (a[sortKey] as number));
  }, [manifest, query, groupFilter, sortKey]);

  const parentRef = useRef<HTMLDivElement>(null);
  const rowHeight = preferences.density === "compact" ? 40 : 56;
  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
  });

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !manifest) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">
          Failed to load ecosystem data{error ? `: ${error.message}` : ""}. Run{" "}
          <code>npm run prepare-data -- &lt;path-to-ui_demo.json&gt;</code> to
          generate <code>public/data/manifest.json</code>, then reload.
        </Alert>
      </Container>
    );
  }

  const t = manifest.totals;

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Vulnerability Visualizer
          </Typography>
          <Typography variant="body2">{manifest.name} ecosystem</Typography>
          <Tooltip title="Preferences">
            <IconButton color="inherit" component={RouterLink} to="/preferences" sx={{ ml: 1 }}>
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 3, mb: 4 }}>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  Images
                </Typography>
                <Typography variant="h5">{t.images.toLocaleString()}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {t.groups} groups · {t.repos} repos
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  Total findings
                </Typography>
                <Typography variant="h5">{t.vulns.toLocaleString()}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card
              sx={{
                bgcolor: (theme) =>
                  theme.palette.mode === "dark" ? "#3B1315" : "#FCEBEB",
                borderColor: (theme) =>
                  theme.palette.mode === "dark" ? "#7F1D1D" : undefined,
              }}
            >
              <CardContent>
                <Typography
                  variant="body2"
                  sx={{ color: (theme) => (theme.palette.mode === "dark" ? "#FCA5A5" : "#791F1F") }}
                >
                  Critical
                </Typography>
                <Typography
                  variant="h5"
                  sx={{ color: (theme) => (theme.palette.mode === "dark" ? "#FCA5A5" : "#791F1F") }}
                >
                  {t.severity.critical.toLocaleString()}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  Exposed images
                </Typography>
                <Typography variant="h5">{t.exposedImages.toLocaleString()}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {((t.exposedImages / t.images) * 100).toFixed(0)}% of fleet
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Severity distribution / risk factors / trend already exist once,
            per-image, on Dashboard.tsx — an identical fleet-wide copy of
            those same three chart types used to live here too, which was
            redundant rather than a distinct chart. The one visualization
            that only makes sense at fleet scale (kaiStatus review volume
            is only meaningfully comparable in aggregate, not per image)
            is kept: the AI vs. manual triage composition. */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  AI vs. manual triage, by severity
                </Typography>
                <TriageCompositionChart manifest={manifest} />
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box display="flex" gap={2} mb={2} flexWrap="wrap">
          <TextField
            size="small"
            label="Search images, repos, groups"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ minWidth: 260 }}
          />
          <TextField
            size="small"
            select
            label="Group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="">All groups ({manifest.groups.length})</MenuItem>
            {manifest.groups.map((g) => (
              <MenuItem key={g.id} value={g.id}>
                {g.name} ({g.imageCount})
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            select
            label="Sort by"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as keyof ManifestImage)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="riskScore">Risk score</MenuItem>
            <MenuItem value="total">Total findings</MenuItem>
            <MenuItem value="critical">Critical count</MenuItem>
          </TextField>
        </Box>

        <Card>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr 100px 140px 90px 80px",
              gap: 2,
              px: 2,
              py: 1,
              bgcolor: "action.hover",
              fontSize: 12,
              color: "text.secondary",
              fontWeight: 600,
            }}
          >
            <span>Image</span>
            <span>Group / repo</span>
            <span>Findings</span>
            <span>Severity mix</span>
            <span>Risk</span>
            <span>Exposed</span>
          </Box>

          <Box ref={parentRef} sx={{ height: 560, overflow: "auto", position: "relative" }}>
            <Box sx={{ height: virtualizer.getTotalSize(), position: "relative" }}>
              {virtualizer.getVirtualItems().map((row) => {
                const img = filtered[row.index];
                return (
                  <Box
                    key={img.id}
                    onClick={() => navigate(`/image/${img.id}`)}
                    sx={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: row.size,
                      transform: `translateY(${row.start}px)`,
                      display: "grid",
                      gridTemplateColumns: "2fr 1fr 100px 140px 90px 80px",
                      gap: 2,
                      alignItems: "center",
                      px: 2,
                      borderBottom: "1px solid rgba(224,224,224,1)",
                      cursor: "pointer",
                      "&:hover": { bgcolor: "action.hover" },
                    }}
                  >
                    <Box sx={{ overflow: "hidden" }}>
                      <Typography variant="body2" noWrap sx={{ fontFamily: FONT_MONO, fontSize: "0.82rem" }}>
                        {img.name}
                        {img.version ? `:${img.version}` : ""}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {img.group} / {img.repo}
                    </Typography>
                    <Typography variant="body2">{img.total}</Typography>
                    <SeverityRail img={img} />
                    <Typography variant="body2">{img.riskScore}</Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: img.exposed ? "#f97316" : "text.secondary" }}
                    >
                      {img.exposed ? "exposed" : "closed"}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Card>
      </Container>
    </>
  );
}
