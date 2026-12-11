// Rutas públicas: las usa el sitio web (GitHub Pages)
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { consultar } from '../db.js';
import { noEncontrado, ErrorHttp } from '../errores.js';
import { validar } from '../validar.js';
import { catalogoPublico } from '../servicios/catalogo.js';
import { crearPedido } from '../servicios/pedidos.js';

export const rutasPublicas = Router();

const baseDe = (peticion) => `${peticion.protocol}://${peticion.get('host')}`;

rutasPublicas.get('/salud', async (peticion, respuesta) => {
  await consultar('SELECT 1');
  respuesta.json({ ok: true });
});

rutasPublicas.get('/catalogo', async (peticion, respuesta) => {
  respuesta.set('Cache-Control', 'public, max-age=60');
  respuesta.json(await catalogoPublico(baseDe(peticion)));
});

rutasPublicas.get('/imagenes/:id', async (peticion, respuesta) => {
  const id = Number(peticion.params.id);
  if (!Number.isInteger(id) || id <= 0) throw noEncontrado('La imagen');
  const { rows } = await consultar('SELECT datos, tipo_mime, fecha_carga FROM imagen_producto WHERE id_imagen = $1', [id]);
  if (!rows[0]) throw noEncontrado('La imagen');
  // Una imagen nunca cambia con el mismo id (si se reemplaza, se crea otra): caché larga
  respuesta.set({
    'Content-Type': rows[0].tipo_mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Cross-Origin-Resource-Policy': 'cross-origin'
  });
  respuesta.send(rows[0].datos);
});

rutasPublicas.get('/contenido/imagenes/:id', async (peticion, respuesta) => {
  const id = Number(peticion.params.id);
  if (!Number.isInteger(id) || id <= 0) throw noEncontrado('La imagen');
  const { rows } = await consultar('SELECT datos, tipo_mime FROM imagen_contenido WHERE id_imagen = $1', [id]);
  if (!rows[0]) throw noEncontrado('La imagen');
  respuesta.set({
    'Content-Type': rows[0].tipo_mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Cross-Origin-Resource-Policy': 'cross-origin'
  });
  respuesta.send(rows[0].datos);
});

const limitePedidos = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Hiciste muchos pedidos seguidos. Espera unos minutos o escríbenos por WhatsApp.' }
});

const esquemaPedido = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(100),
  telefono: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, 'Escribe un teléfono válido.'),
  ciudad: z.string().trim().min(2, 'Escribe tu ciudad.').max(60),
  direccion: z.string().trim().max(120).default(''),
  notas: z.string().trim().max(300).default(''),
  sitioWeb: z.string().max(0, 'Solicitud rechazada.').optional(), // campo trampa para robots
  items: z.array(z.object({
    id: z.string().trim().min(1).max(80),
    cantidad: z.number().int().min(1).max(20)
  })).min(1, 'El carrito está vacío.').max(50)
});

rutasPublicas.post('/pedidos', limitePedidos, async (peticion, respuesta) => {
  const datos = validar(esquemaPedido, peticion.body);
  if (datos.sitioWeb) throw new ErrorHttp(400, 'Solicitud rechazada.');
  respuesta.status(201).json(await crearPedido(datos));
});
