/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Base URL to fetch public/data/* from. Defaults to "/data" (same-origin,
   * i.e. shipped as part of this deployment). Set to an external URL (e.g.
   * a Vercel Blob store, S3, or Cloudflare R2 bucket) when the generated
   * dataset is too large for the hosting platform's static deployment
   * limits — see the Deploying section in README.md.
   */
  readonly VITE_DATA_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
