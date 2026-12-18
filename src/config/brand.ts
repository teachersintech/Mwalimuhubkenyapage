import { buildAssetUrl } from '../lib/ecosystem.ts';

export const BRAND_CONFIG = {
  organisationName: 'Mwalimu Hub Kenya',
  /**
   * Drop the supplied official Mwalimu Hub logo file in `/public/assets/`
   * and update this path, or configure `logoUrl` dynamically in Administration Settings.
   */
  configuredLogoAssetPath:
    import.meta.env.VITE_BRAND_LOGO_URL || '/assets/mwalimu-hub-logo-horizontal.png',
  defaultHorizontalLogoPath: '/assets/mwalimu-hub-logo-horizontal.png',
  defaultHorizontalLogoDarkPath: '/assets/mwalimu-hub-logo-horizontal-dark.png',
  reservedAssetDirectory: '/public/assets/',
} as const;

export function resolveLocalBrandAsset(path: string): string {
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  if (path.startsWith('/assets/')) return buildAssetUrl(path);
  return path;
}

export function resolveBrandLogoUrl(settingsLogoUrl?: string): string | undefined {
  const fromSettings = settingsLogoUrl?.trim();
  if (fromSettings) return resolveLocalBrandAsset(fromSettings);

  const fromConfig = BRAND_CONFIG.configuredLogoAssetPath.trim();
  if (fromConfig) return resolveLocalBrandAsset(fromConfig);

  return undefined;
}
