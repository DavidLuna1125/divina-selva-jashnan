// Punto de entrada: prepara la base de datos y enciende el servidor
import bcrypt from 'bcryptjs';
import { crearApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { migrar } from '../scripts/migrar.js';
import { sembrar } from '../scripts/sembrar.js';
import { aplicarAjustesIniciales } from './servicios/contenido.js';
import { COSTO_BCRYPT, esquemaContrasena } from './rutas/autenticacion.js';

// 1. Crea las tablas que falten
await migrar();

// 2. Si la base está vacía, carga los productos actuales del sitio (solo la primera vez)
try {
  await sembrar();
} catch (error) {
  console.error('No se pudieron cargar los productos iniciales:', error.message);
}

// 3. Ajustes de una sola vez (ingredientes de Nosotros, enlaces de Facebook e Instagram)
try {
  await aplicarAjustesIniciales();
} catch (error) {
  console.error('No se pudieron aplicar los ajustes iniciales:', error.message);
}

// 4. Primer usuario: si no hay ninguno y existen PRIMER_CORREO y PRIMER_CONTRASENA,
//    se crea el desarrollador. Después de entrar, borra esas dos variables en Render.
const { rows: [{ total }] } = await pool.query('SELECT COUNT(*) AS total FROM usuario');
if (total === 0 && process.env.PRIMER_CORREO && process.env.PRIMER_CONTRASENA) {
  const revision = esquemaContrasena.safeParse(process.env.PRIMER_CONTRASENA);
  if (revision.success) {
    await pool.query(
      "INSERT INTO usuario (nombre_completo, correo, contrasena_hash, rol) VALUES ($1, $2, $3, 'DESARROLLADOR')",
      [process.env.PRIMER_NOMBRE || 'Desarrollador', process.env.PRIMER_CORREO.trim().toLowerCase(), await bcrypt.hash(process.env.PRIMER_CONTRASENA, COSTO_BCRYPT)]
    );
    console.log(`Primer usuario creado: ${process.env.PRIMER_CORREO}. Ya puedes borrar PRIMER_CORREO y PRIMER_CONTRASENA.`);
  } else {
    console.error(`PRIMER_CONTRASENA no es segura: ${revision.error.issues[0].message}`);
  }
}

crearApp().listen(config.puerto, () => {
  console.log(`API de Divina Selva lista en el puerto ${config.puerto}`);
});
