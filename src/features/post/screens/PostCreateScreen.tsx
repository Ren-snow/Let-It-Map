import { LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import { CreatePostFlow } from "../components/CreatePostFlow";
import { MapProvider } from "@/components/map/MapProvider";
import { SignInButton } from "@/features/auth";
import type { PlaceDetails } from "@/types/common";

export type PostCreateScreenProps = {
  searchParams: Promise<PlaceParams>;
};

type PlaceParams = {
  placeId?: string;
  name?: string;
  address?: string;
  lat?: string;
  lng?: string;
};

/** "Post here" on the map sheet arrives with the place already chosen. */
function readPlace(params: PlaceParams): PlaceDetails | null {
  const { placeId, name, address, lat, lng } = params;
  if (!placeId || !name || !lat || !lng) return null;

  const latitude = Number(lat);
  const longitude = Number(lng);
  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;

  return { placeId, name, address: address ?? "", lat: latitude, lng: longitude };
}

export async function PostCreateScreen({ searchParams }: PostCreateScreenProps) {
  const [initialPlace, session] = await Promise.all([
    searchParams.then(readPlace),
    auth(),
  ]);
  const user = session?.user;

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="mb-8 font-serif text-3xl tracking-tight">Create a Post</h1>

      {user ? (
        <MapProvider>
          <CreatePostFlow initialPlace={initialPlace} />
        </MapProvider>
      ) : (
        /* The page is public; the API is what actually rejects anonymous writes. */
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface py-16">
          <LogIn className="h-10 w-10 text-faint" />
          <p className="text-sm text-muted">Sign in to share a place</p>
          <div className="mt-2">
            <SignInButton />
          </div>
        </div>
      )}
    </div>
  );
}
