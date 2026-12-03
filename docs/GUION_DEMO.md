# Guion de Demostración (7 minutos) — Hostal La Bombonera

> Recomendación previa: abre 2 ventanas antes de empezar:
> 1. Navegador en modo móvil (`375 px` o celular real) en `/` con UTM.
> 2. Navegador normal logueado en `/panel` (primero como `recepcion`, luego como `propietario`).

---

## 0:00 – 1:00 | Presentación del problema y web pública móvil
- **Qué mostrar:** Abre `https://tu-app/?utm_source=instagram&utm_medium=bio&utm_campaign=sustentacion` en vista móvil (`375 px`).
- **Qué explicar:**
  - El Hostal La Bombonera (Calle Arequipa 712, Chepén) recibe reservas dispersas y necesita captar tráfico digital con trazabilidad UTM.
  - Muestra la identidad visual, las tarifas transparentes (Matrimonial desde S/ 50, Doble desde S/ 70), los 3 beneficios (cochera gratis, recepción 24 h, Wi-Fi y Netflix), el mapa real y el botón flotante de WhatsApp.

## 1:00 – 2:30 | Motor de reservas web en 4 pasos y anti-sobreventa
- **Qué mostrar:** En el buscador del inicio, elige fechas futuras y pulsa **Ver disponibilidad**.
  1. **Paso 1–2:** Muestra los tipos disponibles calculados en tiempo real (`noches × tarifa`).
  2. **Paso 3:** Ingresa datos mínimos (nombre, celular; **sin pedir DNI online**), muestra que la casilla de privacidad (Ley N.° 29733) y la de promociones **no están premarcadas**, marca privacidad y pulsa **Continuar al pago**.
  3. **Paso 4:** Señala el **bloqueo temporal de 15 minutos** real en base de datos, muestra el QR de ejemplo Yape/Plin y pulsa **Ya pagué (enviar a verificación)**.
  4. **Confirmación:** Muestra el código `LB-XXXX`, total, adelanto y botones a WhatsApp y Google Maps.

## 2:30 – 4:15 | Panel de recepción, check-in, check-out y fidelización
- **Qué mostrar:** Inicia sesión como `recepcion@bombonera.test` / `Recepcion123!`.
  - Señala la franja **Datos de demostración** y que **Recepción no ve KPI ni Ajustes**.
  - En **Hoy** (`/panel`), muestra que la reserva recién creada ya aparece en **Pagos por verificar**.
  - Abre **Calendario** (`/panel/calendario`) para mostrar la cuadrícula de 12 habitaciones × 14 días.
  - Entra al detalle de la reserva:
    1. Pulsa **Verificar pago y confirmar reserva** (Yape).
    2. Haz **Check-in** ingresando DNI de 8 dígitos (la habitación pasa a `ocupada`).
    3. Haz **Check-out** registrando el saldo restante (exige saldo 0, la habitación pasa a `limpieza`, suma 1 estancia al huésped).
  - Muestra brevemente **Huéspedes → Lista de difusión** (`/panel/huespedes/difusion`) y el botón **Exportar CSV** cumpliendo la Ley N.° 29733.

## 4:15 – 5:45 | Asistente determinista de WhatsApp (Simulador / WhatsApp real)
- **Qué mostrar:** Abre `/panel/whatsapp/simulador` (o envía un mensaje real al número de prueba de Meta).
  - Escribe `menú` → `2` → `mañana` → `1` → `Matrimonial` → `2` → `Carlos Vega` → `Sí` → `Sí` → `Boleta` → `1` (Yape/Plin).
  - Señala en el panel derecho cómo la reserva aparece al instante con canal **`whatsapp`**.
  - Escribe `BAJA`: muestra cómo el consentimiento de promociones cambia a **Revocado**.
  - Escribe dos mensajes sin sentido (`asdf`, `1234?`): el bot deriva automáticamente a recepción y queda en silencio hasta usar **Devolver al bot**.

## 5:45 – 7:00 | Dashboard de KPI, semáforo y cierre
- **Qué mostrar:** Cierra sesión e ingresa como `propietario@bombonera.test` / `Propietario123!`.
  - Abre **KPI** (`/panel/kpi`): muestra ocupación %, ADR, RevPAR, % reservas digitales, conversión WhatsApp, tasa de recompra, gráficos Recharts y tooltips de fórmula.
  - Descarga el **CSV con canal y UTM** para demostrar la atribución de campañas.
  - Opcional si alcanza tiempo: entra a **Ajustes** (`/panel/ajustes`), cambia una meta y muestra cómo cambia el semáforo en `/panel/kpi`.
  - Cierra destacando que toda la arquitectura corre al **100 % en planes gratuitos** (Next.js 16 + Drizzle + PostgreSQL/Supabase + Vercel Hobby + Meta prueba).

---

## Plan B ante fallas de red durante la sustentación
- Si falla internet o Meta: levanta todo en local con `npm run db:up && npm run dev` y usa el **Simulador de WhatsApp** (`/panel/whatsapp/simulador`), que ejecuta exactamente el mismo motor determinista contra PostgreSQL.
