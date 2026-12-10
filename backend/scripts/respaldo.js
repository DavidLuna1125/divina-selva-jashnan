// Copia de seguridad de toda la base de datos en un archivo JSON (fotos incluidas).
//   npm run respaldo   ->  backend/respaldos/respaldo-AAAA-MM-DD.json
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const TABLAS = ['usuario', 'categoria', 'producto', 'producto_beneficio', 'producto_uso', 'ingrediente',
  'producto_ingrediente', 'imagen_producto', 'combinacion', 'combinacion_paso', 'pedido', 'detalle_pedido',
  'info_negocio', 'bitacora'];

const carpeta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'respaldos');
await fs.mkdir(carpeta, { recursive: true });

const respaldo = { fecha: new Date().toISOString(), tablas: {} };
for (const tabla of TABLAS) {
  const { rows } = await pool.query(`SELECT * FROM ${tabla}`);
  respaldo.tablas[tabla] = rows.map((fila) => Object.fromEntries(
    Object.entries(fila).map(([clave, valor]) => [clave, Buffer.isBuffer(valor) ? { base64: valor.toString('base64') } : valor])
  ));
}

const archivo = path.join(carpeta, `respaldo-${respaldo.fecha.slice(0, 10)}.json`);
await fs.writeFile(archivo, JSON.stringify(respaldo));
console.log(`Respaldo guardado en ${archivo}`);
await pool.end();
