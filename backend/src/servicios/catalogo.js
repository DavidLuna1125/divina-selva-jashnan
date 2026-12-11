// Lectura y escritura del catálogo (productos, categorías, combinaciones e información del negocio)
import { consultar, transaccion } from '../db.js';
import { ErrorHttp, noEncontrado } from '../errores.js';
import { crearSlug } from '../validar.js';
import { contenidoPublico, ingredientesPublicos } from './contenido.js';

export const urlImagen = (base, idImagen) => `${base}/api/imagenes/${idImagen}`;

// ---------------------------------------------------------------------------
// Lectura
// ---------------------------------------------------------------------------
async function cargarListas(idsProductos) {
  if (idsProductos.length === 0) return { beneficios: [], usos: [], ingredientes: [], imagenes: [] };
  const [beneficios, usos, ingredientes, imagenes] = await Promise.all([
    consultar('SELECT id_producto, titulo, texto FROM producto_beneficio WHERE id_producto = ANY($1) ORDER BY orden, id_beneficio', [idsProductos]),
    consultar('SELECT id_producto, titulo, texto FROM producto_uso WHERE id_producto = ANY($1) ORDER BY orden, id_uso', [idsProductos]),
    consultar(
      `SELECT pi.id_producto, i.nombre FROM producto_ingrediente pi
       JOIN ingrediente i ON i.id_ingrediente = pi.id_ingrediente
       WHERE pi.id_producto = ANY($1) ORDER BY pi.orden, i.nombre`,
      [idsProductos]
    ),
    consultar('SELECT id_imagen, id_producto FROM imagen_producto WHERE id_producto = ANY($1) ORDER BY orden, id_imagen', [idsProductos])
  ]);
  return { beneficios: beneficios.rows, usos: usos.rows, ingredientes: ingredientes.rows, imagenes: imagenes.rows };
}

const agrupar = (filas, id) => filas.filter((fila) => fila.id_producto === id);

function armarProducto(fila, listas, base) {
  const imagenes = agrupar(listas.imagenes, fila.id_producto).map((imagen) => ({ id: imagen.id_imagen, url: urlImagen(base, imagen.id_imagen) }));
  return {
    idInterno: fila.id_producto,
    id: fila.slug,
    nombre: fila.nombre,
    nombreCorto: fila.nombre_corto,
    imagen: imagenes[0]?.url || null,
    imagenes,
    categoria: fila.categoria_slug,
    gramaje: fila.gramaje,
    momento: fila.momento,
    precio: fila.precio,
    stock: fila.stock,
    agotado: fila.stock === 0,
    destacado: fila.destacado,
    visible: fila.visible,
    orden: fila.orden,
    registroInvima: fila.registro_invima,
    resumen: fila.resumen,
    beneficios: agrupar(listas.beneficios, fila.id_producto).map(({ titulo, texto }) => ({ titulo, texto })),
    usoEnPasos: fila.uso_en_pasos,
    uso: agrupar(listas.usos, fila.id_producto).map(({ titulo, texto }) => (titulo ? { titulo, texto } : { texto })),
    ingredientes: agrupar(listas.ingredientes, fila.id_producto).map((ingrediente) => ingrediente.nombre),
    advertencia: fila.advertencia,
    fechaActualizacion: fila.fecha_actualizacion
  };
}

export async function listarProductos(base, { soloVisibles = true } = {}) {
  const { rows } = await consultar(
    `SELECT p.*, c.slug AS categoria_slug FROM producto p
     JOIN categoria c ON c.id_categoria = p.id_categoria
     ${soloVisibles ? 'WHERE p.visible AND c.activa' : ''}
     ORDER BY p.orden, p.id_producto`
  );
  const listas = await cargarListas(rows.map((fila) => fila.id_producto));
  return rows.map((fila) => armarProducto(fila, listas, base));
}

export async function obtenerProducto(base, idProducto) {
  const { rows } = await consultar(
    `SELECT p.*, c.slug AS categoria_slug FROM producto p
     JOIN categoria c ON c.id_categoria = p.id_categoria WHERE p.id_producto = $1`,
    [idProducto]
  );
  if (!rows[0]) throw noEncontrado('El producto');
  const listas = await cargarListas([idProducto]);
  return armarProducto(rows[0], listas, base);
}

export async function listarCategorias({ soloActivas = true } = {}) {
  const { rows } = await consultar(
    `SELECT c.id_categoria, c.slug, c.nombre, c.descripcion, c.activa, c.orden,
            (SELECT COUNT(*) FROM producto p WHERE p.id_categoria = c.id_categoria) AS productos
     FROM categoria c ${soloActivas ? 'WHERE c.activa' : ''} ORDER BY c.orden, c.id_categoria`
  );
  return rows;
}

export async function listarCombinaciones({ soloVisibles = true } = {}) {
  const { rows: combinaciones } = await consultar(
    `SELECT * FROM combinacion ${soloVisibles ? 'WHERE visible' : ''} ORDER BY orden, id_combinacion`
  );
  const { rows: pasos } = await consultar(
    `SELECT cp.*, p.slug AS producto_slug, p.visible AS producto_visible FROM combinacion_paso cp
     JOIN producto p ON p.id_producto = cp.id_producto ORDER BY cp.orden, cp.id_paso`
  );
  return combinaciones
    .map((combinacion) => ({
      idInterno: combinacion.id_combinacion,
      id: combinacion.slug,
      nombre: combinacion.nombre,
      lema: combinacion.lema,
      resumen: combinacion.resumen,
      visible: combinacion.visible,
      orden: combinacion.orden,
      ...(combinacion.extras || {}),
      pasos: pasos
        .filter((paso) => paso.id_combinacion === combinacion.id_combinacion && (!soloVisibles || paso.producto_visible))
        .map((paso) => ({
          idProducto: paso.id_producto,
          producto: paso.producto_slug,
          fase: paso.fase,
          icono: paso.icono,
          titulo: paso.titulo,
          corto: paso.corto,
          texto: paso.texto
        }))
    }))
    .filter((combinacion) => !soloVisibles || combinacion.pasos.length > 0);
}

export async function leerNegocio() {
  const { rows } = await consultar('SELECT clave, valor FROM info_negocio ORDER BY clave');
  return Object.fromEntries(rows.map((fila) => [fila.clave, fila.valor]));
}

// Todo lo que necesita el sitio público en una sola respuesta
export async function catalogoPublico(base) {
  const [productos, categorias, combinaciones, negocio, contenido, ingredientes] = await Promise.all([
    listarProductos(base),
    listarCategorias(),
    listarCombinaciones(),
    leerNegocio(),
    contenidoPublico(base),
    ingredientesPublicos()
  ]);
  const limpiar = ({ idInterno, visible, orden, stock, registroInvima, fechaActualizacion, imagenes, ...resto }) => ({
    ...resto,
    imagenes: imagenes.map((imagen) => imagen.url)
  });
  return {
    productos: productos.map(limpiar),
    categorias: categorias.map(({ slug, nombre }) => ({ id: slug, nombre })),
    combinaciones: combinaciones.map(({ idInterno, visible, orden, pasos, ...resto }) => ({
      ...resto,
      pasos: pasos.map(({ idProducto, ...paso }) => paso)
    })),
    negocio,
    contenido,
    ingredientes,
    generado: new Date().toISOString()
  };
}

// ---------------------------------------------------------------------------
// Escritura
// ---------------------------------------------------------------------------
async function slugLibre(cliente, tabla, columnaId, base, idActual = null) {
  let slug = crearSlug(base);
  for (let intento = 2; ; intento += 1) {
    const { rows } = await cliente.query(`SELECT ${columnaId} AS id FROM ${tabla} WHERE slug = $1`, [slug]);
    if (!rows[0] || rows[0].id === idActual) return slug;
    slug = `${crearSlug(base)}-${intento}`;
  }
}

async function guardarIngredientes(cliente, idProducto, nombres) {
  await cliente.query('DELETE FROM producto_ingrediente WHERE id_producto = $1', [idProducto]);
  const unicos = [...new Set(nombres.map((nombre) => nombre.trim()).filter(Boolean))];
  for (const [orden, nombre] of unicos.entries()) {
    const { rows } = await cliente.query(
      `INSERT INTO ingrediente (nombre) VALUES ($1)
       ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre RETURNING id_ingrediente`,
      [nombre]
    );
    await cliente.query(
      'INSERT INTO producto_ingrediente (id_producto, id_ingrediente, es_principal, orden) VALUES ($1, $2, $3, $4)',
      [idProducto, rows[0].id_ingrediente, orden === 0, orden]
    );
  }
}

async function guardarLista(cliente, tabla, idProducto, items) {
  await cliente.query(`DELETE FROM ${tabla} WHERE id_producto = $1`, [idProducto]);
  for (const [orden, item] of items.entries()) {
    await cliente.query(
      `INSERT INTO ${tabla} (id_producto, titulo, texto, orden) VALUES ($1, $2, $3, $4)`,
      [idProducto, item.titulo || '', item.texto, orden]
    );
  }
}

export async function guardarProducto(datos, idUsuario, idProducto = null, clienteExterno = null) {
  const trabajo = async (cliente) => {
    const { rows: categorias } = await cliente.query('SELECT id_categoria FROM categoria WHERE slug = $1', [datos.categoria]);
    if (!categorias[0]) throw new ErrorHttp(400, 'La categoría elegida no existe.');

    if (idProducto) {
      const { rows } = await cliente.query('SELECT id_producto FROM producto WHERE id_producto = $1', [idProducto]);
      if (!rows[0]) throw noEncontrado('El producto');
    }

    const slug = datos.slug
      ? await slugLibre(cliente, 'producto', 'id_producto', datos.slug, idProducto)
      : idProducto
        ? (await cliente.query('SELECT slug FROM producto WHERE id_producto = $1', [idProducto])).rows[0].slug
        : await slugLibre(cliente, 'producto', 'id_producto', datos.nombre);

    const valores = [
      slug, categorias[0].id_categoria, datos.nombre, datos.nombreCorto || datos.nombre.slice(0, 60),
      datos.resumen, datos.gramaje, datos.momento, datos.precio, datos.stock, datos.destacado,
      datos.visible, datos.usoEnPasos, datos.advertencia, datos.registroInvima || null, datos.orden, idUsuario
    ];

    let id = idProducto;
    if (idProducto) {
      await cliente.query(
        `UPDATE producto SET slug=$1, id_categoria=$2, nombre=$3, nombre_corto=$4, resumen=$5, gramaje=$6,
           momento=$7, precio=$8, stock=$9, destacado=$10, visible=$11, uso_en_pasos=$12, advertencia=$13,
           registro_invima=$14, orden=$15, id_usuario_actualiza=$16, fecha_actualizacion=NOW()
         WHERE id_producto=$17`,
        [...valores, idProducto]
      );
    } else {
      const { rows } = await cliente.query(
        `INSERT INTO producto (slug, id_categoria, nombre, nombre_corto, resumen, gramaje, momento, precio, stock,
           destacado, visible, uso_en_pasos, advertencia, registro_invima, orden, id_usuario_actualiza)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id_producto`,
        valores
      );
      id = rows[0].id_producto;
    }

    await guardarLista(cliente, 'producto_beneficio', id, datos.beneficios);
    await guardarLista(cliente, 'producto_uso', id, datos.uso);
    await guardarIngredientes(cliente, id, datos.ingredientes);
    return id;
  };
  return clienteExterno ? trabajo(clienteExterno) : transaccion(trabajo);
}

export async function guardarCombinacion(datos, idCombinacion = null, clienteExterno = null) {
  const trabajo = async (cliente) => {
    const slug = await slugLibre(cliente, 'combinacion', 'id_combinacion', datos.slug || datos.nombre, idCombinacion);
    let id = idCombinacion;
    if (idCombinacion) {
      const { rowCount } = await cliente.query(
        `UPDATE combinacion SET slug=$1, nombre=$2, lema=$3, resumen=$4, visible=$5, orden=$6, extras=$7
         WHERE id_combinacion=$8`,
        [slug, datos.nombre, datos.lema, datos.resumen, datos.visible, datos.orden, datos.extras, idCombinacion]
      );
      if (rowCount === 0) throw noEncontrado('La combinación');
    } else {
      const { rows } = await cliente.query(
        `INSERT INTO combinacion (slug, nombre, lema, resumen, visible, orden, extras)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id_combinacion`,
        [slug, datos.nombre, datos.lema, datos.resumen, datos.visible, datos.orden, datos.extras]
      );
      id = rows[0].id_combinacion;
    }

    await cliente.query('DELETE FROM combinacion_paso WHERE id_combinacion = $1', [id]);
    for (const [orden, paso] of datos.pasos.entries()) {
      const { rows } = await cliente.query('SELECT id_producto FROM producto WHERE slug = $1', [paso.producto]);
      if (!rows[0]) throw new ErrorHttp(400, `El paso ${orden + 1} apunta a un producto que no existe.`);
      await cliente.query(
        `INSERT INTO combinacion_paso (id_combinacion, id_producto, orden, fase, icono, titulo, corto, texto)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, rows[0].id_producto, orden, paso.fase, paso.icono || 'fa-solid fa-leaf', paso.titulo, paso.corto, paso.texto]
      );
    }
    return id;
  };
  return clienteExterno ? trabajo(clienteExterno) : transaccion(trabajo);
}
