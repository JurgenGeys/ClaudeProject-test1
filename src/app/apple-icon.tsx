import { ImageResponse } from "next/og";

import { APP_COLORS, getAppInitial } from "@/lib/offline/app-identity";
import { APP_ICON_SIZES } from "@/lib/offline/icons";

/**
 * The temporary app icons: the first letter of the app name on the primary color. The file name
 * makes Next.js add the `apple-touch-icon` links; the manifest uses the same images.
 */

export function generateImageMetadata() {
  return APP_ICON_SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function AppIcon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: APP_COLORS.primary,
        color: APP_COLORS.primaryForeground,
        fontSize: size * 0.6,
      }}
    >
      {getAppInitial()}
    </div>,
    { width: size, height: size },
  );
}
