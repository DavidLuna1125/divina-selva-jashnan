// Validación de datos de entrada con Zod
import { ErrorHttp } from './errores.js';

export function validar(esquema, datos) {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    const detalles = resultado.error.issues.map((problema) => ({
      campo: problema.path.join('.'),
      mensaje: problema.message
    }));
    throw new ErrorHttp(400, 'Revisa los datos enviados.', detalles);
  }
  return resultado.data;
}

// Convierte un texto en un identificador para URL: "Jabón de Açaí" -> "jabon-de-acai"
export function crearSlug(texto) {
  return String(texto)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'item';
}
