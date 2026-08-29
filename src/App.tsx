import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { useManifest } from "./api/hooks";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Backdrop from "@mui/material/Backdrop";
import Container from "@mui/material/Container";
import Alert from "@mui/material/Alert";

// Route-level code splitting: each page ships as its own chunk instead of
// one bundle, and is only fetched when the user actually navigates to it.
const Overview = lazy(() => import("./pages/Overview"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const VulnDetail = lazy(() => import("./pages/VulnDetail"));
const Preferences = lazy(() => import("./pages/Preferences"));

function RouteFallback() {
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
      <CircularProgress />
    </Box>
  );
}

export default function App() {
  // Pulling the manifest here (in addition to wherever else it's used,
  // e.g. Overview.tsx) is intentional and cheap — React Query dedupes
  // identical in-flight/cached queries automatically, so this doesn't
  // cause a second network request. It just gives App.tsx a top-level
  // loading/error gate without needing a Context to share that state.
  const { isLoading, error } = useManifest();

  if (error) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">
          Failed to load ecosystem manifest: {error.message}. Run{" "}
          <code>npm run prepare-data</code> to generate{" "}
          <code>public/data/manifest.json</code>, then reload.
        </Alert>
      </Container>
    );
  }

  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/image/:imageId" element={<Dashboard />} />
          <Route path="/image/:imageId/vuln/:cve" element={<VulnDetail />} />
          <Route path="/preferences" element={<Preferences />} />
        </Routes>
      </Suspense>

      {/* Manifest is small (~300KB) so this is brief even over a real
          network call — a real spinner, not a stand-in for parsing the
          whole 300MB+ dataset like the original implementation. */}
      <Backdrop open={isLoading} sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Box display="flex" alignItems="center" gap={2}>
          <CircularProgress color="inherit" />
          <div>Loading ecosystem index…</div>
        </Box>
      </Backdrop>
    </>
  );
}
