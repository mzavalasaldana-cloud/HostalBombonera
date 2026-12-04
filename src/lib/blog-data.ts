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
    title: "Qué visitar en Chepén: guía práctica desde el centro",
    slug: "que-visitar-en-chepen-guia-practica",
    summary:
      "Lugares imperdibles cerca del hostal: Plaza de Armas, el mirador del Cerro Chepén y el complejo San José de Moro.",
    content: [
      "Chepén combina historia mochica, tradición norteña y un clima cálido ideal para recorrer la ciudad a pie desde el centro.",
      "A pocas cuadras del Hostal La Bombonera puedes iniciar tu recorrido en la Plaza de Armas de Chepén, punto de encuentro rodeado de comercios, cafés y restaurantes locales.",
      "Para quienes buscan vistas panorámicas, el ascenso al Cerro Chepén y su Vía Crucis regala una vista completa del valle del Jequetepeque, especialmente recomendable al atardecer.",
      "Si te interesa la arqueología, a pocos minutos en auto se encuentra el Complejo Arqueológico San José de Moro, reconocido por las tumbas de las sacerdotisas mochicas.",
    ].join("\n\n"),
    image: "/fotos/recepcion.jpg",
    publishedAt: "2026-11-15T15:00:00Z",
  },
  {
    title: "Cómo llegar a Chepén y moverte por la ciudad",
    slug: "como-llegar-a-chepen-y-moverte-por-la-ciudad",
    summary:
      "Rutas por la Panamericana Norte desde Trujillo y Chiclayo, ubicación céntrica en Calle Arequipa 712 y cochera gratuita.",
    content: [
      "Chepén está ubicado estratégicamente sobre la Panamericana Norte (kilómetro 694 aproximadamente), lo que facilita el acceso por carretera tanto desde Trujillo (al sur) como desde Chiclayo (al norte).",
      "Si viajas en bus interprovincial, los terminales se encuentran a pocos minutos en mototaxi o taxi de Calle Arequipa 712, donde está ubicado el Hostal La Bombonera.",
      "Si llegas en vehículo propio o de trabajo, contamos con cochera gratuita dentro del establecimiento (sujeta a orden de llegada) y recepción las 24 horas para coordinar tu ingreso sin contratiempos.",
      "Desde nuestra ubicación céntrica puedes desplazarte caminando hacia bancos, farmacias, notarías y restaurantes del centro de Chepén.",
    ].join("\n\n"),
    image: "/fotos/cochera.jpg",
    publishedAt: "2026-11-22T15:00:00Z",
  },
  {
    title: "Cómo elegir tu habitación en Hostal La Bombonera",
    slug: "habitaciones-y-servicios-hostal-la-bombonera",
    summary:
      "Compara nuestra Habitación Matrimonial y Habitación Doble, conoce nuestros horarios y reserva directo sin comisiones.",
    content: [
      "Contamos con 12 habitaciones distribuidas en 3 pisos, pensadas para viajes de trabajo, parejas o familias que visitan Chepén.",
      "La Habitación Matrimonial (capacidad hasta 2 personas) ofrece cama de dos plazas, baño privado con agua caliente, Wi-Fi en los 3 pisos y TV con Netflix, Disney Plus y YouTube.",
      "La Habitación Doble (capacidad hasta 4 personas) dispone de dos camas amplias para estadías familiares o compartidas, manteniendo todos los servicios incluidos.",
      "Nuestro horario estándar de ingreso (check-in) es a las 13:00 y de salida (check-out) a las 12:00. Puedes consultar disponibilidad en línea o por WhatsApp y reservar directo con tarifa transparente.",
    ].join("\n\n"),
    image: "/fotos/matrimonial-1.jpg",
    publishedAt: "2026-11-29T15:00:00Z",
  },
];
