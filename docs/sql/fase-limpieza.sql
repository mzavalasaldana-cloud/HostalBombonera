-- =====================================================================
-- Fase limpieza (07/12/2026): quitar datos de ejemplo de la base de datos.
--   * Correo del hostal: msaldana.skf@hotmail.com (indicado por el equipo).
--   * RUC: se borra el RUC inventado (20601234567); queda vacío y no se muestra.
--   * Productos del bar: se quita "(precio referencial)" de las descripciones
--     y la etiqueta de precio referencial (decisión del equipo: precios reales).
-- Idempotente: se puede ejecutar más de una vez sin efectos adicionales.
-- =====================================================================
begin;

update settings
set value = jsonb_set(
      jsonb_set(value, '{email}', to_jsonb('msaldana.skf@hotmail.com'::text), true),
      '{ruc}', to_jsonb(''::text), true)
where key = 'hostel_info'
  and (value->>'email' is distinct from 'msaldana.skf@hotmail.com'
       or coalesce(value->>'ruc', '') <> '');

update products
set description = regexp_replace(description, '\s*\(precio referencial\)', '', 'gi'),
    is_referential_price = false
where description ~* '\(precio referencial\)'
   or is_referential_price;

commit;

-- Verificación (debe devolver 0 y 0):
select
  (select count(*) from settings
     where value::text ~* '(bombonera\.test|20601234567)') as settings_con_ejemplo,
  (select count(*) from products
     where description ~* 'referencial' or is_referential_price) as productos_con_referencial;
