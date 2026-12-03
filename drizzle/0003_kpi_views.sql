CREATE OR REPLACE VIEW "v_kpi_daily_room_nights" AS
SELECT
  gs.stay_date::date AS "stay_date",
  r."id" AS "reservation_id",
  r."room_id",
  r."channel",
  r."status",
  (r."total"::numeric / NULLIF(r."nights", 0)) AS "nightly_revenue"
FROM "reservations" r
CROSS JOIN LATERAL generate_series(
  r."check_in"::timestamp,
  (r."check_out" - 1)::timestamp,
  interval '1 day'
) AS gs("stay_date")
WHERE r."status" IN ('confirmada', 'en_casa', 'finalizada');--> statement-breakpoint

CREATE OR REPLACE VIEW "v_kpi_channel_reservations" AS
SELECT
  r."id",
  r."code",
  r."check_in",
  r."check_out",
  r."nights",
  r."total",
  r."paid",
  r."status",
  r."channel",
  r."utm_source",
  r."utm_medium",
  r."utm_campaign",
  r."created_at",
  (r."channel" IN ('web', 'whatsapp', 'facebook', 'instagram', 'tiktok')) AS "is_digital",
  (r."status" IN ('pendiente_pago', 'confirmada', 'en_casa', 'finalizada')) AS "is_active_sale"
FROM "reservations" r;--> statement-breakpoint

CREATE OR REPLACE VIEW "v_kpi_crm_metrics" AS
SELECT
  (SELECT count(*)::int FROM "guests" WHERE "stays_count" >= 1) AS "guests_with_stays",
  (SELECT count(*)::int FROM "guests" WHERE "stays_count" >= 2) AS "repeat_guests",
  (SELECT count(*)::int FROM "guests" WHERE "is_frequent" = true) AS "frequent_guests",
  (
    SELECT count(DISTINCT c."guest_id")::int
    FROM "consents" c
    WHERE c."purpose" = 'promociones'
      AND c."granted" = true
      AND c."revoked_at" IS NULL
  ) AS "active_opt_in_contacts";
