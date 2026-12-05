"use client";

export const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIM = 1600;

/**
 * Redimensiona imágenes JPG/PNG/WEBP en el navegador a máx. 1600 px antes de subir.
 * Los PDF se validan por tamaño sin modificar.
 */
export async function prepareProofFileForUpload(
  file: File,
  maxDimension: number = MAX_IMAGE_DIM
): Promise<{
  file: File;
  previewUrl: string | null;
  isPdf: boolean;
}> {
  if (file.size > MAX_PROOF_SIZE_BYTES) {
    throw new Error("El archivo supera el límite máximo de 5 MB.");
  }

  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    return {
      file,
      previewUrl: null,
      isPdf: true,
    };
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Formato permitido: JPG, PNG, WEBP o PDF.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("No se pudo procesar la imagen."));
    el.src = dataUrl;
  });

  const maxSide = Math.max(img.width, img.height);
  if (maxSide <= maxDimension) {
    return {
      file,
      previewUrl: dataUrl,
      isPdf: false,
    };
  }

  const scale = maxDimension / maxSide;
  const targetW = Math.round(img.width * scale);
  const targetH = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { file, previewUrl: dataUrl, isPdf: false };
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, outMime, 0.85)
  );
  if (!blob) {
    return { file, previewUrl: dataUrl, isPdf: false };
  }

  const resizedFile = new File([blob], file.name, { type: outMime });
  const previewUrl = canvas.toDataURL(outMime, 0.85);
  return {
    file: resizedFile,
    previewUrl,
    isPdf: false,
  };
}
