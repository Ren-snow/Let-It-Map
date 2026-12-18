export { auth as proxy } from "@/lib/auth";

export const config = {
  // Icons and the manifest are fetched by the browser on every visit and
  // depend on no session, so they skip the lookup.
  matcher: [
    "/((?!_next/static|_next/image|icon|apple-icon|manifest.webmanifest).*)",
  ],
};
