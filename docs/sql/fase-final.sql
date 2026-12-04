-- =============================================================================
-- Migración manual Fase Final — Hostal La Bombonera
-- Ejecutar en el SQL Editor de Supabase (NO usar db:migrate / db:seed sobre producción).
-- =============================================================================

-- 1. 2FA TOTP opcional para usuarios (rol propietario)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS totp_secret text,
  ADD COLUMN IF NOT EXISTS totp_enabled boolean NOT NULL DEFAULT false;

-- 2. Blog integrado (reemplaza CMS externo)
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  summary text NOT NULL,
  content text NOT NULL,
  image text NOT NULL DEFAULT '/fotos/hero-hostal.jpg',
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posts_published_idx
  ON posts (published, published_at);

-- 3. Reseñas con moderación
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL,
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reviews_approved_idx
  ON reviews (approved, created_at);

-- 4. Tres entradas iniciales del blog sobre Chepén y el hostal (sin datos inventados)
INSERT INTO posts (title, slug, summary, content, image, published, published_at)
VALUES
  (
    'Qué visitar en Chepén: guía práctica desde el centro',
    'que-visitar-en-chepen-guia-practica',
    'Lugares imperdibles cerca del hostal: Plaza de Armas, el mirador del Cerro Chepén y el complejo San José de Moro.',
    E'Chepén combina historia mochica, tradición norteña y un clima cálido ideal para recorrer la ciudad a pie desde el centro.\n\nA pocas cuadras del Hostal La Bombonera puedes iniciar tu recorrido en la Plaza de Armas de Chepén, punto de encuentro rodeado de comercios, cafés y restaurantes locales.\n\nPara quienes buscan vistas panorámicas, el ascenso al Cerro Chepén y su Vía Crucis regala una vista completa del valle del Jequetepeque, especialmente recomendable al atardecer.\n\nSi te interesa la arqueología, a pocos minutos en auto se encuentra el Complejo Arqueológico San José de Moro, reconocido por las tumbas de las sacerdotisas mochicas.',
    '/fotos/recepcion.jpg',
    true,
    '2026-11-15T15:00:00Z'
  ),
  (
    'Cómo llegar a Chepén y moverte por la ciudad',
    'como-llegar-a-chepen-y-moverte-por-la-ciudad',
    'Rutas por la Panamericana Norte desde Trujillo y Chiclayo, ubicación céntrica en Calle Arequipa 712 y cochera gratuita.',
    E'Chepén está ubicado estratégicamente sobre la Panamericana Norte (kilómetro 694 aproximadamente), lo que facilita el acceso por carretera tanto desde Trujillo (al sur) como desde Chiclayo (al norte).\n\nSi viajas en bus interprovincial, los terminales se encuentran a pocos minutos en mototaxi o taxi de Calle Arequipa 712, donde está ubicado el Hostal La Bombonera.\n\nSi llegas en vehículo propio o de trabajo, contamos con cochera gratuita dentro del establecimiento (sujeta a orden de llegada) y recepción las 24 horas para coordinar tu ingreso sin contratiempos.\n\nDesde nuestra ubicación céntrica puedes desplazarte caminando hacia bancos, farmacias, notarías y restaurantes del centro de Chepén.',
    '/fotos/cochera.jpg',
    true,
    '2026-11-22T15:00:00Z'
  ),
  (
    'Cómo elegir tu habitación en Hostal La Bombonera',
    'habitaciones-y-servicios-hostal-la-bombonera',
    'Compara nuestra Habitación Matrimonial y Habitación Doble, conoce nuestros horarios y reserva directo sin comisiones.',
    E'Contamos con 12 habitaciones distribuidas en 3 pisos, pensadas para viajes de trabajo, parejas o familias que visitan Chepén.\n\nLa Habitación Matrimonial (capacidad hasta 2 personas) ofrece cama de dos plazas, baño privado con agua caliente, Wi-Fi en los 3 pisos y TV con Netflix, Disney Plus y YouTube.\n\nLa Habitación Doble (capacidad hasta 4 personas) dispone de dos camas amplias para estadías familiares o compartidas, manteniendo todos los servicios incluidos.\n\nNuestro horario estándar de ingreso (check-in) es a las 13:00 y de salida (check-out) a las 12:00. Puedes consultar disponibilidad en línea o por WhatsApp y reservar directo con tarifa transparente.',
    '/fotos/matrimonial-1.jpg',
    true,
    '2026-11-29T15:00:00Z'
  )
ON CONFLICT (slug) DO NOTHING;
