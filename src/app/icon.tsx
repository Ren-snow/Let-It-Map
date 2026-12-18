import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/ui/AppIcon";

/** The tab icon, plus the larger sizes the web manifest points at. */
const SIZES = [
  { id: "32", size: 32, rounded: true },
  { id: "192", size: 192, rounded: false },
  { id: "512", size: 512, rounded: false },
];

export function generateImageMetadata() {
  return SIZES.map(({ id, size }) => ({
    id,
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const requested = await id;
  const { size, rounded } = SIZES.find((entry) => entry.id === requested) ?? SIZES[0];

  return new ImageResponse(<AppIcon size={size} rounded={rounded} />, {
    width: size,
    height: size,
  });
}
