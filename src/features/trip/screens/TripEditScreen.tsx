import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import * as tripService from "@/server/trip/service";
import { MapProvider } from "@/components/map/MapProvider";
import { page } from "@/components/ui/tokens";
import { TripEditor } from "../components/TripEditor";
import { DeleteTripButton } from "../components/DeleteTripButton";

export type TripEditScreenProps = {
  params: Promise<{ id: string }>;
};

/** The owner's alone. Anyone else gets the same 404 as a trip that is not there. */
export async function TripEditScreen({ params }: TripEditScreenProps) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const viewerId = session?.user?.id;
  const trip = await tripService.get(id, viewerId);

  if (!trip || trip.userId !== viewerId) notFound();

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <div className="flex items-center justify-between gap-4">
        <Link
          href={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Trip
        </Link>
        <DeleteTripButton tripId={trip.id} />
      </div>

      <h1 className="mt-6 font-serif text-3xl tracking-tight">Edit trip</h1>

      <div className="mt-8">
        {/* The place search inside needs the Maps provider above it. */}
        <MapProvider>
          <TripEditor
            tripId={trip.id}
            initialTitle={trip.title}
            initialDescription={trip.description}
            initialStops={trip.stops}
          />
        </MapProvider>
      </div>
    </div>
  );
}
