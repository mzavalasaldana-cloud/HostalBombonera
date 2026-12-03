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
    <div className={`relative overflow-hidden bg-[#6B1E2E] ${className}`}>
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      <span className="absolute bottom-2 right-2 rounded bg-[#2A1B1E]/85 px-2 py-0.5 text-[11px] font-medium text-[#FBF6EE]">
        Imagen referencial
      </span>
    </div>
  );
}
