/* eslint-disable @next/next/no-img-element */

export function ReferentialPhoto({
  src,
  alt,
  className = "h-56 w-full",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-brand-deep ${className}`}>
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      <span className="absolute bottom-2 right-2 rounded bg-brand-deep/90 px-2 py-0.5 text-[11px] font-medium text-white">
        Imagen referencial
      </span>
    </div>
  );
}
