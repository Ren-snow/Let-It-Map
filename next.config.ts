import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Every screen here is dynamic, and Next keeps none of them on the client
    // by default, so each tab switch asked the server for the screen again.
    // Thirty seconds lets Map → Posts → Map come straight back from memory.
    // Writes call router.refresh(), which empties this cache, so nobody waits
    // thirty seconds to see their own change.
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
