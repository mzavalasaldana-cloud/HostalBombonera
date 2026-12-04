# Guía de Despliegue 100 % Gratuito — Hostal La Bombonera

> Proyecto académico (Marketing y Medios Sociales — Ingeniería de Sistemas, UNT). Todas las herramientas descritas operan en sus **planes gratuitos**.

---

## Resumen de la arquitectura en producción

| Servicio | Plan | Función |
|---|---|---|
| **GitHub** | Free | Repositorio de código fuente |
| **Supabase** | Free | Base de datos PostgreSQL 16 (500 MB) |
| **Vercel** | Hobby (uso no comercial) | Hosting Next.js 16 + Webhook + Cron diario |
| **Meta for Developers** | Prueba gratuita | WhatsApp Cloud API (hasta 5 números verificados) |

---

## Paso 1: Base de datos en Supabase (plan Free)

1. Crea una cuenta gratuita en [supabase.com](https://supabase.com) y pulsa **New Project**.
2. Elige una contraseña segura para la base de datos y selecciona la región más cercana (por ejemplo `South America (São Paulo)` o `US East`).
3. Una vez listo el proyecto, entra a **Connect** (o **Project Settings → Database**):
   - **Cadena directa (puerto `5432`)** — úsala **solo desde tu computadora** para correr migraciones y seed:
     ```
     postgresql://postgres.[REF]:[TU_PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
     ```
     *(o `db.[REF].supabase.co:5432` si tu red soporta IPv6).*
   - **Transaction Pooler (puerto `6543`)** — úsala en **Vercel**:
     ```
     postgresql://postgres.[REF]:[TU_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
     ```
   > **Importante:** En el código (`src/lib/db.ts`), el cliente `postgres.js` ya tiene configurado `{ prepare: false }`, requisito obligatorio del modo Transaction Pooler de Supabase en funciones serverless de Vercel.

4. Desde tu computadora, crea o edita `.env.local` temporalmente con la cadena **directa (puerto 5432)** de Supabase y ejecuta las migraciones y los datos de demostración:
   ```powershell
   npm install
   npm run db:migrate
   npm run db:seed
   ```
   *(Verifica en Supabase → **Table Editor** que aparecen las 13 tablas y las 12 habitaciones).*

### 🔐 Cambiar las contraseñas después del seed en Supabase

Por seguridad, el inicio de sesión (`/login`) **oculta las cuentas de demostración en producción** (salvo que configures explícitamente `DEMO_MODE=true`). Después de ejecutar `npm run db:seed` en Supabase, cambia inmediatamente las contraseñas de ejemplo:

- **Opción A (desde el Panel web):** inicia sesión temporalmente como propietario en `/login`, ve a **Panel → Ajustes → Gestión de usuarios del sistema** y usa **Cambiar clave** en `propietario@bombonera.test` y `recepcion@bombonera.test` (también puedes crear usuarios nuevos o desactivar los de demostración).
- **Opción B (desde Supabase SQL Editor):** genera un hash `bcryptjs` en tu computadora y actualiza la tabla `users`:
  ```powershell
  node -e "console.log(require('bcryptjs').hashSync('TuNuevaClaveSegura2026!', 10))"
  ```
  Luego ejecuta en Supabase → **SQL Editor**:
  ```sql
  UPDATE users
  SET password_hash = '<PEGA_AQUI_EL_HASH_GENERADO>'
  WHERE email = 'propietario@bombonera.test';
  ```

### ⚠️ Aviso crítico antes de la sustentación (pausa tras 7 días)
El plan **Free** de Supabase **pausa automáticamente el proyecto si no recibe actividad durante 7 días**.
- **Antes de tu sustentación o demo**, entra a [supabase.com/dashboard](https://supabase.com/dashboard) con al menos **30 minutos de anticipación**.
- Si aparece como **Paused**, haz clic en **Restore project** y espera unos minutos a que vuelva a estado **Active**.

---

## Paso 2: Publicación en Vercel (plan Hobby)

1. Sube tu código a un repositorio de **GitHub**:
   ```bash
   git add .
   git commit -m "Proyecto completo Hostal La Bombonera"
   git push origin main
   ```
   *(Asegúrate de que `.env.local` NO se suba; está ignorado en `.gitignore`).*

2. Entra a [vercel.com](https://vercel.com) (plan **Hobby**, uso académico no comercial) y selecciona **Add New… → Project → Import** desde tu repositorio de GitHub.
3. En **Environment Variables**, registra las variables de [.env.example](../.env.example):

   | Variable | Valor recomendado |
   |---|---|
   | `DATABASE_URL` | Cadena de **Supabase Transaction Pooler (puerto 6543)** |
   | `SESSION_SECRET` | Cadena aleatoria de al menos 32 caracteres |
   | `APP_URL` | `https://tu-proyecto.vercel.app` (sin `/` al final) |
   | `CRON_SECRET` | Secreto aleatorio (protege `/api/cron/diario`) |
   | `WHATSAPP_TOKEN` | Token permanente de Meta (Paso 3) |
   | `WHATSAPP_PHONE_NUMBER_ID` | ID del número de prueba de Meta (Paso 3) |
   | `WHATSAPP_VERIFY_TOKEN` | Cadena secreta elegida por ti (ej. `bombonera_verify_2026`) |
   | `WHATSAPP_APP_SECRET` | Clave secreta de la App de Meta (Paso 3) |
   | `WHATSAPP_GRAPH_VERSION` | La versión exacta de Graph API que muestra Meta en **API Setup** (ej. `v22.0`) |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | El **número de prueba gratuito de Meta** mostrado en **API Setup** (sin `+` ni espacios, ej. `15550000000`). **No** pongas el número comercial del hostal mientras uses el modo prueba. |
   | `ALLOW_INDEXING` | `false` (por defecto `noindex, nofollow` en producción porque no es la web oficial del hostal) |
   | `DEMO_MODE` | `false` (cámbialo a `true` solo si quieres mostrar el cuadro de cuentas demo en `/login` durante una sustentación) |

4. Pulsa **Deploy**.
5. **Cron diario automático:** el archivo `vercel.json` configura 1 ejecución diaria (`0 13 * * *` UTC = `08:00` hora de Lima) hacia `/api/cron/diario`, compatible con el límite del plan Hobby. Vercel envía automáticamente `Authorization: Bearer <CRON_SECRET>`.

---

## Paso 3: Bot de WhatsApp en Meta for Developers (gratuito)

Si aún no configuras Meta, el sistema funciona igual usando el **Simulador** en `/panel/whatsapp/simulador`. Para conectar WhatsApp real gratis:

1. Entra a [developers.facebook.com](https://developers.facebook.com) e inicia sesión.
2. Haz clic en **Mis aplicaciones → Crear aplicación**:
   - Caso de uso / tipo: **Empresa / Negocios** (o **Otro → Empresa**).
3. En el panel de la app, busca **WhatsApp** y pulsa **Configurar**.
4. En **WhatsApp → Configuración de la API (API Setup)**:
   - Verás el **Número de teléfono de prueba** gratuito (cópialo sin `+` ni espacios en `NEXT_PUBLIC_WHATSAPP_NUMBER` en Vercel para que los botones `wa.me` apunten al bot de prueba), la **versión de Graph API** mostrada en la URL de ejemplo (cópiala en `WHATSAPP_GRAPH_VERSION`, por ejemplo `v22.0`) y su **Identificador de número de teléfono** (`WHATSAPP_PHONE_NUMBER_ID`).
   - En el campo **Para (Destinatarios)**, agrega hasta **5 números de celular reales** (por ejemplo el tuyo y el de tus compañeros/docente) y valídalos con el código SMS/WhatsApp que envía Meta.

5. **Generar un token permanente (el temporal vence en 24 h):**
   - El token que aparece inicialmente en Configuración de la API caduca en 24 horas.
   - Ve a [business.facebook.com](https://business.facebook.com) → **Configuración del negocio → Usuarios → Usuarios del sistema**.
   - Crea un usuario del sistema (rol **Administrador**), asígnale tu app de WhatsApp con **Control total** y pulsa **Generar nuevo token**.
   - Marca los permisos **`whatsapp_business_messaging`** y **`whatsapp_business_management`** y selecciona que **no caduque**.
   - Copia ese token en `WHATSAPP_TOKEN` en Vercel.

6. **Configurar el Webhook:**
   - En Meta App → **WhatsApp → Configuración → Webhook → Editar**:
     - **URL de devolución de llamada:** `https://tu-proyecto.vercel.app/api/whatsapp`
     - **Token de verificación:** exactamente el mismo valor de `WHATSAPP_VERIFY_TOKEN` en Vercel.
   - Pulsa **Verificar y guardar**.
   - En la lista de campos del webhook, haz clic en **Administrar** y suscríbete al campo **`messages`**.
   - Copia el **Secreto de la aplicación** (*Configuración de la app → Básica → Secreto de la aplicación*) en `WHATSAPP_APP_SECRET` en Vercel.

7. Realiza un **Redeploy** en Vercel para que tome todas las variables nuevas y envía `"hola"` o `"menú"` por WhatsApp al número de prueba de Meta.
