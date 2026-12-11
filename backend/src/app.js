// Aplicación Express: seguridad, rutas de la API y archivos del panel
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { ErrorHttp } from './errores.js';
import { rutasPublicas } from './rutas/publico.js';
import { rutasAutenticacion } from './rutas/autenticacion.js';
import { rutasAdmin } from './rutas/admin.js';
import { rutasDesarrollador } from './rutas/desarrollador.js';
import { requiereSesion, requiereRol, mismoOrigen } from './middleware/sesion.js';

const carpetaPanel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

export function crearApp() {
  const app = express();
  app.set('trust proxy', 1); // Render pone un proxy delante: así se leen bien la IP y el https
  app.disable('x-powered-by');

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', new URL(config.sitioUrl).origin],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"]
      }
    }
  }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  // El sitio público (otro dominio) solo puede usar las rutas públicas
  const corsPublico = cors({ origin: config.sitioOrigenes, methods: ['GET', 'POST'] });

  app.use('/api/auth', mismoOrigen, rutasAutenticacion);
  app.use('/api/admin', mismoOrigen, requiereSesion, requiereRol('ADMIN', 'DESARROLLADOR'), rutasAdmin);
  app.use('/api/dev', mismoOrigen, requiereSesion, requiereRol('DESARROLLADOR'), rutasDesarrollador);
  app.use('/api', corsPublico, rutasPublicas);

  app.use('/api', (peticion, respuesta) => respuesta.status(404).json({ error: 'Ruta no encontrada.' }));

  // Panel de administración
  // HTML, JS y CSS se revisan en cada visita (no-cache + ETag): así el navegador nunca
  // mezcla un menú nuevo con un admin.js viejo después de publicar cambios
  app.use('/admin', express.static(path.join(carpetaPanel, 'admin'), {
    index: 'index.html',
    maxAge: '1h',
    setHeaders: (respuesta, ruta) => {
      if (/\.(html|js|css)$/.test(ruta)) respuesta.setHeader('Cache-Control', 'no-cache');
    }
  }));
  app.get('/', (peticion, respuesta) => respuesta.redirect('/admin/'));

  // Manejo de errores: mensajes claros para el usuario, detalles solo en el registro del servidor
  app.use((error, peticion, respuesta, siguiente) => {
    if (error instanceof ErrorHttp) {
      return respuesta.status(error.estado).json({ error: error.message, detalles: error.detalles });
    }
    if (error.type === 'entity.parse.failed') {
      return respuesta.status(400).json({ error: 'Los datos enviados no tienen un formato válido.' });
    }
    if (error.type === 'entity.too.large') {
      return respuesta.status(413).json({ error: 'Los datos enviados son demasiado grandes.' });
    }
    console.error(`[${new Date().toISOString()}] ${peticion.method} ${peticion.originalUrl}`, error);
    respuesta.status(500).json({ error: 'Ocurrió un error en el servidor. Intenta de nuevo en un momento.' });
  });

  return app;
}
