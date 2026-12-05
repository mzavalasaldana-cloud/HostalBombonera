-- Fase Ajustes (ejecutar manualmente en Supabase SQL Editor; idempotente)
-- Agrega almacenamiento de foto real (bytea) para productos de Bar y Tienda
-- y limpia fotos de habitaciones/hostal heredadas en el catálogo.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS photo_data bytea,
  ADD COLUMN IF NOT EXISTS photo_mime_type text;

ALTER TABLE products
  ALTER COLUMN photo SET DEFAULT '';

UPDATE products
SET photo = ''
WHERE photo LIKE '/fotos/%';
