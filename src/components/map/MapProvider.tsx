"use client";

import { APIProvider } from "@vis.gl/react-google-maps";

/** Everything under @/components/map needs this above it. */
export function MapProvider({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set");

  return <APIProvider apiKey={apiKey}>{children}</APIProvider>;
}
