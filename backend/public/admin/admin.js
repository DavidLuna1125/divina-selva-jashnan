/* ==========================================================================
   DIVINA SELVA JÁSHNAN · Panel de administración
   Aplicación de una sola página: cada sección se dibuja según el #hash de la URL.
   Todo el texto se inserta con textContent (nunca innerHTML) para evitar XSS.
   ========================================================================== */

// --------------------------------------------------------------------------
// Utilidades
// --------------------------------------------------------------------------
const $ = (selector, contexto = document) => contexto.querySelector(selector);
const $$ = (selector, contexto = document) => Array.from(contexto.querySelectorAll(selector));

// h('button', { class: 'btn', onclick: fn }, ['Texto']) crea elementos de forma segura
function h(etiqueta, atributos = {}, hijos = []) {
  const elemento = document.createElement(etiqueta);
  Object.entries(atributos).forEach(([nombre, valor]) => {
    if (valor === undefined || valor === null || valor === false) return;
    if (nombre.startsWith('on') && typeof valor === 'function') elemento.addEventListener(nombre.slice(2), valor);
    else if (nombre === 'class') elemento.className = valor;
    else if (nombre === 'style') elemento.style.cssText = valor; // CSSOM: permitido por la política de seguridad
    else if (nombre === 'text') elemento.textContent = valor;
    else if (nombre === 'value') elemento.value = valor;
    else if (nombre === 'checked') elemento.checked = Boolean(valor);
    else if (valor === true) elemento.setAttribute(nombre, '');
    else elemento.setAttribute(nombre, valor);
  });
  [].concat(hijos).forEach((hijo) => {
    if (hijo === null || hijo === undefined || hijo === false) return;
    elemento.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  });
  return elemento;
}
const icono = (clases) => h('i', { class: clases, 'aria-hidden': 'true' });
const pesos = (valor) => (valor === null || valor === undefined ? 'A consultar' : `${valor < 0 ? '-' : ''}$${Math.abs(Number(valor)).toLocaleString('es-CO')}`);
const fecha = (texto) => new Date(texto).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
const numeroOVacio = (texto) => (String(texto).trim() === '' ? null : Number(String(texto).replace(/[^0-9]/g, '')));

function aviso(texto, error = false) {
  const zona = $('#zonaAvisos');
  if (zona.children.length >= 3) zona.firstElementChild.remove();
  const elemento = h('div', { class: error ? 'aviso error' : 'aviso' }, [
    icono(error ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-circle-check'), h('span', { text: texto })
  ]);
  zona.append(elemento);
  setTimeout(() => elemento.remove(), error ? 6000 : 3000);
}

// Llamadas a la API con manejo de errores en un solo lugar
async function api(ruta, { metodo = 'GET', datos, archivo } = {}) {
  const opciones = { method: metodo, credentials: 'same-origin', headers: {} };
  if (archivo) {
    opciones.body = archivo;
  } else if (datos !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(datos);
  }
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, opciones);
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet.');
  }
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (respuesta.status === 401 && !ruta.startsWith('/auth/ingresar')) {
    mostrarIngreso();
    throw new Error(cuerpo.error || 'Inicia sesión de nuevo.');
  }
  if (!respuesta.ok) {
    const detalle = cuerpo.detalles?.map((item) => item.mensaje).filter(Boolean)[0];
    throw new Error(detalle || cuerpo.error || 'Ocurrió un error.');
  }
  return cuerpo;
}

// Ejecuta una acción mostrando un aviso si falla y bloqueando el botón mientras tanto
async function conBoton(boton, accion) {
  const textoOriginal = boton?.innerHTML;
  if (boton) {
    boton.disabled = true;
    boton.replaceChildren(h('span', { class: 'spinner-border spinner-border-sm me-2', 'aria-hidden': 'true' }), 'Guardando...');
  }
  try {
    return await accion();
  } catch (error) {
    aviso(error.message, true);
    return undefined;
  } finally {
    if (boton) {
      boton.disabled = false;
      boton.innerHTML = textoOriginal;
    }
  }
}

// --------------------------------------------------------------------------
// Ventana modal y confirmaciones
// --------------------------------------------------------------------------
const ventana = () => window.bootstrap.Modal.getOrCreateInstance($('#ventana'));

function abrirVentana(titulo, contenido) {
  $('#ventanaTitulo').textContent = titulo;
  $('#ventanaCuerpo').replaceChildren(contenido);
  ventana().show();
}

function confirmar(pregunta, textoBoton = 'Sí, continuar') {
  return new Promise((resolver) => {
    let respuesta = false;
    const cuerpo = h('div', {}, [
      h('p', { text: pregunta }),
      h('div', { class: 'd-flex gap-2 justify-content-end' }, [
        h('button', { class: 'btn btn-contorno-morado', type: 'button', 'data-bs-dismiss': 'modal', text: 'Cancelar' }),
        h('button', { class: 'btn btn-peligro', type: 'button', text: textoBoton, onclick: () => { respuesta = true; ventana().hide(); } })
      ])
    ]);
    $('#ventana').addEventListener('hidden.bs.modal', () => resolver(respuesta), { once: true });
    abrirVentana('Confirmar', cuerpo);
  });
}

// --------------------------------------------------------------------------
// Sesión
// --------------------------------------------------------------------------
let usuario = null;

function mostrarIngreso() {
  usuario = null;
  $('#pantallaPanel').classList.add('d-none');
  $('#pantallaIngreso').classList.remove('d-none');
  $('#ingresoCorreo').focus();
}

function mostrarPanel() {
  $('#pantallaIngreso').classList.add('d-none');
  $('#pantallaPanel').classList.remove('d-none');
  $('#nombreUsuario').textContent = usuario.nombre;
  $('#rolUsuario').textContent = usuario.rol === 'DESARROLLADOR' ? 'Desarrollador' : 'Administradora';
  $$('.solo-dev').forEach((elemento) => elemento.classList.toggle('d-none', usuario.rol !== 'DESARROLLADOR'));
  enrutar();
  actualizarPendientes();
}

function iniciarIngreso() {
  $('#verContrasena').addEventListener('click', () => {
    const campo = $('#ingresoContrasena');
    const visible = campo.type === 'text';
    campo.type = visible ? 'password' : 'text';
    $('#verContrasena i').className = visible ? 'fa-regular fa-eye' : 'fa-regular fa-eye-slash';
  });

  $('#formIngreso').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const error = $('#errorIngreso');
    error.classList.add('d-none');
    const boton = $('#botonIngreso');
    boton.disabled = true;
    boton.textContent = 'Ingresando...';
    try {
      const respuesta = await api('/auth/ingresar', {
        metodo: 'POST',
        datos: { correo: $('#ingresoCorreo').value, contrasena: $('#ingresoContrasena').value }
      });
      usuario = respuesta.usuario;
      $('#ingresoContrasena').value = '';
      mostrarPanel();
    } catch (fallo) {
      error.textContent = fallo.message;
      error.classList.remove('d-none');
    } finally {
      boton.disabled = false;
      boton.textContent = 'Ingresar';
    }
  });

  $('#botonSalir').addEventListener('click', async () => {
    await api('/auth/salir', { metodo: 'POST' }).catch(() => {});
    window.location.hash = '';
    mostrarIngreso();
  });
}

async function actualizarPendientes() {
  try {
    const resumen = await api('/admin/resumen');
    const badge = $('#badgePendientes');
    badge.textContent = resumen.pendientes;
    badge.classList.toggle('d-none', !resumen.pendientes);
    return resumen;
  } catch {
    return null;
  }
}

// --------------------------------------------------------------------------
// Rutas del panel (#inicio, #pedidos, #producto/5 ...)
// --------------------------------------------------------------------------
const VISTAS = {};

function enrutar() {
  if (!usuario) return;
  const [nombre = 'inicio', parametro] = window.location.hash.replace('#', '').split('/');
  const vista = VISTAS[nombre] || VISTAS.inicio;

  $$('#navPanel .nav-link, .usuario-menu .nav-link').forEach((enlace) => {
    const destino = enlace.getAttribute('href').slice(1);
    enlace.classList.toggle('activo', destino === nombre || (nombre === 'producto' && destino === 'productos') || (nombre === 'ritual' && destino === 'rituales') || (nombre === 'pedido' && destino === 'pedidos') || (nombre === 'venta' && destino === 'ventas'));
  });

  const menu = window.bootstrap.Offcanvas.getInstance($('#menuPanel'));
  if (menu) menu.hide();

  const contenido = $('#contenido');
  contenido.replaceChildren(h('div', { class: 'cargando' }, [h('div', { class: 'spinner-border text-morado', role: 'status' }), h('p', { class: 'mt-2', text: 'Cargando...' })]));
  vista(contenido, parametro).catch((error) => {
    contenido.replaceChildren(h('div', { class: 'tarjeta' }, [h('p', { class: 'text-danger mb-0', text: error.message })]));
  });
  contenido.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function encabezado(titulo, acciones = [], subtitulo = '') {
  return h('div', { class: 'encabezado' }, [
    h('div', {}, [h('h1', { text: titulo }), subtitulo ? h('p', { class: 'text-suave mb-0 small', text: subtitulo }) : null]),
    acciones.length ? h('div', { class: 'acciones' }, acciones) : null
  ]);
}

const vacio = (texto, clase = 'fa-regular fa-folder-open') => h('div', { class: 'vacio' }, [icono(clase), h('p', { class: 'mb-0', text: texto })]);

// --------------------------------------------------------------------------
// Inicio
// --------------------------------------------------------------------------
const NOMBRES_ESTADO = {
  PENDIENTE: 'Pendiente', CONFIRMADO: 'Confirmado', ENVIADO: 'Enviado', ENTREGADO: 'Entregado', CANCELADO: 'Cancelado'
};
const etiquetaEstado = (estado) => h('span', { class: `estado estado-${estado}`, text: NOMBRES_ESTADO[estado] });

function filaPedido(pedido) {
  return h('a', { class: 'fila clicable text-decoration-none text-reset', href: `#pedido/${pedido.id_pedido}` }, [
    h('div', { class: 'info' }, [
      h('h3', { text: `${pedido.codigo} · ${pedido.nombre_cliente}` }),
      h('p', { text: `${fecha(pedido.fecha_pedido)} · ${pedido.ciudad}` })
    ]),
    h('div', { class: 'lado' }, [h('strong', { text: pesos(pedido.total) }), etiquetaEstado(pedido.estado)])
  ]);
}

VISTAS.inicio = async (contenido) => {
  const [resumen, pendientes] = await Promise.all([actualizarPendientes(), api('/admin/pedidos?estado=PENDIENTE')]);
  const cifra = (valor, texto, alerta = false, enlace = null) => h('div', { class: 'col-6 col-lg-4' }, [
    h(enlace ? 'a' : 'div', { class: `cifra d-block text-decoration-none text-reset${alerta ? ' alerta' : ''}`, href: enlace }, [h('strong', { text: valor }), h('span', { text: texto })])
  ]);

  contenido.replaceChildren(
    encabezado(`Hola, ${usuario.nombre.split(' ')[0]}`, [], 'Esto es lo que está pasando en la tienda.'),
    h('div', { class: 'row g-3 mb-4' }, [
      cifra(resumen?.pendientes ?? 0, 'pedidos por confirmar', false, '#pedidos'),
      cifra(resumen?.pedidos_mes ?? 0, 'pedidos este mes', false, '#pedidos'),
      cifra(pesos(resumen?.ventas_mes ?? 0), 'vendido este mes (confirmados)'),
      cifra(resumen?.productos_visibles ?? 0, 'productos en la página', false, '#productos'),
      cifra(resumen?.agotados ?? 0, 'productos agotados', Boolean(resumen?.agotados), '#productos'),
      cifra(resumen?.pocas_unidades ?? 0, 'con 3 unidades o menos', Boolean(resumen?.pocas_unidades), '#productos')
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Pedidos por confirmar' }),
      pendientes.pedidos.length ? h('div', {}, pendientes.pedidos.map(filaPedido)) : vacio('No hay pedidos pendientes.', 'fa-regular fa-face-smile')
    ])
  );
};

// --------------------------------------------------------------------------
// Pedidos
// --------------------------------------------------------------------------
const filtroPedidos = { estado: '', buscar: '', pagina: 1 };

VISTAS.pedidos = async (contenido) => {
  const consulta = new URLSearchParams();
  if (filtroPedidos.estado) consulta.set('estado', filtroPedidos.estado);
  if (filtroPedidos.buscar) consulta.set('buscar', filtroPedidos.buscar);
  consulta.set('pagina', filtroPedidos.pagina);
  const datos = await api(`/admin/pedidos?${consulta}`);

  const filtros = h('div', { class: 'filtros' }, [['', 'Todos'], ...Object.entries(NOMBRES_ESTADO)].map(([estado, nombre]) =>
    h('button', {
      class: `filtro${filtroPedidos.estado === estado ? ' activo' : ''}`, type: 'button', text: nombre,
      onclick: () => { filtroPedidos.estado = estado; filtroPedidos.pagina = 1; enrutar(); }
    })));

  const buscador = h('form', { class: 'mb-3', role: 'search', onsubmit: (evento) => {
    evento.preventDefault();
    filtroPedidos.buscar = $('#buscarPedido').value.trim();
    filtroPedidos.pagina = 1;
    enrutar();
  } }, [h('input', { class: 'form-control', type: 'search', id: 'buscarPedido', placeholder: 'Buscar por código, nombre o teléfono', value: filtroPedidos.buscar, 'aria-label': 'Buscar pedido' })]);

  const paginas = datos.paginas > 1 ? h('div', { class: 'd-flex justify-content-between align-items-center mt-3' }, [
    h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', disabled: datos.pagina <= 1, text: 'Anterior', onclick: () => { filtroPedidos.pagina -= 1; enrutar(); } }),
    h('span', { class: 'small text-suave', text: `Página ${datos.pagina} de ${datos.paginas}` }),
    h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', disabled: datos.pagina >= datos.paginas, text: 'Siguiente', onclick: () => { filtroPedidos.pagina += 1; enrutar(); } })
  ]) : null;

  contenido.replaceChildren(
    encabezado('Pedidos', [], 'Los pedidos llegan aquí cuando el cliente pulsa "Enviar pedido por WhatsApp".'),
    filtros, buscador,
    datos.pedidos.length ? h('div', {}, datos.pedidos.map(filaPedido)) : vacio('No hay pedidos con este filtro.'),
    paginas
  );
};

// Teléfono colombiano de 10 dígitos -> enlace de WhatsApp con el 57 adelante
function whatsappCliente(telefono) {
  let numero = String(telefono).replace(/[^0-9]/g, '');
  if (numero.length === 10 && numero.startsWith('3')) numero = `57${numero}`;
  return `https://wa.me/${numero}`;
}

VISTAS.pedido = async (contenido, id) => {
  const pedido = await api(`/admin/pedidos/${id}`);

  const selector = h('select', { class: 'form-select', id: 'estadoPedido', 'aria-label': 'Estado del pedido' },
    Object.entries(NOMBRES_ESTADO).map(([estado, nombre]) => h('option', { value: estado, text: nombre, selected: estado === pedido.estado })));

  const botonGuardar = h('button', { class: 'btn btn-morado', type: 'button', text: 'Cambiar estado', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    await api(`/admin/pedidos/${id}/estado`, { metodo: 'PATCH', datos: { estado: selector.value } });
    aviso('Estado actualizado');
    actualizarPendientes();
    enrutar();
  }) });

  const dato = (titulo, valor) => (valor ? h('p', { class: 'mb-1' }, [h('span', { class: 'text-suave', text: `${titulo}: ` }), valor]) : null);

  contenido.replaceChildren(
    encabezado(`Pedido ${pedido.codigo}`, [h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#pedidos' }, [icono('fa-solid fa-arrow-left me-2'), 'Volver'])], fecha(pedido.fecha_pedido)),
    h('div', { class: 'row g-3' }, [
      h('div', { class: 'col-lg-7' }, [
        h('div', { class: 'tarjeta' }, [
          h('h2', { class: 'mb-3', text: 'Productos' }),
          h('table', { class: 'tabla-simple' }, [
            h('thead', {}, h('tr', {}, [h('th', { text: 'Producto' }), h('th', { text: 'Cant.' }), h('th', { class: 'text-end', text: 'Subtotal' })])),
            h('tbody', {}, pedido.detalle.map((linea) => h('tr', {}, [
              h('td', {}, [linea.nombre_item, h('div', { class: 'small text-suave', text: `${pesos(linea.precio_unitario)} c/u` })]),
              h('td', { text: linea.cantidad }),
              h('td', { class: 'text-end', text: pesos(linea.subtotal) })
            ]))),
            h('tfoot', {}, h('tr', {}, [h('th', { colspan: 2, text: 'Total' }), h('th', { class: 'text-end text-morado', text: pesos(pedido.total) })]))
          ]),
          h('p', { class: 'small text-suave mt-2 mb-0', text: 'El envío se acuerda aparte por WhatsApp.' })
        ])
      ]),
      h('div', { class: 'col-lg-5' }, [
        h('div', { class: 'tarjeta' }, [
          h('h2', { class: 'mb-3', text: 'Cliente' }),
          dato('Nombre', pedido.nombre_cliente),
          dato('Teléfono', pedido.telefono_cliente),
          dato('Ciudad', pedido.ciudad),
          dato('Dirección', pedido.direccion),
          dato('Notas', pedido.notas),
          h('a', { class: 'btn btn-whatsapp w-100 mt-3', href: whatsappCliente(pedido.telefono_cliente), target: '_blank', rel: 'noopener' }, [icono('fa-brands fa-whatsapp me-2'), 'Escribirle por WhatsApp'])
        ]),
        h('div', { class: 'tarjeta' }, [
          h('h2', { class: 'mb-2', text: 'Estado' }),
          h('p', { class: 'mb-3' }, [etiquetaEstado(pedido.estado)]),
          h('label', { class: 'form-label', for: 'estadoPedido', text: 'Cambiar a' }),
          selector,
          h('p', { class: 'form-text', text: 'Al confirmar, se descuenta el inventario. Si lo cancelas, el inventario vuelve.' }),
          botonGuardar
        ])
      ])
    ])
  );
};

// --------------------------------------------------------------------------
// Productos
// --------------------------------------------------------------------------
let textoBuscarProducto = '';

function etiquetasProducto(producto) {
  const etiquetas = [];
  if (!producto.visible) etiquetas.push(h('span', { class: 'etiqueta gris', text: 'Oculto' }));
  if (producto.stock === 0) etiquetas.push(h('span', { class: 'etiqueta roja', text: 'Agotado' }));
  if (producto.destacado) etiquetas.push(h('span', { class: 'etiqueta', text: 'Destacado' }));
  return etiquetas;
}

VISTAS.productos = async (contenido) => {
  const [productos, categorias] = await Promise.all([api('/admin/productos'), api('/admin/categorias')]);
  const nombreCategoria = Object.fromEntries(categorias.map((categoria) => [categoria.slug, categoria.nombre]));
  const lista = h('div');

  const dibujar = () => {
    const texto = textoBuscarProducto.toLowerCase();
    const filtrados = productos.filter((producto) => producto.nombre.toLowerCase().includes(texto));
    lista.replaceChildren(...(filtrados.length ? filtrados.map((producto) => {
      const campoStock = h('input', {
        class: 'form-control form-control-sm stock-rapido', type: 'number', min: 0, inputmode: 'numeric',
        value: producto.stock ?? '', placeholder: '—', 'aria-label': `Unidades de ${producto.nombre}`
      });
      const guardarStock = h('button', { class: 'btn-mini', type: 'button', title: 'Guardar unidades', 'aria-label': `Guardar unidades de ${producto.nombre}`, onclick: async () => {
        try {
          const respuesta = await api(`/admin/productos/${producto.idInterno}/stock`, { metodo: 'PATCH', datos: { stock: numeroOVacio(campoStock.value) } });
          producto.stock = respuesta.stock;
          aviso(`Inventario de ${producto.nombreCorto} actualizado`);
          dibujar();
        } catch (error) { aviso(error.message, true); }
      } }, [icono('fa-solid fa-check')]);

      return h('div', { class: 'fila' }, [
        h('img', { src: producto.imagen || 'img/favicon.png', alt: '', loading: 'lazy' }),
        h('div', { class: 'info' }, [
          h('h3', { text: producto.nombre }),
          h('p', {}, [`${nombreCategoria[producto.categoria] || producto.categoria} · ${pesos(producto.precio)} `, ...etiquetasProducto(producto)])
        ]),
        h('div', { class: 'lado' }, [
          h('label', { class: 'small text-suave d-none d-sm-inline', text: 'Unidades' }), campoStock, guardarStock,
          h('a', { class: 'btn btn-contorno-morado btn-sm', href: `#producto/${producto.idInterno}` }, [icono('fa-solid fa-pen me-1'), 'Editar'])
        ])
      ]);
    }) : [vacio('No hay productos con ese nombre.')]));
  };

  const buscador = h('input', {
    class: 'form-control mb-3', type: 'search', placeholder: 'Buscar producto', value: textoBuscarProducto, 'aria-label': 'Buscar producto',
    oninput: (evento) => { textoBuscarProducto = evento.target.value; dibujar(); }
  });

  contenido.replaceChildren(
    encabezado('Productos', [h('a', { class: 'btn btn-morado', href: '#producto/nuevo' }, [icono('fa-solid fa-plus me-2'), 'Nuevo producto'])],
      'Unidades vacías = no se controla el inventario. En 0 el producto aparece como agotado.'),
    buscador, lista
  );
  dibujar();
};

// Lista editable de { titulo, texto } (beneficios y modo de uso)
function listaEditable(items, { etiquetaTitulo = 'Título', etiquetaTexto = 'Texto', textoAgregar = 'Agregar' }) {
  const contenedor = h('div');
  const dibujar = () => {
    contenedor.replaceChildren(...items.map((item, indice) => h('div', { class: 'item-editable' }, [
      h('div', { class: 'row g-2' }, [
        h('div', { class: 'col-md-4' }, [h('input', { class: 'form-control', placeholder: etiquetaTitulo, value: item.titulo || '', 'aria-label': etiquetaTitulo, oninput: (evento) => { item.titulo = evento.target.value; } })]),
        h('div', { class: 'col-md-8' }, [h('textarea', { class: 'form-control', rows: 2, placeholder: etiquetaTexto, 'aria-label': etiquetaTexto, oninput: (evento) => { item.texto = evento.target.value; } }, [item.texto || ''])])
      ]),
      h('div', { class: 'botones mt-2' }, [
        h('button', { class: 'btn-mini', type: 'button', title: 'Subir', 'aria-label': 'Subir', disabled: indice === 0, onclick: () => { items.splice(indice - 1, 0, items.splice(indice, 1)[0]); dibujar(); } }, [icono('fa-solid fa-arrow-up')]),
        h('button', { class: 'btn-mini', type: 'button', title: 'Bajar', 'aria-label': 'Bajar', disabled: indice === items.length - 1, onclick: () => { items.splice(indice + 1, 0, items.splice(indice, 1)[0]); dibujar(); } }, [icono('fa-solid fa-arrow-down')]),
        h('button', { class: 'btn-mini', type: 'button', title: 'Quitar', 'aria-label': 'Quitar', onclick: () => { items.splice(indice, 1); dibujar(); } }, [icono('fa-solid fa-trash-can')])
      ])
    ])), h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', onclick: () => { items.push({ titulo: '', texto: '' }); dibujar(); } }, [icono('fa-solid fa-plus me-1'), textoAgregar]));
  };
  dibujar();
  return contenedor;
}

// Reduce la foto en el navegador antes de subirla (máximo 1400 px, JPEG): carga más rápido y ocupa menos
async function prepararFoto(archivo) {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, 1400 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolver) => lienzo.toBlob(resolver, 'image/jpeg', 0.85));
}

function seccionFotos(producto) {
  const contenedor = h('div');
  const dibujar = () => {
    const fotos = producto.imagenes;
    const mover = async (indice, paso) => {
      fotos.splice(indice + paso, 0, fotos.splice(indice, 1)[0]);
      dibujar();
      await api(`/admin/productos/${producto.idInterno}/imagenes/orden`, { metodo: 'PUT', datos: { ids: fotos.map((foto) => foto.id) } }).catch((error) => aviso(error.message, true));
    };
    const entrada = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'd-none', id: 'nuevaFoto', multiple: true, onchange: async (evento) => {
      for (const archivo of evento.target.files) {
        try {
          const formulario = new FormData();
          formulario.append('imagen', await prepararFoto(archivo), 'foto.jpg');
          const nueva = await api(`/admin/productos/${producto.idInterno}/imagenes`, { metodo: 'POST', archivo: formulario });
          fotos.push(nueva);
          aviso('Foto agregada');
        } catch (error) { aviso(error.message, true); }
      }
      dibujar();
    } });

    contenedor.replaceChildren(
      h('div', { class: 'fotos mb-3' }, fotos.map((foto, indice) => h('div', { class: 'foto' }, [
        indice === 0 ? h('span', { class: 'etiqueta principal', text: 'Principal' }) : null,
        h('img', { src: foto.url, alt: `Foto ${indice + 1}` }),
        h('div', { class: 'botones' }, [
          h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Mover a la izquierda', disabled: indice === 0, onclick: () => mover(indice, -1) }, [icono('fa-solid fa-arrow-left')]),
          h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Borrar foto', onclick: async () => {
            if (!(await confirmar('¿Borrar esta foto?', 'Sí, borrar'))) return;
            try {
              await api(`/admin/imagenes/${foto.id}`, { metodo: 'DELETE' });
              fotos.splice(indice, 1);
              dibujar();
            } catch (error) { aviso(error.message, true); }
          } }, [icono('fa-solid fa-trash-can')]),
          h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Mover a la derecha', disabled: indice === fotos.length - 1, onclick: () => mover(indice, 1) }, [icono('fa-solid fa-arrow-right')])
        ])
      ]))),
      entrada,
      h('label', { class: 'btn btn-contorno-morado btn-sm', for: 'nuevaFoto' }, [icono('fa-solid fa-camera me-2'), 'Agregar fotos']),
      h('p', { class: 'form-text', text: 'La primera foto es la que se ve en el catálogo. Puedes tomarla con el celular.' })
    );
  };
  dibujar();
  return contenedor;
}

const campo = (etiqueta, control, ayuda = '', columnas = 'col-12') => h('div', { class: columnas }, [
  h('label', { class: 'form-label', for: control.id, text: etiqueta }), control, ayuda ? h('div', { class: 'form-text', text: ayuda }) : null
]);
const casilla = (id, etiqueta, marcada) => h('div', { class: 'form-check form-switch' }, [
  h('input', { class: 'form-check-input', type: 'checkbox', role: 'switch', id, checked: marcada }),
  h('label', { class: 'form-check-label', for: id, text: etiqueta })
]);

VISTAS.producto = async (contenido, id) => {
  const esNuevo = id === 'nuevo';
  const [categorias, ingredientes, producto] = await Promise.all([
    api('/admin/categorias'),
    api('/admin/ingredientes'),
    esNuevo ? Promise.resolve({ nombre: '', nombreCorto: '', categoria: '', resumen: '', gramaje: '', momento: '', precio: null, stock: null, destacado: false, visible: true, usoEnPasos: false, advertencia: '', registroInvima: '', orden: 0, beneficios: [], uso: [], ingredientes: [], imagenes: [] })
      : api(`/admin/productos/${id}`)
  ]);
  const beneficios = producto.beneficios.map((item) => ({ ...item }));
  const usos = producto.uso.map((item) => ({ ...item }));

  const formulario = h('form', { novalidate: true, onsubmit: (evento) => evento.preventDefault() }, [
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Datos principales' }),
      h('div', { class: 'row g-3' }, [
        campo('Nombre *', h('input', { class: 'form-control', id: 'pNombre', value: producto.nombre, maxlength: 150, required: true }), '', 'col-md-8'),
        campo('Nombre corto', h('input', { class: 'form-control', id: 'pCorto', value: producto.nombreCorto, maxlength: 60 }), 'Se usa en avisos y en el carrito.', 'col-md-4'),
        campo('Categoría *', h('select', { class: 'form-select', id: 'pCategoria' }, [
          h('option', { value: '', text: 'Elige una categoría' }),
          ...categorias.map((categoria) => h('option', { value: categoria.slug, text: categoria.nombre, selected: categoria.slug === producto.categoria }))
        ]), '', 'col-md-4'),
        campo('Precio (pesos)', h('input', { class: 'form-control', id: 'pPrecio', type: 'number', min: 0, step: 100, inputmode: 'numeric', value: producto.precio ?? '' }), 'Vacío = precio a consultar.', 'col-md-4'),
        campo('Unidades disponibles', h('input', { class: 'form-control', id: 'pStock', type: 'number', min: 0, inputmode: 'numeric', value: producto.stock ?? '' }), 'Vacío = no se controla. 0 = agotado.', 'col-md-4'),
        campo('Peso o tamaño', h('input', { class: 'form-control', id: 'pGramaje', value: producto.gramaje, maxlength: 30, placeholder: 'Ej.: 100 g' }), '', 'col-md-4'),
        campo('Cuándo usarlo', h('input', { class: 'form-control', id: 'pMomento', value: producto.momento, maxlength: 80, placeholder: 'Ej.: Solo en la noche' }), '', 'col-md-4'),
        campo('Registro INVIMA', h('input', { class: 'form-control', id: 'pInvima', value: producto.registroInvima || '', maxlength: 50 }), '', 'col-md-4'),
        campo('Descripción corta', h('textarea', { class: 'form-control', id: 'pResumen', rows: 3, maxlength: 1000 }, [producto.resumen])),
        h('div', { class: 'col-12 d-flex flex-wrap gap-4' }, [
          casilla('pVisible', 'Mostrar en la página', producto.visible),
          casilla('pDestacado', 'Destacar en Inicio', producto.destacado)
        ])
      ])
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Fotos' }),
      esNuevo ? h('p', { class: 'text-suave mb-0', text: 'Guarda el producto primero y luego podrás agregar fotos.' }) : seccionFotos(producto)
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Beneficios' }),
      listaEditable(beneficios, { etiquetaTitulo: 'Beneficio (ej.: Hidratación)', etiquetaTexto: 'Explicación', textoAgregar: 'Agregar beneficio' })
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Modo de uso' }),
      h('div', { class: 'mb-3' }, [casilla('pPasos', 'Mostrar como pasos numerados', producto.usoEnPasos)]),
      listaEditable(usos, { etiquetaTitulo: 'Título (opcional)', etiquetaTexto: 'Instrucción', textoAgregar: 'Agregar instrucción' })
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Ingredientes y advertencias' }),
      h('div', { class: 'row g-3' }, [
        campo('Ingredientes', h('textarea', { class: 'form-control', id: 'pIngredientes', rows: 3, list: 'listaIngredientes' }, [producto.ingredientes.join('\n')]),
          'Uno por línea. El primero se toma como ingrediente principal.'),
        h('datalist', { id: 'listaIngredientes' }, ingredientes.map((ingrediente) => h('option', { value: ingrediente.nombre }))),
        campo('Advertencia', h('textarea', { class: 'form-control', id: 'pAdvertencia', rows: 2, maxlength: 1000 }, [producto.advertencia])),
        campo('Orden en el catálogo', h('input', { class: 'form-control', id: 'pOrden', type: 'number', min: 0, value: producto.orden }), 'Los números más bajos aparecen primero.', 'col-md-4')
      ])
    ])
  ]);

  const leer = () => ({
    nombre: $('#pNombre').value,
    nombreCorto: $('#pCorto').value,
    categoria: $('#pCategoria').value,
    precio: numeroOVacio($('#pPrecio').value),
    stock: numeroOVacio($('#pStock').value),
    gramaje: $('#pGramaje').value,
    momento: $('#pMomento').value,
    registroInvima: $('#pInvima').value,
    resumen: $('#pResumen').value,
    visible: $('#pVisible').checked,
    destacado: $('#pDestacado').checked,
    usoEnPasos: $('#pPasos').checked,
    beneficios: beneficios.filter((item) => item.texto?.trim()),
    uso: usos.filter((item) => item.texto?.trim()),
    ingredientes: $('#pIngredientes').value.split('\n').map((linea) => linea.trim()).filter(Boolean),
    advertencia: $('#pAdvertencia').value,
    orden: Number($('#pOrden').value) || 0
  });

  const guardar = h('button', { class: 'btn btn-morado', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    const guardado = await api(esNuevo ? '/admin/productos' : `/admin/productos/${id}`, { metodo: esNuevo ? 'POST' : 'PUT', datos: leer() });
    aviso(esNuevo ? 'Producto creado. Ahora agrégale fotos.' : 'Cambios guardados');
    if (esNuevo) window.location.hash = `#producto/${guardado.idInterno}`;
  }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar']);

  const borrar = esNuevo ? null : h('button', { class: 'btn btn-peligro ms-auto', type: 'button', onclick: async () => {
    if (!(await confirmar(`¿Borrar "${producto.nombre}"? Si solo quieres sacarlo de la página por un tiempo, mejor desmarca "Mostrar en la página".`, 'Sí, borrar'))) return;
    try {
      await api(`/admin/productos/${id}`, { metodo: 'DELETE' });
      aviso('Producto borrado');
      window.location.hash = '#productos';
    } catch (error) { aviso(error.message, true); }
  } }, [icono('fa-solid fa-trash-can me-2'), 'Borrar']);

  contenido.replaceChildren(
    encabezado(esNuevo ? 'Nuevo producto' : producto.nombre, [h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#productos' }, [icono('fa-solid fa-arrow-left me-2'), 'Volver'])]),
    formulario,
    h('div', { class: 'barra-guardar' }, [guardar, h('a', { class: 'btn btn-contorno-morado', href: '#productos', text: 'Cancelar' }), borrar])
  );
};

// --------------------------------------------------------------------------
// Rituales (combinaciones)
// --------------------------------------------------------------------------
VISTAS.rituales = async (contenido) => {
  const combinaciones = await api('/admin/combinaciones');
  contenido.replaceChildren(
    encabezado('Rituales', [h('a', { class: 'btn btn-morado', href: '#ritual/nuevo' }, [icono('fa-solid fa-plus me-2'), 'Nuevo ritual'])],
      'Combinaciones de productos con su paso a paso. Aparecen en el catálogo.'),
    combinaciones.length ? h('div', {}, combinaciones.map((combinacion) => h('a', { class: 'fila clicable text-decoration-none text-reset', href: `#ritual/${combinacion.idInterno}` }, [
      h('div', { class: 'info' }, [h('h3', { text: combinacion.nombre }), h('p', { text: `${combinacion.pasos.length} pasos · ${combinacion.lema}` })]),
      h('div', { class: 'lado' }, [combinacion.visible ? null : h('span', { class: 'etiqueta gris', text: 'Oculto' }), icono('fa-solid fa-chevron-right text-suave')])
    ]))) : vacio('Todavía no hay rituales.')
  );
};

VISTAS.ritual = async (contenido, id) => {
  const esNuevo = id === 'nuevo';
  const [combinaciones, productos] = await Promise.all([api('/admin/combinaciones'), api('/admin/productos')]);
  const actual = esNuevo
    ? { nombre: '', lema: '', resumen: '', visible: true, orden: combinaciones.length, pasos: [], especificaciones: undefined, temporizador: undefined }
    : combinaciones.find((combinacion) => String(combinacion.idInterno) === id);
  if (!actual) throw new Error('Este ritual no existe.');
  const pasos = actual.pasos.map((paso) => ({ ...paso }));

  const listaPasos = h('div');
  const dibujarPasos = () => {
    listaPasos.replaceChildren(...pasos.map((paso, indice) => h('div', { class: 'item-editable' }, [
      h('p', { class: 'fw-semibold mb-2', text: `Paso ${indice + 1}` }),
      h('div', { class: 'row g-2' }, [
        h('div', { class: 'col-md-6' }, [h('label', { class: 'form-label small', text: 'Producto' }), h('select', { class: 'form-select', onchange: (evento) => { paso.producto = evento.target.value; } }, [
          h('option', { value: '', text: 'Elige un producto' }),
          ...productos.map((producto) => h('option', { value: producto.id, text: producto.nombre, selected: producto.id === paso.producto }))
        ])]),
        h('div', { class: 'col-md-6' }, [h('label', { class: 'form-label small', text: 'Fase (ej.: Limpieza)' }), h('input', { class: 'form-control', value: paso.fase || '', oninput: (evento) => { paso.fase = evento.target.value; } })]),
        h('div', { class: 'col-12' }, [h('label', { class: 'form-label small', text: 'Título *' }), h('input', { class: 'form-control', value: paso.titulo || '', oninput: (evento) => { paso.titulo = evento.target.value; } })]),
        h('div', { class: 'col-12' }, [h('label', { class: 'form-label small', text: 'Resumen corto' }), h('input', { class: 'form-control', value: paso.corto || '', maxlength: 200, oninput: (evento) => { paso.corto = evento.target.value; } })]),
        h('div', { class: 'col-12' }, [h('label', { class: 'form-label small', text: 'Instrucción completa' }), h('textarea', { class: 'form-control', rows: 2, oninput: (evento) => { paso.texto = evento.target.value; } }, [paso.texto || ''])])
      ]),
      h('div', { class: 'botones mt-2' }, [
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Subir paso', disabled: indice === 0, onclick: () => { pasos.splice(indice - 1, 0, pasos.splice(indice, 1)[0]); dibujarPasos(); } }, [icono('fa-solid fa-arrow-up')]),
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Bajar paso', disabled: indice === pasos.length - 1, onclick: () => { pasos.splice(indice + 1, 0, pasos.splice(indice, 1)[0]); dibujarPasos(); } }, [icono('fa-solid fa-arrow-down')]),
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Quitar paso', onclick: () => { pasos.splice(indice, 1); dibujarPasos(); } }, [icono('fa-solid fa-trash-can')])
      ])
    ])), h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', onclick: () => { pasos.push({ producto: '', fase: '', icono: 'fa-solid fa-leaf', titulo: '', corto: '', texto: '' }); dibujarPasos(); } }, [icono('fa-solid fa-plus me-1'), 'Agregar paso']));
  };
  dibujarPasos();

  const guardar = h('button', { class: 'btn btn-morado', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    const extras = {};
    if (actual.especificaciones) extras.especificaciones = actual.especificaciones;
    if (actual.temporizador) extras.temporizador = actual.temporizador;
    const datos = {
      nombre: $('#rNombre').value, lema: $('#rLema').value, resumen: $('#rResumen').value,
      visible: $('#rVisible').checked, orden: Number($('#rOrden').value) || 0, extras,
      pasos: pasos.map(({ idProducto, ...paso }) => paso)
    };
    const guardado = await api(esNuevo ? '/admin/combinaciones' : `/admin/combinaciones/${id}`, { metodo: esNuevo ? 'POST' : 'PUT', datos });
    aviso('Ritual guardado');
    if (esNuevo) window.location.hash = `#ritual/${guardado.id}`;
  }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar']);

  const borrar = esNuevo ? null : h('button', { class: 'btn btn-peligro ms-auto', type: 'button', onclick: async () => {
    if (!(await confirmar(`¿Borrar "${actual.nombre}"? Los productos no se borran.`, 'Sí, borrar'))) return;
    try {
      await api(`/admin/combinaciones/${id}`, { metodo: 'DELETE' });
      aviso('Ritual borrado');
      window.location.hash = '#rituales';
    } catch (error) { aviso(error.message, true); }
  } }, [icono('fa-solid fa-trash-can me-2'), 'Borrar']);

  contenido.replaceChildren(
    encabezado(esNuevo ? 'Nuevo ritual' : actual.nombre, [h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#rituales' }, [icono('fa-solid fa-arrow-left me-2'), 'Volver'])]),
    h('div', { class: 'tarjeta' }, [h('div', { class: 'row g-3' }, [
      campo('Nombre *', h('input', { class: 'form-control', id: 'rNombre', value: actual.nombre, maxlength: 100 }), '', 'col-md-6'),
      campo('Lema', h('input', { class: 'form-control', id: 'rLema', value: actual.lema, maxlength: 150, placeholder: 'Ej.: Bienestar facial en tres pasos' }), '', 'col-md-6'),
      campo('Descripción', h('textarea', { class: 'form-control', id: 'rResumen', rows: 3 }, [actual.resumen])),
      campo('Orden', h('input', { class: 'form-control', id: 'rOrden', type: 'number', min: 0, value: actual.orden }), '', 'col-md-3'),
      h('div', { class: 'col-md-9 d-flex align-items-end' }, [casilla('rVisible', 'Mostrar en la página', actual.visible)])
    ])]),
    h('div', { class: 'tarjeta' }, [h('h2', { class: 'mb-3', text: 'Pasos' }), listaPasos]),
    h('div', { class: 'barra-guardar' }, [guardar, h('a', { class: 'btn btn-contorno-morado', href: '#rituales', text: 'Cancelar' }), borrar])
  );
};

// --------------------------------------------------------------------------
// Categorías
// --------------------------------------------------------------------------
VISTAS.categorias = async (contenido) => {
  const categorias = await api('/admin/categorias');

  const formularioCategoria = (categoria = { nombre: '', descripcion: '', activa: true, orden: categorias.length }) => {
    const cuerpo = h('form', { novalidate: true }, [
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cNombre', text: 'Nombre *' }), h('input', { class: 'form-control', id: 'cNombre', value: categoria.nombre, maxlength: 100 })]),
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cDescripcion', text: 'Descripción' }), h('input', { class: 'form-control', id: 'cDescripcion', value: categoria.descripcion || '', maxlength: 255 })]),
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cOrden', text: 'Orden' }), h('input', { class: 'form-control', id: 'cOrden', type: 'number', min: 0, value: categoria.orden })]),
      h('div', { class: 'mb-3' }, [casilla('cActiva', 'Mostrar en la página', categoria.activa)]),
      h('button', { class: 'btn btn-morado w-100', type: 'submit', text: 'Guardar' })
    ]);
    cuerpo.addEventListener('submit', (evento) => {
      evento.preventDefault();
      conBoton(evento.submitter, async () => {
        const datos = { nombre: $('#cNombre').value, descripcion: $('#cDescripcion').value, orden: Number($('#cOrden').value) || 0, activa: $('#cActiva').checked };
        await api(categoria.id_categoria ? `/admin/categorias/${categoria.id_categoria}` : '/admin/categorias', { metodo: categoria.id_categoria ? 'PUT' : 'POST', datos });
        ventana().hide();
        aviso('Categoría guardada');
        enrutar();
      });
    });
    abrirVentana(categoria.id_categoria ? 'Editar categoría' : 'Nueva categoría', cuerpo);
  };

  contenido.replaceChildren(
    encabezado('Categorías', [h('button', { class: 'btn btn-morado', type: 'button', onclick: () => formularioCategoria() }, [icono('fa-solid fa-plus me-2'), 'Nueva categoría'])],
      'Son los filtros del catálogo.'),
    h('div', {}, categorias.map((categoria) => h('div', { class: 'fila' }, [
      h('div', { class: 'info' }, [h('h3', { text: categoria.nombre }), h('p', { text: `${categoria.productos} producto(s)${categoria.descripcion ? ` · ${categoria.descripcion}` : ''}` })]),
      h('div', { class: 'lado' }, [
        categoria.activa ? null : h('span', { class: 'etiqueta gris', text: 'Oculta' }),
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': `Editar ${categoria.nombre}`, onclick: () => formularioCategoria(categoria) }, [icono('fa-solid fa-pen')]),
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': `Borrar ${categoria.nombre}`, onclick: async () => {
          if (!(await confirmar(`¿Borrar la categoría "${categoria.nombre}"?`, 'Sí, borrar'))) return;
          try {
            await api(`/admin/categorias/${categoria.id_categoria}`, { metodo: 'DELETE' });
            aviso('Categoría borrada');
            enrutar();
          } catch (error) { aviso(error.message, true); }
        } }, [icono('fa-solid fa-trash-can')])
      ])
    ])))
  );
};

// --------------------------------------------------------------------------
// Datos del negocio
// --------------------------------------------------------------------------
VISTAS.negocio = async (contenido) => {
  const negocio = await api('/admin/negocio');
  const control = (id, valor, extra = {}) => h('input', { class: 'form-control', id, value: valor || '', ...extra });

  const guardar = h('button', { class: 'btn btn-morado', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    await api('/admin/negocio', { metodo: 'PUT', datos: {
      whatsapp: $('#nWhatsapp').value.replace(/[^0-9]/g, ''), correo: $('#nCorreo').value, horario: $('#nHorario').value,
      direccion: $('#nDireccion').value, instagram: $('#nInstagram').value, facebook: $('#nFacebook').value, tiktok: $('#nTiktok').value
    } });
    aviso('Datos guardados');
  }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar']);

  contenido.replaceChildren(
    encabezado('Datos del negocio', [], 'Se usan en la página y en los pedidos.'),
    h('div', { class: 'tarjeta' }, [h('div', { class: 'row g-3' }, [
      campo('WhatsApp de la tienda *', control('nWhatsapp', negocio.whatsapp, { inputmode: 'numeric' }), 'Con el 57 adelante y sin espacios. Ej.: 573208828738. Aquí llegan los pedidos.', 'col-md-6'),
      campo('Correo', control('nCorreo', negocio.correo, { type: 'email' }), '', 'col-md-6'),
      campo('Horario de atención', control('nHorario', negocio.horario, { placeholder: 'Ej.: Lunes a sábado, 8 a. m. a 6 p. m.' }), '', 'col-md-6'),
      campo('Dirección o ciudad', control('nDireccion', negocio.direccion), '', 'col-md-6'),
      campo('Instagram (enlace)', control('nInstagram', negocio.instagram, { type: 'url', placeholder: 'https://instagram.com/...' }), '', 'col-md-4'),
      campo('Facebook (enlace)', control('nFacebook', negocio.facebook, { type: 'url', placeholder: 'https://facebook.com/...' }), '', 'col-md-4'),
      campo('TikTok (enlace)', control('nTiktok', negocio.tiktok, { type: 'url', placeholder: 'https://tiktok.com/@...' }), '', 'col-md-4')
    ])]),
    h('div', { class: 'barra-guardar' }, [guardar])
  );
};

// --------------------------------------------------------------------------
// Mi contraseña
// --------------------------------------------------------------------------
VISTAS.cuenta = async (contenido) => {
  const formulario = h('form', { class: 'tarjeta', novalidate: true, style: 'max-width:480px' }, [
    h('input', { type: 'text', autocomplete: 'username', value: usuario.correo, class: 'd-none', 'aria-hidden': 'true', tabindex: '-1' }),
    h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cuActual', text: 'Contraseña actual' }), h('input', { class: 'form-control', id: 'cuActual', type: 'password', autocomplete: 'current-password' })]),
    h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cuNueva', text: 'Contraseña nueva' }), h('input', { class: 'form-control', id: 'cuNueva', type: 'password', autocomplete: 'new-password' }),
      h('div', { class: 'form-text', text: 'Mínimo 12 caracteres, con letras y números. Una frase larga es fácil de recordar y difícil de adivinar.' })]),
    h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'cuRepetir', text: 'Repite la contraseña nueva' }), h('input', { class: 'form-control', id: 'cuRepetir', type: 'password', autocomplete: 'new-password' })]),
    h('button', { class: 'btn btn-morado', type: 'submit', text: 'Cambiar contraseña' })
  ]);
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if ($('#cuNueva').value !== $('#cuRepetir').value) return aviso('Las contraseñas nuevas no coinciden.', true);
    conBoton(evento.submitter, async () => {
      await api('/auth/cambiar-contrasena', { metodo: 'POST', datos: { actual: $('#cuActual').value, nueva: $('#cuNueva').value } });
      formulario.reset();
      aviso('Contraseña cambiada');
    });
  });
  contenido.replaceChildren(encabezado('Mi contraseña'), formulario);
};

// --------------------------------------------------------------------------
// Desarrollador
// --------------------------------------------------------------------------
VISTAS.usuarios = async (contenido) => {
  const usuarios = await api('/dev/usuarios');
  const cambiar = async (id, datos, mensaje) => {
    try { await api(`/dev/usuarios/${id}`, { metodo: 'PATCH', datos }); aviso(mensaje); enrutar(); } catch (error) { aviso(error.message, true); }
  };

  const formularioNuevo = () => {
    const cuerpo = h('form', { novalidate: true }, [
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'uNombre', text: 'Nombre' }), h('input', { class: 'form-control', id: 'uNombre' })]),
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'uCorreo', text: 'Correo' }), h('input', { class: 'form-control', id: 'uCorreo', type: 'email', autocomplete: 'off' })]),
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'uRol', text: 'Rol' }), h('select', { class: 'form-select', id: 'uRol' }, [h('option', { value: 'ADMIN', text: 'Administradora' }), h('option', { value: 'DESARROLLADOR', text: 'Desarrollador' })])]),
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'uClave', text: 'Contraseña inicial' }), h('input', { class: 'form-control', id: 'uClave', type: 'text', autocomplete: 'off' }), h('div', { class: 'form-text', text: 'Entrégala en persona y pide que la cambie al entrar.' })]),
      h('button', { class: 'btn btn-morado w-100', type: 'submit', text: 'Crear usuario' })
    ]);
    cuerpo.addEventListener('submit', (evento) => {
      evento.preventDefault();
      conBoton(evento.submitter, async () => {
        await api('/dev/usuarios', { metodo: 'POST', datos: { nombre: $('#uNombre').value, correo: $('#uCorreo').value, rol: $('#uRol').value, contrasena: $('#uClave').value } });
        ventana().hide();
        aviso('Usuario creado');
        enrutar();
      });
    });
    abrirVentana('Nuevo usuario', cuerpo);
  };

  const formularioClave = (persona) => {
    const cuerpo = h('form', { novalidate: true }, [
      h('p', { class: 'small text-suave', text: `Nueva contraseña para ${persona.correo}.` }),
      h('input', { class: 'form-control mb-3', id: 'uNuevaClave', type: 'text', autocomplete: 'off', 'aria-label': 'Nueva contraseña' }),
      h('button', { class: 'btn btn-morado w-100', type: 'submit', text: 'Restablecer' })
    ]);
    cuerpo.addEventListener('submit', (evento) => {
      evento.preventDefault();
      conBoton(evento.submitter, async () => {
        await api(`/dev/usuarios/${persona.id_usuario}/restablecer`, { metodo: 'POST', datos: { contrasena: $('#uNuevaClave').value } });
        ventana().hide();
        aviso('Contraseña restablecida');
      });
    });
    abrirVentana('Restablecer contraseña', cuerpo);
  };

  contenido.replaceChildren(
    encabezado('Usuarios', [h('button', { class: 'btn btn-morado', type: 'button', onclick: formularioNuevo }, [icono('fa-solid fa-user-plus me-2'), 'Nuevo usuario'])]),
    h('div', {}, usuarios.map((persona) => {
      const bloqueado = persona.bloqueado_hasta && new Date(persona.bloqueado_hasta) > new Date();
      return h('div', { class: 'fila' }, [
        h('div', { class: 'info' }, [
          h('h3', { text: persona.nombre_completo }),
          h('p', {}, [`${persona.correo} · ${persona.rol === 'ADMIN' ? 'Administradora' : 'Desarrollador'} · último acceso: ${persona.ultimo_acceso ? fecha(persona.ultimo_acceso) : 'nunca'} `,
            persona.activo ? null : h('span', { class: 'etiqueta gris', text: 'Inactivo' }),
            bloqueado ? h('span', { class: 'etiqueta roja', text: 'Bloqueado' }) : null])
        ]),
        h('div', { class: 'lado' }, [
          bloqueado ? h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', text: 'Desbloquear', onclick: () => cambiar(persona.id_usuario, { desbloquear: true }, 'Usuario desbloqueado') }) : null,
          h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', text: 'Contraseña', onclick: () => formularioClave(persona) }),
          persona.id_usuario === usuario.id ? null : h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', text: persona.activo ? 'Desactivar' : 'Activar',
            onclick: () => cambiar(persona.id_usuario, { activo: !persona.activo }, persona.activo ? 'Usuario desactivado' : 'Usuario activado') })
        ])
      ]);
    }))
  );
};

let paginaBitacora = 1;
VISTAS.bitacora = async (contenido) => {
  const datos = await api(`/dev/bitacora?pagina=${paginaBitacora}`);
  contenido.replaceChildren(
    encabezado('Bitácora', [], 'Quién hizo qué en el panel, del más reciente al más antiguo.'),
    h('div', { class: 'tarjeta table-responsive' }, [h('table', { class: 'tabla-simple' }, [
      h('thead', {}, h('tr', {}, ['Fecha', 'Usuario', 'Acción', 'Qué', 'Detalle', 'IP'].map((titulo) => h('th', { text: titulo })))),
      h('tbody', {}, datos.registros.map((registro) => h('tr', {}, [
        h('td', { class: 'text-nowrap', text: fecha(registro.fecha) }),
        h('td', { text: registro.nombre_completo || '—' }),
        h('td', { text: registro.accion }),
        h('td', { text: `${registro.entidad}${registro.id_entidad ? ` #${registro.id_entidad}` : ''}` }),
        h('td', { text: registro.detalle }),
        h('td', { class: 'small text-suave', text: registro.ip || '' })
      ])))
    ])]),
    h('div', { class: 'd-flex justify-content-between align-items-center mt-3' }, [
      h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', disabled: datos.pagina <= 1, text: 'Más recientes', onclick: () => { paginaBitacora -= 1; enrutar(); } }),
      h('span', { class: 'small text-suave', text: `Página ${datos.pagina} de ${datos.paginas}` }),
      h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', disabled: datos.pagina >= datos.paginas, text: 'Más antiguos', onclick: () => { paginaBitacora += 1; enrutar(); } })
    ])
  );
};

VISTAS.sistema = async (contenido) => {
  const datos = await api('/dev/sistema');
  const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  const fila = (titulo, valor) => h('tr', {}, [h('th', { text: titulo }), h('td', { text: valor })]);
  contenido.replaceChildren(
    encabezado('Estado del sistema', [h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', onclick: enrutar }, [icono('fa-solid fa-rotate me-2'), 'Actualizar'])]),
    h('div', { class: 'tarjeta' }, [h('table', { class: 'tabla-simple' }, [h('tbody', {}, [
      fila('Entorno', datos.entorno),
      fila('Node.js', datos.node),
      fila('Encendido hace', `${Math.floor(datos.segundosEncendido / 60)} min`),
      fila('Memoria en uso', `${datos.memoriaMb} MB`),
      fila('Respuesta de la base de datos', `${datos.latenciaBdMs} ms`),
      fila('Tamaño de la base de datos', `${mb(datos.baseDatos.bytes)} (el plan gratis de Neon permite 512 MB)`),
      fila('Fotos', `${datos.baseDatos.imagenes} (${mb(datos.baseDatos.bytes_imagenes)})`),
      fila('Productos', datos.baseDatos.productos),
      fila('Pedidos', datos.baseDatos.pedidos),
      fila('Usuarios', datos.baseDatos.usuarios),
      fila('PostgreSQL', datos.baseDatos.version.split(' on ')[0])
    ])])])
  );
};

// --------------------------------------------------------------------------
// Informes: ingresos, egresos, comparativas y más vendidos
// --------------------------------------------------------------------------
const NOMBRES_PERIODO = { semana: 'Esta semana', mes: 'Este mes', anio: 'Este año' };
const NOMBRES_ORIGEN = { WEB: 'Página web', PUNTO_FISICO: 'Punto físico', DIRECTA: 'Venta directa' };
const NOMBRES_GASTO = {
  PERSONAL: 'Pago de personal', MATERIA_PRIMA: 'Materia prima', EMPAQUES: 'Empaques y etiquetas',
  TRANSPORTE: 'Transporte y envíos', SERVICIOS: 'Servicios (luz, agua, internet)', PUBLICIDAD: 'Publicidad', OTRO: 'Otro'
};
let periodoInforme = 'mes';

function variacion(actual, anterior, menosEsMejor = false) {
  if (!anterior) return h('span', { class: 'variacion igual', text: actual ? 'Sin datos del periodo anterior' : 'Sin movimiento' });
  const cambio = Math.round(((actual - anterior) / Math.abs(anterior)) * 100);
  const mejor = menosEsMejor ? cambio < 0 : cambio > 0;
  const clase = cambio === 0 ? 'igual' : mejor ? 'sube' : 'baja';
  const flecha = cambio === 0 ? '=' : cambio > 0 ? '▲' : '▼';
  return h('span', { class: `variacion ${clase}`, text: `${flecha} ${Math.abs(cambio)}% vs. periodo anterior (${pesos(anterior)})` });
}

// Gráfica de barras: ingresos y egresos por día (o por mes en el año)
function graficaBarras(serie) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = (etiqueta, atributos = {}, texto) => {
    const elemento = document.createElementNS(ns, etiqueta);
    Object.entries(atributos).forEach(([nombre, valor]) => elemento.setAttribute(nombre, valor));
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  };
  const angosta = window.innerWidth < 600; // en el celular se dibuja más angosta para que el texto se lea
  const ancho = angosta ? 380 : 720, alto = angosta ? 240 : 260, izq = 60, abajo = 28, arriba = 12;
  const maximo = Math.max(1, ...serie.flatMap((punto) => [punto.ingresos, punto.egresos]));
  const paso = (ancho - izq - 8) / serie.length;
  const barra = Math.max(2, Math.min(18, paso / 2 - 2));
  const y = (valor) => arriba + (alto - arriba - abajo) * (1 - valor / maximo);
  const compacto = (valor) => (valor >= 1e6 ? `${(valor / 1e6).toFixed(1)} M` : valor >= 1e3 ? `${Math.round(valor / 1e3)} mil` : String(valor));

  const svg = s('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'grafica', role: 'img', 'aria-label': 'Ingresos y egresos del periodo' });
  [0, 0.5, 1].forEach((fraccion) => {
    const valor = maximo * fraccion;
    svg.append(s('line', { x1: izq, x2: ancho, y1: y(valor), y2: y(valor), stroke: '#EBD7E5' }));
    svg.append(s('text', { x: izq - 8, y: y(valor) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#6B5466' }, `$${compacto(valor)}`));
  });
  const cadaCuanto = Math.ceil(serie.length / (angosta ? 8 : 16));
  serie.forEach((punto, indice) => {
    const x = izq + indice * paso + paso / 2;
    const titulo = `${punto.clave}: ingresos ${pesos(punto.ingresos)}, egresos ${pesos(punto.egresos)}`;
    const grupo = s('g');
    grupo.append(s('title', {}, titulo));
    grupo.append(s('rect', { x: x - barra - 1, y: y(punto.ingresos), width: barra, height: Math.max(0, alto - abajo - y(punto.ingresos)), rx: 2, fill: '#7E1A62' }));
    grupo.append(s('rect', { x: x + 1, y: y(punto.egresos), width: barra, height: Math.max(0, alto - abajo - y(punto.egresos)), rx: 2, fill: '#C08FB4' }));
    svg.append(grupo);
    if (indice % cadaCuanto === 0) svg.append(s('text', { x, y: alto - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#6B5466' }, punto.etiqueta));
  });
  return svg;
}

function barrasDato(filas, { nombre, valor, formato = pesos, verde = false }) {
  const maximo = Math.max(1, ...filas.map(valor));
  return h('div', {}, filas.map((fila) => h('div', { class: 'barra-dato' }, [
    h('span', { class: 'nombre', title: nombre(fila), text: nombre(fila) }),
    h('span', { class: 'pista' }, [h('span', { class: `relleno${verde ? ' verde' : ''}`, style: `width:${Math.round((valor(fila) / maximo) * 100)}%` })]),
    h('span', { class: 'valor', text: formato(valor(fila)) })
  ])));
}

VISTAS.informes = async (contenido) => {
  const datos = await api(`/admin/informes?periodo=${periodoInforme}`);
  const { actual, anterior } = datos;
  const corto = (texto) => new Date(`${texto}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });

  const cifra = (titulo, valor, comparacion, alerta = false) => h('div', { class: 'col-6 col-lg-3' }, [
    h('div', { class: `cifra${alerta ? ' alerta' : ''}` }, [h('span', { text: titulo }), h('strong', { text: valor }), comparacion])
  ]);

  contenido.replaceChildren(
    encabezado('Informes', [
      h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#ventas' }, [icono('fa-solid fa-plus me-1'), 'Venta']),
      h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#gastos' }, [icono('fa-solid fa-plus me-1'), 'Gasto'])
    ], `Del ${corto(datos.desde)} al ${corto(datos.hasta)}, comparado con el ${corto(datos.anteriorDesde)} al ${corto(datos.anteriorHasta)}.`),
    h('div', { class: 'filtros' }, Object.entries(NOMBRES_PERIODO).map(([clave, nombre]) => h('button', {
      class: `filtro${periodoInforme === clave ? ' activo' : ''}`, type: 'button', text: nombre,
      onclick: () => { periodoInforme = clave; enrutar(); }
    }))),
    h('div', { class: 'row g-3 mb-3' }, [
      cifra('Ingresos (ventas)', pesos(actual.ingresos), variacion(actual.ingresos, anterior.ingresos)),
      cifra('Egresos (gastos)', pesos(actual.egresos), variacion(actual.egresos, anterior.egresos, true)),
      cifra('Ganancia', pesos(actual.balance), variacion(actual.balance, anterior.balance), actual.balance < 0),
      cifra('Número de ventas', String(actual.ventas), variacion(actual.ventas, anterior.ventas))
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-2', text: datos.periodo === 'anio' ? 'Mes a mes' : 'Día a día' }),
      h('div', { class: 'leyenda' }, [h('span', { class: 'ingresos', text: 'Ingresos' }), h('span', { class: 'egresos', text: 'Egresos' })]),
      graficaBarras(datos.serie)
    ]),
    h('div', { class: 'row g-3 mt-0' }, [
      h('div', { class: 'col-lg-6' }, [h('div', { class: 'tarjeta h-100' }, [
        h('h2', { class: 'mb-3', text: 'Productos más vendidos' }),
        datos.masVendidos.length
          ? barrasDato(datos.masVendidos, { nombre: (fila) => fila.nombre, valor: (fila) => fila.cantidad, formato: (valor) => `${valor} und.` })
          : vacio('Aún no hay ventas en este periodo.')
      ])]),
      h('div', { class: 'col-lg-6' }, [h('div', { class: 'tarjeta h-100' }, [
        h('h2', { class: 'mb-3', text: 'Ventas por canal' }),
        datos.porOrigen.length
          ? barrasDato(datos.porOrigen, { nombre: (fila) => `${NOMBRES_ORIGEN[fila.origen]} (${fila.ventas})`, valor: (fila) => fila.total, verde: true })
          : vacio('Aún no hay ventas en este periodo.'),
        h('h2', { class: 'mb-3 mt-4', text: 'En qué se gastó' }),
        datos.gastosPorCategoria.length
          ? barrasDato(datos.gastosPorCategoria, { nombre: (fila) => NOMBRES_GASTO[fila.categoria], valor: (fila) => fila.total })
          : vacio('No hay gastos registrados en este periodo.')
      ])])
    ])
  );
};

// --------------------------------------------------------------------------
// Ventas por fuera de la página (punto físico o acordadas directamente)
// --------------------------------------------------------------------------
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
const inicioMes = () => `${hoy().slice(0, 7)}-01`;
const rangoVentas = { desde: inicioMes(), hasta: hoy() };

function filtroFechas(rango) {
  const aplicar = () => { rango.desde = $('#fDesde').value; rango.hasta = $('#fHasta').value; enrutar(); };
  return h('div', { class: 'row g-2 align-items-end mb-3' }, [
    h('div', { class: 'col-6 col-md-3' }, [h('label', { class: 'form-label small', for: 'fDesde', text: 'Desde' }), h('input', { class: 'form-control', type: 'date', id: 'fDesde', value: rango.desde, max: hoy() })]),
    h('div', { class: 'col-6 col-md-3' }, [h('label', { class: 'form-label small', for: 'fHasta', text: 'Hasta' }), h('input', { class: 'form-control', type: 'date', id: 'fHasta', value: rango.hasta, max: hoy() })]),
    h('div', { class: 'col-md-3' }, [h('button', { class: 'btn btn-contorno-morado w-100', type: 'button', text: 'Ver', onclick: aplicar })])
  ]);
}

VISTAS.ventas = async (contenido) => {
  const datos = await api(`/admin/ventas?desde=${rangoVentas.desde}&hasta=${rangoVentas.hasta}`);
  const total = datos.pedidos.reduce((suma, venta) => suma + venta.total, 0);
  contenido.replaceChildren(
    encabezado('Ventas por fuera de la página', [h('a', { class: 'btn btn-morado', href: '#venta/nueva' }, [icono('fa-solid fa-plus me-2'), 'Registrar venta'])],
      'Ventas en el punto físico o acordadas directamente. Suman en los informes y descuentan inventario.'),
    filtroFechas(rangoVentas),
    h('p', { class: 'fw-semibold', text: `${datos.total} venta(s) · ${pesos(total)}${datos.paginas > 1 ? ' en esta página' : ''}` }),
    datos.pedidos.length ? h('div', {}, datos.pedidos.map((venta) => h('a', { class: 'fila clicable text-decoration-none text-reset', href: `#venta/${venta.id_pedido}` }, [
      h('div', { class: 'info' }, [
        h('h3', { text: `${NOMBRES_ORIGEN[venta.origen]} · ${venta.nombre_cliente}` }),
        h('p', { text: `${new Date(venta.fecha_pedido).toLocaleDateString('es-CO', { dateStyle: 'medium' })}${venta.metodo_pago ? ` · ${venta.metodo_pago}` : ''}` })
      ]),
      h('div', { class: 'lado' }, [h('strong', { text: pesos(venta.total) }), icono('fa-solid fa-chevron-right text-suave')])
    ]))) : vacio('No hay ventas registradas en estas fechas.')
  );
};

VISTAS.venta = async (contenido, id) => {
  const esNueva = id === 'nueva';
  const [productos, venta] = await Promise.all([
    api('/admin/productos'),
    esNueva ? Promise.resolve(null) : api(`/admin/pedidos/${id}`)
  ]);
  if (venta && venta.origen === 'WEB') { window.location.hash = `#pedido/${id}`; return; }

  const lineas = venta
    ? venta.detalle.map((linea) => ({ producto: linea.slug || '', nombre: linea.slug ? '' : linea.nombre_item, cantidad: linea.cantidad, precioUnitario: linea.precio_unitario }))
    : [{ producto: '', nombre: '', cantidad: 1, precioUnitario: 0 }];
  const totalTexto = h('strong', { class: 'text-morado fs-5' });
  const calcular = () => { totalTexto.textContent = pesos(lineas.reduce((suma, linea) => suma + (linea.cantidad || 0) * (linea.precioUnitario || 0), 0)); };

  const contenedorLineas = h('div');
  const dibujarLineas = () => {
    contenedorLineas.replaceChildren(...lineas.map((linea, indice) => {
      const precio = h('input', { class: 'form-control', type: 'number', min: 0, step: 100, inputmode: 'numeric', value: linea.precioUnitario, 'aria-label': 'Precio por unidad',
        oninput: (evento) => { linea.precioUnitario = Number(evento.target.value) || 0; calcular(); } });
      const descripcion = h('input', { class: `form-control mt-2${linea.producto ? ' d-none' : ''}`, placeholder: 'Descripción (si no es un producto del catálogo)', value: linea.nombre, 'aria-label': 'Descripción',
        oninput: (evento) => { linea.nombre = evento.target.value; } });
      return h('div', { class: 'linea-venta' }, [
        h('div', { class: 'row g-2' }, [
          h('div', { class: 'col-md-6' }, [
            h('label', { class: 'form-label small', text: 'Producto' }),
            h('select', { class: 'form-select', onchange: (evento) => {
              linea.producto = evento.target.value;
              const elegido = productos.find((producto) => producto.id === linea.producto);
              if (elegido?.precio) { linea.precioUnitario = elegido.precio; precio.value = elegido.precio; }
              descripcion.classList.toggle('d-none', Boolean(linea.producto));
              calcular();
            } }, [
              h('option', { value: '', text: 'Otro (escribir descripción)' }),
              ...productos.map((producto) => h('option', { value: producto.id, text: `${producto.nombre}${producto.stock !== null ? ` (${producto.stock} disp.)` : ''}`, selected: producto.id === linea.producto }))
            ]),
            descripcion
          ]),
          h('div', { class: 'col-4 col-md-2' }, [h('label', { class: 'form-label small', text: 'Cantidad' }), h('input', { class: 'form-control', type: 'number', min: 1, inputmode: 'numeric', value: linea.cantidad,
            oninput: (evento) => { linea.cantidad = Number(evento.target.value) || 0; calcular(); } })]),
          h('div', { class: 'col-8 col-md-4' }, [h('label', { class: 'form-label small', text: 'Precio por unidad' }), precio])
        ]),
        lineas.length > 1 ? h('div', { class: 'botones mt-2 d-flex justify-content-end' }, [h('button', { class: 'btn-mini', type: 'button', 'aria-label': 'Quitar producto', onclick: () => { lineas.splice(indice, 1); dibujarLineas(); calcular(); } }, [icono('fa-solid fa-trash-can')])]) : null
      ]);
    }), h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', onclick: () => { lineas.push({ producto: '', nombre: '', cantidad: 1, precioUnitario: 0 }); dibujarLineas(); } }, [icono('fa-solid fa-plus me-1'), 'Agregar producto']));
  };
  dibujarLineas();
  calcular();

  const guardar = h('button', { class: 'btn btn-morado', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    const datos = {
      fecha: $('#vFecha').value, origen: $('#vOrigen').value, cliente: $('#vCliente').value, telefono: $('#vTelefono').value,
      ciudad: $('#vCiudad').value, metodoPago: $('#vPago').value, notas: $('#vNotas').value,
      items: lineas.map((linea) => ({ producto: linea.producto || undefined, nombre: linea.nombre, cantidad: linea.cantidad, precioUnitario: linea.precioUnitario }))
    };
    await api(esNueva ? '/admin/ventas' : `/admin/ventas/${id}`, { metodo: esNueva ? 'POST' : 'PUT', datos });
    aviso(esNueva ? 'Venta registrada' : 'Venta actualizada');
    window.location.hash = '#ventas';
  }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar venta']);

  const borrar = esNueva ? null : h('button', { class: 'btn btn-peligro ms-auto', type: 'button', onclick: async () => {
    if (!(await confirmar('¿Borrar esta venta? El inventario de sus productos se devuelve.', 'Sí, borrar'))) return;
    try {
      await api(`/admin/ventas/${id}`, { metodo: 'DELETE' });
      aviso('Venta borrada');
      window.location.hash = '#ventas';
    } catch (error) { aviso(error.message, true); }
  } }, [icono('fa-solid fa-trash-can me-2'), 'Borrar']);

  const fechaActual = venta ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(venta.fecha_pedido)) : hoy();
  contenido.replaceChildren(
    encabezado(esNueva ? 'Registrar venta' : `Venta ${venta.codigo}`, [h('a', { class: 'btn btn-contorno-morado btn-sm', href: '#ventas' }, [icono('fa-solid fa-arrow-left me-2'), 'Volver'])]),
    h('div', { class: 'tarjeta' }, [h('div', { class: 'row g-3' }, [
      campo('Fecha *', h('input', { class: 'form-control', type: 'date', id: 'vFecha', value: fechaActual, max: hoy() }), '', 'col-6 col-md-3'),
      campo('Dónde se vendió *', h('select', { class: 'form-select', id: 'vOrigen' }, [
        h('option', { value: 'PUNTO_FISICO', text: 'Punto físico', selected: !venta || venta.origen === 'PUNTO_FISICO' }),
        h('option', { value: 'DIRECTA', text: 'Venta directa (acordada por chat o llamada)', selected: venta?.origen === 'DIRECTA' })
      ]), '', 'col-6 col-md-5'),
      campo('Forma de pago', h('input', { class: 'form-control', id: 'vPago', value: venta?.metodo_pago || '', list: 'formasPago', placeholder: 'Efectivo, Nequi...' }), '', 'col-md-4'),
      h('datalist', { id: 'formasPago' }, ['Efectivo', 'Nequi', 'Daviplata', 'Transferencia', 'Tarjeta'].map((forma) => h('option', { value: forma }))),
      campo('Cliente (opcional)', h('input', { class: 'form-control', id: 'vCliente', value: venta && !['Venta en punto físico', 'Venta directa'].includes(venta.nombre_cliente) ? venta.nombre_cliente : '', maxlength: 100 }), '', 'col-md-4'),
      campo('Teléfono (opcional)', h('input', { class: 'form-control', id: 'vTelefono', value: venta?.telefono_cliente || '', inputmode: 'tel', maxlength: 20 }), '', 'col-md-4'),
      campo('Ciudad (opcional)', h('input', { class: 'form-control', id: 'vCiudad', value: venta?.ciudad || '', maxlength: 60 }), '', 'col-md-4'),
      campo('Notas', h('input', { class: 'form-control', id: 'vNotas', value: venta?.notas || '', maxlength: 300 }))
    ])]),
    h('div', { class: 'tarjeta' }, [h('h2', { class: 'mb-3', text: 'Qué se vendió' }), contenedorLineas, h('p', { class: 'mt-3 mb-0 text-end' }, ['Total: ', totalTexto])]),
    h('div', { class: 'barra-guardar' }, [guardar, h('a', { class: 'btn btn-contorno-morado', href: '#ventas', text: 'Cancelar' }), borrar])
  );
};

// --------------------------------------------------------------------------
// Gastos del negocio
// --------------------------------------------------------------------------
const rangoGastos = { desde: inicioMes(), hasta: hoy() };

function formularioGasto(gasto = null) {
  const cuerpo = h('form', { novalidate: true }, [
    h('div', { class: 'row g-3' }, [
      campo('Fecha *', h('input', { class: 'form-control', type: 'date', id: 'gFecha', value: gasto?.fecha || hoy(), max: hoy() }), '', 'col-6'),
      campo('Total pagado *', h('input', { class: 'form-control', type: 'number', id: 'gTotal', min: 1, step: 100, inputmode: 'numeric', value: gasto?.total ?? '' }), '', 'col-6'),
      campo('Tipo de gasto *', h('select', { class: 'form-select', id: 'gCategoria' }, [
        h('option', { value: '', text: 'Elige uno' }),
        ...Object.entries(NOMBRES_GASTO).map(([clave, nombre]) => h('option', { value: clave, text: nombre, selected: gasto?.categoria === clave }))
      ])),
      campo('Qué compraste o pagaste *', h('input', { class: 'form-control', id: 'gDescripcion', value: gasto?.descripcion || '', maxlength: 200, placeholder: 'Ej.: Manteca de cacao 2 kg, pago a Laura del día' })),
      campo('Dónde o a quién', h('input', { class: 'form-control', id: 'gProveedor', value: gasto?.proveedor || '', maxlength: 120, placeholder: 'Ej.: Plaza de mercado, nombre del proveedor' })),
      campo('Notas', h('input', { class: 'form-control', id: 'gNotas', value: gasto?.notas || '', maxlength: 300 }))
    ]),
    h('div', { class: 'd-flex gap-2 mt-3' }, [
      h('button', { class: 'btn btn-morado flex-grow-1', type: 'submit', text: 'Guardar gasto' }),
      gasto ? h('button', { class: 'btn btn-peligro', type: 'button', 'aria-label': 'Borrar gasto', onclick: async () => {
        ventana().hide();
        if (!(await confirmar(`¿Borrar el gasto "${gasto.descripcion}"?`, 'Sí, borrar'))) return;
        try { await api(`/admin/gastos/${gasto.id_gasto}`, { metodo: 'DELETE' }); aviso('Gasto borrado'); enrutar(); } catch (error) { aviso(error.message, true); }
      } }, [icono('fa-solid fa-trash-can')]) : null
    ])
  ]);
  cuerpo.addEventListener('submit', (evento) => {
    evento.preventDefault();
    conBoton(evento.submitter, async () => {
      const datos = {
        fecha: $('#gFecha').value, total: numeroOVacio($('#gTotal').value) || 0, categoria: $('#gCategoria').value,
        descripcion: $('#gDescripcion').value, proveedor: $('#gProveedor').value, notas: $('#gNotas').value
      };
      await api(gasto ? `/admin/gastos/${gasto.id_gasto}` : '/admin/gastos', { metodo: gasto ? 'PUT' : 'POST', datos });
      ventana().hide();
      aviso('Gasto guardado');
      enrutar();
    });
  });
  abrirVentana(gasto ? 'Editar gasto' : 'Registrar gasto', cuerpo);
}

VISTAS.gastos = async (contenido) => {
  const datos = await api(`/admin/gastos?desde=${rangoGastos.desde}&hasta=${rangoGastos.hasta}`);
  contenido.replaceChildren(
    encabezado('Gastos', [h('button', { class: 'btn btn-morado', type: 'button', onclick: () => formularioGasto() }, [icono('fa-solid fa-plus me-2'), 'Registrar gasto'])],
      'Pago de personal, materias primas, empaques, transporte y todo lo que sale de la caja.'),
    filtroFechas(rangoGastos),
    h('p', { class: 'fw-semibold', text: `${datos.gastos.length} gasto(s) · total ${pesos(datos.total)}` }),
    datos.gastos.length ? h('div', {}, datos.gastos.map((gasto) => h('button', { class: 'fila clicable w-100 text-start', type: 'button', onclick: () => formularioGasto(gasto) }, [
      h('div', { class: 'info' }, [
        h('h3', { text: gasto.descripcion }),
        h('p', { text: [new Date(`${gasto.fecha}T12:00:00`).toLocaleDateString('es-CO', { dateStyle: 'medium' }), NOMBRES_GASTO[gasto.categoria], gasto.proveedor].filter(Boolean).join(' · ') })
      ]),
      h('div', { class: 'lado' }, [h('strong', { text: pesos(gasto.total) }), icono('fa-solid fa-pen text-suave')])
    ]))) : vacio('No hay gastos en estas fechas.', 'fa-solid fa-receipt')
  );
};

// --------------------------------------------------------------------------
// Página web: textos que la administradora edita (encabezados, Quiénes somos,
// preguntas frecuentes) e ingredientes
// --------------------------------------------------------------------------
const AYUDA_CURSIVA = 'Escribe entre *asteriscos* la palabra que va en cursiva y en otro color. Ej.: Biodiversidad pura del *Putumayo*';

// Lista con botones de subir, bajar y quitar. dibujarItem(item) devuelve los campos de cada elemento.
function listaOrdenable(items, { nuevo, dibujarItem, textoAgregar, minimo = 0 }) {
  const contenedor = h('div');
  const dibujar = () => {
    const mover = (indice, paso) => { items.splice(indice + paso, 0, items.splice(indice, 1)[0]); dibujar(); };
    contenedor.replaceChildren(...items.map((item, indice) => h('div', { class: 'item-editable' }, [
      dibujarItem(item, indice),
      h('div', { class: 'botones mt-2' }, [
        h('button', { class: 'btn-mini', type: 'button', title: 'Subir', 'aria-label': 'Subir', disabled: indice === 0, onclick: () => mover(indice, -1) }, [icono('fa-solid fa-arrow-up')]),
        h('button', { class: 'btn-mini', type: 'button', title: 'Bajar', 'aria-label': 'Bajar', disabled: indice === items.length - 1, onclick: () => mover(indice, 1) }, [icono('fa-solid fa-arrow-down')]),
        h('button', { class: 'btn-mini', type: 'button', title: 'Quitar', 'aria-label': 'Quitar', disabled: items.length <= minimo, onclick: () => { items.splice(indice, 1); dibujar(); } }, [icono('fa-solid fa-trash-can')])
      ])
    ])), h('button', { class: 'btn btn-contorno-morado btn-sm', type: 'button', onclick: () => { items.push(nuevo()); dibujar(); } }, [icono('fa-solid fa-plus me-1'), textoAgregar]));
  };
  dibujar();
  return contenedor;
}

// Campo de texto enlazado a una propiedad de un objeto
function entrada(objeto, propiedad, { multilinea = false, filas = 2, ...extra } = {}) {
  const alEscribir = (evento) => { objeto[propiedad] = evento.target.value; };
  return multilinea
    ? h('textarea', { class: 'form-control', rows: filas, oninput: alEscribir, ...extra }, [objeto[propiedad] || ''])
    : h('input', { class: 'form-control', value: objeto[propiedad] || '', oninput: alEscribir, ...extra });
}

// Etiqueta pequeña, título y subtítulo de una cabecera o sección
function camposEncabezado(datos, prefijo, { conSubtitulo = true } = {}) {
  return h('div', { class: 'row g-3' }, [
    campo('Texto pequeño de arriba', entrada(datos, 'etiqueta', { id: `${prefijo}Etiqueta`, maxlength: 80 }), '', 'col-md-5'),
    campo('Título *', entrada(datos, 'titulo', { id: `${prefijo}Titulo`, maxlength: 150 }), AYUDA_CURSIVA, 'col-md-7'),
    conSubtitulo ? campo('Subtítulo', entrada(datos, 'subtitulo', { id: `${prefijo}Subtitulo`, maxlength: 400, multilinea: true })) : null
  ]);
}

// Botones de guardar y de volver a los textos originales de la página
function barraContenido(clave, leer, { despues = enrutar } = {}) {
  const guardar = h('button', { class: 'btn btn-morado', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
    await api(`/admin/contenido/${clave}`, { metodo: 'PUT', datos: leer() });
    aviso('Cambios guardados. La página los muestra en menos de un minuto.');
  }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar']);
  const restaurar = h('button', { class: 'btn btn-contorno-morado ms-auto', type: 'button', onclick: async () => {
    if (!(await confirmar('¿Volver a los textos originales de la página? Se perderán los cambios que hiciste en esta sección.', 'Sí, restaurar'))) return;
    try {
      await api(`/admin/contenido/${clave}`, { metodo: 'DELETE' });
      aviso('Se restauraron los textos originales');
      despues();
    } catch (error) { aviso(error.message, true); }
  } }, [icono('fa-solid fa-rotate-left me-2'), 'Restaurar originales']);
  return h('div', { class: 'barra-guardar' }, [guardar, restaurar]);
}

VISTAS.encabezados = async (contenido) => {
  const { contenido: datos } = await api('/admin/contenido');
  const encabezados = datos.encabezados;
  const PAGINAS = [
    ['inicio', 'Inicio', 'La portada grande de la página principal.'],
    ['nosotros', 'Nosotros', ''],
    ['catalogo', 'Catálogo', ''],
    ['contacto', 'Contacto', '']
  ];
  contenido.replaceChildren(
    encabezado('Encabezados', [], 'El título grande y el texto que aparecen arriba de cada página.'),
    ...PAGINAS.map(([clave, nombre, nota]) => h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-1', text: nombre }),
      nota ? h('p', { class: 'text-suave small', text: nota }) : null,
      camposEncabezado(encabezados[clave], `e${clave}`)
    ])),
    barraContenido('encabezados', () => encabezados)
  );
};

VISTAS.quienes = async (contenido) => {
  const { contenido: datos, sitioUrl } = await api('/admin/contenido');
  const quienes = datos.quienesSomos;
  const verFoto = (ruta) => (ruta.startsWith('/api/') ? ruta : sitioUrl + ruta);

  const subirFoto = async (foto, evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    try {
      const formulario = new FormData();
      formulario.append('imagen', await prepararFoto(archivo), 'foto.jpg');
      const nueva = await api('/admin/contenido/imagenes', { metodo: 'POST', archivo: formulario });
      foto.imagen = nueva.imagen;
      evento.target.closest('.item-editable').querySelector('img').src = verFoto(nueva.imagen);
      aviso('Foto cargada. Recuerda guardar.');
    } catch (error) { aviso(error.message, true); }
  };

  const fotos = listaOrdenable(quienes.fotos, {
    minimo: 1,
    textoAgregar: 'Agregar foto',
    nuevo: () => ({ imagen: 'img/logo.png', titulo: '', texto: '', alt: '' }),
    dibujarItem: (foto, indice) => {
      const idArchivo = `fotoQuienes${indice}`;
      return h('div', { class: 'row g-2 align-items-start' }, [
        h('div', { class: 'col-4 col-md-3' }, [
          h('div', { class: 'foto' }, [h('img', { src: verFoto(foto.imagen), alt: `Foto ${indice + 1}` })]),
          h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'd-none', id: idArchivo, onchange: (evento) => subirFoto(foto, evento) }),
          h('label', { class: 'btn btn-contorno-morado btn-sm w-100 mt-2', for: idArchivo }, [icono('fa-solid fa-camera me-1'), 'Cambiar'])
        ]),
        h('div', { class: 'col-8 col-md-9' }, [
          h('input', { class: 'form-control mb-2', placeholder: 'Título de la foto (ej.: El açaí)', 'aria-label': 'Título de la foto', maxlength: 80, value: foto.titulo, oninput: (evento) => { foto.titulo = evento.target.value; } }),
          h('textarea', { class: 'form-control mb-2', rows: 2, placeholder: 'Descripción que sale sobre la foto', 'aria-label': 'Descripción de la foto', maxlength: 200, oninput: (evento) => { foto.texto = evento.target.value; } }, [foto.texto]),
          h('input', { class: 'form-control form-control-sm', placeholder: 'Qué se ve en la foto (para personas con discapacidad visual)', 'aria-label': 'Texto alternativo', maxlength: 200, value: foto.alt, oninput: (evento) => { foto.alt = evento.target.value; } })
        ])
      ]);
    }
  });

  const valores = listaOrdenable(quienes.valores, {
    textoAgregar: 'Agregar valor',
    nuevo: () => ({ titulo: '', texto: '' }),
    dibujarItem: (valor) => h('div', { class: 'row g-2' }, [
      h('div', { class: 'col-md-4' }, [h('input', { class: 'form-control', placeholder: 'Ej.: Sin químicos', 'aria-label': 'Valor', maxlength: 40, value: valor.titulo, oninput: (evento) => { valor.titulo = evento.target.value; } })]),
      h('div', { class: 'col-md-8' }, [h('input', { class: 'form-control', placeholder: 'Ej.: Uso botánico puro.', 'aria-label': 'Explicación', maxlength: 80, value: valor.texto, oninput: (evento) => { valor.texto = evento.target.value; } })])
    ])
  });

  contenido.replaceChildren(
    encabezado('Quiénes somos', [], 'El bloque con texto y fotos de la página Nosotros.'),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Texto' }),
      camposEncabezado(quienes, 'q', { conSubtitulo: false }),
      h('div', { class: 'mt-3' }, [campo('Descripción *', entrada(quienes, 'descripcion', { id: 'qDescripcion', multilinea: true, filas: 6, maxlength: 3000 }),
        'Escribe entre **dos asteriscos** lo que va en negrita. Deja una línea en blanco para empezar otro párrafo.')])
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-1', text: 'Valores' }),
      h('p', { class: 'text-suave small', text: 'Los puntos con el chulo debajo del texto.' }),
      valores
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-1', text: 'Fotos del carrusel' }),
      h('p', { class: 'text-suave small', text: 'Pasan solas cada 5 segundos. Usa fotos horizontales para que se vean completas.' }),
      fotos
    ]),
    barraContenido('quienesSomos', () => ({
      ...quienes,
      valores: quienes.valores.filter((valor) => valor.titulo.trim()),
      fotos: quienes.fotos.map((foto) => ({ ...foto, alt: foto.alt || foto.titulo }))
    }))
  );
};

VISTAS.preguntas = async (contenido) => {
  const { contenido: datos } = await api('/admin/contenido');
  const preguntas = datos.preguntas;
  contenido.replaceChildren(
    encabezado('Preguntas frecuentes', [], 'La sección "Lo que más nos preguntan" de la página Contacto.'),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Título de la sección' }),
      camposEncabezado(preguntas, 'f', { conSubtitulo: false })
    ]),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-1', text: 'Preguntas' }),
      h('p', { class: 'text-suave small', text: 'La primera aparece abierta. Usa las flechas para cambiar el orden.' }),
      listaOrdenable(preguntas.lista, {
        minimo: 1,
        textoAgregar: 'Agregar pregunta',
        nuevo: () => ({ pregunta: '', respuesta: '' }),
        dibujarItem: (item) => h('div', {}, [
          h('input', { class: 'form-control mb-2 fw-semibold', placeholder: 'Pregunta (ej.: ¿Hacen envíos?)', 'aria-label': 'Pregunta', maxlength: 200, value: item.pregunta, oninput: (evento) => { item.pregunta = evento.target.value; } }),
          h('textarea', { class: 'form-control', rows: 3, placeholder: 'Respuesta', 'aria-label': 'Respuesta', maxlength: 2000, oninput: (evento) => { item.respuesta = evento.target.value; } }, [item.respuesta])
        ])
      })
    ]),
    barraContenido('preguntas', () => preguntas)
  );
};

VISTAS.ingredientes = async (contenido) => {
  const [ingredientes, productos, { contenido: datos }] = await Promise.all([
    api('/admin/ingredientes'), api('/admin/productos'), api('/admin/contenido')
  ]);
  const seccion = datos.seccionIngredientes;
  let filtro = '';

  const formulario = (ingrediente = { nombre: '', descripcion: '', enNosotros: true, orden: 0, productos: [] }) => {
    const marcados = new Set(ingrediente.productos.map((producto) => producto.id));
    const cuerpo = h('form', { novalidate: true }, [
      h('div', { class: 'mb-3' }, [h('label', { class: 'form-label', for: 'iNombre', text: 'Nombre *' }), h('input', { class: 'form-control', id: 'iNombre', value: ingrediente.nombre, maxlength: 100 })]),
      h('div', { class: 'mb-3' }, [
        h('label', { class: 'form-label', for: 'iDescripcion', text: 'Descripción corta' }),
        h('textarea', { class: 'form-control', id: 'iDescripcion', rows: 2, maxlength: 300 }, [ingrediente.descripcion]),
        h('div', { class: 'form-text', text: 'Opcional. Sale en la tarjeta del ingrediente en Nosotros.' })
      ]),
      h('div', { class: 'row g-3 mb-3 align-items-end' }, [
        h('div', { class: 'col-7' }, [casilla('iNosotros', 'Mostrar en Nosotros', ingrediente.enNosotros)]),
        h('div', { class: 'col-5' }, [h('label', { class: 'form-label', for: 'iOrden', text: 'Orden' }), h('input', { class: 'form-control', id: 'iOrden', type: 'number', min: 0, value: ingrediente.orden })])
      ]),
      h('p', { class: 'form-label mb-1', text: 'Productos que lo llevan' }),
      h('div', { class: 'border rounded p-2 mb-3', style: 'max-height:220px;overflow:auto' }, productos.map((producto) => h('div', { class: 'form-check' }, [
        h('input', { class: 'form-check-input', type: 'checkbox', id: `iProd${producto.idInterno}`, value: producto.idInterno, checked: marcados.has(producto.idInterno) }),
        h('label', { class: 'form-check-label', for: `iProd${producto.idInterno}`, text: producto.nombre })
      ]))),
      h('button', { class: 'btn btn-morado w-100', type: 'submit', text: 'Guardar' })
    ]);
    cuerpo.addEventListener('submit', (evento) => {
      evento.preventDefault();
      conBoton(evento.submitter, async () => {
        const datosIngrediente = {
          nombre: $('#iNombre').value,
          descripcion: $('#iDescripcion').value,
          enNosotros: $('#iNosotros').checked,
          orden: Number($('#iOrden').value) || 0,
          productos: $$('input[id^="iProd"]:checked', cuerpo).map((casillaProducto) => Number(casillaProducto.value))
        };
        await api(ingrediente.id ? `/admin/ingredientes/${ingrediente.id}` : '/admin/ingredientes', { metodo: ingrediente.id ? 'PUT' : 'POST', datos: datosIngrediente });
        ventana().hide();
        aviso('Ingrediente guardado');
        enrutar();
      });
    });
    abrirVentana(ingrediente.id ? 'Editar ingrediente' : 'Nuevo ingrediente', cuerpo);
  };

  const lista = h('div');
  const dibujar = () => {
    const texto = filtro.toLowerCase();
    const visibles = ingredientes.filter((ingrediente) => ingrediente.nombre.toLowerCase().includes(texto));
    lista.replaceChildren(...(visibles.length ? visibles.map((ingrediente) => h('div', { class: 'fila' }, [
      h('div', { class: 'info' }, [
        h('h3', { text: ingrediente.nombre }),
        h('p', { text: ingrediente.productos.length ? `En ${ingrediente.productos.length} producto(s): ${ingrediente.productos.map((producto) => producto.nombreCorto).join(', ')}` : 'Ningún producto lo lleva todavía' })
      ]),
      h('div', { class: 'lado' }, [
        ingrediente.enNosotros ? h('span', { class: 'etiqueta', text: 'En Nosotros' }) : null,
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': `Editar ${ingrediente.nombre}`, onclick: () => formulario(ingrediente) }, [icono('fa-solid fa-pen')]),
        h('button', { class: 'btn-mini', type: 'button', 'aria-label': `Borrar ${ingrediente.nombre}`, onclick: async () => {
          const sobreProductos = ingrediente.productos.length ? ` También se quitará de ${ingrediente.productos.length} producto(s).` : '';
          if (!(await confirmar(`¿Borrar el ingrediente "${ingrediente.nombre}"?${sobreProductos}`, 'Sí, borrar'))) return;
          try {
            await api(`/admin/ingredientes/${ingrediente.id}`, { metodo: 'DELETE' });
            aviso('Ingrediente borrado');
            enrutar();
          } catch (error) { aviso(error.message, true); }
        } }, [icono('fa-solid fa-trash-can')])
      ])
    ])) : [vacio('No hay ingredientes con ese nombre.')]));
  };

  contenido.replaceChildren(
    encabezado('Ingredientes', [h('button', { class: 'btn btn-morado', type: 'button', onclick: () => formulario() }, [icono('fa-solid fa-plus me-2'), 'Nuevo ingrediente'])],
      'Los que marques con "En Nosotros" salen en la sección "Nuestros ingredientes".'),
    h('div', { class: 'tarjeta' }, [
      h('h2', { class: 'mb-3', text: 'Encabezado de "Nuestros ingredientes"' }),
      camposEncabezado(seccion, 's'),
      h('div', { class: 'd-flex flex-wrap gap-2 mt-3' }, [
        h('button', { class: 'btn btn-morado btn-sm', type: 'button', onclick: (evento) => conBoton(evento.currentTarget, async () => {
          await api('/admin/contenido/seccionIngredientes', { metodo: 'PUT', datos: seccion });
          aviso('Encabezado guardado');
        }) }, [icono('fa-solid fa-floppy-disk me-2'), 'Guardar encabezado'])
      ])
    ]),
    h('input', { class: 'form-control mb-3', type: 'search', placeholder: 'Buscar ingrediente...', 'aria-label': 'Buscar ingrediente', oninput: (evento) => { filtro = evento.target.value; dibujar(); } }),
    lista
  );
  dibujar();
};

// --------------------------------------------------------------------------
// Inicio de la aplicación
// --------------------------------------------------------------------------
async function iniciar() {
  iniciarIngreso();
  window.addEventListener('hashchange', enrutar);

  // Si el servidor estaba dormido, la primera respuesta puede tardar
  const avisoLento = setTimeout(() => { $('#avisoDespertar').textContent = 'Despertando el servidor, puede tardar hasta un minuto...'; }, 2500);
  try {
    const { usuario: actual } = await api('/auth/yo');
    usuario = actual;
    mostrarPanel();
  } catch {
    mostrarIngreso();
  } finally {
    clearTimeout(avisoLento);
    $('#avisoDespertar').textContent = '';
  }
}

iniciar();
