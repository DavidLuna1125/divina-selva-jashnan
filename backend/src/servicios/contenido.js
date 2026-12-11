// Textos e imágenes editables de la página: encabezados, "Quiénes somos",
// preguntas frecuentes, sección de ingredientes y la lista de ingredientes.
// Lo que la administradora no haya cambiado se toma de CONTENIDO_INICIAL,
// que es una copia de los textos que hoy tiene el HTML del sitio.
import { consultar, transaccion } from '../db.js';
import { ErrorHttp } from '../errores.js';

export const CONTENIDO_INICIAL = {
  // Cabecera grande de cada página. En los títulos, la palabra entre *asteriscos* sale en cursiva.
  encabezados: {
    inicio: {
      etiqueta: 'Esencias naturales andino-amazónicas · Putumayo',
      titulo: 'Descubre el poder ancestral de la *naturaleza* en tu piel',
      subtitulo: 'Formulaciones puras a base de açaí, manteca de cacao y botánicos seleccionados de la Amazonía. Un ritual integral para renovar, hidratar y conectar con tu belleza natural.'
    },
    nosotros: {
      etiqueta: 'Nuestra esencia',
      titulo: 'Biodiversidad pura del *Putumayo*',
      subtitulo: 'Nacemos en el piedemonte andino-amazónico de Mocoa, transformando frutos silvestres como el açaí en rituales de cuidado consciente.'
    },
    catalogo: {
      etiqueta: 'Catálogo informativo',
      titulo: 'Nuestras creaciones *botánicas*',
      subtitulo: 'Explora la composición, los beneficios, el precio y el modo de uso de cada producto, y descubre nuestros rituales. Guarda tus favoritos en tu lista.'
    },
    contacto: {
      etiqueta: 'Resolvemos tus inquietudes',
      titulo: 'Contacto y *preguntas frecuentes*',
      subtitulo: 'Comunícate directamente con nuestro equipo en el Putumayo para recibir asesoría sobre nuestros rituales botánicos.'
    }
  },
  // Bloque "Quiénes somos" de Nosotros. En la descripción, **texto** sale en negrita
  // y una línea en blanco separa los párrafos.
  quienesSomos: {
    etiqueta: 'Quiénes somos',
    titulo: 'Sabiduría ancestral y *pureza botánica*',
    descripcion: 'En **Divina Selva Jáshnan** creemos que la piel merece nutrirse de elementos vivos, libres de químicos agresivos. Seleccionamos aceites puros de açaí, mango, manteca de cacao y extractos florales de manzanilla para preservar intactas sus propiedades antioxidantes (antocianinas, vitamina E y omega 9).',
    valores: [
      { titulo: 'Sin químicos', texto: 'Uso botánico puro.' },
      { titulo: 'Origen local', texto: 'Mocoa, Putumayo.' },
      { titulo: 'Artesanal', texto: 'Lotes frescos controlados.' },
      { titulo: 'Sostenible', texto: 'Respeto por la selva.' }
    ],
    // imagen: ruta del sitio ("img/...") o foto subida desde el panel ("/api/contenido/imagenes/N")
    fotos: [
      { imagen: 'img/fondo.jpg', titulo: 'Nuestra flor', texto: 'La flor de la selva que representa a Divina Selva.', alt: 'Flor moteada de la selva del Putumayo, símbolo de Divina Selva' },
      { imagen: 'img/jabon-acai.jpeg', titulo: 'El açaí', texto: 'Base del jabón medicinal de açaí y del ungüento.', alt: 'Fruto de açaí sobre hojas de palma' },
      { imagen: 'img/unguento-acai.jpeg', titulo: 'Ungüento Mágico', texto: 'Nutrición nocturna con aceites puros.', alt: 'Ungüento Mágico de Açaí entre flores moradas' },
      { imagen: 'img/vela-aromatica.jpeg', titulo: 'Vela Aromática', texto: 'Ceras naturales y esencia de manzanilla.', alt: 'Vela aromática encendida junto a su empaque' }
    ]
  },
  // Encabezado de la sección "Nuestros ingredientes" de Nosotros
  seccionIngredientes: {
    etiqueta: 'Lo que hay en cada frasco',
    titulo: 'Nuestros *ingredientes*',
    subtitulo: 'Los ingredientes que más usamos y los productos en los que están.'
  },
  // "Lo que más nos preguntan" de Contacto
  preguntas: {
    etiqueta: 'Preguntas frecuentes',
    titulo: 'Lo que más nos *preguntan*',
    lista: [
      {
        pregunta: '¿Para qué tipo de piel son indicados estos productos?',
        respuesta: 'Nuestras fórmulas botánicas con açaí y manteca de cacao son aptas para todo tipo de piel, especialmente aquellas resecas, sensibles o desvitalizadas que necesitan restauración antioxidante.'
      },
      {
        pregunta: '¿Por qué el Ungüento Mágico debe aplicarse exclusivamente de noche?',
        respuesta: 'Debido a su alta concentración de aceites puros, la noche es el momento óptimo para potenciar el ciclo de regeneración celular natural de la piel y evitar la exposición directa al sol durante su uso.'
      },
      {
        pregunta: '¿Cómo debo almacenar y conservar los productos?',
        respuesta: 'Consérvalos en un sitio fresco y seco, protegidos de la radiación solar directa. El jabón debe dejarse sobre una jabonera con buen drenaje de agua para preservar su consistencia.'
      }
    ]
  }
};

export const CLAVES_CONTENIDO = Object.keys(CONTENIDO_INICIAL);

const RUTA_IMAGEN = /^\/api\/contenido\/imagenes\/(\d+)$/;
export const urlImagenContenido = (base, idImagen) => `${base}/api/contenido/imagenes/${idImagen}`;

// Contenido guardado + textos originales para lo que no se ha cambiado
export async function leerContenido() {
  const { rows } = await consultar('SELECT clave, valor FROM contenido_sitio WHERE clave = ANY($1)', [CLAVES_CONTENIDO]);
  const guardado = Object.fromEntries(rows.map((fila) => [fila.clave, fila.valor]));
  return Object.fromEntries(CLAVES_CONTENIDO.map((clave) => [clave, guardado[clave] ?? structuredClone(CONTENIDO_INICIAL[clave])]));
}

// Para la página pública: las fotos subidas llevan la dirección completa de la API
export async function contenidoPublico(base) {
  const contenido = await leerContenido();
  contenido.quienesSomos.fotos = contenido.quienesSomos.fotos.map((foto) => ({
    ...foto,
    imagen: RUTA_IMAGEN.test(foto.imagen) ? `${base}${foto.imagen}` : foto.imagen
  }));
  return contenido;
}

export async function guardarContenido(clave, valor, idUsuario) {
  await consultar(
    `INSERT INTO contenido_sitio (clave, valor, id_usuario, fecha_modificacion) VALUES ($1, $2, $3, NOW())
     ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, id_usuario = EXCLUDED.id_usuario, fecha_modificacion = NOW()`,
    [clave, JSON.stringify(valor), idUsuario]
  );
  await limpiarImagenesSinUso();
}

export async function restaurarContenido(clave) {
  await consultar('DELETE FROM contenido_sitio WHERE clave = $1', [clave]);
  await limpiarImagenesSinUso();
}

// Borra las fotos que ya no usa ninguna sección. Se respetan las del último día
// por si la administradora subió una y todavía no ha guardado.
async function limpiarImagenesSinUso() {
  const { rows } = await consultar('SELECT valor FROM contenido_sitio');
  const enUso = new Set();
  for (const { valor } of rows) {
    for (const coincidencia of JSON.stringify(valor).matchAll(/\/api\/contenido\/imagenes\/(\d+)/g)) enUso.add(Number(coincidencia[1]));
  }
  await consultar(
    `DELETE FROM imagen_contenido WHERE fecha_carga < NOW() - INTERVAL '1 day' AND NOT (id_imagen = ANY($1::int[]))`,
    [[...enUso]]
  );
}

// ---------------------------------------------------------------------------
// Ingredientes
// ---------------------------------------------------------------------------
export async function listarIngredientes() {
  const { rows } = await consultar(`
    SELECT i.id_ingrediente, i.nombre, i.descripcion, i.en_nosotros, i.orden,
           COALESCE(json_agg(json_build_object('id', p.id_producto, 'nombre', p.nombre, 'nombreCorto', p.nombre_corto, 'visible', p.visible)
                    ORDER BY p.orden, p.id_producto) FILTER (WHERE p.id_producto IS NOT NULL), '[]') AS productos
    FROM ingrediente i
    LEFT JOIN producto_ingrediente pi ON pi.id_ingrediente = i.id_ingrediente
    LEFT JOIN producto p ON p.id_producto = pi.id_producto
    GROUP BY i.id_ingrediente
    ORDER BY i.nombre`);
  return rows.map((fila) => ({
    id: fila.id_ingrediente,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    enNosotros: fila.en_nosotros,
    orden: fila.orden,
    productos: fila.productos
  }));
}

// Los que se ven en "Nuestros ingredientes", con los productos visibles que los usan
export async function ingredientesPublicos() {
  const todos = await listarIngredientes();
  return todos
    .filter((ingrediente) => ingrediente.enNosotros)
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'))
    .map((ingrediente) => ({
      nombre: ingrediente.nombre,
      descripcion: ingrediente.descripcion,
      productos: ingrediente.productos.filter((producto) => producto.visible).map((producto) => producto.nombreCorto)
    }));
}

export async function guardarIngrediente(datos, idIngrediente = null) {
  return transaccion(async (cliente) => {
    const { rows: repetido } = await cliente.query(
      'SELECT id_ingrediente FROM ingrediente WHERE lower(nombre) = lower($1) AND id_ingrediente IS DISTINCT FROM $2',
      [datos.nombre, idIngrediente]
    );
    if (repetido[0]) throw new ErrorHttp(409, 'Ya existe un ingrediente con ese nombre.');

    let id = idIngrediente;
    if (id) {
      const { rowCount } = await cliente.query(
        'UPDATE ingrediente SET nombre = $1, descripcion = $2, en_nosotros = $3, orden = $4 WHERE id_ingrediente = $5',
        [datos.nombre, datos.descripcion, datos.enNosotros, datos.orden, id]
      );
      if (!rowCount) return null;
    } else {
      const { rows } = await cliente.query(
        'INSERT INTO ingrediente (nombre, descripcion, en_nosotros, orden) VALUES ($1, $2, $3, $4) RETURNING id_ingrediente',
        [datos.nombre, datos.descripcion, datos.enNosotros, datos.orden]
      );
      id = rows[0].id_ingrediente;
    }

    // Productos que lo llevan: se quitan los desmarcados y se agregan los nuevos al final de su lista
    await cliente.query(
      'DELETE FROM producto_ingrediente WHERE id_ingrediente = $1 AND NOT (id_producto = ANY($2::int[]))',
      [id, datos.productos]
    );
    await cliente.query(
      `INSERT INTO producto_ingrediente (id_producto, id_ingrediente, es_principal, orden)
       SELECT p.id_producto, $1, FALSE,
              COALESCE((SELECT MAX(orden) + 1 FROM producto_ingrediente WHERE id_producto = p.id_producto), 0)
       FROM producto p WHERE p.id_producto = ANY($2::int[])
       ON CONFLICT (id_producto, id_ingrediente) DO NOTHING`,
      [id, datos.productos]
    );
    return id;
  });
}

// ---------------------------------------------------------------------------
// Ajustes que se aplican una sola vez a la base que ya está en uso
// ---------------------------------------------------------------------------
const GENERICOS = ['Aceites vegetales', 'Mantecas vegetales', 'Aceites esenciales', 'Plantas medicinales'];
const REDES = {
  facebook: 'https://www.facebook.com/profile.php?id=61556255421027',
  instagram: 'https://www.instagram.com/divina.selva/'
};

export async function aplicarAjustesIniciales() {
  const { rows } = await consultar("SELECT valor FROM contenido_sitio WHERE clave = '_ajustes'");
  const hechos = new Set(rows[0]?.valor || []);
  const pendientes = [];

  // 1. "Nuestros ingredientes" muestra lo mismo que antes: los 8 más usados (sin los genéricos)
  if (!hechos.has('ingredientes-nosotros')) {
    const { rows: usados } = await consultar(`
      SELECT i.id_ingrediente FROM ingrediente i
      JOIN producto_ingrediente pi ON pi.id_ingrediente = i.id_ingrediente
      JOIN producto p ON p.id_producto = pi.id_producto AND p.visible
      WHERE NOT (i.nombre = ANY($1))
      GROUP BY i.id_ingrediente
      ORDER BY COUNT(*) DESC, MIN(p.orden * 1000 + pi.orden)
      LIMIT 8`, [GENERICOS]);
    for (const [orden, { id_ingrediente: id }] of usados.entries()) {
      await consultar('UPDATE ingrediente SET en_nosotros = TRUE, orden = $1 WHERE id_ingrediente = $2', [orden, id]);
    }
    pendientes.push('ingredientes-nosotros');
  }

  // 2. Enlaces de Facebook e Instagram de la tienda (solo si estaban vacíos)
  if (!hechos.has('redes-sociales')) {
    for (const [clave, valor] of Object.entries(REDES)) {
      await consultar(
        `INSERT INTO info_negocio (clave, valor) VALUES ($1, $2)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor WHERE info_negocio.valor = ''`,
        [clave, valor]
      );
    }
    pendientes.push('redes-sociales');
  }

  if (pendientes.length) {
    await consultar(
      `INSERT INTO contenido_sitio (clave, valor) VALUES ('_ajustes', $1)
       ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, fecha_modificacion = NOW()`,
      [JSON.stringify([...hechos, ...pendientes])]
    );
  }
}
