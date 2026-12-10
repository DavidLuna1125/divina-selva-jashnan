// Crea un usuario del panel desde la terminal (se usa para el primer acceso).
//   npm run crear-usuario -- --rol DESARROLLADOR --correo tu@correo.com --nombre "Tu nombre"
// La contraseña se pide en pantalla y no queda guardada en el historial de comandos.
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';
import { migrar } from './migrar.js';
import { COSTO_BCRYPT, esquemaContrasena } from '../src/rutas/autenticacion.js';

const argumento = (nombre) => {
  const indice = process.argv.indexOf(`--${nombre}`);
  return indice > -1 ? process.argv[indice + 1] : undefined;
};

function preguntarOculto(pregunta) {
  return new Promise((resolver) => {
    const entrada = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    entrada._writeToOutput = (texto) => { if (texto.includes(pregunta)) process.stdout.write(texto); };
    entrada.question(pregunta, (respuesta) => { entrada.close(); process.stdout.write('\n'); resolver(respuesta); });
  });
}

const rol = (argumento('rol') || 'ADMIN').toUpperCase();
const correo = (argumento('correo') || '').trim().toLowerCase();
const nombre = argumento('nombre') || correo;

if (!['ADMIN', 'DESARROLLADOR'].includes(rol) || !correo.includes('@')) {
  console.log('Uso: npm run crear-usuario -- --rol ADMIN|DESARROLLADOR --correo correo@ejemplo.com --nombre "Nombre"');
  process.exit(1);
}

const contrasena = process.env.CONTRASENA || await preguntarOculto('Contraseña (mínimo 12 caracteres, con letras y números): ');
const revision = esquemaContrasena.safeParse(contrasena);
if (!revision.success) {
  console.log(revision.error.issues[0].message);
  process.exit(1);
}

await migrar();
await pool.query(
  `INSERT INTO usuario (nombre_completo, correo, contrasena_hash, rol) VALUES ($1, $2, $3, $4)
   ON CONFLICT (correo) DO UPDATE SET contrasena_hash = EXCLUDED.contrasena_hash, rol = EXCLUDED.rol, activo = TRUE,
     intentos_fallidos = 0, bloqueado_hasta = NULL`,
  [nombre, correo, await bcrypt.hash(contrasena, COSTO_BCRYPT), rol]
);
console.log(`Usuario ${correo} (${rol}) listo.`);
await pool.end();
