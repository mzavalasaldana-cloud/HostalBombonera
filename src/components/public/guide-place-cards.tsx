import Image from "next/image";
import { ExternalLink, MapPin } from "lucide-react";
import {
  GUIDE_LICENSE_URLS,
  GUIDE_PLACES,
  GUIDE_SOURCES,
  commonsPageUrl,
  googleMapsSearchUrl,
} from "@/lib/guide-places";

export function GuidePlaceCards({ isEn }: { isEn: boolean }) {
  const lang = isEn ? "en" : "es";

  return (
    <section aria-labelledby="guia-que-visitar" className="mt-10">
      <h2
        id="guia-que-visitar"
        className="text-2xl font-bold text-brand-deep"
      >
        {isEn ? "What to visit" : "Qué visitar"}
      </h2>
      <p className="mt-1 text-sm text-text-primary">
        {isEn
          ? "Places in Chepén and nearby, from the city center to the coast."
          : "Lugares en Chepén y alrededores, desde el centro de la ciudad hasta la costa."}
      </p>

      <div
        data-testid="guide-places"
        className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {GUIDE_PLACES.map((place) => {
          const licenseUrl = GUIDE_LICENSE_URLS[place.license];
          return (
            <article
              key={place.id}
              data-testid="guide-place-card"
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xs transition-colors duration-300 hover:border-brand-action motion-reduce:transition-none"
            >
              <div className="relative h-[176px] w-full shrink-0 overflow-hidden rounded-t-2xl bg-brand-deep">
                <Image
                  src={`/fotos/guia/${place.file}`}
                  alt={place.alt[lang]}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                  loading="lazy"
                  className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-white to-transparent dark:from-[#132A40]"
                />
              </div>

              <div className="flex flex-1 flex-col p-5 pt-3">
                <h3 className="text-base font-bold leading-snug text-brand-deep">
                  {place.title[lang]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-primary">
                  {place.text[lang]}
                </p>

                <div className="mt-auto pt-4">
                  <a
                    href={googleMapsSearchUrl(place.mapsQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-brand-action px-3 py-1.5 text-xs font-semibold text-brand-action transition-colors duration-150 hover:bg-brand-action hover:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {isEn ? "How to get there" : "Cómo llegar"}
                    <span className="sr-only">
                      {isEn
                        ? ` to ${place.title.en} (opens Google Maps)`
                        : ` a ${place.title.es} (abre Google Maps)`}
                    </span>
                  </a>
                  <p
                    data-testid="guide-photo-credit"
                    className="mt-3 text-[11px] leading-snug text-text-secondary"
                  >
                    {isEn ? "Photo: " : "Foto: "}
                    <a
                      href={commonsPageUrl(place.commonsFile)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-dotted hover:text-brand-action"
                    >
                      {place.author}
                    </a>
                    {" · "}
                    {licenseUrl ? (
                      <a
                        href={licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-dotted hover:text-brand-action"
                      >
                        {place.license}
                      </a>
                    ) : isEn ? (
                      "Public domain"
                    ) : (
                      place.license
                    )}
                    {" · Wikimedia Commons"}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <details className="mt-6 rounded-xl border border-border-subtle bg-surface p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-brand-deep">
          {isEn ? "Sources" : "Fuentes"}
        </summary>
        <ul className="mt-3 space-y-1.5">
          {GUIDE_SOURCES.map((src) => (
            <li key={src.url}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-brand-action hover:underline"
              >
                {src.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-text-secondary">
          {isEn
            ? "Distances to Guadalupe and Pacasmayo estimated by road from the hostel (OSRM). Information checked on 7 Dec 2026."
            : "Distancias a Guadalupe y Pacasmayo estimadas por carretera desde el hostal (OSRM). Información revisada el 07/12/2026."}
        </p>
      </details>
    </section>
  );
}
