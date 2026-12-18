/**
 * Deployment-path helpers. The game can be served from a sub-path, so root-relative public asset
 * paths are resolved against Vite's BASE_URL.
 */

/** Vite base path ('/' in dev and tests). */
export function viteBaseUrl(): string {
  try {
    const base = import.meta.env?.BASE_URL;
    return typeof base === 'string' && base.length > 0 ? base : '/';
  } catch {
    return '/';
  }
}

/** Resolves a root-relative public asset path ("/models/x.glb") against the deployment base. */
export function publicAssetUrl(path: string, base: string = viteBaseUrl()): string {
  if (!path.startsWith('/') || path.startsWith('//')) {
    return path;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${path.slice(1)}`;
}
