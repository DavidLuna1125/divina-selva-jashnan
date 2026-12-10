# Divina Selva Jáshnan · Esencias Naturales Andino-Amazónicas

Sitio web empresarial responsivo (mobile-first) de 5 páginas, con API propia y panel de administración, para una marca de cosmética botánica de Mocoa, Putumayo (Colombia).

Actividad tipo ABP de la unidad *Programación orientada a la web*, Tecnología en Desarrollo de Software, Institución Universitaria del Putumayo. Docente: Ing. Nathaly Silva.

**Equipo:** Samuel Sebastián Fernández Cuesvas · Cristhian David Santander Luna · Jainer Fabian Urbano Benavides

- Sitio en línea: https://davidluna1125.github.io/divina-selva-jashnan/
- Repositorio: https://github.com/DavidLuna1125/divina-selva-jashnan
- Panel de administración: `https://divina-selva-api.onrender.com/admin` (cuando esté publicado, ver `backend/README.md`)

## Estructura

```
├── index.html        Inicio: portada, accesos, clima en Mocoa y productos destacados
├── nosotros.html     Identidad, valores, carrusel e ingredientes
├── galeria.html      Catálogo (búsqueda, filtros, precios, detalle, Mi lista, carrito), Rituales de la selva
│                     (combinaciones con paso a paso y temporizador) y galería con visor
├── contacto.html     Formulario validado, mapa, clima y preguntas frecuentes
├── privacidad.html   Política de tratamiento de datos (Ley 1581 de 2012)
├── css/estilos.css   Estilos propios (18 secciones), paleta del logo, mobile-first, modo oscuro
├── js/script.js      Lógica JavaScript (17 secciones comentadas)
├── img/              Fondo, logo, favicon, imagen para compartir y fotos (img/productos/)
├── backend/          API en Node.js + Express + PostgreSQL y panel /admin (ver backend/README.md)
├── docs/             Manual del panel para la administradora
└── render.yaml       Configuración para publicar la API en Render
```

## Requisitos de la actividad y dónde se cumplen

| Requisito | Implementación |
|---|---|
| Mínimo 5 páginas interconectadas y navegación consistente | 5 páginas (Inicio, Nosotros, Catálogo, Contacto y Política de privacidad) con el mismo encabezado, menú y pie. La página El Ritual se integró al catálogo como la sección *Rituales de la selva* (decisión del equipo, diciembre de 2026) |
| Diseño responsivo mobile-first | Estilos base para celular y `@media (min-width)` en 576, 768 y 992 px (sección 15 del CSS) |
| Estructura semántica HTML5 | `header`, `nav`, `main`, `section`, `article`, `footer`, atributos ARIA |
| Formulario de contacto con validación | Validación en vivo, expresión regular para el correo y borrador automático |
| Galería de imágenes interactiva | Miniaturas y visor con flechas, teclado y gestos táctiles (galeria.html) |
| Consumo de API externa | Clima actual de Mocoa con la API Open-Meteo (`fetch` + `async/await`) y mapa de OpenStreetMap |
| Pestañas y pasos interactivos | Ficha de producto con pestañas y Rituales de la selva con pasos y temporizador (`setInterval`) |
| Acordeones, modales y carruseles | Preguntas frecuentes (acordeón), ficha de producto y visor (modales), carrusel en Nosotros |
| Carrito de compras | Cantidades, total y pedido enviado por WhatsApp con un mensaje ya armado; el carrito se guarda en `localStorage` y el pedido en la base de datos (precios recalculados en el servidor) |
| Panel de administración | Productos, fotos, existencias, rituales, pedidos, ventas por fuera, gastos e informes con comparativas; usuarios y bitácora para el desarrollador |
| Almacenamiento local de preferencias | Tema claro/oscuro, último filtro del catálogo, Mi lista y borrador (`localStorage` + JSON) |
| CSS3 personalizado, Bootstrap 5 y animaciones | `estilos.css` con variables, `@keyframes`, transiciones y aparición al hacer scroll |
| Código documentado | Comentarios por sección en HTML, CSS y JavaScript |

## Cómo agregar productos y rituales

Con la API publicada, todo se hace desde el panel `/admin` (ver `docs/manual-administradora.md`). Lo de abajo aplica solo si `API_URL` está vacío en `js/script.js` o como datos de respaldo:

- **Producto nuevo:** copia un objeto del arreglo `PRODUCTOS` en `js/script.js` y cambia sus datos (`precio` es el precio en pesos; `destacado: true` lo muestra en Inicio).
- **Ritual nuevo:** copia un objeto del arreglo `COMBINACIONES`. Cada paso apunta a un producto por su `id`; el `temporizador` es opcional. Si hay más de un ritual, el catálogo muestra automáticamente un selector.

## Paleta (tomada del logotipo)

| Color | Código |
|---|---|
| Morado ciruela | `#7E1A62` |
| Verde selva | `#2AA294` (texto: `#177A70`) |
| Lila flor | `#C08FB4` |

## Tecnologías

- **Sitio:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5.3.3, Font Awesome 6.5, Google Fonts, API Open-Meteo y mapas de OpenStreetMap. Publicado en GitHub Pages.
- **Backend:** Node.js 22, Express 5, PostgreSQL (Neon), bcrypt, JWT en cookie HttpOnly, helmet, zod y multer. Publicado en Render. Pruebas con `node:test` + supertest en GitHub Actions.

## Ejecutar en local

Abre `index.html` en el navegador. Con conexión a internet se cargan Bootstrap, los íconos, las fuentes, el clima y el mapa.

## Publicar en GitHub Pages

1. Sube el proyecto a la rama `main` del repositorio.
2. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)` y guarda. Si los archivos están dentro de una subcarpeta, muévelos a la raíz o publica desde la carpeta `/docs`.
4. En uno o dos minutos el sitio queda en `https://<usuario>.github.io/<repositorio>/`.

## Flujo de trabajo con Git

- `main`: versión estable y publicada.
- Una rama por funcionalidad (`feature/api-clima`, `feature/galeria`, `feature/modo-oscuro`...) que se une a `main` con un *pull request*.
- Mensajes de commit en presente y con prefijo: `feat:`, `fix:`, `style:`, `docs:`.

© 2026 Divina Selva Jáshnan · Mocoa, Putumayo, Colombia.
