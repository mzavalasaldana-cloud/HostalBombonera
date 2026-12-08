"use client";

import dynamic from "next/dynamic";
import { GOOGLE_MAPS_DIRECT_URL, GOOGLE_MAPS_EMBED_URL } from "@/lib/public-constants";

const DynamicRouteMap = dynamic(
  () => import("@/components/public/route-map").then((m) => m.RouteMap),
  { ssr: false }
);

export function HostelLocationMap({
  lat,
  lng,
  hostelName,
  isEn = false,
  heightClass = "h-80",
}: {
  lat: number | null;
  lng: number | null;
  hostelName: string;
  isEn?: boolean;
  heightClass?: string;
}) {
  if (lat !== null && lng !== null) {
    return (
      <DynamicRouteMap
        lat={lat}
        lng={lng}
        hostelName={hostelName}
        googleMapsUrl={GOOGLE_MAPS_DIRECT_URL}
        isEn={isEn}
        heightClass={heightClass}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs">
      <iframe
        title={
          isEn
            ? `Location map of ${hostelName} in Chepén`
            : `Mapa de ubicación de ${hostelName} en Chepén`
        }
        src={GOOGLE_MAPS_EMBED_URL}
        className={`w-full border-0 ${heightClass}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
