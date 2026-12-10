// Crea las tablas que no existan (se ejecuta solo al encender el servidor)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));

export async function migrar() {
  const esquema = await fs.readFile(path.join(aqui, '..', 'db', 'esquema.sql'), 'utf8');
  await pool.query(esquema);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await migrar();
  console.log('Tablas listas.');
  await pool.end();
}
