// Punto de entrada: crea las tablas que falten y enciende el servidor
import { crearApp } from './app.js';
import { config } from './config.js';
import { migrar } from '../scripts/migrar.js';

await migrar();
crearApp().listen(config.puerto, () => {
  console.log(`API de Divina Selva lista en el puerto ${config.puerto}`);
});
