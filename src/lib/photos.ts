export type PhotoGroup = "matrimonial" | "doble" | "servicios" | "hero";
export type PhotoOrigin = "propia" | "unsplash";

export interface PhotoManifestEntry {
  file: string;
  group: PhotoGroup;
  alt: string;
  origin: PhotoOrigin;
  unsplashId?: string;
  author?: string;
}

export const PHOTO_MANIFEST: readonly PhotoManifestEntry[] = [
  // Hero (propia)
  {
    file: "hero-hostal.jpg",
    group: "hero",
    alt: "Fachada e interior del Hostal La Bombonera en el centro de Chepén",
    origin: "propia",
  },

  // Matrimonial (primero propias, luego Unsplash)
  {
    file: "matrimonial-1.jpg",
    group: "matrimonial",
    alt: "Habitación matrimonial con cama de dos plazas y televisor",
    origin: "propia",
  },
  {
    file: "matrimonial-2.jpg",
    group: "matrimonial",
    alt: "Habitación matrimonial con iluminación cálida y mesa lateral",
    origin: "propia",
  },
  {
    file: "matrimonial-3.jpg",
    group: "matrimonial",
    alt: "Dormitorio matrimonial amplio con cama doble y ropa de cama blanca",
    origin: "unsplash",
    unsplashId: "_Swg04CP0bU",
    author: "Point3D Commercial Imaging Ltd.",
  },
  {
    file: "matrimonial-4.jpg",
    group: "matrimonial",
    alt: "Habitación matrimonial con cabecero de madera y lámparas de noche",
    origin: "unsplash",
    unsplashId: "mNdhu5gl_P4",
    author: "Meklay YOTKHAMSAY",
  },
  {
    file: "matrimonial-5.jpg",
    group: "matrimonial",
    alt: "Cama matrimonial tendida con luz natural desde la ventana",
    origin: "unsplash",
    unsplashId: "_B9J6abAHPA",
    author: "Erick Palacio",
  },
  {
    file: "matrimonial-6.jpg",
    group: "matrimonial",
    alt: "Vista lateral de habitación matrimonial limpia y ordenada",
    origin: "unsplash",
    unsplashId: "0R1GMsc2E7w",
    author: "Yosuke Ota",
  },
  {
    file: "matrimonial-7.jpg",
    group: "matrimonial",
    alt: "Habitación matrimonial moderna con mobiliario funcional para descanso",
    origin: "unsplash",
    unsplashId: "Sfxhfe3wnWw",
    author: "Point3D Commercial Imaging Ltd.",
  },
  {
    file: "matrimonial-8.jpg",
    group: "matrimonial",
    alt: "Detalle de almohadas y sábanas limpias en cama matrimonial",
    origin: "unsplash",
    unsplashId: "lTrbjFd8Iwo",
    author: "Gabriel Alenius",
  },

  // Doble (primero vistas de dos camas, al final propias)
  {
    file: "doble-3.jpg",
    group: "doble",
    alt: "Habitación doble con dos camas individuales listas para huéspedes",
    origin: "unsplash",
    unsplashId: "EIUbVP7PuSE",
    author: "Rakib Khan",
  },
  {
    file: "doble-4.jpg",
    group: "doble",
    alt: "Dormitorio con dos camas vestidas con lencería blanca",
    origin: "unsplash",
    unsplashId: "cDRKleMCFrs",
    author: "Rakib Khan",
  },
  {
    file: "doble-5.jpg",
    group: "doble",
    alt: "Habitación doble iluminada ideal para familias o compañeros de trabajo",
    origin: "unsplash",
    unsplashId: "5FAbDp8pNQc",
    author: "Rakib Khan",
  },
  {
    file: "doble-6.jpg",
    group: "doble",
    alt: "Perspectiva completa de habitación doble con dos camas paralelas",
    origin: "unsplash",
    unsplashId: "Ph39hqrPTcI",
    author: "Rakib Khan",
  },
  {
    file: "doble-7.jpg",
    group: "doble",
    alt: "Habitación doble tranquila con mesas de noche entre las camas",
    origin: "unsplash",
    unsplashId: "iMbXscxYIFE",
    author: "Masaaki Komori",
  },
  {
    file: "doble-1.jpg",
    group: "doble",
    alt: "Habitación doble con dos camas de dos plazas y mesa de noche",
    origin: "propia",
  },
  {
    file: "doble-2.jpg",
    group: "doble",
    alt: "Habitación doble familiar con amplio espacio de circulación",
    origin: "propia",
  },

  // Servicios (primero propias, luego Unsplash)
  {
    file: "recepcion.jpg",
    group: "servicios",
    alt: "Recepción del Hostal La Bombonera con atención las 24 horas",
    origin: "propia",
  },
  {
    file: "cochera.jpg",
    group: "servicios",
    alt: "Cochera interna gratuita para huéspedes dentro del hostal",
    origin: "propia",
  },
  {
    file: "tv-streaming.jpg",
    group: "servicios",
    alt: "Televisor con acceso a plataformas de streaming en habitación",
    origin: "unsplash",
    unsplashId: "cfrHgKORApk",
    author: "ikhbale",
  },
  {
    file: "bano-1.jpg",
    group: "servicios",
    alt: "Baño privado con ducha y agua caliente",
    origin: "unsplash",
    unsplashId: "dZYYr4rO3DI",
    author: "Aquilion Property",
  },
  {
    file: "bano-2.jpg",
    group: "servicios",
    alt: "Lavabo y acabados limpios en baño privado",
    origin: "unsplash",
    unsplashId: "su0bkpknYpU",
    author: "Mayur Roxan",
  },
  {
    file: "pasillo.jpg",
    group: "servicios",
    alt: "Pasillo interior iluminado con cámaras de seguridad",
    origin: "unsplash",
    unsplashId: "zCdMIlwpHj4",
    author: "Point3D Commercial Imaging Ltd.",
  },
  {
    file: "recepcion-2.jpg",
    group: "servicios",
    alt: "Zona de recepción y bienvenida para huéspedes",
    origin: "unsplash",
    unsplashId: "1q4IQDmDy70",
    author: "Point3D Commercial Imaging Ltd.",
  },
  {
    file: "wifi.jpg",
    group: "servicios",
    alt: "Router Wi-Fi inalámbrico sobre mesa para conexión en todo el hostal",
    origin: "unsplash",
    unsplashId: "6ZXP-5-jJts",
    author: "TechieTech Tech",
  },
  {
    file: "camaras.jpg",
    group: "servicios",
    alt: "Cámara de videovigilancia en área común",
    origin: "unsplash",
    unsplashId: "RWo6JqzzhDU",
    author: "Turquo Cabbit",
  },
  {
    file: "boleta-pos.jpg",
    group: "servicios",
    alt: "Terminal POS y emisión de comprobante de pago",
    origin: "unsplash",
    unsplashId: "3YSDTzqnVtQ",
    author: "Nathana Rebouças",
  },
  {
    file: "bar-tienda.jpg",
    group: "servicios",
    alt: "Bebidas frías y snacks disponibles en mostrador",
    origin: "unsplash",
    unsplashId: "8ZUcq8z2SMM",
    author: "Matthew Zheng",
  },
];

export function getPhotosByGroup(group: PhotoGroup): PhotoManifestEntry[] {
  const items = PHOTO_MANIFEST.filter((p) => p.group === group);
  if (group === "doble") {
    return items;
  }
  return [
    ...items.filter((p) => p.origin === "propia"),
    ...items.filter((p) => p.origin === "unsplash"),
  ];
}

export function getPhotoPath(file: string): string {
  return file.startsWith("/") ? file : `/fotos/${file}`;
}

export function getPhotoUrlsByGroup(group: PhotoGroup): string[] {
  return getPhotosByGroup(group).map((p) => getPhotoPath(p.file));
}

export function getPhotoAlt(srcOrFile: string, fallback = "Hostal La Bombonera"): string {
  const file = srcOrFile.replace(/^\/fotos\//, "");
  return PHOTO_MANIFEST.find((p) => p.file === file)?.alt ?? fallback;
}
