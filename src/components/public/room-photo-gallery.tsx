"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { getPhotoAlt } from "@/lib/photos";

export function RoomPhotoGallery({
  photos,
  roomName,
  isEn = false,
}: {
  photos: string[];
  roomName: string;
  isEn?: boolean;
}) {
  const safePhotos = photos.slice(0, 10);
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = safePhotos.length;
  const currentIdx = count > 0 ? activeIdx % count : 0;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIdx((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIdx((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  };

  if (count === 0) return null;

  const currentSrc = safePhotos[currentIdx];
  const manifestAlt = getPhotoAlt(currentSrc, "");
  const currentAlt = manifestAlt
    ? manifestAlt
    : isEn
      ? `${roomName} — photo ${currentIdx + 1} of ${count} — Hostal La Bombonera`
      : `${roomName} — foto ${currentIdx + 1} de ${count} — Hostal La Bombonera`;

  return (
    <div className="space-y-3">
      <div
        className="relative overflow-hidden rounded-2xl border border-border-subtle bg-brand-deep"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={
            isEn
              ? `Open enlarged view of ${roomName}`
              : `Abrir vista ampliada de ${roomName}`
          }
          className="relative block h-64 w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-action sm:h-96"
        >
          <Image
            src={currentSrc}
            alt={currentAlt}
            fill
            sizes="(max-width: 768px) 100vw, 1024px"
            loading="lazy"
            className="object-cover"
          />
        </button>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="absolute right-3 bottom-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D1B2A]/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D1B2A]"
        >
          <Expand className="h-3.5 w-3.5" />
          {isEn
            ? `View (${currentIdx + 1}/${count})`
            : `Ampliar (${currentIdx + 1}/${count})`}
        </button>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={isEn ? "Previous photo" : "Foto anterior"}
              className="absolute top-1/2 left-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0D1B2A]/80 text-white hover:bg-[#0D1B2A]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isEn ? "Next photo" : "Siguiente foto"}
              className="absolute top-1/2 right-2.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#0D1B2A]/80 text-white hover:bg-[#0D1B2A]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="list"
          aria-label={isEn ? "Room thumbnails" : "Miniaturas de habitación"}
        >
          {safePhotos.map((src, idx) => {
            const active = idx === currentIdx;
            const thumbAlt =
              getPhotoAlt(src, "") ||
              (isEn
                ? `${roomName} thumbnail ${idx + 1}`
                : `${roomName} miniatura ${idx + 1}`);
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={
                  isEn
                    ? `Show photo ${idx + 1} of ${roomName}`
                    : `Ver foto ${idx + 1} de ${roomName}`
                }
                aria-current={active ? "true" : undefined}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  active
                    ? "border-brand-action ring-2 ring-brand-action/40"
                    : "border-border-subtle opacity-80 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt={thumbAlt}
                  fill
                  sizes="96px"
                  loading="lazy"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      {lightboxOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            isEn ? `${roomName} photo gallery` : `Galería de ${roomName}`
          }
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060E17]/95 p-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="flex w-full max-w-4xl items-center justify-between pb-3 text-white">
            <span className="text-sm font-semibold">
              {roomName} ({currentIdx + 1}/{count})
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={isEn ? "Close gallery" : "Cerrar galería"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex h-[70vh] w-full max-w-4xl items-center justify-center">
            {count > 1 ? (
              <button
                type="button"
                onClick={goPrev}
                aria-label={isEn ? "Previous photo" : "Foto anterior"}
                className="z-10 mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            ) : null}

            <div className="relative h-full flex-1">
              <Image
                src={currentSrc}
                alt={currentAlt}
                fill
                sizes="(max-width: 768px) 100vw, 896px"
                loading="lazy"
                className="rounded-xl object-contain"
              />
            </div>

            {count > 1 ? (
              <button
                type="button"
                onClick={goNext}
                aria-label={isEn ? "Next photo" : "Siguiente foto"}
                className="z-10 ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
