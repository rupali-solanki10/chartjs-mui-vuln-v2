import { useImage } from "../api/hooks";

/**
 * Was a hand-rolled fetch + Map-cache hook reading public/data/images/<id>.json
 * directly. Now a thin wrapper around React Query's useImage() (see
 * api/hooks.ts), so Dashboard.tsx and VulnDetail.tsx get the same
 * {image, loading, error} shape without needing to know that the fetching/
 * caching underneath changed.
 */
export function useImageData(imageId: string | undefined) {
  const { data, isLoading, error } = useImage(imageId);
  return {
    image: data ?? null,
    loading: isLoading,
    error: error ? error.message : null,
  };
}
