# SPEC — Sistema de reservas y gestión del Hostal "La Bombonera" (Chepén)

> Proyecto académico (curso Marketing y Medios Sociales, Ingeniería de Sistemas – UNT). **No es para uso comercial**: todo debe funcionar con planes gratuitos. Los datos son de ejemplo salvo los que se indican como reales.

## 1. Objetivo
Un solo sistema web con cuatro módulos que comparten la misma base de datos:
1. **Web pública de reservas** (motor de reservas con disponibilidad real).
2. **Panel de recepción** (operación diaria del hostal).
3. **CRM y fidelización** (ficha del huésped, consentimientos, cliente frecuente).
4. **Asistente de reservas por WhatsApp** (bot conectado a WhatsApp Cloud API) + **dashboard de KPI**.

Idioma de toda la interfaz: **español (Perú)**. Moneda: **S/** (soles), formato `S/ 1 234,50`. Zona horaria: **America/Lima**. Fechas `dd/mm/aaaa`.

## 2. Stack (100 % gratuito)
| Capa | Tecnología |
|---|---|
| App (web + panel + API + webhook) | **Next.js 16** (App Router, TypeScript estricto, Server Components y Server Actions) — **CMS integrado en el panel (en lugar de WordPress)** |
| Estilos | Tailwind CSS v4 + componentes propios (o shadcn/ui), íconos `lucide-react` |
| Base de datos | **PostgreSQL** — en local con Docker (`postgres:16`), en la nube con **Supabase (plan Free)** usando su cadena de conexión |
| Acceso a datos | **Drizzle ORM** + `drizzle-kit` (migraciones versionadas en `/drizzle`) con el driver `postgres` (postgres.js) |
| Autenticación | Propia: `bcryptjs` para contraseñas + sesión firmada con `jose` (JWT en cookie httpOnly, SameSite=Lax, Secure en producción, 12 h) + **2FA opcional por TOTP (`otplib`) para propietario** |
| Validación | `zod` en todos los formularios, Server Actions y endpoints |
| Gráficos | `recharts` |
| Fechas | `date-fns` + `date-fns-tz` |
| WhatsApp | **WhatsApp Cloud API** de Meta con el **número de prueba gratuito** (hasta 5 destinatarios verificados) |
| Tareas programadas | Vercel Cron (plan Hobby: 1 ejecución diaria) |
| Pruebas | Vitest (lógica) + Playwright (flujos principales) |
| Despliegue | **Vercel Hobby** (uso no comercial/académico) + GitHub |

Prohibido: servicios de pago, claves en el código, dependencias innecesarias.

## 3. Datos del hostal (reales, del proyecto)
- Nombre: **Hostal La Bombonera** — lema: *“Tu descanso, en el centro de Chepén”*.
- Dirección: Calle Arequipa 712, Chepén (a unas cuadras de la Plaza de Armas). Teléfono/WhatsApp de contacto: 906 849 277.
- 12 habitaciones: **10 matrimoniales** y **2 dobles**, en 3 pisos.
- Servicios: recepción 24 h, Wi-Fi en todos los pisos, TV con Netflix, Disney Plus y YouTube, agua caliente, **cochera gratis**, cámaras de seguridad, boleta y factura electrónica.
- Tarifa real: matrimonial **desde S/ 50** la noche. Doble: **S/ 70 (valor de ejemplo, configurable)**.
- Hora de ingreso/salida, política de cancelación y adelanto: **configurables** en Ajustes (valores por defecto: ingreso 13:00, salida 12:00, cancelación gratuita hasta 24 h antes, adelanto = 1 noche).
- Colores de marca: fondo `#FFFFFF`, superficie `#F0F7FC`, azul claro `#5AB0E6`, azul de acción `#1E6FA8` (hover `#175A8A`), azul profundo `#0F3D5E`, texto `#1F2A37` / `#5B6B7B`, bordes `#D6E6F2`, verde WhatsApp `#1A7F4B` (solo para acciones de WhatsApp), rojo `#C0392B` (errores), ámbar `#B7791F` (avisos). Tipografía: Inter o similar.

## 4. Roles
- **propietario**: todo (incluye caja, KPI, usuarios, ajustes, tarifas).
- **recepcion**: reservas, calendario, check-in/out, huéspedes, conversaciones de WhatsApp, caja del día (solo registrar, no borrar).
Usuarios de ejemplo (seed): `propietario@bombonera.test` / `Propietario123!` y `recepcion@bombonera.test` / `Recepcion123!`.

## 5. Modelo de datos (PostgreSQL)
Usar `uuid` como PK (`gen_random_uuid()`), `timestamptz` para marcas de tiempo y `date` para fechas de estancia.

- **settings**(key PK, value jsonb) — datos del hostal, horarios, política, adelanto, número de WhatsApp.
- **users**(id, name, email único, password_hash, role `propietario|recepcion`, active, totp_secret nullable, totp_enabled bool, created_at).
- **room_types**(id, code `MAT|DOB`, name, capacity, base_price numeric(10,2), description, amenities text[], photos text[]).
- **rooms**(id, number único, floor, room_type_id, status `disponible|ocupada|limpieza|mantenimiento`, notes).
- **guests**(id, first_name, last_name, phone (E.164, único si no es nulo), email, doc_type `DNI|CE|PAS` nullable, doc_number nullable, segment `pareja|trabajo|familia|turismo|otro`, source_channel, stays_count int default 0, is_frequent bool, created_at). *El documento solo se pide en el check-in, no en la reserva en línea.*
- **consents**(id, guest_id, purpose `reserva|promociones`, granted bool, medium `web|whatsapp|recepcion`, granted_at, revoked_at).
- **reservations**(id, code único tipo `LB-7K3Q`, guest_id, room_id, room_type_id, check_in date, check_out date, nights (generada), adults, children, total numeric, deposit numeric, paid numeric, status `pendiente_pago|confirmada|en_casa|finalizada|cancelada|no_show`, channel `web|whatsapp|recepcion|telefono|facebook|instagram|tiktok|google|booking|otro`, utm_source, utm_medium, utm_campaign, invoice_type `boleta|factura`, ruc nullable, arrival_time, notes, hold_expires_at, created_by (user nullable), created_at, checked_in_at, checked_out_at, cancelled_at).
  - **Anti-sobreventa obligatorio**: extensión `btree_gist` y restricción
    `EXCLUDE USING gist (room_id WITH =, daterange(check_in, check_out, '[)') WITH &&) WHERE (status IN ('pendiente_pago','confirmada','en_casa'))`.
  - `CHECK (check_out > check_in)`.
- **payments**(id, reservation_id, amount, method `yape|plin|tarjeta|efectivo|transferencia`, reference, verified_by user, paid_at). Es la **caja**.
- **benefits**(id, guest_id, type `noche_descuento`, granted_at, used_at, reservation_id nullable).
- **wa_conversations**(id, phone único, guest_id nullable, state text, data jsonb, handoff bool, unknown_count int, last_message_at, created_at).
- **wa_messages**(id, conversation_id, wa_message_id único nullable (idempotencia), direction `in|out`, body, sender `cliente|bot|recepcion`, created_at).
- **audit_log**(id, user_id, action, entity, entity_id, detail jsonb, created_at).
- **posts**(id, title, slug único, summary, content, image, published bool, published_at, created_at, updated_at) — CMS integrado en el panel (en lugar de WordPress).
- **reviews**(id, name, rating `1..5`, comment, approved bool, created_at).

Vistas SQL para KPI (ver §9).

## 6. Reglas de negocio
1. **Disponibilidad**: un tipo está disponible si existe al menos una habitación de ese tipo sin reservas activas que se crucen con `[check_in, check_out)` y que no esté en mantenimiento.
2. **Asignación**: al reservar se asigna automáticamente la habitación libre de menor número del tipo; recepción puede reasignar (la restricción de la BD protege contra cruces).
3. **Bloqueo temporal**: una reserva en línea nace `pendiente_pago` con `hold_expires_at = now() + 15 min`. Una tarea libera (pasa a `cancelada`) las vencidas; además, toda consulta de disponibilidad ignora holds vencidos.
4. **Pago**: la confirmación requiere que recepción **verifique** el abono (Yape/Plin) en el panel; nunca por captura de pantalla. En el prototipo el pago en línea es **simulado** (botón “Ya pagué” deja la reserva en `pendiente_pago` con aviso a recepción). Opción “Pagar en recepción”: requiere hora de llegada y la habitación se libera si no llega 2 h después.
5. **Total** = noches × tarifa del tipo (tarifas por tipo en `room_types.base_price`).
6. **Check-in**: pide tipo y número de documento, cambia habitación a `ocupada`, reserva a `en_casa`.
7. **Check-out**: exige saldo 0 (o registra el pago), reserva `finalizada`, habitación a `limpieza`, `guests.stays_count += 1`. Al llegar a **5 estancias**: `is_frequent = true` y se crea un **beneficio** `noche_descuento`.
8. **Consentimientos** (Ley N.° 29733): casilla de privacidad obligatoria **sin premarcar**; casilla de promociones **opcional y separada**, sin premarcar. Las promociones por WhatsApp solo se envían a quien tiene `promociones` vigente, máximo 2 al mes, con opción “BAJA”.
9. **Canal de origen**: toda reserva guarda su canal y UTM; sin eso no hay KPI.
10. Recepción no puede borrar pagos ni reservas: solo anular con motivo (queda en `audit_log`).

## 7. Pantallas
### Web pública (`/`)
- Inicio: foto principal, lema, buscador de fechas (llegada, salida, personas) → “Ver disponibilidad”, 3 beneficios (cochera gratis, recepción 24 h, Wi-Fi y Netflix), tarjetas de habitaciones con precio “desde”, reseñas (solo reales; si no hay, no mostrar números inventados), mapa (iframe de Google Maps), preguntas frecuentes, pie con datos legales y enlace al **Libro de Reclamaciones**, botón flotante de WhatsApp con mensaje prellenado.
- `/habitaciones`, `/habitaciones/[tipo]`, `/servicios`, `/ubicacion`, `/blog`, `/blog/[slug]`, `/resenas`, `/preguntas-frecuentes`, `/legal/privacidad`, `/legal/terminos`, `/libro-de-reclamaciones` (formulario que guarda el reclamo con código). Banner de cookies con consentimiento previo para GA4 y Meta Pixel.
- `/reservar`: paso 1 fechas y personas → paso 2 tipo de habitación con total → paso 3 datos mínimos (nombre, celular, hora estimada de llegada, boleta/factura + RUC opcional) y consentimientos → paso 4 pago (Yape/Plin simulado con QR de ejemplo, o pagar en recepción) → `/reservar/confirmacion/[code]` (noindex) con código, total, adelanto, saldo, botones a WhatsApp y Google Maps.
- Mobile first, accesible (contraste 4,5:1, objetivos táctiles de 44 px, `alt` en imágenes), metadatos SEO por página, `sitemap.xml`, `robots.txt`, JSON-LD `LodgingBusiness`. Capturar `utm_*` de la URL y guardarlos en la reserva.
- Fotos: usar marcadores `/public/fotos/*.jpg` con un aviso “Imagen referencial”.

### Panel (`/panel`, requiere sesión)
- **Hoy**: llegadas, salidas, huéspedes en casa, habitaciones por estado, reservas pendientes de verificar pago, conversaciones derivadas a recepción.
- **Calendario**: cuadrícula habitaciones × 14 días con bloques de reserva por estado (colores), navegación por semanas, clic en celda vacía = nueva reserva.
- **Reservas**: lista con filtros (fecha, estado, canal), búsqueda por código/nombre/celular, detalle con acciones: verificar pago, registrar pago, check-in, check-out, cambiar habitación, cancelar/no show (con motivo).
- **Nueva reserva** (presencial/teléfono): mismo motor de disponibilidad.
- **Habitaciones**: estado y cambio rápido (limpieza → disponible).
- **Huéspedes (CRM)**: lista con filtros (segmento, frecuente, con opt-in), ficha con historial de estancias, consentimientos, beneficios y conversaciones.
- **Caja**: pagos del día por método, total, cierre del día imprimible.
- **WhatsApp**: bandeja de conversaciones, marcar derivadas, responder como recepción, **Simulador** del bot.
- **Blog** (solo propietario): CMS integrado en el panel (en lugar de WordPress) para crear, editar, publicar y despublicar artículos.
- **Reseñas**: moderación (aprobar, ocultar y eliminar) de reseñas enviadas desde `/resenas`.
- **KPI** (solo propietario): ver §9.
- **Ajustes** (solo propietario): datos del hostal, horarios, políticas, tarifas, usuarios y 2FA TOTP opcional.

## 8. Bot de WhatsApp
- Webhook `GET /api/whatsapp` (verificación con `WHATSAPP_VERIFY_TOKEN`) y `POST /api/whatsapp` (validar firma `X-Hub-Signature-256` con `WHATSAPP_APP_SECRET`, responder 200 rápido, idempotencia por `wa_message_id`).
- Envío por Graph API `POST https://graph.facebook.com/<versión vigente>/<PHONE_NUMBER_ID>/messages` con `WHATSAPP_TOKEN`. Usar mensajes **interactivos** (botones de respuesta y listas) cuando aplique.
- **Motor conversacional determinista** (máquina de estados; sin IA generativa, no inventa respuestas). Debe ser una función pura `handleIncoming(conversation, message) → {replies, newState, actions}` probada con Vitest y reutilizada por el webhook y por el **Simulador** del panel.
- Menú: 1) Habitaciones y precios 2) Ver disponibilidad y reservar 3) Ubicación y cómo llegar 4) Preguntas frecuentes 5) Hablar con recepción.
- Flujo de reserva: fecha de llegada (acepta `12/12`, `12/12/2026`, “mañana”, “hoy”) → noches → tipo (solo los disponibles) → personas → nombre → aceptar privacidad (enlace) → ¿promociones? (sí/no) → boleta o factura (+RUC de 11 dígitos validado) → resumen con total y adelanto → pago (Yape/Plin simulado o en recepción) → código de reserva. Crea huésped, consentimientos y reserva en la misma BD con `channel = 'whatsapp'`.
- Derivación a persona: si el cliente elige 5, escribe “asesor/recepción” o hay **2 mensajes no entendidos seguidos** → `handoff = true`, aviso en el panel; el bot no responde hasta que recepción cierre la derivación.
- Comandos: “menú” (reinicia), “BAJA” (revoca promociones).
- Plantillas (para el número de prueba usar `hello_world`; dejar definidas en el código las plantillas `recordatorio_reserva` y `pedido_resena` para cuando se aprueben).
- Cron diario `/api/cron/diario` (protegido con `CRON_SECRET`): libera holds vencidos, envía recordatorio a llegadas de mañana y pedido de reseña a salidas de ayer (solo destinatarios con ventana activa o plantilla disponible; en modo prueba, registrar en `wa_messages`).
- Si faltan las variables de WhatsApp, el sistema funciona igual y el webhook queda desactivado (modo simulador).

## 9. KPI (Capítulo XI del proyecto)
Filtro por rango de fechas (por defecto mes actual) y comparación con el periodo anterior. Tarjetas con semáforo (verde ≥ meta, ámbar ≥ 80 % de la meta, rojo < 80 %) y metas editables en Ajustes:
- Ocupación % (noches vendidas ÷ noches disponibles), ADR (ingreso ÷ noches vendidas), RevPAR.
- Reservas totales, **% de reservas digitales** (web + whatsapp + redes; meta 15 %), reservas e ingresos por canal (gráfico de barras).
- Conversaciones de WhatsApp, **tasa de conversión conversación → reserva** (meta 25 %), % resueltas por el bot sin derivar (meta 60 %).
- Cancelaciones y no shows %, **tasa de recompra** (meta 20 %), contactos con opt-in (meta 120), huéspedes frecuentes.
- Gráficos: ocupación diaria (línea), reservas por canal (barras), embudo conversaciones → reservas → estancias.
- Exportar a CSV.

## 10. Datos de ejemplo (seed)
- Ajustes, 2 tipos, 12 habitaciones (101–104, 201–204, 301–304; dobles: 104 y 204).
- ~60 huéspedes y ~150 reservas en los últimos 90 días y los próximos 30, con canales, segmentos y estados variados, pagos, 3 clientes frecuentes y conversaciones de WhatsApp de ejemplo. Marcar en la interfaz del panel con una franja “Datos de demostración”.
- Script `npm run db:seed` y `npm run db:reset`.

## 11. Calidad y seguridad
- TypeScript sin `any`, ESLint sin errores, `npm run build` sin errores.
- Toda Server Action y endpoint valida con zod y verifica sesión y rol en el servidor.
- Rutas `/panel/**` protegidas (redirigir a `/login`); límite de intentos en el login.
- Nunca exponer `DATABASE_URL`, tokens ni secretos al cliente. `.env.example` documentado.
- No enviar datos personales a analítica. Registrar acciones sensibles en `audit_log`.
- Pruebas mínimas: disponibilidad y anti-sobreventa (dos reservas simultáneas → solo una pasa), cálculo de total, máquina de estados del bot (reserva completa, derivación, BAJA), flujo web de reserva (Playwright), login y permisos por rol.

## 12. Variables de entorno
`DATABASE_URL`, `SESSION_SECRET`, `APP_URL`, `CRON_SECRET`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_GRAPH_VERSION`, `NEXT_PUBLIC_WHATSAPP_NUMBER` (para el botón wa.me), `NEXT_PUBLIC_GOOGLE_REVIEW_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID`.
