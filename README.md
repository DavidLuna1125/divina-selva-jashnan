# Divina Selva Jáshnan · Esencias Naturales Andino-Amazónicas

Sitio web empresarial responsivo (mobile-first) de 5 páginas para una marca de cosmética botánica de Mocoa, Putumayo (Colombia).

Actividad tipo ABP de la unidad *Programación orientada a la web*, Tecnología en Desarrollo de Software, Institución Universitaria del Putumayo. Docente: Ing. Nathaly Silva.

**Equipo:** Samuel Sebastián Fernández Cuesvas · Cristhian David Santander Luna · Jainer Fabian Urbano Benavides

- Sitio en línea: `[pegar aquí el enlace de GitHub Pages]`
- Repositorio: `[pegar aquí el enlace del repositorio]`

## Estructura

```
├── index.html        Inicio: portada, accesos, clima en Mocoa y productos destacados
├── nosotros.html     Identidad, valores, carrusel e ingredientes
├── servicios.html    Los 3 pasos del ritual y temporizador del paso 2
├── galeria.html      Catálogo (búsqueda, filtros, detalle, Mi lista) y galería con visor
├── contacto.html     Formulario validado, mapa, clima y preguntas frecuentes
├── css/estilos.css   Estilos propios (18 secciones), paleta del logo, mobile-first, modo oscuro
├── js/script.js      Lógica JavaScript (17 secciones comentadas)
└── img/              Fondo, logo, favicon y fotos de productos
```

## Requisitos de la actividad y dónde se cumplen

| Requisito | Implementación |
|---|---|
| Mínimo 5 páginas interconectadas y navegación consistente | 5 páginas con el mismo encabezado, menú y pie |
| Diseño responsivo mobile-first | Estilos base para celular y `@media (min-width)` en 576, 768 y 992 px (sección 15 del CSS) |
| Estructura semántica HTML5 | `header`, `nav`, `main`, `section`, `article`, `footer`, atributos ARIA |
| Formulario de contacto con validación | Validación en vivo, expresión regular para el correo y borrador automático |
| Galería de imágenes interactiva | Miniaturas y visor con flechas, teclado y gestos táctiles (galeria.html) |
| Consumo de API externa | Clima actual de Mocoa con la API Open-Meteo (`fetch` + `async/await`) y mapa de OpenStreetMap |
| Acordeones, modales y carruseles | Preguntas frecuentes (acordeón), ficha de producto y visor (modales), carrusel en Nosotros |
| Almacenamiento local de preferencias | Tema claro/oscuro, último filtro del catálogo, Mi lista y borrador (`localStorage` + JSON) |
| CSS3 personalizado, Bootstrap 5 y animaciones | `estilos.css` con variables, `@keyframes`, transiciones y aparición al hacer scroll |
| Código documentado | Comentarios por sección en HTML, CSS y JavaScript |

## Paleta (tomada del logotipo)

| Color | Código |
|---|---|
| Morado ciruela | `#7E1A62` |
| Verde selva | `#2AA294` (texto: `#177A70`) |
| Lila flor | `#C08FB4` |

## Tecnologías

HTML5, CSS3, JavaScript (ES6+), Bootstrap 5.3.3, Font Awesome 6.5, Google Fonts, API Open-Meteo y mapas de OpenStreetMap.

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
