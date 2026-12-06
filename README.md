# Centra

**Centra** es un sistema de gestión para estudios de Pilates, pensado para Argentina y para correr en un servidor propio.

Reúne en un solo lugar las alumnas, las clases y los turnos, las reservas, los planes y bonos, los cobros, la facturación, el equipo y los avisos. Cada estudio tiene además su app para las alumnas (instalable en el celular, con la marca del estudio) y una página de reservas para integrar en su web.

---

## Qué tiene de propio

- **Cobros con Mercado Pago** (`lib/mercadopago/`): planes, bonos, clases sueltas, reembolsos y conciliación.
- **Factura electrónica con ARCA** (`lib/arca/`): WSAA, WSFE y el PDF de la factura.
- **Precios en pesos**, editables desde el panel interno.
- **Formato argentino** de serie: zona `America/Argentina/Buenos_Aires`, idioma `es-AR` y moneda `ARS`.
- **Textos en voseo rioplatense** («tenés», «turno», «celular»).
- **Autoalojado**: la app y Supabase corren con Docker en tu servidor, sin Vercel.

---

## Stack

- **Next.js 16** (App Router) + **React** + **TypeScript**
- **Supabase** autoalojado: PostgreSQL con RLS, Auth, Storage y Realtime
- **Inngest** para los trabajos de fondo
- **Docker Compose** para el servidor
- **Mercado Pago** y **ARCA**
- **Playwright** para los tests de punta a punta

---

## Poner Centra en un servidor

Todo lo del servidor está en [`deploy/`](deploy/):

| Qué necesitás | Dónde está |
| --- | --- |
| Paso a paso para levantarla o actualizarla | [`deploy/INSTRUCTIVO.md`](deploy/INSTRUCTIVO.md) |
| Detalle completo: Supabase, IP, imagen de GitHub, Raspberry Pi | [`deploy/README.md`](deploy/README.md) |
| Dominio propio, copias de seguridad y cortes de luz | [`deploy/PRODUCCION.md`](deploy/PRODUCCION.md) |
| Ensayo general con Mercado Pago de prueba | [`deploy/ensayo/`](deploy/ensayo/PRUEBAS.md) |

La imagen de la app la compila GitHub en cada cambio de `main` (`.github/workflows/imagen-servidor.yml`) y queda en:

```text
ghcr.io/eldoctormail/centra-pilates:latest
```

El servidor solo la descarga (`APP_IMAGE` en `deploy/.env`), así que no hace falta compilar nada ahí.

Actualizar un servidor que ya anda:

```sh
cd ~/centra-pilates
git pull
deploy/scripts/migrar.sh ~/supabase-project   # solo si hay migraciones nuevas
cd deploy && docker compose pull app && docker compose up -d
```

Si tu carpeta todavía se llama `~/pilates-saas` (el nombre del repo viejo), en [`deploy/INSTRUCTIVO.md`](deploy/INSTRUCTIVO.md#ya-tenés-la-carpeta-vieja-pilates-saas) está cómo pasarla al repo nuevo sin clonar de cero.

Para cambiar la IP del servidor: `deploy/scripts/cambiar-ip.sh ~/supabase-project <IP>`.

---

## Desarrollo local

Requisitos: Node.js 24, npm, Git y Docker (en Mac sirve Colima: `brew install colima docker && colima start`).

```sh
npm install
npx supabase start     # Supabase local con las migraciones y el seed
npm run dev            # http://localhost:3000
```

Creá un `.env.local` (nunca se sube a Git) con lo que muestra `npx supabase start`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key local>
```

- **No pongas `NEXT_PUBLIC_TURNSTILE_SITE_KEY` en local.** La Supabase local no pide captcha; si la variable está, el formulario de acceso se queda 30 segundos en «Enviando…» y falla.
- Los correos no salen: se ven en **Mailpit**, en `http://127.0.0.1:54324`.
- Los cambios de base van siempre como migración en `supabase/migrations/`.

---

## Tests

```sh
npm run typecheck       # TypeScript
npm run lint
npm test                # unitarios (node --test sobre lib/**/*.test.ts)
npm run test:argentina  # la web pública y el formato argentino (pesos, fechas)
npm run test:e2e        # Playwright
```

El CI de GitHub (`.github/workflows/ci.yml`) corre todo esto en cada PR, incluidos los tests de RLS contra un Postgres real.

---

## Traer cambios del original

Centra nació de **Tentare** ([EcomRodrii/pilates-saas](https://github.com/EcomRodrii/pilates-saas)), un sistema hecho para España. Ya no es un fork, pero se pueden seguir trayendo sus cambios:

```sh
git remote add upstream https://github.com/EcomRodrii/pilates-saas.git   # una sola vez
git fetch upstream main
git checkout -b sync-original-AAAA-MM-DD
git merge upstream/main
```

Después de cada merge hay que volver a aplicar lo propio de Centra:

```sh
node scripts/marca/aplicar-marca.mjs    # nombre y logo de Centra
node scripts/voseo/aplicar-voseo.mjs    # textos en voseo y «turno»
node scripts/build-demo-panel.mjs
npx tsc --noEmit && npm test
```

En los conflictos de texto conviene quedarse con lo del original y dejar que estos scripts lo adapten. Lo de España (Stripe, Veri*Factu, SEPA, Bizum) sigue en el código pero oculto para Argentina: no se borra, para que los merges sigan siendo simples.

---

## Seguridad

- La seguridad real está en la base: **RLS en todas las tablas**. La interfaz nunca es el límite.
- Nunca subas secretos: `.env`, `.env.local`, `deploy/.env`, `SUPABASE_SERVICE_ROLE_KEY`, el token de Mercado Pago ni el certificado de ARCA.
- Este repo es público: nada de datos reales de alumnas ni de estudios en el código, los tests o los commits.
- Si un secreto llega a Git, borrarlo no alcanza: hay que revocarlo y generar uno nuevo.

---

## Licencia

Software propietario. Todos los derechos reservados.
