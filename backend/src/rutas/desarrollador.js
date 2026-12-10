// Rutas exclusivas del desarrollador: usuarios, bitácora y estado del sistema
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { consultar } from '../db.js';
import { ErrorHttp, noEncontrado } from '../errores.js';
import { validar } from '../validar.js';
import { registrar } from '../bitacora.js';
import { COSTO_BCRYPT, esquemaContrasena } from './autenticacion.js';

export const rutasDesarrollador = Router();

const columnas = 'id_usuario, nombre_completo, correo, rol, activo, bloqueado_hasta, ultimo_acceso, fecha_creacion';

rutasDesarrollador.get('/usuarios', async (peticion, respuesta) => {
  const { rows } = await consultar(`SELECT ${columnas} FROM usuario ORDER BY id_usuario`);
  respuesta.json(rows);
});

rutasDesarrollador.post('/usuarios', async (peticion, respuesta) => {
  const datos = validar(z.object({
    nombre: z.string().trim().min(2).max(100),
    correo: z.string().trim().toLowerCase().email('Escribe un correo válido.').max(100),
    rol: z.enum(['ADMIN', 'DESARROLLADOR']),
    contrasena: esquemaContrasena
  }), peticion.body);
  try {
    const { rows } = await consultar(
      `INSERT INTO usuario (nombre_completo, correo, contrasena_hash, rol) VALUES ($1,$2,$3,$4) RETURNING ${columnas}`,
      [datos.nombre, datos.correo, await bcrypt.hash(datos.contrasena, COSTO_BCRYPT), datos.rol]
    );
    await registrar(peticion, 'CREAR', 'usuario', rows[0].id_usuario, `${datos.correo} (${datos.rol})`);
    respuesta.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === '23505') throw new ErrorHttp(409, 'Ya existe un usuario con ese correo.');
    throw error;
  }
});

rutasDesarrollador.patch('/usuarios/:id', async (peticion, respuesta) => {
  const id = Number(peticion.params.id);
  const datos = validar(z.object({
    nombre: z.string().trim().min(2).max(100).optional(),
    rol: z.enum(['ADMIN', 'DESARROLLADOR']).optional(),
    activo: z.boolean().optional(),
    desbloquear: z.boolean().optional()
  }), peticion.body);

  if (id === peticion.usuario.id && (datos.activo === false || datos.rol === 'ADMIN')) {
    throw new ErrorHttp(400, 'No puedes desactivarte ni quitarte el rol de desarrollador a ti mismo.');
  }

  const { rows } = await consultar(
    `UPDATE usuario SET
       nombre_completo = COALESCE($1, nombre_completo),
       rol = COALESCE($2, rol),
       activo = COALESCE($3, activo),
       bloqueado_hasta = CASE WHEN $4 THEN NULL ELSE bloqueado_hasta END,
       intentos_fallidos = CASE WHEN $4 THEN 0 ELSE intentos_fallidos END
     WHERE id_usuario = $5 RETURNING ${columnas}`,
    [datos.nombre ?? null, datos.rol ?? null, datos.activo ?? null, Boolean(datos.desbloquear), id]
  );
  if (!rows[0]) throw noEncontrado('El usuario');
  await registrar(peticion, 'EDITAR', 'usuario', id, JSON.stringify(datos));
  respuesta.json(rows[0]);
});

rutasDesarrollador.post('/usuarios/:id/restablecer', async (peticion, respuesta) => {
  const id = Number(peticion.params.id);
  const { contrasena } = validar(z.object({ contrasena: esquemaContrasena }), peticion.body);
  const { rowCount } = await consultar(
    'UPDATE usuario SET contrasena_hash = $1, intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_usuario = $2',
    [await bcrypt.hash(contrasena, COSTO_BCRYPT), id]
  );
  if (!rowCount) throw noEncontrado('El usuario');
  await registrar(peticion, 'RESTABLECER_CONTRASENA', 'usuario', id);
  respuesta.json({ ok: true });
});

rutasDesarrollador.get('/bitacora', async (peticion, respuesta) => {
  const { pagina } = validar(z.object({ pagina: z.coerce.number().int().min(1).default(1) }), peticion.query);
  const porPagina = 50;
  const { rows: [{ total }] } = await consultar('SELECT COUNT(*) AS total FROM bitacora');
  const { rows } = await consultar(
    `SELECT b.*, u.nombre_completo FROM bitacora b LEFT JOIN usuario u ON u.id_usuario = b.id_usuario
     ORDER BY b.fecha DESC LIMIT $1 OFFSET $2`,
    [porPagina, (pagina - 1) * porPagina]
  );
  respuesta.json({ registros: rows, total, pagina, paginas: Math.max(1, Math.ceil(total / porPagina)) });
});

const inicio = Date.now();

rutasDesarrollador.get('/sistema', async (peticion, respuesta) => {
  const antes = Date.now();
  const { rows: [bd] } = await consultar(`
    SELECT version() AS version, pg_database_size(current_database()) AS bytes,
      (SELECT COUNT(*) FROM producto) AS productos,
      (SELECT COUNT(*) FROM imagen_producto) AS imagenes,
      (SELECT COALESCE(SUM(octet_length(datos)), 0) FROM imagen_producto) AS bytes_imagenes,
      (SELECT COUNT(*) FROM pedido) AS pedidos,
      (SELECT COUNT(*) FROM usuario) AS usuarios`);
  respuesta.json({
    node: process.version,
    entorno: process.env.NODE_ENV || 'desarrollo',
    segundosEncendido: Math.round((Date.now() - inicio) / 1000),
    memoriaMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    latenciaBdMs: Date.now() - antes,
    baseDatos: bd
  });
});
