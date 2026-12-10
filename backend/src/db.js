// Conexión a PostgreSQL con un pool de conexiones
import pg from 'pg';
import { config } from './config.js';

// Los BIGINT/COUNT llegan como texto: se convierten a número
pg.types.setTypeParser(20, (valor) => Number(valor));

const usaSsl = !/localhost|127\.0\.0\.1/.test(config.baseDatos) && !config.baseDatos.includes('sslmode=disable');

export const pool = new pg.Pool({
  connectionString: config.baseDatos,
  ssl: usaSsl ? { rejectUnauthorized: false } : false,
  max: 5,
  idleTimeoutMillis: 30_000
});

export const consultar = (texto, parametros) => pool.query(texto, parametros);

// Ejecuta varias consultas como una sola transacción: o se guardan todas o ninguna
export async function transaccion(trabajo) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await trabajo(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}
