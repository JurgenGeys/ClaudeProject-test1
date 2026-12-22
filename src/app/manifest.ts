import type { MetadataRoute } from "next";

import { APP_COLORS, getAppName } from "@/lib/offline/app-identity";
import { appIconPath } from "@/lib/offline/icons";

/** Web app manifest (design offline 8.2): lets a technician put the app on the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  const name = getAppName();
  return {
    name,
    short_name: name,
    lang: "nl",
    start_url: "/my-tasks",
    scope: "/",
    display: "standalone",
    theme_color: APP_COLORS.primary,
    background_color: APP_COLORS.background,
    icons: [
      { src: appIconPath(192), sizes: "192x192", type: "image/png" },
      { src: appIconPath(512), sizes: "512x512", type: "image/png" },
    ],
  };
}
