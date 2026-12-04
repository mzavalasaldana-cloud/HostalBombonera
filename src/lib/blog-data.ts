export interface SampleBlogPost {
  title: string;
  slug: string;
  summary: string;
  content: string;
  image: string;
  publishedAt: string;
}

export const SAMPLE_BLOG_POSTS: readonly SampleBlogPost[] = [
  {
    title: "Qué hacer en Chepén",
    slug: "que-hacer-en-chepen",
    summary:
      "Recorridos recomendados cerca del centro: Plaza de Armas, mirador del Cerro Chepén, Vía Crucis y gastronomía norteña.",
    content: [
      "Chepén es una ciudad acogedora del valle del Jequetepeque ideal para recorrer a pie desde el centro, combinando tradición norteña, miradores y descanso.",
      "Puedes iniciar tu recorrido en la Plaza de Armas de Chepén, rodeada de comercios, cafés y restaurantes típicos donde probar platos del norte peruano.",
      "Al caer la tarde, una visita infaltable es el Cerro Chepén y su Vía Crucis, desde donde se obtiene una vista panorámica de toda la ciudad y sus alrededores.",
      "Si viajas por trabajo o en familia, alojarte en Calle Arequipa 712 te permite moverte con facilidad por el centro sin perder tiempo en traslados.",
    ].join("\n\n"),
    image: "/fotos/recepcion.jpg",
    publishedAt: "2026-11-10T15:00:00Z",
  },
  {
    title: "Hotel con cochera en Chepén",
    slug: "hotel-con-cochera-en-chepen",
    summary:
      "Viaja tranquilo con vehículo propio: conoce nuestra cochera gratuita, recepción 24 horas y habitaciones en el centro.",
    content: [
      "Encontrar un hospedaje céntrico con estacionamiento incluido marca la diferencia cuando viajas en auto particular o movilidad de trabajo por el norte del país.",
      "En el Hostal La Bombonera ofrecemos cochera gratuita para huéspedes dentro del establecimiento (sujeta a orden de llegada), cámaras de seguridad y atención en recepción las 24 horas.",
      "Además, todas nuestras habitaciones incluyen Wi-Fi en los 3 pisos, agua caliente y TV con streaming. Conoce el detalle completo en [Servicios incluidos](/servicios).",
      "¿Ya tienes fechas definidas? Consulta disponibilidad en línea y separa tu habitación directamente desde [Reservar en línea](/reservar).",
    ].join("\n\n"),
    image: "/fotos/cochera.jpg",
    publishedAt: "2026-11-18T15:00:00Z",
  },
  {
    title: "Fiestas de Chepén",
    slug: "fiestas-de-chepen",
    summary:
      "Calendario cultural y celebraciones tradicionales de la provincia de Chepén para planificar tu visita con anticipación.",
    content: [
      "A lo largo del año, Chepén celebra festividades cívicas, religiosas y patronales que reúnen a visitantes de todo La Libertad y Lambayeque.",
      "Entre las fechas más representativas destacan la Semana Turística y aniversario provincial de Chepén en septiembre, así como las celebraciones de Semana Santa con el tradicional ascenso al Vía Crucis del Cerro Chepén.",
      "Durante estas temporadas la demanda de alojamiento en el centro aumenta, por lo que recomendamos reservar con anticipación para asegurar habitación y cochera.",
    ].join("\n\n"),
    image: "/fotos/hero-hostal.jpg",
    publishedAt: "2026-11-24T15:00:00Z",
  },
  {
    title: "Cómo llegar a San José de Moro",
    slug: "como-llegar-a-san-jose-de-moro",
    summary:
      "Indicaciones prácticas para visitar el Complejo Arqueológico San José de Moro desde el centro de Chepén.",
    content: [
      "El Complejo Arqueológico San José de Moro, famoso por los hallazgos de la cultura Mochica y sus sacerdotisas, es uno de los atractivos culturales más importantes de la provincia.",
      "Desde el centro de Chepén se accede tomando la ruta hacia el norte por la Panamericana Norte y el desvío hacia el centro poblado de San José de Moro, en un trayecto corto en auto particular o movilidad local.",
      "Se recomienda ir por la mañana, llevar sombrero, agua y bloqueador solar, y consultar en recepción las referencias locales antes de salir.",
      "Revisa nuestra ubicación exacta en Calle Arequipa 712 y cómo desplazarte desde [Ubicación y cómo llegar](/ubicacion).",
    ].join("\n\n"),
    image: "/fotos/matrimonial-1.jpg",
    publishedAt: "2026-12-01T15:00:00Z",
  },
];
