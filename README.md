# Hostal La Bombonera — Sistema Integral de Reservas y Gestión

> **Proyecto académico** (curso *Marketing y Medios Sociales*, Ingeniería de Sistemas – UNT).  
> *“Tu descanso, en el centro de Chepén”* — Calle Arequipa 712, Chepén, La Libertad, Perú.

Sistema web unificado sobre una sola base de datos PostgreSQL y arquitectura 100 % gratuita:
1. **Web pública y motor de reservas** (`/`, `/habitaciones`, `/servicios`, `/ubicacion`, `/reservar`, `/libro-de-reclamaciones`).
2. **Panel de recepción** (`/panel`: Hoy, Calendario 14 días, Reservas, Habitaciones, Caja imprimible).
3. **CRM y fidelización** (`/panel/huespedes`: fichas, consentimientos Ley N.° 29733, cliente frecuente 5+ estancias, lista de difusión CSV).
4. **Asistente determinista de WhatsApp + Dashboard de KPI** (`/api/whatsapp`, `/panel/whatsapp`, `/panel/whatsapp/simulador`, `/panel/kpi`, `/panel/ajustes`).

---

## Arquitectura (Mermaid)

```mermaid
flowchart LR
  Cliente["Huésped (Móvil / Web)"] -->|HTTPS + UTM| Web["Next.js 16 App Router"]
  WAUser["Huésped en WhatsApp"] -->|Webhook POST| Meta["Meta WhatsApp Cloud API"]
  Meta -->|HMAC X-Hub-Signature-256| Webhook["/api/whatsapp"]
  Recep["Recepción / Propietario"] -->|JWT httpOnly cookie| Panel["/panel/** (Proxy + RBAC)"]

  Web --> Motor["Motor de disponibilidad y reservas"]
  Webhook --> Bot["Motor determinista WhatsApp (src/lib/bot)"]
  Panel --> Motor
  Panel --> Sim["Simulador WhatsApp"]
  Sim --> Bot
  Bot --> Motor

  Cron["Vercel Cron (diario)"] -->|Bearer CRON_SECRET| CronRoute["/api/cron/diario"]
  CronRoute --> Motor

  Motor --> DB["PostgreSQL 16 / Supabase (Drizzle ORM + EXCLUDE btree_gist)"]
  Panel --> KPI["Vistas SQL KPI + Recharts"]
  KPI --> DB
```

---

## Modelo de datos (ER en Mermaid)

```mermaid
erDiagram
  SETTINGS {
    text key PK
    jsonb value
  }
  USERS {
    uuid id PK
    text email UK
    user_role role
  }
  ROOM_TYPES {
    uuid id PK
    room_type_code code UK
    numeric base_price
  }
  ROOMS {
    uuid id PK
    text number UK
    int floor
    uuid room_type_id FK
    room_status status
  }
  GUESTS {
    uuid id PK
    text phone UK
    guest_segment segment
    int stays_count
    bool is_frequent
  }
  CONSENTS {
    uuid id PK
    uuid guest_id FK
    consent_purpose purpose
    bool granted
  }
  RESERVATIONS {
    uuid id PK
    text code UK
    uuid guest_id FK
    uuid room_id FK
    uuid room_type_id FK
    date check_in
    date check_out
    int nights
    reservation_status status
    channel channel
  }
  PAYMENTS {
    uuid id PK
    uuid reservation_id FK
    numeric amount
    payment_method method
    uuid verified_by FK
  }
  BENEFITS {
    uuid id PK
    uuid guest_id FK
    benefit_type type
    uuid reservation_id FK
  }
  WA_CONVERSATIONS {
    uuid id PK
    text phone UK
    uuid guest_id FK
    text state
    bool handoff
  }
  WA_MESSAGES {
    uuid id PK
    uuid conversation_id FK
    text wa_message_id UK
    wa_direction direction
    wa_sender sender
  }
  AUDIT_LOG {
    uuid id PK
    uuid user_id FK
    text action
    text entity
  }
  COMPLAINTS {
    uuid id PK
    text code UK
    complaint_type type
  }

  ROOM_TYPES ||--o{ ROOMS : "clasifica"
  GUESTS ||--o{ CONSENTS : "otorga"
  GUESTS ||--o{ BENEFITS : "gana"
  GUESTS ||--o{ RESERVATIONS : "realiza"
  ROOMS ||--o{ RESERVATIONS : "asigna (EXCLUDE)"
  ROOM_TYPES ||--o{ RESERVATIONS : "cotiza"
  RESERVATIONS ||--o{ PAYMENTS : "registra"
  RESERVATIONS ||--o| BENEFITS : "aplica"
  USERS ||--o{ PAYMENTS : "verifica"
  USERS ||--o{ AUDIT_LOG : "audita"
  GUESTS ||--o{ WA_CONVERSATIONS : "conversa"
  WA_CONVERSATIONS ||--o{ WA_MESSAGES : "contiene"
```

---

## Cómo ejecutar en local

### Requisitos
- **Node.js 22 LTS** (o superior)
- **Docker Desktop** (para PostgreSQL 16 local)
- **Git**

### Pasos
1. Clona el repositorio e instala dependencias:
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd HostalBombonera
   npm install
   ```
2. Crea tu archivo de variables de entorno:
   ```bash
   cp .env.example .env.local
   ```
   *(En Windows PowerShell: `Copy-Item .env.example .env.local`).*
3. Levanta PostgreSQL 16 y ejecuta migraciones + datos de demostración:
   ```bash
   npm run db:up
   npm run db:reset
   ```
4. Inicia la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```
   - Web pública: [http://localhost:3000](http://localhost:3000)
   - Acceso al panel: [http://localhost:3000/login](http://localhost:3000/login)

---

## Usuarios de prueba (Seed)

| Rol | Correo | Contraseña | Permisos |
|---|---|---|---|
| **Propietario** | `propietario@bombonera.test` | `Propietario123!` | Acceso total (incluye KPI, Ajustes y fusionar duplicados) |
| **Recepción** | `recepcion@bombonera.test` | `Recepcion123!` | Hoy, Calendario, Reservas, Habitaciones, Huéspedes, Caja, WhatsApp |

---

## Scripts disponibles

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia Next.js 16 en desarrollo |
| `npm run build` | Compila el proyecto para producción |
| `npm run lint` | Ejecuta ESLint |
| `npm run test` | Ejecuta pruebas unitarias y de integración con Vitest |
| `npm run test:e2e` | Ejecuta pruebas end-to-end móviles (375 px) con Playwright |
| `npm run capturas` | Genera capturas de pantalla en `docs/capturas/` |
| `npm run db:up` | Levanta PostgreSQL 16 con Docker Compose |
| `npm run db:down` | Detiene los contenedores Docker |
| `npm run db:migrate` | Aplica migraciones SQL de `/drizzle` |
| `npm run db:seed` | Inserta los datos de demostración |
| `npm run db:reset` | Reinicia el esquema, migra y ejecuta el seed |
| `npm run db:backup` | Exporta todas las tablas de PostgreSQL a JSON en `/backups` |

---

## Estructura de carpetas

```text
├── docs/
│   ├── SPEC.md                 # Especificación obligatoria del proyecto
│   ├── DESPLIEGUE.md           # Guía gratuita Supabase + Vercel + Meta
│   ├── GUION_DEMO.md           # Guion de sustentación de 7 minutos
│   └── capturas/               # Capturas generadas con Playwright
├── drizzle/                    # Migraciones SQL versionadas (incluye EXCLUDE y vistas KPI)
├── public/fotos/               # Imágenes referenciales
├── scripts/
│   └── capture-screenshots.mjs # Generador automático de capturas
├── src/
│   ├── app/
│   │   ├── api/                # Webhook WhatsApp, Cron diario y descargas CSV
│   │   ├── habitaciones/       # Catálogo público y detalle por tipo
│   │   ├── legal/              # Privacidad (Ley N.° 29733) y Términos
│   │   ├── libro-de-reclamaciones/
│   │   ├── login/              # Autenticación JWT con límite de intentos
│   │   ├── panel/              # Panel privado (Hoy, Calendario, Reservas, Habitaciones, Huéspedes, Caja, WhatsApp, KPI, Ajustes)
│   │   └── reservar/           # Motor de reservas web en 4 pasos + confirmación
│   ├── components/
│   │   ├── panel/              # Componentes de recepción, Recharts y simulador
│   │   └── public/             # Layout público, wizard de reserva y botón WhatsApp
│   ├── db/                     # Esquema Drizzle, migrador, seed y reset
│   ├── lib/
│   │   ├── bot/                # Motor conversacional determinista y runner
│   │   └── __tests__/          # Pruebas Vitest
│   └── proxy.ts                # Protección de rutas /panel/** y captura de UTM
└── tests/e2e/                  # Pruebas Playwright móviles
```

---

## Capturas de pantalla

Las capturas de la interfaz se almacenan en `docs/capturas/` (puedes regenerar todas —incluidas las del panel y KPI con la BD encendida— ejecutando `npm run capturas`):

- Inicio escritorio: [docs/capturas/01-inicio-desktop.png](docs/capturas/01-inicio-desktop.png)
- Inicio móvil (375 px): [docs/capturas/02-inicio-movil.png](docs/capturas/02-inicio-movil.png)
- Habitaciones: [docs/capturas/03-habitaciones.png](docs/capturas/03-habitaciones.png)
- Servicios: [docs/capturas/04-servicios.png](docs/capturas/04-servicios.png)
- Libro de Reclamaciones: [docs/capturas/05-libro-reclamaciones.png](docs/capturas/05-libro-reclamaciones.png)
- Login del panel: [docs/capturas/06-login.png](docs/capturas/06-login.png)

---

## Despliegue gratuito y sustentación

- **Despliegue paso a paso (Supabase + Vercel + Meta):** [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)
- **Guion de demo (7 minutos):** [docs/GUION_DEMO.md](docs/GUION_DEMO.md)
- **SQL incremental fase final (Supabase SQL Editor):** [docs/sql/fase-final.sql](docs/sql/fase-final.sql)

### Respaldos y prueba de restauración mensual

1. Ejecuta `npm run db:backup` con `DATABASE_URL` configurado en `.env.local`. El script exportará todas las tablas a un archivo fechado en `backups/backup-*.json` (carpeta ignorada por Git).
2. Una vez al mes, verifica la integridad del respaldo en un entorno local aislado (`npm run db:up`):
   - Abre el archivo JSON generado y comprueba que `tables` refleje el conteo esperado de `reservations`, `guests`, `payments`, `posts` y `reviews`.
   - Restaura en la base local de pruebas (o valida mediante script que el esquema local acepta los registros exportados sin errores de integridad referencial) y confirma que la app levanta correctamente con los datos restaurados.

### Nota sobre el cálculo de rutas (OSRM)

El mapa interactivo de `/ubicacion` (usa las coordenadas de Ajustes o, si están vacías, las de Arequipa 712 en `DEFAULT_HOSTEL_INFO`) consulta el servidor público de demostración de OSRM (`router.project-osrm.org`). Dicho servidor es solo para uso académico/demostración no comercial; para uso comercial en producción se debe reemplazar por una instancia propia o un servicio de rutas con clave propia.

### Fotos libres de la web pública

Las fotos de los productos del Bar y tienda (Unsplash) y de la Guía de Chepén (Wikimedia Commons) se descargan con:

```bash
npm run fotos:descargar          # solo las que faltan
npm run fotos:descargar -- --force
```

Autores, licencias y enlaces en `public/fotos/CREDITOS.md`. Las fotos de la Guía muestran su crédito en cada tarjeta (requisito de las licencias CC BY / CC BY-SA).
