# API y panel de Divina Selva

Servidor en **Node.js 22 + Express 5 + PostgreSQL** (SQL plano con `pg`). Sirve:

- `GET /api/catalogo`, `GET /api/imagenes/:id`, `POST /api/pedidos` y `GET /api/salud` para el sitio público.
- `/admin`: panel de la administradora (productos, fotos, stock, rituales, pedidos, ventas por fuera, gastos e informes) y del desarrollador (usuarios, bitácora y estado del sistema).

## Seguridad en resumen

Contraseñas con bcrypt, sesión en cookie `HttpOnly` + `SameSite=Strict` (8 horas), bloqueo tras 5 intentos fallidos, límite de peticiones, cabeceras con helmet (CSP estricta), validación de todo lo que entra con zod, verificación de origen en cada cambio, precios siempre recalculados en el servidor y fotos revisadas por su contenido (JPG, PNG o WebP de máximo 2 MB). Cada cambio queda en la bitácora.

## Publicarlo (una sola vez, gratis)

### 1. Base de datos en Neon
1. Entra a https://neon.tech y crea una cuenta con tu GitHub.
2. Crea un proyecto llamado `divina-selva`, región **AWS US East 1 (N. Virginia)** (la misma de Render, así responde más rápido).
3. En **Connect** copia la *connection string* (empieza por `postgresql://` y termina en `sslmode=require`). Guárdala, no la compartas.

### 2. Servidor en Render
1. Entra a https://render.com y crea una cuenta con tu GitHub.
2. **New → Blueprint**, elige el repositorio `divina-selva-jashnan`. Render lee `render.yaml` y propone el servicio `divina-selva-api` (plan Free).
3. Llena las variables que pide:
   - `DATABASE_URL`: la cadena de Neon.
   - `PRIMER_CORREO`: tu correo.
   - `PRIMER_CONTRASENA`: mínimo 12 caracteres, con letras y números.
4. **Apply**. En el primer arranque el servidor crea las tablas, carga los productos y rituales que hoy están en `js/script.js` (con sus fotos) y crea tu usuario de desarrollador.
5. Cuando diga *Live*, abre `https://divina-selva-api.onrender.com/api/salud` (si Render te dio otra dirección, usa esa en todos los pasos).

### 3. Usuarios
1. Entra a `https://divina-selva-api.onrender.com/admin` con tu correo y contraseña.
2. En **Usuarios** crea el usuario de la dueña con rol **Administradora**.
3. En Render, **Environment**, borra `PRIMER_CORREO` y `PRIMER_CONTRASENA`.

### 4. Conectar el sitio
En `js/script.js` pega la dirección del servidor (sin `/` al final):

```js
const API_URL = 'https://divina-selva-api.onrender.com';
```

Sube el cambio a `main`. Desde ahí el catálogo, precios, fotos y existencias salen del panel, y los pedidos quedan guardados. Si el servidor no responde, el sitio usa los datos de `script.js` y el pedido igual se envía por WhatsApp.

### Dominio propio (divinaselva.com)
- El sitio está en `https://divinaselva.com` (GitHub Pages, archivo `CNAME` en la raíz) y `www` redirige ahí.
- La API y el panel están en `https://api.divinaselva.com` (dominio propio del servicio en Render). La dirección `divina-selva-api.onrender.com` sigue funcionando.
- En Render, **Environment**: `SITIO_ORIGEN=https://divinaselva.com,https://www.divinaselva.com,https://davidluna1125.github.io` y `SITIO_URL=https://divinaselva.com/`.
- DNS en Cloudflare, todos los registros en **Solo DNS** (nube gris): 4 registros `A` de `@` a `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; `CNAME www → davidluna1125.github.io`; `CNAME api → divina-selva-api.onrender.com`.

### 5. Mantenerlo despierto
Render Free se duerme tras 15 minutos sin visitas (el primer pedido tardaría casi un minuto). En https://cron-job.org crea una tarea gratuita que abra `https://divina-selva-api.onrender.com/api/salud` **cada 14 minutos**.

> Render Free da 750 horas al mes: alcanza para un servicio despierto todo el mes. Neon Free da 0,5 GB, suficiente para miles de pedidos y unas 200 fotos.

### 6. Copias de seguridad
Una vez al mes, desde tu computador (con `DATABASE_URL` en `backend/.env`):

```bash
cd backend
npm install
npm run respaldo      # guarda backend/respaldos/respaldo-AAAA-MM-DD.json (no se sube a GitHub)
```

Guarda el archivo en Drive. Neon además permite restaurar la base a cualquier momento de las últimas horas.

## Trabajar en local

Necesitas Node.js 22 y PostgreSQL.

```bash
cd backend
cp .env.example .env          # y llena DATABASE_URL y JWT_SECRETO
npm install
npm run migrar                # crea las tablas
npm run sembrar               # carga productos y rituales de js/script.js (--forzar para recargar)
npm run crear-usuario         # pide nombre, correo, rol y contraseña
npm run dev                   # http://localhost:3000/admin
```

Para el sitio, sirve la raíz del repositorio (`npx serve -l 8000`, que abre las páginas sin `.html` igual que GitHub Pages), pon `API_URL = 'http://localhost:3000'` y deja `SITIO_ORIGEN=http://localhost:8000` en `.env`.

### Pruebas
```bash
createdb ds_test
DATABASE_URL_PRUEBAS=postgresql://usuario:clave@localhost:5432/ds_test npm test
```
19 pruebas de la API (catálogo, pedidos, roles, cookies, bloqueo, CSRF, stock, fotos, ventas, gastos, informes y contenido editable). GitHub Actions las corre en cada push (`.github/workflows/pruebas-backend.yml`).

## Estructura

```
backend/
├── db/esquema.sql          Tablas, restricciones e índices
├── public/admin/           Panel (HTML + CSS + JS sin frameworks)
├── scripts/                migrar, sembrar, crear-usuario, respaldo
├── src/
│   ├── app.js / servidor.js
│   ├── middleware/sesion.js
│   ├── rutas/              publico, autenticacion, admin, desarrollador
│   └── servicios/          catalogo, contenido, pedidos, finanzas
└── tests/api.test.js
```

## Modelo de datos

`usuario`, `categoria`, `producto` (+ `producto_beneficio`, `producto_uso`, `ingrediente`, `producto_ingrediente`, `imagen_producto`), `combinacion` + `combinacion_paso` (rituales), `pedido` + `detalle_pedido` (pedidos de la web y ventas por fuera, con `origen`), `gasto`, `info_negocio`, `contenido_sitio` + `imagen_contenido` (textos y fotos editables de la página: encabezados, Quiénes somos, preguntas frecuentes) y `bitacora`.

Los cambios de tablas se aplican solos al encender el servidor (`db/esquema.sql` usa `CREATE TABLE IF NOT EXISTS` y `ADD COLUMN IF NOT EXISTS`). Los ajustes de una sola vez (ingredientes de Nosotros, enlaces de redes) los hace `aplicarAjustesIniciales()` en `src/servicios/contenido.js`.

Estados de un pedido: PENDIENTE → CONFIRMADO → ENVIADO → ENTREGADO (o CANCELADO). Las existencias se descuentan al confirmar y vuelven si se cancela.
