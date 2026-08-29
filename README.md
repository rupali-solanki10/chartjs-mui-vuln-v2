# Vulnerability Visualizer

A React + TypeScript dashboard for browsing security vulnerabilities across a
container registry ecosystem: 1,030 images, 45 groups, 740 repos, and 236,656
individual vulnerability findings, sourced from a single ~370MB JSON export.

## Quick start

```bash
npm install
npm run prepare-data -- /path/to/ui_demo.json   # or omit the path to fetch the default dataset
npm run dev
```

Open `http://localhost:5173`. That's the whole setup — no backend process to
start, no environment variables required.

## What this actually does

The raw dataset is too large to load in a browser tab as-is (see
[Architecture](#architecture) below). `npm run prepare-data` runs once,
locally, and chunks it into:

- `public/data/manifest.json` — every group/repo/image plus severity
  roll-ups and pre-aggregated fleet-wide chart data (~325KB)
- `public/data/images/<id>.json` — one file per image with its full
  vulnerability list, fetched only when that image is opened (~230KB avg,
  1,030 files)
- `public/data/cve-index.json` — every distinct CVE across the fleet, for
  search suggestions (~310KB)

The app then runs entirely off these small files via React Query — no
server, nothing to deploy but a static site.

## Features

- **Ecosystem overview** — fleet-wide KPIs and a triage composition view
  (see below), plus a searchable, sortable, virtualized list of all 1,030
  images
- **Per-image dashboard** — severity distribution, risk factor frequency,
  and a trend-over-time chart, plus a filterable, virtualized vulnerability
  table (defaults to sorting by CVSS, not CVE id, so the highest-risk
  findings surface first) and a critical watchlist (see below)
- **Search** — live suggestions combining the currently open image's own
  findings with an ecosystem-wide CVE search, as you type
- **Filtering** — severity, port, owner, KAI status, and date range, all
  URL-synced so a filtered view is bookmarkable and survives a reload
- **Analysis / AI Analysis** — two independent toggles that filter out
  findings marked `invalid - norisk` (manual review) and `ai-invalid-norisk`
  (AI review) respectively — combinable, not mutually exclusive
- **Comparison** — select multiple findings and compare them side by side
  in an aligned table
- **Export** — download the currently filtered/sorted table as CSV
- **Preferences** — theme (light/dark/system) and table density, persisted
  to `localStorage`

### The triage composition chart

The assignment asked for a visualization of the relationship between AI and
manual analysis. An early version of this sketched it as a Venn diagram —
two circles, an overlap for "agreement." That doesn't actually fit the data:
`kaiStatus` is a single field per finding, not two independent judgments
that could both apply to the same finding, so there's no overlap to measure.

What the data actually supports — and what `TriageCompositionChart.tsx`
shows — is a composition breakdown **by severity**: how much of each
severity tier is unreviewed vs. cleared by a human vs. cleared by the model.
The real number worth knowing: AI review clears only 2 of 1,773 critical
findings fleet-wide, versus 356 cleared by manual review — the model is
conspicuously conservative on the highest-severity tier, which is worth
seeing directly rather than inferring from a table. This is fleet-wide only
(not duplicated per-image) — kaiStatus review volume is only meaningfully
comparable in aggregate.

### The critical watchlist

The assignment separately asked for "an original approach to highlighting
the most critical vulnerabilities after filtering." `VulnTable` already
defaults to CVSS-descending, but that's still just a table row at the top
of a list. `CriticalWatchlist.tsx` instead ranks the currently-filtered
vulnerabilities by a composite risk score (severity + CVSS + an exploit
signal read from `riskFactors` + risk-factor count, with a penalty for
anything kaiStatus already cleared) and renders each as a ring-gauge row —
a genuinely different UI element, not a restyled sort order.

## Architecture

The short version — see [`Component_Architecture_and_Data_Flow.html`](./Component_Architecture_and_Data_Flow.html)
for the full reasoning behind each decision:

- **Data**: chunked at build time (`scripts/prepare-data.mjs`), never loaded
  whole in the browser. The original version of this app fetched and parsed
  the entire 370MB file in the browser on every load, which is why it could
  only ever display one hardcoded image — this is the fix for that.
- **State**: React Query for fetched data (manifest, images, CVE search),
  React Context for client-only preferences, the URL for filter state —
  each kind of state uses the tool actually suited to it.
- **Rendering**: virtualized tables/lists (`@tanstack/react-virtual`),
  route-level code splitting (`React.lazy`/`Suspense`).

## Scripts

```bash
npm run dev              # Vite dev server, http://localhost:5173
npm run build             # tsc -b && vite build
npm run preview            # serve the production build locally
npm run lint
npm run prepare-data       # regenerate public/data/* from the raw JSON export
```

## Deploying

Static deploy (Vercel or any static host) — `vercel.json` is already
configured: it fetches the dataset and builds during the deploy itself, no
manual data-prep step required. Vercel's free/Hobby tier has a total
deployment size limit (~250MB) — if the generated `public/data/` gets
close to that, set `VITE_DATA_BASE_URL` (see `src/vite-env.d.ts`) to host
those files externally instead.

## Tech stack

React 18, TypeScript, Vite, React Router, MUI, Chart.js (`react-chartjs-2`),
`@tanstack/react-query`, `@tanstack/react-virtual`.
