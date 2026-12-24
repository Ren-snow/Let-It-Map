"use client";

import { useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { buttonClass } from "@/components/ui/Button";
import { radius } from "@/components/ui/tokens";

function StreetView({ lat, lng }: { lat: number; lng: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const map = useMap();
  const streetViewLib = useMapsLibrary("streetView");

  useEffect(() => {
    if (!containerRef.current || !streetViewLib || !map) return;

    const panorama = new streetViewLib.StreetViewPanorama(containerRef.current, {
      position: { lat, lng },
      pov: { heading: 0, pitch: 0 },
      zoom: 1,
      addressControl: false,
      fullscreenControl: false,
    });

    const service = new streetViewLib.StreetViewService();
    service.getPanorama(
      { location: { lat, lng }, radius: 500 },
      (data, status) => {
        if (status === streetViewLib.StreetViewStatus.OK && data?.location?.latLng) {
          panorama.setPosition(data.location.latLng);
        } else {
          containerRef.current?.setAttribute("data-no-streetview", "true");
        }
      }
    );

    return () => {
      panorama.setVisible(false);
    };
  }, [lat, lng, streetViewLib, map]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className={`h-full w-full ${radius.control}`} />
      <div className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-surface-alt text-sm text-muted opacity-0 transition-opacity [:has([data-no-streetview])>&]:opacity-100 ${radius.control}`}>
        Street View is not available for this location
      </div>
    </div>
  );
}

/**
 * Street View on request. A panorama is billed each time one loads, and at
 * 5,000 free a month it is the smallest allowance the map draws on, so the
 * sheet offers it instead of loading one for every place it shows. Key it by
 * place so the next place starts closed again.
 */
export function StreetViewPreview({ lat, lng }: { lat: number; lng: number }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={buttonClass({ variant: "outline", size: "sm", className: "w-full" })}
      >
        <Eye className="h-4 w-4" />
        Show Street View
      </button>
    );
  }

  return (
    <div className={`h-44 overflow-hidden ${radius.control}`}>
      <StreetView lat={lat} lng={lng} />
    </div>
  );
}
