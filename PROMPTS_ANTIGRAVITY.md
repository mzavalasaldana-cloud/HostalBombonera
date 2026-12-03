# Prompts para construir el sistema del Hostal La Bombonera con Antigravity

## Antes de empezar (una sola vez)
1. Instala **Docker Desktop**, **Node.js 22 LTS** y **Git**.
2. Abre la carpeta `HostalBombonera` en Antigravity (File → Open Folder). Ya contiene `docs/SPEC.md` (la especificación) y este archivo.
3. En Antigravity usa el modo **Planning** (que primero muestre el plan y lo apruebes) y revisa el *Implementation Plan* antes de aceptar.
4. **Un prompt por conversación nueva**, en orden. Al terminar cada uno, prueba lo que pide la sección *Criterios de aceptación* y haz commit. Si algo falla, usa el **Prompt de corrección** del final.

---

## Prompt 1 — Proyecto, base de datos y acceso

```
Lee completo docs/SPEC.md: es la especificación obligatoria de todo el proyecto. Respétala en cada decisión y no agregues servicios de pago.

Tarea (etapa 1 de 7):
1. Crea una app Next.js 16 (App Router, TypeScript estricto, Tailwind CSS v4, ESLint, carpeta src/, alias @/*) en la raíz de esta carpeta, conservando docs/ y PROMPTS_ANTIGRAVITY.md (si el generador no acepta una carpeta con archivos, créala en una subcarpeta temporal y mueve su contenido a la raíz). Inicializa git con un .gitignore adecuado.
2. Agrega docker-compose.yml con postgres:16 (puerto 5432, volumen persistente) para desarrollo local, y .env.example con todas las variables de la sección 12 de la SPEC.
3. Configura Drizzle ORM + drizzle-kit con el driver postgres (postgres.js). Crea el esquema completo de la sección 5 (tablas, enums, índices, la restricción EXCLUDE anti-sobreventa con btree_gist y los CHECK) y genera la migración inicial. Si drizzle-kit no puede expresar el EXCLUDE, agrégalo en una migración SQL personalizada.
4. Escribe el seed de la sección 10 (ajustes, tipos, 12 habitaciones, 2 usuarios con contraseña bcrypt, ~60 huéspedes, ~150 reservas en los últimos 90 días y los próximos 30 sin cruces, pagos, consentimientos, beneficios y conversaciones de ejemplo). Scripts npm: db:up (docker), db:migrate, db:seed, db:reset, dev, build, lint, test.
5. Implementa la autenticación propia de la sección 2 y 11: /login, cierre de sesión, sesión JWT con jose en cookie httpOnly, helper getSession() y requireRole(), protección de /panel/** (usa la convención de Next 16; si la versión instalada usa middleware.ts en lugar de proxy.ts, usa la que corresponda) y límite de intentos de login.
6. Crea un layout base del panel (barra lateral con: Hoy, Calendario, Reservas, Habitaciones, Huéspedes, Caja, WhatsApp, KPI, Ajustes; mostrar solo lo permitido por rol) con la franja "Datos de demostración" y los colores de marca de la sección 3. Las páginas pueden quedar como "En construcción" excepto /panel (Hoy) con datos básicos.
7. Crea src/lib/ con: db.ts, money.ts (formato S/ 1 234,50), dates.ts (zona America/Lima, dd/mm/aaaa) y availability.ts con las funciones de disponibilidad y asignación de la sección 6 (reglas 1, 2, 3 y 5), con pruebas Vitest, incluida una prueba de concurrencia: dos reservas simultáneas sobre la última habitación libre → solo una se guarda.

Criterios de aceptación: npm run db:up && npm run db:reset levanta la base con datos; npm run dev abre /login; ambos usuarios de ejemplo entran y ven solo su menú; npm run lint, npm run test y npm run build pasan sin errores. Al final, resume qué hiciste y cómo probarlo.
```

---

## Prompt 2 — Panel de recepción

```
Lee docs/SPEC.md (secciones 4, 6, 7 "Panel" y 11) y revisa el código existente antes de cambiar nada.

Tarea (etapa 2 de 7): construye el panel de recepción completo.
- Hoy: llegadas, salidas, en casa, habitaciones por estado, pagos por verificar, conversaciones derivadas. Acciones rápidas desde cada tarjeta.
- Calendario: cuadrícula habitaciones × 14 días, bloques de reserva coloreados por estado, navegación por semanas, clic en bloque abre la reserva y clic en celda libre abre "Nueva reserva" con habitación y fecha precargadas.
- Reservas: lista paginada con filtros (rango de fechas, estado, canal), búsqueda por código/nombre/celular y detalle con acciones: verificar pago, registrar pago (método y referencia), check-in (pide tipo y número de documento), check-out (exige saldo 0 o registrar el pago), cambiar habitación, cancelar y no show con motivo. Aplica las reglas 4, 6, 7 y 10 de la sección 6.
- Nueva reserva presencial/teléfono usando src/lib/availability.ts y el mismo cálculo de total.
- Habitaciones: tarjetas por piso con estado y cambio rápido (limpieza → disponible, mantenimiento).
- Caja: pagos del día por método, total, filtro por fecha y vista imprimible de cierre.
- Todas las mutaciones con Server Actions validadas con zod, verificación de sesión y rol en el servidor, registro en audit_log y mensajes de éxito o error en español.
- Interfaz cómoda en tablet y celular (recepción puede usar solo un celular).

Criterios de aceptación: con el usuario recepcion se puede crear una reserva presencial, registrar el pago, hacer check-in y check-out; la habitación pasa a limpieza y el contador de estancias del huésped sube; intentar asignar una habitación ocupada en esas fechas muestra un error claro (la BD lo impide); recepcion no ve KPI ni Ajustes. lint, test y build sin errores. Agrega pruebas de las reglas de check-out y de permisos.
```

---

## Prompt 3 — CRM y fidelización

```
Lee docs/SPEC.md (secciones 5, 6 reglas 7 a 9, y 7 "Huéspedes") y revisa el código existente.

Tarea (etapa 3 de 7): módulo Huéspedes (CRM) y fidelización.
- Lista de huéspedes con búsqueda y filtros: segmento, canal de origen, frecuente, con consentimiento de promociones vigente.
- Ficha del huésped: datos editables, historial de estancias con totales, consentimientos (fecha, medio, revocar), beneficios (otorgado/usado), conversaciones de WhatsApp y botón "Escribir por WhatsApp" (wa.me con mensaje prellenado).
- Fidelización: al registrar la 5.ª estancia marcar is_frequent y crear el beneficio noche_descuento (si ya existe la lógica en el check-out, reutilízala). Al crear una reserva para un huésped con beneficio disponible, ofrecer aplicarlo (descuento de una noche) y marcarlo como usado.
- Lista de difusión: vista que muestra solo huéspedes con promociones vigentes, con botón exportar CSV y aviso de que los envíos se limitan a 2 por mes.
- Evitar duplicados: al crear huésped buscar por celular; ofrecer fusionar duplicados (solo propietario).

Criterios de aceptación: un huésped con 4 estancias pasa a frecuente al cerrar la 5.ª y su beneficio aparece y se puede aplicar en la siguiente reserva; revocar promociones lo saca de la lista de difusión; pruebas de la regla de fidelización. lint, test y build sin errores.
```

---

## Prompt 4 — Web pública y motor de reservas

```
Lee docs/SPEC.md (secciones 3, 6 y 7 "Web pública") y revisa el código existente.

Tarea (etapa 4 de 7): web pública del hostal y motor de reservas.
- Páginas: inicio, /habitaciones, /habitaciones/[tipo], /servicios, /ubicacion, /preguntas-frecuentes, /legal/privacidad, /legal/terminos y /libro-de-reclamaciones (formulario que guarda el reclamo con código y fecha; crea la tabla necesaria con una migración nueva).
- Diseño mobile first con la identidad de la sección 3: profesional, cálido y claro. Precio "desde" visible en cada tarjeta. Fotos como marcadores en /public/fotos con aviso "Imagen referencial". Sin reseñas ni cifras inventadas.
- /reservar en 4 pasos con indicador de progreso: fechas y personas → tipo disponible con total → datos mínimos y consentimientos (privacidad obligatoria sin premarcar, promociones opcional y separada) → pago (Yape/Plin simulado con QR de ejemplo, o pagar en recepción con hora de llegada) → /reservar/confirmacion/[code] (noindex). Aplica el bloqueo de 15 minutos con contador visible solo mientras el bloqueo es real.
- Guardar channel = web y los parámetros utm_* de la URL (persistirlos en una cookie de sesión del navegador al entrar).
- Botón flotante de WhatsApp (wa.me con NEXT_PUBLIC_WHATSAPP_NUMBER y mensaje prellenado) en todas las páginas.
- SEO: metadata por página (title ≤ 60 y description ≤ 155 caracteres), sitemap.xml, robots.txt, JSON-LD LodgingBusiness, Open Graph. Accesibilidad de la sección 7.
- La reserva creada aparece al instante en el panel (Hoy y Calendario) como pendiente de verificar pago.

Criterios de aceptación: reservar desde el celular (vista 375 px) en menos de 3 minutos; si no hay disponibilidad se sugieren otras fechas; dos navegadores que intentan la última habitación al mismo tiempo → solo uno confirma y el otro recibe un mensaje claro. Agrega una prueba Playwright del flujo completo de reserva. lint, test y build sin errores; Lighthouse móvil ≥ 90 en accesibilidad y SEO.
```

---

## Prompt 5 — Bot de WhatsApp

```
Lee docs/SPEC.md (secciones 6 y 8) y revisa el código existente.

Tarea (etapa 5 de 7): asistente de reservas por WhatsApp.
1. Motor conversacional en src/lib/bot/: máquina de estados determinista, función pura handleIncoming(conversation, message, deps) → {replies, newState, actions}, sin IA generativa. Implementa el menú, el flujo de reserva completo, ubicación, preguntas frecuentes (desde settings), derivación a recepción (opción 5, palabras "asesor"/"recepción" o 2 mensajes no entendidos seguidos), "menú" para reiniciar y "BAJA" para revocar promociones. Usa la misma lógica de disponibilidad, total, huéspedes, consentimientos y reservas que la web (channel = whatsapp). Mensajes cortos, cordiales y en español peruano.
2. Webhook en /api/whatsapp: GET de verificación con WHATSAPP_VERIFY_TOKEN; POST que valida la firma X-Hub-Signature-256 con WHATSAPP_APP_SECRET, responde 200 rápido, ignora duplicados por wa_message_id, guarda los mensajes en wa_messages y envía las respuestas por Graph API (mensajes interactivos con botones o listas cuando corresponda). Si faltan las variables de WhatsApp, el webhook queda desactivado sin romper el sistema.
3. Panel → WhatsApp: bandeja de conversaciones (derivadas primero), historial, responder como recepción (se envía por la API y queda con sender = recepcion) y botón "Devolver al bot".
4. Panel → WhatsApp → Simulador: chat estilo WhatsApp que usa el MISMO motor con un enviador simulado y la base de datos real, para demostrar el bot sin Meta. Mostrar a la derecha cómo se crea la reserva en tiempo real.
5. Cron diario /api/cron/diario (protegido con CRON_SECRET) y vercel.json con un cron diario: libera holds vencidos, recordatorio a llegadas de mañana y pedido de reseña a salidas de ayer (en modo prueba, solo registrar en wa_messages; plantillas recordatorio_reserva y pedido_resena definidas en código).

Criterios de aceptación: en el Simulador se completa una reserva de principio a fin y aparece en el Calendario con canal whatsapp; dos mensajes sin sentido derivan a recepción; BAJA revoca el consentimiento. Pruebas Vitest del motor: reserva completa, fecha inválida, sin disponibilidad, RUC inválido, derivación y BAJA; prueba de la verificación de firma del webhook. lint, test y build sin errores.
```

---

## Prompt 6 — Dashboard de KPI

```
Lee docs/SPEC.md (sección 9) y revisa el código existente.

Tarea (etapa 6 de 7): módulo KPI (solo propietario).
- Crea vistas o consultas SQL eficientes (en una migración nueva si usas vistas) para: ocupación %, ADR, RevPAR, reservas e ingresos por canal, % de reservas digitales, conversaciones de WhatsApp, conversión conversación → reserva, % resueltas por el bot sin derivar, cancelaciones y no shows %, tasa de recompra, contactos con opt-in y huéspedes frecuentes.
- Página /panel/kpi: filtro de rango (por defecto mes actual) con comparación contra el periodo anterior; tarjetas con semáforo (verde ≥ meta, ámbar ≥ 80 % de la meta, rojo < 80 %; para indicadores donde menos es mejor, invertir la regla); metas editables en Ajustes; gráficos con recharts: ocupación diaria (línea), reservas e ingresos por canal (barras), embudo conversaciones → reservas → estancias.
- Exportar a CSV las reservas del periodo con canal y UTM.
- Explicación breve (tooltip) de la fórmula de cada indicador.

Criterios de aceptación: con los datos del seed todas las tarjetas muestran valores coherentes (verifica a mano 2 indicadores con una consulta SQL y deja el resultado en el resumen); cambiar una meta cambia el color; recepcion no puede abrir /panel/kpi (prueba de permisos). lint, test y build sin errores.
```

---

## Prompt 7 — Revisión final, despliegue gratuito y documentación

```
Lee docs/SPEC.md completo y revisa todo el código como un revisor exigente.

Tarea (etapa 7 de 7):
1. Auditoría: verifica cada regla de la sección 6 y cada requisito de la sección 11; corrige lo que falte (validaciones zod, permisos en el servidor, secretos fuera del cliente, audit_log, estados vacíos y mensajes de error en español, accesibilidad). Ejecuta lint, test, build y las pruebas Playwright; todo debe pasar.
2. Prepara el despliegue 100 % gratuito y escribe docs/DESPLIEGUE.md paso a paso para un estudiante:
   - Supabase (plan Free): crear proyecto, copiar la cadena de conexión (usar el pooler en modo transacción para Vercel y desactivar prepared statements en postgres.js si corresponde), ejecutar migraciones y seed desde la computadora. Explicar que el plan Free se pausa tras 7 días sin actividad y cómo reactivarlo antes de la sustentación.
   - Vercel (plan Hobby, uso académico no comercial): importar el repositorio de GitHub, variables de entorno, cron diario.
   - Meta for Developers: crear app, agregar WhatsApp, usar el número de prueba gratuito, registrar hasta 5 números destinatarios, configurar el webhook (URL de Vercel + verify token), suscribirse al campo messages y generar un token permanente de usuario del sistema (el temporal vence en 24 h).
3. Escribe README.md: descripción, capturas (genéralas con Playwright en docs/capturas/), arquitectura (diagrama Mermaid), modelo de datos (diagrama ER en Mermaid), cómo correr en local, usuarios de prueba, scripts y estructura de carpetas.
4. Escribe docs/GUION_DEMO.md: recorrido de 7 minutos para la sustentación (web → reserva → panel → check-in → bot en el simulador o en WhatsApp real → KPI).

Criterios de aceptación: un compañero que solo lea README.md y DESPLIEGUE.md puede levantar el sistema en local y publicarlo gratis. Entrega un resumen final con la URL de cada módulo y lo que quedó pendiente.
```

---

## Prompt de corrección (úsalo cuando algo falle)

```
Hay un problema: [describe qué hiciste, qué esperabas y qué pasó; pega el error completo de la terminal o del navegador].
Antes de cambiar código: reproduce el error, explica la causa raíz en 2-3 líneas y propón la corrección mínima. Respeta docs/SPEC.md. Después de corregir, ejecuta lint, test y build y agrega una prueba que habría detectado este error.
```

## Consejos
- Si Antigravity propone pagar algún servicio o cambiar el stack, recházalo y recuérdale: "sigue docs/SPEC.md, todo gratuito".
- No avances de etapa si `npm run build` o las pruebas fallan.
- Haz commit al final de cada etapa (`git commit -m "Etapa N: ..."`) para poder volver atrás.
- Nunca pegues tokens reales en el chat ni en el código: van solo en `.env.local` y en las variables de Vercel.
