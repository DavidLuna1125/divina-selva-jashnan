// Sesión con JWT guardado en una cookie HttpOnly (el JavaScript del navegador no puede leerla)
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { consultar } from '../db.js';
import { ErrorHttp } from '../errores.js';

export const COOKIE_SESION = 'ds_sesion';

const opcionesCookie = () => ({
  httpOnly: true,
  secure: config.enProduccion,
  sameSite: 'strict',
  path: '/',
  maxAge: config.horasSesion * 60 * 60 * 1000
});

export function abrirSesion(respuesta, usuario) {
  const token = jwt.sign({ id: usuario.id_usuario, rol: usuario.rol }, config.jwtSecreto, {
    expiresIn: `${config.horasSesion}h`
  });
  respuesta.cookie(COOKIE_SESION, token, opcionesCookie());
}

export function cerrarSesion(respuesta) {
  const { maxAge, ...opciones } = opcionesCookie();
  respuesta.clearCookie(COOKIE_SESION, opciones);
}

// Lee la cookie y carga el usuario; si no hay sesión válida responde 401
export async function requiereSesion(peticion, respuesta, siguiente) {
  const token = peticion.cookies?.[COOKIE_SESION];
  if (!token) throw new ErrorHttp(401, 'Inicia sesión para continuar.');

  let datos;
  try {
    datos = jwt.verify(token, config.jwtSecreto);
  } catch {
    cerrarSesion(respuesta);
    throw new ErrorHttp(401, 'Tu sesión venció. Inicia sesión de nuevo.');
  }

  // Se consulta la base en cada petición: un usuario bloqueado pierde el acceso de inmediato
  const { rows } = await consultar(
    'SELECT id_usuario, nombre_completo, correo, rol, activo FROM usuario WHERE id_usuario = $1',
    [datos.id]
  );
  const usuario = rows[0];
  if (!usuario || !usuario.activo) {
    cerrarSesion(respuesta);
    throw new ErrorHttp(401, 'Tu usuario no está activo.');
  }

  peticion.usuario = { id: usuario.id_usuario, nombre: usuario.nombre_completo, correo: usuario.correo, rol: usuario.rol };
  siguiente();
}

// El desarrollador puede hacer todo lo de la administradora, y además gestionar usuarios
export const requiereRol = (...roles) => (peticion, respuesta, siguiente) => {
  if (!roles.includes(peticion.usuario?.rol)) {
    throw new ErrorHttp(403, 'No tienes permiso para esta acción.');
  }
  siguiente();
};

// Defensa extra contra CSRF: un cambio solo se acepta si viene de esta misma página
export function mismoOrigen(peticion, respuesta, siguiente) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(peticion.method)) return siguiente();
  const origen = peticion.get('origin');
  if (origen) {
    let hostOrigen = '';
    try { hostOrigen = new URL(origen).host; } catch { /* origen inválido */ }
    if (hostOrigen !== peticion.get('host')) {
      throw new ErrorHttp(403, 'Solicitud rechazada por seguridad.');
    }
  }
  siguiente();
}
