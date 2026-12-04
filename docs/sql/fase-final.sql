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

-- 4. Cuatro entradas iniciales de Guía de Chepén (sin datos inventados)
INSERT INTO posts (title, slug, summary, content, image, published, published_at)
VALUES
  (
    'Qué hacer en Chepén',
    'que-hacer-en-chepen',
    'Recorridos recomendados cerca del centro: Plaza de Armas, mirador del Cerro Chepén, Vía Crucis y gastronomía norteña.',
    E'Chepén es una ciudad acogedora del valle del Jequetepeque ideal para recorrer a pie desde el centro, combinando tradición norteña, miradores y descanso.\n\nPuedes iniciar tu recorrido en la Plaza de Armas de Chepén, rodeada de comercios, cafés y restaurantes típicos donde probar platos del norte peruano.\n\nAl caer la tarde, una visita infaltable es el Cerro Chepén y su Vía Crucis, desde donde se obtiene una vista panorámica de toda la ciudad y sus alrededores.\n\nSi viajas por trabajo o en familia, alojarte en Calle Arequipa 712 te permite moverte con facilidad por el centro sin perder tiempo en traslados.',
    '/fotos/recepcion.jpg',
    true,
    '2026-11-10T15:00:00Z'
  ),
  (
    'Hotel con cochera en Chepén',
    'hotel-con-cochera-en-chepen',
    'Viaja tranquilo con vehículo propio: conoce nuestra cochera gratuita, recepción 24 horas y habitaciones en el centro.',
    E'Encontrar un hospedaje céntrico con estacionamiento incluido marca la diferencia cuando viajas en auto particular o movilidad de trabajo por el norte del país.\n\nEn el Hostal La Bombonera ofrecemos cochera gratuita para huéspedes dentro del establecimiento (sujeta a orden de llegada), cámaras de seguridad y atención en recepción las 24 horas.\n\nAdemás, todas nuestras habitaciones incluyen Wi-Fi en los 3 pisos, agua caliente y TV con streaming. Conoce el detalle completo en [Servicios incluidos](/servicios).\n\n¿Ya tienes fechas definidas? Consulta disponibilidad en línea y separa tu habitación directamente desde [Reservar en línea](/reservar).',
    '/fotos/cochera.jpg',
    true,
    '2026-11-18T15:00:00Z'
  ),
  (
    'Fiestas de Chepén',
    'fiestas-de-chepen',
    'Calendario cultural y celebraciones tradicionales de la provincia de Chepén para planificar tu visita con anticipación.',
    E'A lo largo del año, Chepén celebra festividades cívicas, religiosas y patronales que reúnen a visitantes de todo La Libertad y Lambayeque.\n\nEntre las fechas más representativas destacan la Semana Turística y aniversario provincial de Chepén en septiembre, así como las celebraciones de Semana Santa con el tradicional ascenso al Vía Crucis del Cerro Chepén.\n\nDurante estas temporadas la demanda de alojamiento en el centro aumenta, por lo que recomendamos reservar con anticipación para asegurar habitación y cochera.',
    '/fotos/hero-hostal.jpg',
    true,
    '2026-11-24T15:00:00Z'
  ),
  (
    'Cómo llegar a San José de Moro',
    'como-llegar-a-san-jose-de-moro',
    'Indicaciones prácticas para visitar el Complejo Arqueológico San José de Moro desde el centro de Chepén.',
    E'El Complejo Arqueológico San José de Moro, famoso por los hallazgos de la cultura Mochica y sus sacerdotisas, es uno de los atractivos culturales más importantes de la provincia.\n\nDesde el centro de Chepén se accede tomando la ruta hacia el norte por la Panamericana Norte y el desvío hacia el centro poblado de San José de Moro, en un trayecto corto en auto particular o movilidad local.\n\nSe recomienda ir por la mañana, llevar sombrero, agua y bloqueador solar, y consultar en recepción las referencias locales antes de salir.\n\nRevisa nuestra ubicación exacta en Calle Arequipa 712 y cómo desplazarte desde [Ubicación y cómo llegar](/ubicacion).',
    '/fotos/matrimonial-1.jpg',
    true,
    '2026-12-01T15:00:00Z'
  )
ON CONFLICT (slug) DO NOTHING;
