// Pruebas de la API contra una base de datos de pruebas.
//   DATABASE_URL_PRUEBAS=postgresql://.../ds_test npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL = process.env.DATABASE_URL_PRUEBAS || 'postgresql://ds:ds@localhost:5432/ds_test';
process.env.SITIO_ORIGEN = 'http://sitio.prueba';

const { default: request } = await import('supertest');
const bcrypt = (await import('bcryptjs')).default;
const { pool } = await import('../src/db.js');
const { crearApp } = await import('../src/app.js');
const { sembrar } = await import('../scripts/sembrar.js');
const { aplicarAjustesIniciales } = await import('../src/servicios/contenido.js');

const app = crearApp();
const ADMIN = { correo: 'admin@prueba.co', contrasena: 'Admin12345678' };
const DEV = { correo: 'dev@prueba.co', contrasena: 'Dev123456789x' };

async function ingresar(cuenta) {
  const agente = request.agent(app);
  const respuesta = await agente.post('/api/auth/ingresar').send(cuenta);
  assert.equal(respuesta.status, 200, JSON.stringify(respuesta.body));
  return agente;
}

before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await sembrar();
  await aplicarAjustesIniciales();
  await aplicarAjustesIniciales(); // la segunda vez no cambia nada
  for (const [cuenta, rol] of [[ADMIN, 'ADMIN'], [DEV, 'DESARROLLADOR']]) {
    await pool.query('INSERT INTO usuario (nombre_completo, correo, contrasena_hash, rol) VALUES ($1,$1,$2,$3)',
      [cuenta.correo, await bcrypt.hash(cuenta.contrasena, 4), rol]);
  }
});

after(() => pool.end());

test('el catálogo público trae productos, categorías, rituales y datos del negocio', async () => {
  const { status, body, headers } = await request(app).get('/api/catalogo').set('Origin', 'http://sitio.prueba');
  assert.equal(status, 200);
  assert.equal(headers['access-control-allow-origin'], 'http://sitio.prueba');
  assert.equal(body.productos.length, 19);
  assert.ok(body.categorias.some((categoria) => categoria.id === 'jabones'));
  assert.equal(body.combinaciones[0].id, 'ritual-acai');
  assert.equal(body.combinaciones[0].pasos.length, 3);
  assert.equal(body.negocio.whatsapp, '573208828738');
  const unguento = body.productos.find((producto) => producto.id === 'unguento');
  assert.equal(unguento.precio, 40000);
  assert.match(unguento.imagen, /\/api\/imagenes\/\d+$/);
  assert.equal(unguento.idInterno, undefined, 'no expone datos internos');
});

test('las fotos se sirven desde la base de datos', async () => {
  const { body } = await request(app).get('/api/catalogo');
  const ruta = new URL(body.productos[0].imagen).pathname;
  const foto = await request(app).get(ruta);
  assert.equal(foto.status, 200);
  assert.match(foto.headers['content-type'], /^image\//);
  assert.ok(foto.body.length > 1000);
});

test('un pedido usa los precios de la base de datos, no los del navegador', async () => {
  const { status, body } = await request(app).post('/api/pedidos').send({
    nombre: 'Ana Pérez', telefono: '3001234567', ciudad: 'Mocoa',
    items: [{ id: 'unguento', cantidad: 2, precio: 1 }, { id: 'vela', cantidad: 1 }]
  });
  assert.equal(status, 201, JSON.stringify(body));
  assert.match(body.codigo, /^DS-\d{6}-[A-Z0-9]{4}$/);
  assert.equal(body.total, 2 * 40000 + 7000);
  assert.match(body.enlace, /^https:\/\/wa\.me\/573208828738\?text=/);
  assert.match(body.mensaje, /Teléfono: 3001234567/);
});

test('un pedido inválido se rechaza con mensajes claros', async () => {
  const vacio = await request(app).post('/api/pedidos').send({ nombre: 'A', telefono: 'x', ciudad: '', items: [] });
  assert.equal(vacio.status, 400);
  assert.ok(vacio.body.detalles.length >= 3);

  const inexistente = await request(app).post('/api/pedidos').send({
    nombre: 'Ana', telefono: '3001234567', ciudad: 'Mocoa', items: [{ id: 'no-existe', cantidad: 1 }]
  });
  assert.equal(inexistente.status, 409);

  const robot = await request(app).post('/api/pedidos').send({
    nombre: 'Ana', telefono: '3001234567', ciudad: 'Mocoa', sitioWeb: 'spam', items: [{ id: 'vela', cantidad: 1 }]
  });
  assert.equal(robot.status, 400);
});

test('el panel exige sesión y el rol correcto', async () => {
  assert.equal((await request(app).get('/api/admin/productos')).status, 401);
  const admin = await ingresar(ADMIN);
  assert.equal((await admin.get('/api/admin/productos')).status, 200);
  assert.equal((await admin.get('/api/dev/usuarios')).status, 403, 'la administradora no gestiona usuarios');
  const dev = await ingresar(DEV);
  assert.equal((await dev.get('/api/dev/usuarios')).status, 200);
  assert.equal((await dev.get('/api/admin/pedidos')).status, 200, 'el desarrollador también ve el panel');
});

test('la cookie de sesión es HttpOnly y SameSite=Strict', async () => {
  const respuesta = await request(app).post('/api/auth/ingresar').send(ADMIN);
  const cookie = respuesta.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
});

test('se bloquea el usuario tras 5 contraseñas incorrectas', async () => {
  await pool.query("INSERT INTO usuario (nombre_completo, correo, contrasena_hash, rol) VALUES ('x','victima@prueba.co',$1,'ADMIN')",
    [await bcrypt.hash('Correcta123456', 4)]);
  for (let intento = 0; intento < 5; intento += 1) {
    const fallo = await request(app).post('/api/auth/ingresar').send({ correo: 'victima@prueba.co', contrasena: 'mala' });
    assert.equal(fallo.status, 401);
  }
  const bloqueado = await request(app).post('/api/auth/ingresar').send({ correo: 'victima@prueba.co', contrasena: 'Correcta123456' });
  assert.equal(bloqueado.status, 429);
});

test('un cambio desde otro sitio se rechaza (CSRF)', async () => {
  const admin = await ingresar(ADMIN);
  const respuesta = await admin.put('/api/admin/negocio').set('Origin', 'https://atacante.com').send({ whatsapp: '573000000000' });
  assert.equal(respuesta.status, 403);
});

test('la administradora crea, edita y borra un producto', async () => {
  const admin = await ingresar(ADMIN);
  const nuevo = await admin.post('/api/admin/productos').send({
    nombre: 'Jabón de Prueba', categoria: 'jabones', precio: 12000, stock: 5,
    beneficios: [{ titulo: 'Suave', texto: 'Limpia sin resecar.' }], uso: [], ingredientes: ['Açaí', 'Romero']
  });
  assert.equal(nuevo.status, 201, JSON.stringify(nuevo.body));
  assert.equal(nuevo.body.id, 'jabon-de-prueba');
  assert.deepEqual(nuevo.body.ingredientes, ['Açaí', 'Romero']);

  const editado = await admin.put(`/api/admin/productos/${nuevo.body.idInterno}`).send({
    nombre: 'Jabón de Prueba', categoria: 'jabones', precio: 13000, stock: 0, visible: true
  });
  assert.equal(editado.status, 200);
  assert.equal(editado.body.precio, 13000);

  const catalogo = await request(app).get('/api/catalogo');
  assert.equal(catalogo.body.productos.find((producto) => producto.id === 'jabon-de-prueba').agotado, true);

  assert.equal((await admin.delete(`/api/admin/productos/${nuevo.body.idInterno}`)).status, 200);
  const bitacora = await pool.query("SELECT accion FROM bitacora WHERE entidad = 'producto' ORDER BY id_bitacora");
  assert.deepEqual(bitacora.rows.map((fila) => fila.accion), ['CREAR', 'EDITAR', 'ELIMINAR']);
});

test('no se puede borrar un producto que forma parte de un ritual', async () => {
  const admin = await ingresar(ADMIN);
  const { rows } = await pool.query("SELECT id_producto FROM producto WHERE slug = 'vela'");
  const respuesta = await admin.delete(`/api/admin/productos/${rows[0].id_producto}`);
  assert.equal(respuesta.status, 409);
});

test('el inventario baja al confirmar el pedido y vuelve al cancelarlo', async () => {
  const admin = await ingresar(ADMIN);
  await pool.query("UPDATE producto SET stock = 3 WHERE slug = 'vela'");

  const demasiado = await request(app).post('/api/pedidos').send({
    nombre: 'Luis', telefono: '3001234567', ciudad: 'Pasto', items: [{ id: 'vela', cantidad: 4 }]
  });
  assert.equal(demasiado.status, 409);
  assert.match(demasiado.body.error, /solo quedan 3/);

  const pedido = await request(app).post('/api/pedidos').send({
    nombre: 'Luis', telefono: '3001234567', ciudad: 'Pasto', items: [{ id: 'vela', cantidad: 2 }]
  });
  const { rows: [{ id_pedido }] } = await pool.query('SELECT id_pedido FROM pedido WHERE codigo = $1', [pedido.body.codigo]);
  const stock = async () => (await pool.query("SELECT stock FROM producto WHERE slug = 'vela'")).rows[0].stock;

  assert.equal((await admin.patch(`/api/admin/pedidos/${id_pedido}/estado`).send({ estado: 'CONFIRMADO' })).status, 200);
  assert.equal(await stock(), 1);
  await admin.patch(`/api/admin/pedidos/${id_pedido}/estado`).send({ estado: 'ENVIADO' });
  assert.equal(await stock(), 1, 'no se descuenta dos veces');
  await admin.patch(`/api/admin/pedidos/${id_pedido}/estado`).send({ estado: 'CANCELADO' });
  assert.equal(await stock(), 3);
});

test('las fotos subidas se revisan por su contenido', async () => {
  const admin = await ingresar(ADMIN);
  const { rows } = await pool.query("SELECT id_producto FROM producto WHERE slug = 'vela'");
  const falsa = await admin.post(`/api/admin/productos/${rows[0].id_producto}/imagenes`)
    .attach('imagen', Buffer.from('<script>alert(1)</script>'), { filename: 'foto.jpg', contentType: 'image/jpeg' });
  assert.equal(falsa.status, 400);

  const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
  const real = await admin.post(`/api/admin/productos/${rows[0].id_producto}/imagenes`)
    .attach('imagen', png, { filename: 'foto.png', contentType: 'image/png' });
  assert.equal(real.status, 201);
});

test('el desarrollador crea usuarios con contraseñas seguras', async () => {
  const dev = await ingresar(DEV);
  const debil = await dev.post('/api/dev/usuarios').send({ nombre: 'Nueva', correo: 'nueva@prueba.co', rol: 'ADMIN', contrasena: '123' });
  assert.equal(debil.status, 400);
  const fuerte = await dev.post('/api/dev/usuarios').send({ nombre: 'Nueva', correo: 'nueva@prueba.co', rol: 'ADMIN', contrasena: 'UnaClaveSegura2027' });
  assert.equal(fuerte.status, 201);
  assert.equal(fuerte.body.contrasena_hash, undefined, 'nunca se devuelve el hash');
  const { rows } = await pool.query("SELECT contrasena_hash FROM usuario WHERE correo = 'nueva@prueba.co'");
  assert.match(rows[0].contrasena_hash, /^\$2[aby]\$12\$/);
});

test('la administradora registra una venta del punto físico y descuenta inventario', async () => {
  const admin = await ingresar(ADMIN);
  await pool.query("UPDATE producto SET stock = 10 WHERE slug = 'jabon'");
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());

  const venta = await admin.post('/api/admin/ventas').send({
    fecha: hoy, origen: 'PUNTO_FISICO', metodoPago: 'Efectivo',
    items: [{ producto: 'jabon', cantidad: 3, precioUnitario: 9000 }, { nombre: 'Bolsa de regalo', cantidad: 1, precioUnitario: 2000 }]
  });
  assert.equal(venta.status, 201, JSON.stringify(venta.body));
  assert.equal(venta.body.total, 29000);
  assert.equal(venta.body.estado, 'ENTREGADO');
  const stock = async () => (await pool.query("SELECT stock FROM producto WHERE slug = 'jabon'")).rows[0].stock;
  assert.equal(await stock(), 7);

  const editada = await admin.put(`/api/admin/ventas/${venta.body.id_pedido}`).send({
    fecha: hoy, origen: 'PUNTO_FISICO', items: [{ producto: 'jabon', cantidad: 1, precioUnitario: 10000 }]
  });
  assert.equal(editada.status, 200);
  assert.equal(await stock(), 9, 'al editar se ajusta el inventario');

  const futura = await admin.post('/api/admin/ventas').send({ fecha: '2999-01-01', origen: 'DIRECTA', items: [{ nombre: 'x', cantidad: 1, precioUnitario: 1 }] });
  assert.equal(futura.status, 400);

  assert.equal((await admin.delete(`/api/admin/ventas/${venta.body.id_pedido}`)).status, 200);
  assert.equal(await stock(), 10, 'al borrar vuelve el inventario');
});

test('los gastos se guardan, editan y suman en el informe', async () => {
  const admin = await ingresar(ADMIN);
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  const antes = await admin.get('/api/admin/informes?periodo=mes');

  const gasto = await admin.post('/api/admin/gastos').send({
    fecha: hoy, categoria: 'MATERIA_PRIMA', descripcion: 'Aceite de açaí 1 litro', proveedor: 'Plaza de Mocoa', total: 85000
  });
  assert.equal(gasto.status, 201, JSON.stringify(gasto.body));
  assert.equal(gasto.body.fecha, hoy);

  const editado = await admin.put(`/api/admin/gastos/${gasto.body.id_gasto}`).send({ ...gasto.body, total: 90000, notas: '' });
  assert.equal(editado.status, 200);
  assert.equal(editado.body.total, 90000);

  await admin.post('/api/admin/ventas').send({ fecha: hoy, origen: 'DIRECTA', items: [{ producto: 'unguento', cantidad: 2, precioUnitario: 40000 }] });

  const informe = await admin.get('/api/admin/informes?periodo=mes');
  assert.equal(informe.status, 200);
  assert.equal(informe.body.actual.egresos - antes.body.actual.egresos, 90000);
  assert.equal(informe.body.actual.ingresos - antes.body.actual.ingresos, 80000);
  assert.equal(informe.body.actual.balance, informe.body.actual.ingresos - informe.body.actual.egresos);
  assert.ok(informe.body.masVendidos.some((producto) => producto.nombre === 'Ungüento Mágico de Açaí'));
  assert.ok(informe.body.serie.some((punto) => punto.clave === hoy && punto.egresos === 90000));
  assert.ok(informe.body.porOrigen.some((fila) => fila.origen === 'DIRECTA'));

  const lista = await admin.get(`/api/admin/gastos?desde=${hoy}&hasta=${hoy}`);
  assert.equal(lista.body.total, 90000);
  assert.equal((await admin.delete(`/api/admin/gastos/${gasto.body.id_gasto}`)).status, 200);
});

test('los informes de semana y año responden', async () => {
  const admin = await ingresar(ADMIN);
  for (const periodo of ['semana', 'anio']) {
    const respuesta = await admin.get(`/api/admin/informes?periodo=${periodo}`);
    assert.equal(respuesta.status, 200);
    assert.ok(respuesta.body.serie.length >= 1);
  }
  assert.equal((await admin.get('/api/admin/informes?periodo=siglo')).status, 400);
});

test('la página recibe textos, ingredientes y redes con los valores originales', async () => {
  const { body } = await request(app).get('/api/catalogo');
  assert.equal(body.contenido.encabezados.nosotros.titulo, 'Biodiversidad pura del *Putumayo*');
  assert.equal(body.contenido.preguntas.lista.length, 3);
  assert.equal(body.contenido.quienesSomos.fotos[0].imagen, 'img/fondo.jpg');
  assert.equal(body.ingredientes.length, 8);
  assert.ok(body.ingredientes.every((ingrediente) => ingrediente.productos.length > 0));
  assert.ok(!body.ingredientes.some((ingrediente) => ingrediente.nombre === 'Aceites vegetales'));
  assert.equal(body.negocio.facebook, 'https://www.facebook.com/profile.php?id=61556255421027');
  assert.equal(body.negocio.instagram, 'https://www.instagram.com/divina.selva/');
});

test('la administradora edita encabezados, preguntas y Quiénes somos, y puede restaurarlos', async () => {
  const admin = await ingresar(ADMIN);
  const { body: actual } = await admin.get('/api/admin/contenido');
  const encabezados = structuredClone(actual.contenido.encabezados);
  encabezados.nosotros.titulo = 'Selva viva del *Putumayo*';
  encabezados.nosotros.subtitulo = 'Nuevo subtítulo';
  assert.equal((await admin.put('/api/admin/contenido/encabezados').send(encabezados)).status, 200);

  const preguntas = { etiqueta: 'Dudas', titulo: 'Preguntas', lista: [{ pregunta: '¿Hacen envíos?', respuesta: 'Sí, a todo el país.' }] };
  assert.equal((await admin.put('/api/admin/contenido/preguntas').send(preguntas)).status, 200);

  const foto = await admin.post('/api/admin/contenido/imagenes').attach('imagen', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]), 'foto.jpg');
  assert.equal(foto.status, 201);
  const quienes = structuredClone(actual.contenido.quienesSomos);
  quienes.titulo = 'Somos *selva*';
  quienes.fotos = [{ imagen: foto.body.imagen, titulo: 'Taller', texto: 'Donde hacemos todo', alt: 'Taller' }];
  assert.equal((await admin.put('/api/admin/contenido/quienesSomos').send(quienes)).status, 200);

  const mala = await admin.put('/api/admin/contenido/quienesSomos').send({ ...quienes, fotos: [{ imagen: 'javascript:alert(1)' }] });
  assert.equal(mala.status, 400);
  assert.equal((await admin.put('/api/admin/contenido/otra').send({})).status, 404);

  const { body } = await request(app).get('/api/catalogo');
  assert.equal(body.contenido.encabezados.nosotros.titulo, 'Selva viva del *Putumayo*');
  assert.equal(body.contenido.encabezados.inicio.titulo, actual.contenido.encabezados.inicio.titulo);
  assert.deepEqual(body.contenido.preguntas, preguntas);
  assert.match(body.contenido.quienesSomos.fotos[0].imagen, /^http:\/\/.+\/api\/contenido\/imagenes\/\d+$/);
  const imagen = await request(app).get(foto.body.imagen);
  assert.equal(imagen.status, 200);
  assert.equal(imagen.headers['content-type'], 'image/jpeg');

  assert.equal((await admin.delete('/api/admin/contenido/preguntas')).status, 200);
  const { body: restaurado } = await request(app).get('/api/catalogo');
  assert.equal(restaurado.contenido.preguntas.lista.length, 3);
});

test('la administradora agrega, edita y borra ingredientes', async () => {
  const admin = await ingresar(ADMIN);
  const { body: productos } = await admin.get('/api/admin/productos');
  const [uno, dos] = productos;

  const creado = await admin.post('/api/admin/ingredientes').send({ nombre: 'Copoazú', descripcion: 'Fruto amazónico.', enNosotros: true, orden: 0, productos: [uno.idInterno] });
  assert.equal(creado.status, 201);
  const repetido = await admin.post('/api/admin/ingredientes').send({ nombre: 'copoazú' });
  assert.equal(repetido.status, 409);

  const editado = await admin.put(`/api/admin/ingredientes/${creado.body.id}`).send({ nombre: 'Copoazú silvestre', descripcion: '', enNosotros: true, orden: 0, productos: [dos.idInterno] });
  assert.equal(editado.status, 200);
  const { body: producto2 } = await admin.get(`/api/admin/productos/${dos.idInterno}`);
  assert.ok(producto2.ingredientes.includes('Copoazú silvestre'));
  const { body: producto1 } = await admin.get(`/api/admin/productos/${uno.idInterno}`);
  assert.ok(!producto1.ingredientes.includes('Copoazú silvestre'));

  const { body: catalogo } = await request(app).get('/api/catalogo');
  const copoazu = catalogo.ingredientes.find((ingrediente) => ingrediente.nombre === 'Copoazú silvestre');
  assert.deepEqual(copoazu.productos, [dos.nombreCorto]);

  assert.equal((await admin.delete(`/api/admin/ingredientes/${creado.body.id}`)).status, 200);
  const { body: despues } = await admin.get(`/api/admin/productos/${dos.idInterno}`);
  assert.ok(!despues.ingredientes.includes('Copoazú silvestre'));
});
