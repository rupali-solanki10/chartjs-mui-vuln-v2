import { useParams, useSearchParams, Link as RouterLink } from "react-router-dom";
import Container from "@mui/material/Container";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useImageData } from "../context/dataLoader";
import SeverityChip from "../components/SeverityChip";
import { FONT_MONO } from "../theme";
import { flattenVulns } from "../utils/dataUtils";

export default function VulnDetail() {
  const { imageId, cve } = useParams<{ imageId: string; cve: string }>();
  const [searchParams] = useSearchParams();
  const { image, loading } = useImageData(imageId);

  // The same CVE routinely appears more than once in one image, flagged
  // separately per affected package (see rowId's comment in types.ts) —
  // `?pkg=&ver=` (added by every link into this route — VulnTable,
  // CriticalWatchlist) disambiguates *which* of those findings to show.
  // Falls back to the first cve match when they're absent, so an old
  // bookmarked/shared link without them still resolves to something.
  const pkg = searchParams.get("pkg");
  const ver = searchParams.get("ver");
  const vulns = flattenVulns(image);
  const decodedCve = cve ? decodeURIComponent(cve) : undefined;
  const vuln = decodedCve
    ? (pkg || ver
        ? vulns.find(
            (v) =>
              v.cve === decodedCve &&
              (v.packageName ?? "") === (pkg ?? "") &&
              (v.packageVersion ?? "") === (ver ?? ""),
          )
        : undefined) ?? vulns.find((v) => v.cve === decodedCve)
    : undefined;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="40vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container sx={{ mt: 3 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Button component={RouterLink} to={`/image/${imageId}`} variant="outlined">
          ← Back
        </Button>
        <Chip label={cve ? decodeURIComponent(cve) : "Unknown CVE"} />
      </Stack>

      {!vuln ? (
        <Typography>No vulnerability found for {cve}</Typography>
      ) : (
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="h6" sx={{ fontFamily: FONT_MONO, fontWeight: 500 }}>
                {vuln.cve}
              </Typography>
              <SeverityChip severity={vuln.severity} />
            </Stack>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              CVSS: {vuln.cvss ?? "—"} • Owner: {vuln.owner}
              {vuln.kaiStatus ? ` • Status: ${vuln.kaiStatus}` : ""}
            </Typography>

            <Typography variant="body2" sx={{ mt: 1 }}>
              {vuln.description}
            </Typography>

            {Array.isArray(vuln.riskFactors) || (vuln.riskFactors && typeof vuln.riskFactors === "object") ? (
              <Box sx={{ mt: 2, display: "flex", gap: 1, flexWrap: "wrap" }}>
                {(Array.isArray(vuln.riskFactors)
                  ? (vuln.riskFactors as string[])
                  : Object.keys(vuln.riskFactors as Record<string, unknown>)
                ).map((f) => (
                  <Chip key={f} label={f} size="small" variant="outlined" />
                ))}
              </Box>
            ) : null}

            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Package:
              </Typography>
              <Typography variant="body2">
                {vuln.packageName} {vuln.packageVersion}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Published:
              </Typography>
              <Typography variant="body2">{vuln.published || "—"}</Typography>
              <Typography variant="caption" color="text.secondary">
                Fix:
              </Typography>
              <Typography variant="body2">{vuln.fixDate || vuln.status || "—"}</Typography>
            </Stack>

            {vuln.link && (
              <Typography sx={{ mt: 2 }}>
                <Link href={String(vuln.link)} target="_blank" rel="noreferrer">
                  Official advisory
                </Link>
              </Typography>
            )}
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
