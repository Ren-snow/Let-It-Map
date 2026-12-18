import { LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import * as tagService from "@/server/tag/service";
import { SignInButton } from "@/features/auth";
import { MapProvider } from "@/components/map/MapProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";
import { CreatePostFlow } from "../components/CreatePostFlow";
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
  const [initialPlace, session, tags] = await Promise.all([
    searchParams.then(readPlace),
    auth(),
    tagService.list(),
  ]);

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <h1 className="mb-8 font-serif text-3xl tracking-tight">Create a Post</h1>

      {session?.user ? (
        <MapProvider>
          <CreatePostFlow initialPlace={initialPlace} tags={tags} />
        </MapProvider>
      ) : (
        /* The page is public; the API is what actually rejects anonymous writes. */
        <EmptyState
          icon={LogIn}
          message="Sign in to share a place"
          action={<SignInButton />}
        />
      )}
    </div>
  );
}
