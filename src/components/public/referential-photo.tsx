"use client";

import Image from "next/image";

export function ReferentialPhoto({
  src,
  alt,
  caption,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "h-56 w-full",
}: {
  src: string;
  alt: string;
  caption?: string;
  isStockPhoto?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-brand-deep ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        className="object-cover"
      />
      {caption ? (
        <span className="absolute bottom-2 left-2 rounded bg-brand-deep/90 px-2 py-0.5 text-[11px] font-medium text-white">
          {caption}
        </span>
      ) : null}
    </div>
  );
}
