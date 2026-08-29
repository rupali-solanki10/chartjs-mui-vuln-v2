// Centralized shared types for the app.
export type Vulnerability = {
    cve: string;
    severity?: string;
    cvss?: number;
    link?: string;
    description?: string;
    packageName?: string;
    packageVersion?: string;
    published?: string;
    fixDate?: string;
    status?: string;
    owner?: string;
    kaiStatus?: string;
    // riskFactors shape is variable across datasets; use unknown here
    riskFactors?: unknown;
    // optional exploitability indicator (number or short string)
    exploitability?: number | string;
    // Stable per-row identity within one image's vulnerability array,
    // assigned once by flattenVulns() (dataUtils.ts) from array position.
    // NOT part of the source data. Exists because `cve` is not a unique
    // key: the same CVE routinely appears multiple times in one image
    // against different packages (e.g. one Spring CVE flagged separately
    // for spring-web/spring-core/spring-expression) — checkbox selection,
    // Compare, and the detail-view link all need something that actually
    // identifies *this* row, not "any row with this CVE string".
    rowId?: number;
    [k: string]: unknown;
};

export type Metadata = {
    totalVulns?: number;
    criticalVulns?: number;
    highVulns?: number;
    mediumVulns?: number;
    lowVulns?: number;
    systemVulns?: number;
    userVulns?: number;
    [k: string]: unknown;
};

export type PortSpec = { port: string; protocol?: string };

export type Image = {
    name: string;
    version?: string;
    baseImage?: string;
    createTime?: string;
    vulnerabilities?: Vulnerability[];
    exposed?: boolean;
    exposedPorts?: PortSpec[];
    metadata?: Metadata;
    [k: string]: unknown;
};

export type FilterState = {
    severity?: string;
    owner?: string;
    // Both "Analysis" and "AI Analysis" can be active at once, so this is
    // always a list of kaiStatus values to exclude, never a single string.
    // (There's deliberately no single-value `kaiStatus` include filter
    // alongside this — that would let a user select "invalid - norisk" to
    // *show* while also excluding it via the Analysis button, silently
    // producing zero rows. Analysis/AI Analysis already cover this field.)
    excludeKaiStatus?: string[];
    text?: string;
    lastDays?: number;
    startDate?: string;
    endDate?: string;
};

// ---------------------------------------------------------------------------
// Manifest types: the small, always-loaded index over the whole ecosystem.
// Produced by scripts/prepare-data.mjs from the raw 300MB+ export. Contains
// no vulnerability arrays, so it's cheap to load on every app start.
// ---------------------------------------------------------------------------

export type ManifestGroup = {
    id: string;
    name: string;
    repoCount: number;
    imageCount: number;
    exposedCount: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    riskScore: number;
};

export type ManifestImage = {
    id: string;
    group: string;
    groupId: string;
    repo: string;
    repoId: string;
    name: string;
    version?: string;
    buildType?: string;
    exposed: boolean;
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
    riskScore: number;
};

export type SeverityTrendPoint = {
    month: string; // "YYYY-MM"
    critical: number;
    high: number;
    medium: number;
    low: number;
};

export type KaiStatusComposition = {
    /** Unreviewed / still active (kaiStatus is null/unset). */
    none: number;
    /** Cleared by manual review ("invalid - norisk"). */
    manual: number;
    /** Cleared by AI review ("ai-invalid-norisk"). */
    ai: number;
};

export type Manifest = {
    name: string;
    generatedAt: string;
    totals: {
        groups: number;
        repos: number;
        images: number;
        vulns: number;
        exposedImages: number;
        severity: { critical: number; high: number; medium: number; low: number };
    };
    groups: ManifestGroup[];
    images: ManifestImage[];
    charts: {
        riskFactorCounts: Record<string, number>;
        severityTrend: SeverityTrendPoint[];
        kaiStatusBySeverity: {
            critical: KaiStatusComposition;
            high: KaiStatusComposition;
            medium: KaiStatusComposition;
            low: KaiStatusComposition;
        };
    };
};

// Cross-fleet CVE index (public/data/cve-index.json) for ecosystem-wide
// search suggestions without loading every image.
export type CveIndexEntry = {
    cve: string;
    severity?: string;
    cvss?: number;
    affectedImages: number;
    packageNames: string[];
};
