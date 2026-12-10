// Inicio y cierre de sesión de la administradora y del desarrollador
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { consultar } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { validar } from '../validar.js';
import { registrar } from '../bitacora.js';
import { abrirSesion, cerrarSesion, requiereSesion } from '../middleware/sesion.js';

export const rutasAutenticacion = Router();

export const COSTO_BCRYPT = 12;
export const esquemaContrasena = z.string()
  .min(12, 'La contraseña debe tener al menos 12 caracteres.')
  .max(128)
  .refine((texto) => /[a-zA-Z]/.test(texto) && /[0-9]/.test(texto), 'La contraseña debe tener letras y números.');

const limiteIngreso = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos desde esta conexión. Espera 15 minutos.' }
});

// Hash fijo para comparar aunque el correo no exista (así la respuesta tarda lo mismo)
const HASH_FALSO = bcrypt.hashSync('contrasena-que-no-existe-123', COSTO_BCRYPT);

const esquemaIngreso = z.object({
  correo: z.string().trim().toLowerCase().email('Escribe un correo válido.').max(100),
  contrasena: z.string().min(1, 'Escribe tu contraseña.').max(128)
});

rutasAutenticacion.post('/ingresar', limiteIngreso, async (peticion, respuesta) => {
  const { correo, contrasena } = validar(esquemaIngreso, peticion.body);
  const { rows } = await consultar('SELECT * FROM usuario WHERE correo = $1', [correo]);
  const usuario = rows[0];

  if (usuario?.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
    const minutos = Math.ceil((new Date(usuario.bloqueado_hasta) - new Date()) / 60000);
    throw new ErrorHttp(429, `Usuario bloqueado por intentos fallidos. Intenta en ${minutos} minuto(s).`);
  }

  const correcta = await bcrypt.compare(contrasena, usuario?.contrasena_hash || HASH_FALSO);

  if (!usuario || !correcta || !usuario.activo) {
    if (usuario) {
      const intentos = usuario.intentos_fallidos + 1;
      const bloquear = intentos >= config.maxIntentosLogin;
      await consultar(
        `UPDATE usuario SET intentos_fallidos = $1,
           bloqueado_hasta = CASE WHEN $2 THEN NOW() + ($3 || ' minutes')::interval ELSE bloqueado_hasta END
         WHERE id_usuario = $4`,
        [bloquear ? 0 : intentos, bloquear, String(config.minutosBloqueo), usuario.id_usuario]
      );
      peticion.usuario = { id: usuario.id_usuario };
      await registrar(peticion, bloquear ? 'BLOQUEO' : 'INGRESO_FALLIDO', 'usuario', usuario.id_usuario);
    }
    throw new ErrorHttp(401, 'Correo o contraseña incorrectos.');
  }

  await consultar(
    'UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_acceso = NOW() WHERE id_usuario = $1',
    [usuario.id_usuario]
  );
  abrirSesion(respuesta, usuario);
  peticion.usuario = { id: usuario.id_usuario };
  await registrar(peticion, 'INGRESO', 'usuario', usuario.id_usuario);
  respuesta.json({ usuario: { nombre: usuario.nombre_completo, correo: usuario.correo, rol: usuario.rol } });
});

rutasAutenticacion.post('/salir', (peticion, respuesta) => {
  cerrarSesion(respuesta);
  respuesta.json({ ok: true });
});

rutasAutenticacion.get('/yo', requiereSesion, (peticion, respuesta) => {
  respuesta.json({ usuario: peticion.usuario });
});

rutasAutenticacion.post('/cambiar-contrasena', requiereSesion, async (peticion, respuesta) => {
  const { actual, nueva } = validar(z.object({ actual: z.string().min(1).max(128), nueva: esquemaContrasena }), peticion.body);
  const { rows } = await consultar('SELECT contrasena_hash FROM usuario WHERE id_usuario = $1', [peticion.usuario.id]);
  if (!(await bcrypt.compare(actual, rows[0].contrasena_hash))) {
    throw new ErrorHttp(400, 'La contraseña actual no es correcta.');
  }
  await consultar('UPDATE usuario SET contrasena_hash = $1 WHERE id_usuario = $2', [await bcrypt.hash(nueva, COSTO_BCRYPT), peticion.usuario.id]);
  await registrar(peticion, 'CAMBIO_CONTRASENA', 'usuario', peticion.usuario.id);
  respuesta.json({ ok: true });
});
