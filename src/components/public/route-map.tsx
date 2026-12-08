"use client";

import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { Car, ExternalLink, Footprints, Navigation } from "lucide-react";
import {
  formatRouteDistance,
  formatRouteDuration,
  haversineKm,
  translateOsrmManeuver,
  type OsrmStep,
  type RouteProfile,
} from "@/lib/routing";

interface RouteResult {
  coordinates: Array<[number, number]>;
  distanceMeters: number;
  durationSeconds: number;
  steps: string[];
  origin: [number, number];
}

export function RouteMap({
  lat,
  lng,
  hostelName,
  googleMapsUrl,
  isEn = false,
  heightClass = "h-80",
}: {
  lat: number;
  lng: number;
  hostelName: string;
  googleMapsUrl: string;
  isEn?: boolean;
  heightClass?: string;
}) {
  const [profile, setProfile] = useState<RouteProfile>("driving");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);

  const hostelIcon = useMemo(
    () =>
      L.divIcon({
        className: "hb-map-pin",
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#1E6FA8;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    []
  );

  const userIcon = useMemo(
    () =>
      L.divIcon({
        className: "hb-user-pin",
        html: `<div style="width:20px;height:20px;border-radius:9999px;background:#1A7F4B;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    []
  );

  function handleGetRoute() {
    if (loading) return;
    setError(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError(
        isEn
          ? "Your browser does not support geolocation."
          : "Tu navegador no soporta geolocalización."
      );
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const userLat = pos.coords.latitude;
          const userLng = pos.coords.longitude;
          const distKm = haversineKm(userLat, userLng, lat, lng);

          if (distKm > 300) {
            setError(
              isEn
                ? `You are more than 300 km away (${Math.round(distKm)} km). Open Google Maps for long-distance directions.`
                : `Estás a más de 300 km de distancia (${Math.round(distKm)} km). Abre Google Maps para rutas de larga distancia.`
            );
            setRoute(null);
            setLoading(false);
            return;
          }

          const url = `https://router.project-osrm.org/route/v1/${profile}/${userLng},${userLat};${lng},${lat}?overview=full&geometries=geojson&steps=true`;
          const res = await fetch(url);
          if (!res.ok) {
            throw new Error("OSRM HTTP error");
          }
          const json = (await res.json()) as {
            code?: string;
            routes?: Array<{
              distance: number;
              duration: number;
              geometry?: { coordinates?: Array<[number, number]> };
              legs?: Array<{ steps?: OsrmStep[] }>;
            }>;
          };

          const firstRoute = json.routes?.[0];
          const coords = firstRoute?.geometry?.coordinates ?? [];
          if (json.code !== "Ok" || !firstRoute || coords.length === 0) {
            throw new Error("No route found");
          }

          const latLngs: Array<[number, number]> = coords.map(([lo, la]) => [
            la,
            lo,
          ]);
          const rawSteps = firstRoute.legs?.[0]?.steps ?? [];
          const translatedSteps = rawSteps.map((s) =>
            translateOsrmManeuver(s, isEn ? "en" : "es")
          );

          setRoute({
            coordinates: latLngs,
            distanceMeters: firstRoute.distance,
            durationSeconds: firstRoute.duration,
            steps: translatedSteps,
            origin: [userLat, userLng],
          });
        } catch {
          setError(
            isEn
              ? "Could not calculate the route right now. You can open Google Maps instead."
              : "No se pudo calcular la ruta en este momento. Puedes abrir Google Maps."
          );
          setRoute(null);
        } finally {
          setLoading(false);
        }
      },
      (geoErr) => {
        setLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError(
            isEn
              ? "Location permission denied. Enable location or open Google Maps."
              : "Permiso de ubicación denegado. Actívalo o abre Google Maps."
          );
        } else {
          setError(
            isEn
              ? "Could not get your current location. You can open Google Maps."
              : "No pudimos obtener tu ubicación actual. Puedes abrir Google Maps."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={`relative overflow-hidden rounded-2xl border border-border-subtle bg-surface ${heightClass}`}
      >
        <MapContainer
          center={[lat, lng]}
          zoom={16}
          className="h-full w-full z-0"
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[lat, lng]} icon={hostelIcon}>
            <Popup>{hostelName}</Popup>
          </Marker>
          {route ? (
            <>
              <Marker position={route.origin} icon={userIcon}>
                <Popup>{isEn ? "Your location" : "Tu ubicación"}</Popup>
              </Marker>
              <Polyline
                positions={route.coordinates}
                pathOptions={{ color: "#1E6FA8", weight: 5 }}
              />
            </>
          ) : null}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={isEn ? "Travel mode" : "Modo de viaje"}
          className="inline-flex rounded-lg border border-border-subtle bg-white p-0.5 text-xs dark:bg-[#132A40]"
        >
          <button
            type="button"
            aria-pressed={profile === "driving"}
            onClick={() => setProfile("driving")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 font-semibold transition ${
              profile === "driving"
                ? "bg-brand-action text-white"
                : "text-text-primary hover:bg-surface"
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            {isEn ? "By car" : "En auto"}
          </button>
          <button
            type="button"
            aria-pressed={profile === "foot"}
            onClick={() => setProfile("foot")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 font-semibold transition ${
              profile === "foot"
                ? "bg-brand-action text-white"
                : "text-text-primary hover:bg-surface"
            }`}
          >
            <Footprints className="h-3.5 w-3.5" />
            {isEn ? "On foot" : "A pie"}
          </button>
        </div>

        <button
          type="button"
          onClick={handleGetRoute}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover disabled:opacity-60"
        >
          <Navigation className="h-4 w-4" />
          {loading
            ? isEn
              ? "Calculating route..."
              : "Calculando ruta..."
            : isEn
              ? "Get route from my location"
              : "Ver ruta desde mi ubicación"}
        </button>
      </div>

      <p className="text-[11px] text-text-secondary">
        {isEn
          ? "Your location is only used to calculate the route right now; we do not store it. Routes are calculated by OSRM (external service)."
          : "Tu ubicación se usa solo para calcular la ruta en este momento; no la guardamos. La ruta la calcula OSRM (servicio externo)."}
      </p>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <span>{error}</span>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-action px-3 py-1.5 font-semibold text-white hover:bg-brand-action-hover"
          >
            {isEn ? "Open in Google Maps" : "Abrir en Google Maps"}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}

      {route ? (
        <div className="rounded-xl border border-border-subtle bg-white p-4 text-sm dark:bg-[#132A40]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
            <strong className="text-brand-deep">
              {isEn ? "Estimated route" : "Ruta estimada"}
            </strong>
            <span className="font-bold text-brand-action">
              {formatRouteDistance(route.distanceMeters, isEn ? "en" : "es")} ·{" "}
              {formatRouteDuration(route.durationSeconds, isEn ? "en" : "es")}
            </span>
          </div>
          {route.steps.length > 0 ? (
            <ol className="mt-2.5 max-h-48 list-decimal space-y-1 overflow-y-auto pl-5 text-xs text-text-primary">
              {route.steps.map((stepText, idx) => (
                <li key={`${idx}-${stepText}`}>{stepText}</li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
