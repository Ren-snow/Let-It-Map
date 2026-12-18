import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/ui/AppIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** For "Add to Home Screen" on iOS, which rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(<AppIcon size={180} rounded={false} />, size);
}
