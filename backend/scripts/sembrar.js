// Carga en la base de datos los productos y rituales que hoy están en js/script.js,
// con sus fotos. Solo se ejecuta si la tabla de productos está vacía (o con --forzar).
//   npm run sembrar
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { pool, transaccion } from '../src/db.js';
import { migrar } from './migrar.js';
import { guardarProducto, guardarCombinacion } from '../src/servicios/catalogo.js';

const raizSitio = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Ejecuta script.js en un entorno aislado (sin navegador) solo para leer sus datos
export async function leerDatosDelSitio() {
  const codigo = await fs.readFile(path.join(raizSitio, 'js', 'script.js'), 'utf8');
  const sinUso = () => {};
  const documento = { addEventListener: sinUso, querySelector: () => null, querySelectorAll: () => [] };
  const contexto = {
    window: { addEventListener: sinUso, location: { search: '' } },
    document: documento,
    localStorage: { getItem: () => null, setItem: sinUso, removeItem: sinUso },
    console,
    setTimeout,
    URLSearchParams
  };
  vm.createContext(contexto);
  vm.runInContext(`${codigo}\n;globalThis.__datos = { PRODUCTOS, COMBINACIONES, CATEGORIAS, CONTACTO };`, contexto);
  return contexto.__datos;
}

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

export async function sembrar({ forzar = false } = {}) {
  await migrar();
  const { rows: [{ total }] } = await pool.query('SELECT COUNT(*) AS total FROM producto');
  if (total > 0 && !forzar) {
    console.log(`Ya hay ${total} productos: no se cargó nada. Usa --forzar para borrar y cargar de nuevo.`);
    return false;
  }

  const { PRODUCTOS, COMBINACIONES, CATEGORIAS, CONTACTO } = await leerDatosDelSitio();

  await transaccion(async (cliente) => {
    if (forzar) {
      await cliente.query('DELETE FROM combinacion; DELETE FROM producto; DELETE FROM categoria; DELETE FROM ingrediente;');
    }

    const categorias = Object.entries(CATEGORIAS).filter(([clave]) => !['todos', 'lista'].includes(clave));
    for (const [orden, [slug, nombre]] of categorias.entries()) {
      await cliente.query(
        'INSERT INTO categoria (slug, nombre, orden) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING',
        [slug, nombre, orden]
      );
    }

    for (const [orden, producto] of PRODUCTOS.entries()) {
      const id = await guardarProducto({
        slug: producto.id,
        nombre: producto.nombre,
        nombreCorto: producto.nombreCorto,
        categoria: producto.categoria,
        resumen: producto.resumen || '',
        gramaje: producto.gramaje || '',
        momento: producto.momento || '',
        precio: producto.precio ?? null,
        stock: null,
        destacado: Boolean(producto.destacado),
        visible: true,
        usoEnPasos: Boolean(producto.usoEnPasos),
        advertencia: producto.advertencia || '',
        registroInvima: '',
        orden,
        beneficios: producto.beneficios || [],
        uso: producto.uso || [],
        ingredientes: producto.ingredientes || []
      }, null, null, cliente);

      if (producto.imagen) {
        const ruta = path.join(raizSitio, producto.imagen);
        const datos = await fs.readFile(ruta);
        await cliente.query(
          'INSERT INTO imagen_producto (id_producto, datos, tipo_mime, orden) VALUES ($1, $2, $3, 0)',
          [id, datos, MIME[path.extname(ruta).toLowerCase()] || 'image/jpeg']
        );
      }
    }

    for (const [orden, combinacion] of COMBINACIONES.entries()) {
      const { id, nombre, lema, resumen, pasos, completado, ...extras } = combinacion;
      await guardarCombinacion({
        slug: id, nombre, lema: lema || '', resumen: resumen || '', visible: true, orden, extras,
        pasos: pasos.map((paso) => ({ ...paso, corto: paso.corto || '', texto: paso.texto || '', fase: paso.fase || '' }))
      }, null, cliente);
    }

    const negocio = { whatsapp: CONTACTO.whatsapp, correo: CONTACTO.correo, horario: '', direccion: 'Mocoa, Putumayo', instagram: '', facebook: '', tiktok: '' };
    for (const [clave, valor] of Object.entries(negocio)) {
      await cliente.query('INSERT INTO info_negocio (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO NOTHING', [clave, valor || '']);
    }
  });

  console.log(`Cargados ${PRODUCTOS.length} productos y ${COMBINACIONES.length} ritual(es).`);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await sembrar({ forzar: process.argv.includes('--forzar') });
  await pool.end();
}
