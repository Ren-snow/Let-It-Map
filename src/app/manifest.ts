import type { MetadataRoute } from "next";
import { ICON_BACKGROUND } from "@/components/ui/AppIcon";

/**
 * Lets the app be added to a home screen and open full screen, which is the
 * shape the (app) shell — map, sheet and tab bar — was built for.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Let It Map",
    short_name: "Let It Map",
    description: "Pin Beatles places on the map and share your stories.",
    start_url: "/",
    display: "standalone",
    background_color: ICON_BACKGROUND,
    // The page's own colour, so the status bar reads as part of the screen
    // rather than as a band of accent above it.
    theme_color: ICON_BACKGROUND,
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
