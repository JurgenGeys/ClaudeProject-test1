/** Sizes of the icons in pixels: iOS uses 180 (apple-touch-icon), the manifest 192 and 512. */
export const APP_ICON_SIZES = [180, 192, 512] as const;

export function appIconPath(size: (typeof APP_ICON_SIZES)[number]): string {
  return `/apple-icon/${size}`;
}
