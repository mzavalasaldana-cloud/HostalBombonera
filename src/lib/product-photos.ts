/**
 * Imágenes por defecto de los productos del Bar y tienda.
 *
 * Prioridad de la foto que se muestra:
 *   1. La foto subida desde el panel (products.photo = /api/products/<id>/photo…).
 *   2. La imagen por defecto de esta tabla (fotos libres de Unsplash, ver CREDITOS.md).
 *   3. Ícono de la categoría (ProductVisual), cuando no hay ninguna de las anteriores.
 *
 * "Gaseosa Inca Kola" y "Pack de bienvenida" no tienen foto de stock a propósito:
 * las únicas disponibles mostraban otras marcas. Deben usar una foto real del hostal.
 */

export interface ProductPhotoEntry {
  /** Prefijo del slug del producto (los slugs incluyen la presentación, p. ej. "-355"). */
  slugPrefix: string;
  file: string;
  unsplashId: string;
  author: string;
}

export const PRODUCT_PHOTO_DIR = "/fotos/productos";

export const PRODUCT_PHOTOS: readonly ProductPhotoEntry[] = [
  { slugPrefix: "cerveza-pilsen", file: "cerveza-pilsen.jpg", unsplashId: "UErWoQEoMrc", author: "Wil Stewart" },
  { slugPrefix: "cerveza-cusquena", file: "cerveza-cusquena.jpg", unsplashId: "nZvTEtAc024", author: "Ambo Ampeng" },
  { slugPrefix: "vino-tinto", file: "vino-tinto.jpg", unsplashId: "KKv5cgmhyRg", author: "Duminda Perera" },
  { slugPrefix: "agua-mineral", file: "agua-mineral.jpg", unsplashId: "edBR3b2JAuA", author: "charlesdeluvio" },
  { slugPrefix: "desayuno-norteno", file: "desayuno-norteno.jpg", unsplashId: "MtVZpNTmqB8", author: "Olena Bohovyk" },
  { slugPrefix: "papas-lays", file: "papas-lays.jpg", unsplashId: "S4PC4SeKwKg", author: "Mustafa Bashari" },
  { slugPrefix: "galletas-oreo", file: "galletas-oreo.jpg", unsplashId: "DMqNZdCdKRE", author: "Ilham Dwi Syahputra" },
  { slugPrefix: "mani-salado", file: "mani-salado.jpg", unsplashId: "8LbcvCZnmyw", author: "Sketch" },
  { slugPrefix: "sandwich-mixto", file: "sandwich-mixto.jpg", unsplashId: "87HPR8VlDfg", author: "Glenn Diaz" },
  { slugPrefix: "kit-dental", file: "kit-dental.jpg", unsplashId: "dWEK4oRZfy0", author: "Nik" },
  { slugPrefix: "rasuradora", file: "rasuradora.jpg", unsplashId: "D4p-eJcnNpQ", author: "Pavel Avakumov" },
  { slugPrefix: "shampoo-sachet", file: "shampoo-sachet.jpg", unsplashId: "eIM4FWocz2E", author: "Kier in Sight Archives" },
  { slugPrefix: "desodorante", file: "desodorante.jpg", unsplashId: "Eh6iapfqDzA", author: "Ana azuria" },
];

/** true si la foto guardada no sirve como foto de producto (vacía o foto de habitación/hostal). */
export function isPlaceholderProductPhoto(photo: string | null | undefined): boolean {
  const trimmed = (photo ?? "").trim();
  if (!trimmed) return true;
  return trimmed.startsWith("/fotos/") && !trimmed.startsWith(`${PRODUCT_PHOTO_DIR}/`);
}

export function defaultProductPhoto(slug: string | null | undefined): string {
  const s = (slug ?? "").trim().toLowerCase();
  if (!s) return "";
  const entry = PRODUCT_PHOTOS.find(
    (p) => s === p.slugPrefix || s.startsWith(`${p.slugPrefix}-`)
  );
  return entry ? `${PRODUCT_PHOTO_DIR}/${entry.file}` : "";
}

/** Foto a mostrar: la subida desde el panel; si no hay, la de esta tabla; si no, "" (ícono). */
export function resolveProductPhoto(
  photo: string | null | undefined,
  slug: string | null | undefined
): string {
  if (!isPlaceholderProductPhoto(photo)) return (photo ?? "").trim();
  return defaultProductPhoto(slug);
}
