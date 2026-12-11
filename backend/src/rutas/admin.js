// Rutas del panel de administración (administradora y desarrollador)
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { config } from '../config.js';
import { consultar, transaccion } from '../db.js';
import { ErrorHttp, noEncontrado } from '../errores.js';
import { validar, crearSlug } from '../validar.js';
import { registrar } from '../bitacora.js';
import {
  listarProductos, obtenerProducto, guardarProducto, listarCategorias,
  listarCombinaciones, guardarCombinacion, leerNegocio, urlImagen
} from '../servicios/catalogo.js';
import {
  CLAVES_CONTENIDO, leerContenido, guardarContenido, restaurarContenido,
  listarIngredientes, guardarIngrediente, urlImagenContenido
} from '../servicios/contenido.js';
import { ESTADOS, listarPedidos, obtenerPedido, cambiarEstado, armarMensaje } from '../servicios/pedidos.js';
import {
  CATEGORIAS_GASTO, guardarVentaManual, borrarVentaManual, listarGastos, informe, hoyEnColombia
} from '../servicios/finanzas.js';

export const rutasAdmin = Router();

const baseDe = (peticion) => `${peticion.protocol}://${peticion.get('host')}`;
const idValido = (valor, que) => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw noEncontrado(que);
  return id;
};
const texto = (maximo) => z.string().trim().max(maximo).default('');

// ---------------------------------------------------------------- Resumen
rutasAdmin.get('/resumen', async (peticion, respuesta) => {
  const { rows: [datos] } = await consultar(`
    SELECT
      (SELECT COUNT(*) FROM pedido WHERE estado = 'PENDIENTE') AS pendientes,
      (SELECT COUNT(*) FROM pedido WHERE fecha_pedido >= date_trunc('month', NOW())) AS pedidos_mes,
      (SELECT COALESCE(SUM(total), 0) FROM pedido WHERE estado IN ('CONFIRMADO','ENVIADO','ENTREGADO')
         AND fecha_pedido >= date_trunc('month', NOW())) AS ventas_mes,
      (SELECT COUNT(*) FROM producto WHERE visible) AS productos_visibles,
      (SELECT COUNT(*) FROM producto WHERE stock = 0) AS agotados,
      (SELECT COUNT(*) FROM producto WHERE stock BETWEEN 1 AND 3) AS pocas_unidades`);
  respuesta.json(datos);
});

// ---------------------------------------------------------------- Productos
const esquemaItem = z.object({ titulo: texto(100), texto: z.string().trim().min(1).max(1000) });
const esquemaProducto = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre.').max(150),
  nombreCorto: texto(60),
  slug: z.string().trim().max(70).optional(),
  categoria: z.string().trim().min(1, 'Elige una categoría.'),
  resumen: texto(1000),
  gramaje: texto(30),
  momento: texto(80),
  precio: z.number().int().min(0).max(100_000_000).nullable(),
  stock: z.number().int().min(0).max(100_000).nullable(),
  destacado: z.boolean().default(false),
  visible: z.boolean().default(true),
  usoEnPasos: z.boolean().default(false),
  advertencia: texto(1000),
  registroInvima: texto(50),
  orden: z.number().int().min(0).max(10_000).default(0),
  beneficios: z.array(esquemaItem).max(12).default([]),
  uso: z.array(esquemaItem).max(12).default([]),
  ingredientes: z.array(z.string().trim().min(1).max(100)).max(30).default([])
});

rutasAdmin.get('/productos', async (peticion, respuesta) => {
  respuesta.json(await listarProductos(baseDe(peticion), { soloVisibles: false }));
});

rutasAdmin.get('/productos/:id', async (peticion, respuesta) => {
  respuesta.json(await obtenerProducto(baseDe(peticion), idValido(peticion.params.id, 'El producto')));
});

rutasAdmin.post('/productos', async (peticion, respuesta) => {
  const datos = validar(esquemaProducto, peticion.body);
  const id = await guardarProducto(datos, peticion.usuario.id);
  await registrar(peticion, 'CREAR', 'producto', id, datos.nombre);
  respuesta.status(201).json(await obtenerProducto(baseDe(peticion), id));
});

rutasAdmin.put('/productos/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El producto');
  const datos = validar(esquemaProducto, peticion.body);
  await guardarProducto(datos, peticion.usuario.id, id);
  await registrar(peticion, 'EDITAR', 'producto', id, `${datos.nombre} · precio ${datos.precio ?? 'a consultar'} · stock ${datos.stock ?? 'sin control'}`);
  respuesta.json(await obtenerProducto(baseDe(peticion), id));
});

rutasAdmin.patch('/productos/:id/stock', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El producto');
  const { stock } = validar(z.object({ stock: z.number().int().min(0).max(100_000).nullable() }), peticion.body);
  const { rows } = await consultar(
    `UPDATE producto SET stock = $1, id_usuario_actualiza = $2, fecha_actualizacion = NOW()
     WHERE id_producto = $3 RETURNING nombre, stock`,
    [stock, peticion.usuario.id, id]
  );
  if (!rows[0]) throw noEncontrado('El producto');
  await registrar(peticion, 'INVENTARIO', 'producto', id, `${rows[0].nombre}: ${stock ?? 'sin control'}`);
  respuesta.json(rows[0]);
});

rutasAdmin.delete('/productos/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El producto');
  const { rows: pasos } = await consultar(
    `SELECT DISTINCT c.nombre FROM combinacion_paso cp JOIN combinacion c ON c.id_combinacion = cp.id_combinacion
     WHERE cp.id_producto = $1`, [id]
  );
  if (pasos.length) {
    throw new ErrorHttp(409, `Este producto es parte de: ${pasos.map((fila) => fila.nombre).join(', ')}. Quítalo de ahí primero, o mejor ocúltalo.`);
  }
  const { rows } = await consultar('DELETE FROM producto WHERE id_producto = $1 RETURNING nombre', [id]);
  if (!rows[0]) throw noEncontrado('El producto');
  await registrar(peticion, 'ELIMINAR', 'producto', id, rows[0].nombre);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Fotos
const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxBytesImagen, files: 1 } });

function tipoImagen(datos) {
  if (datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff) return 'image/jpeg';
  if (datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (datos.subarray(0, 4).toString() === 'RIFF' && datos.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

rutasAdmin.post('/productos/:id/imagenes', (peticion, respuesta, siguiente) => {
  subida.single('imagen')(peticion, respuesta, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') return siguiente(new ErrorHttp(413, 'La foto pesa más de 2 MB.'));
    siguiente(error);
  });
}, async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El producto');
  if (!peticion.file) throw new ErrorHttp(400, 'Elige una foto.');
  // Se revisa el contenido real del archivo, no solo su nombre
  const tipo = tipoImagen(peticion.file.buffer);
  if (!tipo) throw new ErrorHttp(400, 'La foto debe ser JPG, PNG o WebP.');

  const { rows } = await consultar(
    `INSERT INTO imagen_producto (id_producto, datos, tipo_mime, orden)
     SELECT $1, $2, $3, COALESCE(MAX(orden) + 1, 0) FROM imagen_producto WHERE id_producto = $1
     RETURNING id_imagen`,
    [id, peticion.file.buffer, tipo]
  ).catch((error) => {
    if (error.code === '23503') throw noEncontrado('El producto');
    throw error;
  });
  await registrar(peticion, 'SUBIR_FOTO', 'producto', id);
  respuesta.status(201).json({ id: rows[0].id_imagen, url: urlImagen(baseDe(peticion), rows[0].id_imagen) });
});

rutasAdmin.put('/productos/:id/imagenes/orden', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El producto');
  const { ids } = validar(z.object({ ids: z.array(z.number().int().positive()).max(30) }), peticion.body);
  await transaccion(async (cliente) => {
    for (const [orden, idImagen] of ids.entries()) {
      await cliente.query('UPDATE imagen_producto SET orden = $1 WHERE id_imagen = $2 AND id_producto = $3', [orden, idImagen, id]);
    }
  });
  respuesta.json({ ok: true });
});

rutasAdmin.delete('/imagenes/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La imagen');
  const { rows } = await consultar('DELETE FROM imagen_producto WHERE id_imagen = $1 RETURNING id_producto', [id]);
  if (!rows[0]) throw noEncontrado('La imagen');
  await registrar(peticion, 'BORRAR_FOTO', 'producto', rows[0].id_producto);
  respuesta.json({ ok: true });
});

rutasAdmin.post('/contenido/imagenes', (peticion, respuesta, siguiente) => {
  subida.single('imagen')(peticion, respuesta, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') return siguiente(new ErrorHttp(413, 'La foto pesa más de 2 MB.'));
    siguiente(error);
  });
}, async (peticion, respuesta) => {
  if (!peticion.file) throw new ErrorHttp(400, 'Elige una foto.');
  const tipo = tipoImagen(peticion.file.buffer);
  if (!tipo) throw new ErrorHttp(400, 'La foto debe ser JPG, PNG o WebP.');
  const { rows } = await consultar(
    'INSERT INTO imagen_contenido (datos, tipo_mime) VALUES ($1, $2) RETURNING id_imagen',
    [peticion.file.buffer, tipo]
  );
  const id = rows[0].id_imagen;
  await registrar(peticion, 'SUBIR_FOTO', 'contenido', id);
  respuesta.status(201).json({ imagen: `/api/contenido/imagenes/${id}`, url: urlImagenContenido(baseDe(peticion), id) });
});

// ---------------------------------------------------------------- Categorías
const esquemaCategoria = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre.').max(100),
  descripcion: texto(255),
  activa: z.boolean().default(true),
  orden: z.number().int().min(0).max(10_000).default(0)
});

rutasAdmin.get('/categorias', async (peticion, respuesta) => {
  respuesta.json(await listarCategorias({ soloActivas: false }));
});

rutasAdmin.post('/categorias', async (peticion, respuesta) => {
  const datos = validar(esquemaCategoria, peticion.body);
  let slug = crearSlug(datos.nombre);
  const { rows: existe } = await consultar('SELECT 1 FROM categoria WHERE slug = $1', [slug]);
  if (existe.length) slug = `${slug}-${Date.now().toString(36)}`;
  const { rows } = await consultar(
    'INSERT INTO categoria (slug, nombre, descripcion, activa, orden) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [slug, datos.nombre, datos.descripcion, datos.activa, datos.orden]
  );
  await registrar(peticion, 'CREAR', 'categoria', rows[0].id_categoria, datos.nombre);
  respuesta.status(201).json(rows[0]);
});

rutasAdmin.put('/categorias/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La categoría');
  const datos = validar(esquemaCategoria, peticion.body);
  const { rows } = await consultar(
    'UPDATE categoria SET nombre=$1, descripcion=$2, activa=$3, orden=$4 WHERE id_categoria=$5 RETURNING *',
    [datos.nombre, datos.descripcion, datos.activa, datos.orden, id]
  );
  if (!rows[0]) throw noEncontrado('La categoría');
  await registrar(peticion, 'EDITAR', 'categoria', id, datos.nombre);
  respuesta.json(rows[0]);
});

rutasAdmin.delete('/categorias/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La categoría');
  const { rows: [{ total }] } = await consultar('SELECT COUNT(*) AS total FROM producto WHERE id_categoria = $1', [id]);
  if (total > 0) throw new ErrorHttp(409, `Esta categoría tiene ${total} producto(s). Muévelos a otra antes de borrarla.`);
  const { rows } = await consultar('DELETE FROM categoria WHERE id_categoria = $1 RETURNING nombre', [id]);
  if (!rows[0]) throw noEncontrado('La categoría');
  await registrar(peticion, 'ELIMINAR', 'categoria', id, rows[0].nombre);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Ingredientes
const esquemaIngrediente = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre del ingrediente.').max(100),
  descripcion: texto(300),
  enNosotros: z.boolean().default(false),
  orden: z.number().int().min(0).max(10_000).default(0),
  productos: z.array(z.number().int().positive()).max(200).default([])
});

rutasAdmin.get('/ingredientes', async (peticion, respuesta) => {
  respuesta.json(await listarIngredientes());
});

rutasAdmin.post('/ingredientes', async (peticion, respuesta) => {
  const datos = validar(esquemaIngrediente, peticion.body);
  const id = await guardarIngrediente(datos);
  await registrar(peticion, 'CREAR', 'ingrediente', id, datos.nombre);
  respuesta.status(201).json({ id });
});

rutasAdmin.put('/ingredientes/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El ingrediente');
  const datos = validar(esquemaIngrediente, peticion.body);
  if (!(await guardarIngrediente(datos, id))) throw noEncontrado('El ingrediente');
  await registrar(peticion, 'EDITAR', 'ingrediente', id, datos.nombre);
  respuesta.json({ id });
});

rutasAdmin.delete('/ingredientes/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El ingrediente');
  // Al borrarlo se quita también de los productos que lo tenían
  const { rows } = await consultar('DELETE FROM ingrediente WHERE id_ingrediente = $1 RETURNING nombre', [id]);
  if (!rows[0]) throw noEncontrado('El ingrediente');
  await registrar(peticion, 'ELIMINAR', 'ingrediente', id, rows[0].nombre);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Textos de la página
// En los títulos, *palabra* sale en cursiva. Las fotos son una ruta del sitio (img/...)
// o una foto subida desde el panel (/api/contenido/imagenes/N).
const obligatorio = (maximo, mensaje) => z.string().trim().min(1, mensaje).max(maximo);
const esquemaEncabezado = z.object({
  etiqueta: texto(80),
  titulo: obligatorio(150, 'Cada título debe tener texto.'),
  subtitulo: texto(400)
});
const ESQUEMAS_CONTENIDO = {
  encabezados: z.object({
    inicio: esquemaEncabezado, nosotros: esquemaEncabezado, catalogo: esquemaEncabezado, contacto: esquemaEncabezado
  }),
  seccionIngredientes: esquemaEncabezado,
  quienesSomos: z.object({
    etiqueta: texto(80),
    titulo: obligatorio(150, 'Escribe el título.'),
    descripcion: obligatorio(3000, 'Escribe la descripción.'),
    valores: z.array(z.object({ titulo: obligatorio(40, 'Cada valor necesita un título.'), texto: texto(80) })).max(8).default([]),
    fotos: z.array(z.object({
      imagen: z.string().trim().regex(/^(img\/[\w .()-]+\.(jpe?g|png|webp)|\/api\/contenido\/imagenes\/\d+)$/i, 'Una de las fotos no es válida.'),
      titulo: texto(80),
      texto: texto(200),
      alt: texto(200)
    })).min(1, 'Deja al menos una foto.').max(10)
  }),
  preguntas: z.object({
    etiqueta: texto(80),
    titulo: obligatorio(150, 'Escribe el título.'),
    lista: z.array(z.object({
      pregunta: obligatorio(200, 'Cada pregunta debe tener texto.'),
      respuesta: obligatorio(2000, 'Cada pregunta necesita su respuesta.')
    })).min(1, 'Deja al menos una pregunta.').max(30)
  })
};

const claveContenido = (valor) => {
  if (!CLAVES_CONTENIDO.includes(valor)) throw noEncontrado('La sección');
  return valor;
};

rutasAdmin.get('/contenido', async (peticion, respuesta) => {
  respuesta.json({ contenido: await leerContenido(), sitioUrl: config.sitioUrl });
});

rutasAdmin.put('/contenido/:clave', async (peticion, respuesta) => {
  const clave = claveContenido(peticion.params.clave);
  const datos = validar(ESQUEMAS_CONTENIDO[clave], peticion.body);
  await guardarContenido(clave, datos, peticion.usuario.id);
  await registrar(peticion, 'EDITAR', 'contenido', clave);
  respuesta.json((await leerContenido())[clave]);
});

// Vuelve a los textos originales de la página
rutasAdmin.delete('/contenido/:clave', async (peticion, respuesta) => {
  const clave = claveContenido(peticion.params.clave);
  await restaurarContenido(clave);
  await registrar(peticion, 'RESTAURAR', 'contenido', clave);
  respuesta.json((await leerContenido())[clave]);
});

// ---------------------------------------------------------------- Combinaciones (rituales)
const esquemaCombinacion = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre.').max(100),
  slug: z.string().trim().max(70).optional(),
  lema: texto(150),
  resumen: texto(1000),
  visible: z.boolean().default(true),
  orden: z.number().int().min(0).max(10_000).default(0),
  extras: z.object({
    especificaciones: z.array(z.object({ icono: texto(60), titulo: texto(60), texto: texto(300) })).max(8).optional(),
    temporizador: z.any().optional()
  }).default({}),
  pasos: z.array(z.object({
    producto: z.string().trim().min(1, 'Elige el producto del paso.'),
    fase: texto(60),
    icono: texto(60),
    titulo: z.string().trim().min(1, 'Cada paso necesita un título.').max(120),
    corto: texto(200),
    texto: texto(1000)
  })).min(1, 'Agrega al menos un paso.').max(10)
});

rutasAdmin.get('/combinaciones', async (peticion, respuesta) => {
  respuesta.json(await listarCombinaciones({ soloVisibles: false }));
});

rutasAdmin.post('/combinaciones', async (peticion, respuesta) => {
  const datos = validar(esquemaCombinacion, peticion.body);
  const id = await guardarCombinacion(datos);
  await registrar(peticion, 'CREAR', 'combinacion', id, datos.nombre);
  respuesta.status(201).json({ id });
});

rutasAdmin.put('/combinaciones/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La combinación');
  const datos = validar(esquemaCombinacion, peticion.body);
  await guardarCombinacion(datos, id);
  await registrar(peticion, 'EDITAR', 'combinacion', id, datos.nombre);
  respuesta.json({ id });
});

rutasAdmin.delete('/combinaciones/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La combinación');
  const { rows } = await consultar('DELETE FROM combinacion WHERE id_combinacion = $1 RETURNING nombre', [id]);
  if (!rows[0]) throw noEncontrado('La combinación');
  await registrar(peticion, 'ELIMINAR', 'combinacion', id, rows[0].nombre);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Pedidos
rutasAdmin.get('/pedidos', async (peticion, respuesta) => {
  const filtros = validar(z.object({
    estado: z.enum(ESTADOS).optional(),
    buscar: z.string().trim().max(60).optional(),
    pagina: z.coerce.number().int().min(1).max(10_000).default(1),
    origen: z.enum(['WEB', 'MANUAL']).default('WEB')
  }), peticion.query);
  respuesta.json(await listarPedidos(filtros));
});

rutasAdmin.get('/pedidos/:id', async (peticion, respuesta) => {
  const pedido = await obtenerPedido(idValido(peticion.params.id, 'El pedido'));
  respuesta.json({ ...pedido, mensaje: armarMensaje(pedido, pedido.detalle) });
});

rutasAdmin.patch('/pedidos/:id/estado', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El pedido');
  const { estado } = validar(z.object({ estado: z.enum(ESTADOS) }), peticion.body);
  const pedido = await cambiarEstado(id, estado);
  await registrar(peticion, 'ESTADO_PEDIDO', 'pedido', id, `${pedido.codigo} → ${estado}`);
  respuesta.json(pedido);
});

// ---------------------------------------------------------------- Datos del negocio
export const CLAVES_NEGOCIO = ['whatsapp', 'correo', 'horario', 'direccion', 'instagram', 'facebook', 'tiktok'];

rutasAdmin.get('/negocio', async (peticion, respuesta) => {
  respuesta.json(await leerNegocio());
});

rutasAdmin.put('/negocio', async (peticion, respuesta) => {
  const datos = validar(z.object({
    whatsapp: z.string().trim().regex(/^[0-9]{10,15}$/, 'El WhatsApp va con indicativo y sin espacios, por ejemplo 573208828738.'),
    correo: z.union([z.literal(''), z.string().trim().email('Escribe un correo válido.')]).default(''),
    horario: texto(200),
    direccion: texto(200),
    instagram: z.union([z.literal(''), z.string().trim().url('Pega el enlace completo (https://...).')]).default(''),
    facebook: z.union([z.literal(''), z.string().trim().url('Pega el enlace completo (https://...).')]).default(''),
    tiktok: z.union([z.literal(''), z.string().trim().url('Pega el enlace completo (https://...).')]).default('')
  }), peticion.body);

  await transaccion(async (cliente) => {
    for (const clave of CLAVES_NEGOCIO) {
      await cliente.query(
        `INSERT INTO info_negocio (clave, valor, id_usuario, fecha_modificacion) VALUES ($1, $2, $3, NOW())
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, id_usuario = EXCLUDED.id_usuario, fecha_modificacion = NOW()`,
        [clave, datos[clave] ?? '', peticion.usuario.id]
      );
    }
  });
  await registrar(peticion, 'EDITAR', 'negocio', null, 'Datos del negocio');
  respuesta.json(await leerNegocio());
});

// ---------------------------------------------------------------- Ventas registradas a mano
const fechaValida = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha.')
  .refine((valor) => !Number.isNaN(Date.parse(valor)), 'Elige una fecha válida.')
  .refine((valor) => valor <= hoyEnColombia(), 'La fecha no puede ser futura.');

const esquemaVenta = z.object({
  fecha: fechaValida,
  origen: z.enum(['PUNTO_FISICO', 'DIRECTA']),
  cliente: texto(100),
  telefono: texto(20),
  ciudad: texto(60),
  metodoPago: texto(30),
  notas: texto(300),
  items: z.array(z.object({
    producto: z.string().trim().max(80).optional(),
    nombre: texto(150),
    cantidad: z.number().int().min(1, 'La cantidad debe ser al menos 1.').max(10_000),
    precioUnitario: z.number().int().min(0).max(100_000_000)
  })).min(1, 'Agrega al menos un producto.').max(50)
});

rutasAdmin.get('/ventas', async (peticion, respuesta) => {
  const filtros = validar(z.object({
    desde: z.string().optional(), hasta: z.string().optional(),
    pagina: z.coerce.number().int().min(1).default(1)
  }), peticion.query);
  respuesta.json(await listarPedidos({ ...filtros, origen: 'MANUAL' }));
});

rutasAdmin.post('/ventas', async (peticion, respuesta) => {
  const datos = validar(esquemaVenta, peticion.body);
  const id = await guardarVentaManual(datos, peticion.usuario.id);
  await registrar(peticion, 'CREAR', 'venta', id, `${datos.origen} · ${datos.fecha}`);
  respuesta.status(201).json(await obtenerPedido(id));
});

rutasAdmin.put('/ventas/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La venta');
  const datos = validar(esquemaVenta, peticion.body);
  await guardarVentaManual(datos, peticion.usuario.id, id);
  await registrar(peticion, 'EDITAR', 'venta', id, `${datos.origen} · ${datos.fecha}`);
  respuesta.json(await obtenerPedido(id));
});

rutasAdmin.delete('/ventas/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'La venta');
  const codigo = await borrarVentaManual(id);
  await registrar(peticion, 'ELIMINAR', 'venta', id, codigo);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Gastos
const esquemaGasto = z.object({
  fecha: fechaValida,
  categoria: z.enum(CATEGORIAS_GASTO, { message: 'Elige una categoría.' }),
  descripcion: z.string().trim().min(2, 'Escribe qué compraste o pagaste.').max(200),
  proveedor: texto(120),
  total: z.number().int().min(1, 'El total debe ser mayor que cero.').max(1_000_000_000),
  notas: texto(300)
});

rutasAdmin.get('/gastos', async (peticion, respuesta) => {
  const filtros = validar(z.object({
    desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    categoria: z.enum(CATEGORIAS_GASTO).optional()
  }), peticion.query);
  respuesta.json(await listarGastos(filtros));
});

rutasAdmin.post('/gastos', async (peticion, respuesta) => {
  const datos = validar(esquemaGasto, peticion.body);
  const { rows } = await consultar(
    `INSERT INTO gasto (fecha, categoria, descripcion, proveedor, total, notas, id_usuario)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *, to_char(fecha, 'YYYY-MM-DD') AS fecha`,
    [datos.fecha, datos.categoria, datos.descripcion, datos.proveedor, datos.total, datos.notas, peticion.usuario.id]
  );
  await registrar(peticion, 'CREAR', 'gasto', rows[0].id_gasto, `${datos.descripcion} · ${datos.total}`);
  respuesta.status(201).json(rows[0]);
});

rutasAdmin.put('/gastos/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El gasto');
  const datos = validar(esquemaGasto, peticion.body);
  const { rows } = await consultar(
    `UPDATE gasto SET fecha=$1, categoria=$2, descripcion=$3, proveedor=$4, total=$5, notas=$6, id_usuario=$7
     WHERE id_gasto=$8 RETURNING *, to_char(fecha, 'YYYY-MM-DD') AS fecha`,
    [datos.fecha, datos.categoria, datos.descripcion, datos.proveedor, datos.total, datos.notas, peticion.usuario.id, id]
  );
  if (!rows[0]) throw noEncontrado('El gasto');
  await registrar(peticion, 'EDITAR', 'gasto', id, `${datos.descripcion} · ${datos.total}`);
  respuesta.json(rows[0]);
});

rutasAdmin.delete('/gastos/:id', async (peticion, respuesta) => {
  const id = idValido(peticion.params.id, 'El gasto');
  const { rows } = await consultar('DELETE FROM gasto WHERE id_gasto = $1 RETURNING descripcion, total', [id]);
  if (!rows[0]) throw noEncontrado('El gasto');
  await registrar(peticion, 'ELIMINAR', 'gasto', id, `${rows[0].descripcion} · ${rows[0].total}`);
  respuesta.json({ ok: true });
});

// ---------------------------------------------------------------- Informes
rutasAdmin.get('/informes', async (peticion, respuesta) => {
  const { periodo } = validar(z.object({ periodo: z.enum(['semana', 'mes', 'anio']).default('mes') }), peticion.query);
  respuesta.json(await informe(periodo));
});
