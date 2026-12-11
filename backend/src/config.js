// Configuración leída de variables de entorno (archivo .env en local, panel de Render en producción)
import 'dotenv/config';

const enProduccion = process.env.NODE_ENV === 'production';

function requerida(nombre, valorLocal) {
  const valor = process.env[nombre];
  if (valor) return valor;
  if (enProduccion || valorLocal === undefined) {
    throw new Error(`Falta la variable de entorno ${nombre}. Revisa el archivo .env.example.`);
  }
  return valorLocal;
}

export const config = {
  enProduccion,
  puerto: Number(process.env.PORT) || 3000,
  baseDatos: requerida('DATABASE_URL'),
  jwtSecreto: requerida('JWT_SECRETO', 'solo-para-desarrollo-local-no-usar-en-produccion'),
  // Orígenes del sitio público que pueden llamar a la API (CORS)
  sitioOrigenes: (process.env.SITIO_ORIGEN || 'http://localhost:8000,http://127.0.0.1:8000')
    .split(',').map((origen) => origen.trim()).filter(Boolean),
  // Dirección del sitio público: el panel la usa para mostrar las fotos que están en img/
  sitioUrl: (process.env.SITIO_URL || 'https://davidluna1125.github.io/divina-selva-jashnan/').replace(/\/?$/, '/'),
  horasSesion: 8,
  maxIntentosLogin: 5,
  minutosBloqueo: 15,
  maxBytesImagen: 2 * 1024 * 1024
};
