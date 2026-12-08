/**
 * Guía de Chepén — "Qué visitar".
 *
 * Textos verificados el 07/12/2026 con las fuentes de GUIDE_SOURCES.
 * No agregar horarios, precios de entrada ni datos que no estén en esas fuentes.
 * Fotos de Wikimedia Commons: se muestran con su crédito (autor · licencia) porque
 * las licencias CC BY / CC BY-SA lo exigen. Archivos en /public/fotos/guia
 * (se descargan con `node scripts/descargar-fotos.mjs`).
 */

export type GuideLicense =
  | "Dominio público"
  | "CC BY 3.0"
  | "CC BY 4.0"
  | "CC BY-SA 3.0"
  | "CC BY-SA 4.0";

export interface GuidePlace {
  id: string;
  title: { es: string; en: string };
  text: { es: string; en: string };
  /** Archivo local en /public/fotos/guia */
  file: string;
  alt: { es: string; en: string };
  /** Nombre exacto del archivo en Wikimedia Commons */
  commonsFile: string;
  author: string;
  license: GuideLicense;
  /** Búsqueda para "Cómo llegar" en Google Maps */
  mapsQuery: string;
}

export const GUIDE_PLACES: readonly GuidePlace[] = [
  {
    id: "plaza-san-sebastian",
    title: {
      es: "Plaza de Armas y Parroquia San Sebastián",
      en: "Main Square & San Sebastián Parish",
    },
    text: {
      es: "A unas cuadras del hostal. La parroquia San Sebastián (Jr. Atahualpa 707) guarda la imagen del patrón de Chepén; su festividad, en enero, es una de las celebraciones religiosas de mayor arraigo del norte.",
      en: "A few blocks from the hostel. San Sebastián Parish (Jr. Atahualpa 707) houses the image of Chepén's patron saint; his feast, in January, is one of the most deeply rooted religious celebrations in northern Peru.",
    },
    file: "plaza-de-armas.jpg",
    alt: {
      es: "Plaza de Armas de Chepén con su pileta y banderas",
      en: "Chepén Main Square with its fountain and flags",
    },
    commonsFile: "Chepen_plaza_de_armas.jpg",
    author: "Martintops",
    license: "CC BY-SA 3.0",
    mapsQuery: "Plaza de Armas, Chepén",
  },
  {
    id: "cerro-chepen",
    title: { es: "Cerro Chepén y Vía Crucis", en: "Chepén Hill & Way of the Cross" },
    text: {
      es: "Ruta de 14 estaciones con estatuas de cemento y granito hasta el Cristo Redentor de la cima. Ingreso libre todo el año; el Viernes Santo se escenifica el vía crucis.",
      en: "A 14-station route with cement and granite statues up to the Christ the Redeemer statue at the top. Free entry all year; the Way of the Cross is re-enacted on Good Friday.",
    },
    file: "cerro-chepen.jpg",
    alt: { es: "Vista del cerro Chepén", en: "View of Chepén Hill" },
    commonsFile: "Cerro_Chepén.JPG",
    author: "Pwin",
    license: "Dominio público",
    mapsQuery: "Cerro Chepén, Chepén",
  },
  {
    id: "capilla-inmaculada",
    title: { es: "Capilla Inmaculada Concepción", en: "Immaculate Conception Chapel" },
    text: {
      es: "En la Calle Arequipa 800, a una cuadra del hostal.",
      en: "On Calle Arequipa 800, one block from the hostel.",
    },
    file: "capilla-inmaculada.jpg",
    alt: {
      es: "Fachada de la Capilla Inmaculada Concepción de Chepén",
      en: "Façade of the Immaculate Conception Chapel in Chepén",
    },
    commonsFile: "CAPILLA_ACTUAL_1970.JPG",
    author: "Cristina casas cassaro",
    license: "CC BY-SA 3.0",
    mapsQuery: "Capilla Inmaculada Concepción, Calle Arequipa 800, Chepén",
  },
  {
    id: "lurifico",
    title: { es: "Hacienda Lurifico", en: "Lurifico Hacienda" },
    text: {
      es: "Antigua fábrica-hacienda con torreones de aire medieval. Pregunta en recepción cómo llegar.",
      en: "Former factory-hacienda with medieval-looking towers. Ask at reception how to get there.",
    },
    file: "lurifico.jpg",
    alt: {
      es: "Torreones de la antigua hacienda Lurifico",
      en: "Towers of the old Lurifico hacienda",
    },
    commonsFile: "LURIFICO_CHEPEN.jpg",
    author: "Johnny Alva",
    license: "CC BY-SA 4.0",
    mapsQuery: "Lurifico, Chepén",
  },
  {
    id: "san-jose-de-moro",
    title: { es: "San José de Moro", en: "San José de Moro" },
    text: {
      es: "Complejo arqueológico mochica en Pacanga (km 714,5 de la Panamericana Norte), a unos 15 min en auto, donde se halló la tumba de una sacerdotisa. El acceso al público es restringido: consulta antes de ir.",
      en: "Moche archaeological complex in Pacanga (km 714.5 of the Pan-American Highway North), about 15 min by car, where the tomb of a priestess was found. Public access is restricted: check before you go.",
    },
    file: "san-jose-de-moro.jpg",
    alt: {
      es: "Escultura de la Sacerdotisa de San José de Moro",
      en: "Sculpture of the Priestess of San José de Moro",
    },
    commonsFile: "3_sacerdotiza_de_san_jose_del_moro_perfil_by_chepen_ruta_ddxcwek-414w-2x.jpg",
    author: "Chepen-Ruta",
    license: "CC BY 4.0",
    mapsQuery: "Complejo arqueológico San José de Moro, Pacanga",
  },
  {
    id: "guadalupe",
    title: { es: "Guadalupe", en: "Guadalupe" },
    text: {
      es: "A unos 7 km (10 min en auto). Santuario de Nuestra Señora de Guadalupe, joya religiosa del siglo XVII en proceso de restauración, y el Cerrito de la Virgen: 499 escalones hasta el monumento de 1967.",
      en: "About 7 km (10 min by car). Sanctuary of Our Lady of Guadalupe, a 17th-century religious landmark under restoration, and the Cerrito de la Virgen: 499 steps up to the 1967 monument.",
    },
    file: "guadalupe.jpg",
    alt: {
      es: "Iglesia en la Plaza de Armas de Guadalupe",
      en: "Church on Guadalupe's main square",
    },
    commonsFile: "Guadalupe_1.jpg",
    author: "Fergibe",
    license: "CC BY-SA 4.0",
    mapsQuery: "Santuario de Nuestra Señora de Guadalupe, Guadalupe, La Libertad",
  },
  {
    id: "pacatnamu",
    title: { es: "Pacatnamú", en: "Pacatnamú" },
    text: {
      es: "Complejo arqueológico de 92 ha junto a la desembocadura del río Jequetepeque, con unas 50 pirámides truncas. Se llega desde Guadalupe en taxi; mejor con guía.",
      en: "A 92-hectare archaeological complex near the mouth of the Jequetepeque River, with about 50 truncated pyramids. Reach it by taxi from Guadalupe; best with a guide.",
    },
    file: "pacatnamu.jpg",
    alt: {
      es: "Muros de adobe del complejo arqueológico Pacatnamú",
      en: "Adobe walls at the Pacatnamú archaeological complex",
    },
    commonsFile: "Pacatnamu_walls.jpg",
    author: "Astaire",
    license: "CC BY 3.0",
    mapsQuery: "Pacatnamú, Guadalupe, La Libertad",
  },
  {
    id: "pacasmayo",
    title: { es: "Pacasmayo y playa El Faro", en: "Pacasmayo & El Faro Beach" },
    text: {
      es: "A unos 32 km (30 min en auto). Muelle de acero, malecón y la antigua estación de 1871; la playa El Faro es famosa entre surfistas por su ola larga.",
      en: "About 32 km (30 min by car). Steel pier, seafront promenade and the old 1871 railway station; El Faro beach is famous among surfers for its long wave.",
    },
    file: "pacasmayo.jpg",
    alt: {
      es: "Muelle de Pacasmayo visto desde la orilla",
      en: "Pacasmayo pier seen from the shore",
    },
    commonsFile: "Pacasmayo_pier_from_foreshoreway.JPG",
    author: "Guillermo Arévalo Aucahuasi",
    license: "CC BY-SA 4.0",
    mapsQuery: "Muelle de Pacasmayo",
  },
  {
    id: "puemape",
    title: { es: "Puémape", en: "Puémape" },
    text: {
      es: "Playa de surf con rompiente protegida por la Ley de Rompientes; aún se pesca en caballitos de totora.",
      en: "Surf beach with a wave protected under Peru's Surf Break Law; fishing on reed boats (caballitos de totora) still takes place.",
    },
    file: "puemape.jpg",
    alt: { es: "Atardecer en la playa de Puémape", en: "Sunset at Puémape beach" },
    commonsFile: "Sunset_en_Puémape.jpg",
    author: "Carlo Brescia",
    license: "CC BY-SA 4.0",
    mapsQuery: "Playa Puémape, San Pedro de Lloc",
  },
  {
    id: "canoncillo",
    title: { es: "Bosque seco El Cañoncillo", en: "El Cañoncillo Dry Forest" },
    text: {
      es: "Bosque seco con la laguna de Sondo, a la que se llega por un sendero de 2,4 km. Ve temprano.",
      en: "Dry forest with Sondo lagoon, reached by a 2.4 km trail. Go early in the morning.",
    },
    file: "canoncillo.jpg",
    alt: {
      es: "Laguna en el bosque seco El Cañoncillo",
      en: "Lagoon in El Cañoncillo dry forest",
    },
    commonsFile: "Laguna_Cañoncillo,_Pacasmayo,_Perú.jpg",
    author: "Melissa Guadalupe",
    license: "CC BY-SA 4.0",
    mapsQuery: "Bosque El Cañoncillo, Pacasmayo",
  },
  {
    id: "mercado-central",
    title: { es: "Mercado Central de Chepén", en: "Chepén Central Market" },
    text: {
      es: "A pocas cuadras del hostal (mira el mapa de Ubicación).",
      en: "A few blocks from the hostel (see the Location map).",
    },
    file: "mercado-central.jpg",
    alt: {
      es: "Centro de Chepén cerca del mercado techado",
      en: "Downtown Chepén near the covered market",
    },
    commonsFile: "Marché_Chepén.JPG",
    author: "Pwin",
    license: "Dominio público",
    mapsQuery: "Mercado Central, Chepén",
  },
  {
    id: "arroz-con-pato",
    title: { es: "Arroz con pato", en: "Arroz con pato (duck & rice)" },
    text: {
      es: "El plato que no puedes dejar de probar en los restaurantes de campo de la zona.",
      en: "The dish you can't miss at the area's countryside restaurants.",
    },
    file: "arroz-con-pato.jpg",
    alt: { es: "Plato de arroz con pato", en: "Plate of arroz con pato" },
    commonsFile: "Arroz_con_pato_(Perú).JPG",
    author: "Dtarazona",
    license: "Dominio público",
    mapsQuery: "Restaurantes campestres, Chepén",
  },
];

export const GUIDE_LICENSE_URLS: Record<GuideLicense, string | null> = {
  "Dominio público": null,
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
};

export function commonsPageUrl(commonsFile: string): string {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(commonsFile)}`;
}

export function googleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const GUIDE_SOURCES: readonly { label: string; url: string }[] = [
  {
    label: "PromPerú — Guía Pacasmayo y Chepén",
    url: "https://repositorio.promperu.gob.pe/bitstreams/9185cc19-81ce-4940-94b0-50e316f675fc/download",
  },
  {
    label: "Andina — Festividad de San Sebastián de Chepén",
    url: "https://andina.pe/agencia/noticia-conoce-festividad-san-sebastian-se-celebra-chepen-y-otras-regiones-del-peru-970028.aspx",
  },
  {
    label: "Andina — Ruta Ancestral Muchik (San José de Moro)",
    url: "https://andina.pe/agencia/noticia-la-libertad-lanzan-ruta-ancestral-muchik-la-provincia-chepen-900529.aspx",
  },
  {
    label: "La República — Cristo Redentor del cerro Chepén",
    url: "https://larepublica.pe/sociedad/2022/04/15/la-libertad-multitud-de-fieles-llego-hasta-estatua-de-cristo-en-cerro-chepen-religion-lrnd",
  },
  {
    label: "El Peruano — Sitio arqueológico Pacatnamú",
    url: "https://www.elperuano.pe/noticia/300743-sitio-arqueologico-pacatnamu-descubren-vestigios-de-banquetes-rituales",
  },
  {
    label: "Lonely Planet — Pacatnamú",
    url: "https://www.lonelyplanet.com/points-of-interest/pacatnamu/1512588",
  },
  {
    label: "Diario Correo — Santuario de Nuestra Señora de Guadalupe",
    url: "https://diariocorreo.pe/cultura/la-libertad-el-imponente-santuario-de-nuestra-senora-de-guadalupe-pacasmayo-peru-noticia/",
  },
  {
    label: "La Industria — Pacasmayo (Cerrito de la Virgen)",
    url: "https://issuu.com/sasagui/docs/pacasmayo",
  },
  {
    label: "RPP — Pacasmayo y playa El Faro",
    url: "https://rpp.pe/viajes/peru/descubre-pacasmayo-el-magico-balneario-que-tendras-que-visitar-este-verano-noticia-1182106",
  },
  {
    label: "Actualidad Ambiental — Rompiente de Puémape",
    url: "https://www.actualidadambiental.pe/protegen-a-cuatro-nuevas-olas-en-la-costa-peruana/",
  },
  {
    label: "Tierras Vivas — Chepén (direcciones de la parroquia y la capilla)",
    url: "https://www.tierrasvivas.com/en/chepen",
  },
];
