export const ALCOHOL_WARNINGS = [
  "PROHIBIDA LA VENTA DE BEBIDAS ALCOHÓLICAS A MENORES DE 18 AÑOS",
  "SI HAS INGERIDO BEBIDAS ALCOHÓLICAS, NO MANEJES",
  "TOMAR BEBIDAS ALCOHÓLICAS EN EXCESO ES DAÑINO",
] as const;

export interface SampleCategory {
  name: string;
  slug: "bar" | "snacks-y-comida" | "aseo-y-limpieza";
  sortOrder: number;
}

export const SAMPLE_PRODUCT_CATEGORIES: readonly SampleCategory[] = [
  { name: "Bar", slug: "bar", sortOrder: 1 },
  { name: "Snacks y comida", slug: "snacks-y-comida", sortOrder: 2 },
  { name: "Aseo y limpieza", slug: "aseo-y-limpieza", sortOrder: 3 },
];

export interface SampleProduct {
  categorySlug: SampleCategory["slug"];
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  minStock: number;
  photo: string;
  isAlcohol: boolean;
  isReservationExtra: boolean;
  isReferentialPrice: boolean;
}

export const SAMPLE_PRODUCTS: readonly SampleProduct[] = [
  // Bar (5 productos)
  {
    categorySlug: "bar",
    name: "Cerveza Pilsen Callao 355 ml",
    slug: "cerveza-pilsen-355",
    description: "Lata fría de cerveza clásica peruana (precio referencial).",
    priceCents: 800,
    stock: 24,
    minStock: 6,
    photo: "/fotos/hero-hostal.jpg",
    isAlcohol: true,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "bar",
    name: "Cerveza Cusqueña Dorada 310 ml",
    slug: "cerveza-cusquena-310",
    description: "Botella helada de cerveza premium (precio referencial).",
    priceCents: 1000,
    stock: 18,
    minStock: 6,
    photo: "/fotos/hero-hostal.jpg",
    isAlcohol: true,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "bar",
    name: "Vino tinto semiseco 750 ml",
    slug: "vino-tinto-750",
    description: "Botella ideal para compartir en habitación matrimonial (precio referencial).",
    priceCents: 3500,
    stock: 6,
    minStock: 2,
    photo: "/fotos/matrimonial-1.jpg",
    isAlcohol: true,
    isReservationExtra: true,
    isReferentialPrice: true,
  },
  {
    categorySlug: "bar",
    name: "Agua mineral sin gas 625 ml",
    slug: "agua-mineral-625",
    description: "Botella de agua purificada bien fría (precio referencial).",
    priceCents: 300,
    stock: 36,
    minStock: 10,
    photo: "/fotos/hero-hostal.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "bar",
    name: "Gaseosa Inca Kola 500 ml",
    slug: "gaseosa-inca-kola-500",
    description: "Bebida gaseosa personal helada (precio referencial).",
    priceCents: 450,
    stock: 24,
    minStock: 8,
    photo: "/fotos/hero-hostal.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  // Snacks y comida (6 productos)
  {
    categorySlug: "snacks-y-comida",
    name: "Pack de bienvenida (2 aguas + 2 snacks)",
    slug: "pack-bienvenida",
    description: "Listo en tu habitación al momento del check-in (precio referencial).",
    priceCents: 1200,
    stock: 15,
    minStock: 3,
    photo: "/fotos/matrimonial-2.jpg",
    isAlcohol: false,
    isReservationExtra: true,
    isReferentialPrice: true,
  },
  {
    categorySlug: "snacks-y-comida",
    name: "Desayuno norteño ligero",
    slug: "desayuno-norteno-ligero",
    description: "Café pasado, jugo del día y sándwich caliente (precio referencial).",
    priceCents: 1500,
    stock: 12,
    minStock: 3,
    photo: "/fotos/recepcion.jpg",
    isAlcohol: false,
    isReservationExtra: true,
    isReferentialPrice: true,
  },
  {
    categorySlug: "snacks-y-comida",
    name: "Papas fritas Lays clásicas 42 g",
    slug: "papas-lays-42g",
    description: "Snack salado crocante en bolsa individual (precio referencial).",
    priceCents: 350,
    stock: 20,
    minStock: 5,
    photo: "/fotos/doble-1.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "snacks-y-comida",
    name: "Galletas Oreo paquete",
    slug: "galletas-oreo",
    description: "Paquete personal de galletas rellenas (precio referencial).",
    priceCents: 300,
    stock: 20,
    minStock: 5,
    photo: "/fotos/doble-1.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "snacks-y-comida",
    name: "Maní salado 50 g",
    slug: "mani-salado-50g",
    description: "Snack de maní tostado con sal (precio referencial).",
    priceCents: 300,
    stock: 18,
    minStock: 5,
    photo: "/fotos/doble-2.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "snacks-y-comida",
    name: "Sándwich mixto caliente",
    slug: "sandwich-mixto",
    description: "Pan de molde con jamón y queso a la plancha (precio referencial).",
    priceCents: 900,
    stock: 10,
    minStock: 2,
    photo: "/fotos/recepcion.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  // Aseo y limpieza (4 productos)
  {
    categorySlug: "aseo-y-limpieza",
    name: "Kit dental (cepillo + pasta)",
    slug: "kit-dental",
    description: "Cepillo de dientes individual con pasta dental (precio referencial).",
    priceCents: 500,
    stock: 25,
    minStock: 6,
    photo: "/fotos/matrimonial-1.jpg",
    isAlcohol: false,
    isReservationExtra: true,
    isReferentialPrice: true,
  },
  {
    categorySlug: "aseo-y-limpieza",
    name: "Rasuradora desechable doble hoja",
    slug: "rasuradora-doble-hoja",
    description: "Máquina de afeitar personal sellada (precio referencial).",
    priceCents: 400,
    stock: 20,
    minStock: 5,
    photo: "/fotos/matrimonial-2.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "aseo-y-limpieza",
    name: "Shampoo sachet 2 en 1",
    slug: "shampoo-sachet",
    description: "Sachet individual de shampoo y acondicionador (precio referencial).",
    priceCents: 250,
    stock: 30,
    minStock: 8,
    photo: "/fotos/doble-2.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
  {
    categorySlug: "aseo-y-limpieza",
    name: "Desodorante en sobre",
    slug: "desodorante-sobre",
    description: "Presentación individual práctica para viaje (precio referencial).",
    priceCents: 350,
    stock: 16,
    minStock: 4,
    photo: "/fotos/doble-2.jpg",
    isAlcohol: false,
    isReservationExtra: false,
    isReferentialPrice: true,
  },
];
