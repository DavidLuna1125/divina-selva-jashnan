// Registro de acciones hechas en los paneles (quién hizo qué y cuándo)
import { consultar } from './db.js';

export async function registrar(peticion, accion, entidad, idEntidad = null, detalle = '') {
  try {
    await consultar(
      `INSERT INTO bitacora (id_usuario, accion, entidad, id_entidad, detalle, ip)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [peticion.usuario?.id ?? null, accion, entidad, idEntidad === null ? null : String(idEntidad), String(detalle).slice(0, 1000), peticion.ip]
    );
  } catch (error) {
    // La bitácora nunca debe romper la acción principal
    console.error('No se pudo escribir en la bitácora:', error.message);
  }
}
