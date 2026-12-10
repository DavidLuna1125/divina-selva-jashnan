// Ventas registradas a mano, gastos del negocio e informes de ingresos y egresos
import { consultar, transaccion } from '../db.js';
import { ErrorHttp, noEncontrado } from '../errores.js';

export const ZONA = 'America/Bogota';
export const ESTADOS_VENTA = ['CONFIRMADO', 'ENVIADO', 'ENTREGADO'];
export const CATEGORIAS_GASTO = ['PERSONAL', 'MATERIA_PRIMA', 'EMPAQUES', 'TRANSPORTE', 'SERVICIOS', 'PUBLICIDAD', 'OTRO'];

// ---------------------------------------------------------------------------
// Fechas (siempre en hora de Colombia)
// ---------------------------------------------------------------------------
export function hoyEnColombia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const aFecha = (texto) => new Date(`${texto}T00:00:00Z`);
const aTexto = (fecha) => fecha.toISOString().slice(0, 10);
const sumarDias = (texto, dias) => aTexto(new Date(aFecha(texto).getTime() + dias * 864e5));
const diasEntre = (desde, hasta) => Math.round((aFecha(hasta) - aFecha(desde)) / 864e5);

// Periodo actual hasta hoy y el mismo tramo del periodo anterior, para comparar en igualdad de días
export function calcularPeriodo(periodo, hoy = hoyEnColombia()) {
  let desde;
  let anteriorDesde;
  if (periodo === 'semana') {
    const diaSemana = (aFecha(hoy).getUTCDay() + 6) % 7; // lunes = 0
    desde = sumarDias(hoy, -diaSemana);
    anteriorDesde = sumarDias(desde, -7);
  } else if (periodo === 'mes') {
    desde = `${hoy.slice(0, 7)}-01`;
    const fecha = aFecha(desde);
    fecha.setUTCMonth(fecha.getUTCMonth() - 1);
    anteriorDesde = aTexto(fecha);
  } else if (periodo === 'anio') {
    desde = `${hoy.slice(0, 4)}-01-01`;
    anteriorDesde = `${Number(hoy.slice(0, 4)) - 1}-01-01`;
  } else {
    throw new ErrorHttp(400, 'Periodo no válido.');
  }
  const transcurridos = diasEntre(desde, hoy);
  let anteriorHasta = sumarDias(anteriorDesde, transcurridos);
  if (anteriorHasta >= desde) anteriorHasta = sumarDias(desde, -1);
  return { desde, hasta: hoy, anteriorDesde, anteriorHasta };
}

// La fecha que escribe la administradora se guarda al mediodía de Colombia
const fechaVenta = (texto) => `${texto}T12:00:00-05:00`;

// ---------------------------------------------------------------------------
// Ventas registradas a mano (punto físico o acordadas directamente)
// ---------------------------------------------------------------------------
async function moverStock(cliente, lineas, signo) {
  for (const linea of lineas) {
    if (!linea.id_producto) continue;
    await cliente.query(
      'UPDATE producto SET stock = GREATEST(stock + $1, 0) WHERE id_producto = $2 AND stock IS NOT NULL',
      [signo * linea.cantidad, linea.id_producto]
    );
  }
}

async function prepararLineas(cliente, items) {
  const lineas = [];
  for (const item of items) {
    let idProducto = null;
    let nombre = item.nombre?.trim();
    if (item.producto) {
      const { rows } = await cliente.query('SELECT id_producto, nombre FROM producto WHERE slug = $1', [item.producto]);
      if (!rows[0]) throw new ErrorHttp(400, 'Uno de los productos ya no existe.');
      idProducto = rows[0].id_producto;
      nombre = nombre || rows[0].nombre;
    }
    if (!nombre) throw new ErrorHttp(400, 'Cada línea necesita un producto o una descripción.');
    lineas.push({
      id_producto: idProducto,
      nombre_item: nombre.slice(0, 150),
      cantidad: item.cantidad,
      precio_unitario: item.precioUnitario,
      subtotal: item.cantidad * item.precioUnitario
    });
  }
  return lineas;
}

export async function guardarVentaManual(datos, idUsuario, idPedido = null) {
  return transaccion(async (cliente) => {
    const lineas = await prepararLineas(cliente, datos.items);
    const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
    const nombre = datos.cliente || (datos.origen === 'PUNTO_FISICO' ? 'Venta en punto físico' : 'Venta directa');
    let id = idPedido;

    if (idPedido) {
      const { rows } = await cliente.query('SELECT origen, stock_descontado FROM pedido WHERE id_pedido = $1 FOR UPDATE', [idPedido]);
      if (!rows[0]) throw noEncontrado('La venta');
      if (rows[0].origen === 'WEB') throw new ErrorHttp(400, 'Los pedidos de la página no se editan aquí; cambia su estado en Pedidos.');
      // Se devuelve el inventario de la versión anterior y se descuenta el de la nueva
      const { rows: anteriores } = await cliente.query('SELECT id_producto, cantidad FROM detalle_pedido WHERE id_pedido = $1', [idPedido]);
      if (rows[0].stock_descontado) await moverStock(cliente, anteriores, +1);
      await cliente.query('DELETE FROM detalle_pedido WHERE id_pedido = $1', [idPedido]);
      await cliente.query(
        `UPDATE pedido SET origen=$1, nombre_cliente=$2, telefono_cliente=$3, ciudad=$4, notas=$5, metodo_pago=$6,
           total=$7, fecha_pedido=$8, estado='ENTREGADO', stock_descontado=TRUE, fecha_actualizacion=NOW()
         WHERE id_pedido=$9`,
        [datos.origen, nombre, datos.telefono, datos.ciudad, datos.notas, datos.metodoPago, total, fechaVenta(datos.fecha), idPedido]
      );
    } else {
      const codigo = `${datos.origen === 'PUNTO_FISICO' ? 'PF' : 'VD'}-${datos.fecha.slice(2).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const { rows } = await cliente.query(
        `INSERT INTO pedido (codigo, origen, nombre_cliente, telefono_cliente, ciudad, notas, metodo_pago, total, estado,
           stock_descontado, fecha_pedido, id_usuario_registra)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ENTREGADO',TRUE,$9,$10) RETURNING id_pedido`,
        [codigo, datos.origen, nombre, datos.telefono, datos.ciudad, datos.notas, datos.metodoPago, total, fechaVenta(datos.fecha), idUsuario]
      );
      id = rows[0].id_pedido;
    }

    for (const linea of lineas) {
      await cliente.query(
        `INSERT INTO detalle_pedido (id_pedido, id_producto, nombre_item, cantidad, precio_unitario, subtotal)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [id, linea.id_producto, linea.nombre_item, linea.cantidad, linea.precio_unitario, linea.subtotal]
      );
    }
    await moverStock(cliente, lineas, -1);
    return id;
  });
}

export async function borrarVentaManual(idPedido) {
  return transaccion(async (cliente) => {
    const { rows } = await cliente.query('SELECT origen, stock_descontado, codigo FROM pedido WHERE id_pedido = $1 FOR UPDATE', [idPedido]);
    if (!rows[0]) throw noEncontrado('La venta');
    if (rows[0].origen === 'WEB') throw new ErrorHttp(400, 'Los pedidos de la página no se borran; cámbialos a Cancelado.');
    const { rows: lineas } = await cliente.query('SELECT id_producto, cantidad FROM detalle_pedido WHERE id_pedido = $1', [idPedido]);
    if (rows[0].stock_descontado) await moverStock(cliente, lineas, +1);
    await cliente.query('DELETE FROM pedido WHERE id_pedido = $1', [idPedido]);
    return rows[0].codigo;
  });
}

// ---------------------------------------------------------------------------
// Gastos
// ---------------------------------------------------------------------------
export async function listarGastos({ desde, hasta, categoria }) {
  const valores = [desde, hasta];
  let filtro = '';
  if (categoria) {
    valores.push(categoria);
    filtro = 'AND categoria = $3';
  }
  const { rows } = await consultar(
    `SELECT g.*, to_char(g.fecha, 'YYYY-MM-DD') AS fecha, u.nombre_completo AS registrado_por
     FROM gasto g LEFT JOIN usuario u ON u.id_usuario = g.id_usuario
     WHERE g.fecha BETWEEN $1 AND $2 ${filtro} ORDER BY g.fecha DESC, g.id_gasto DESC`,
    valores
  );
  return { gastos: rows, total: rows.reduce((suma, gasto) => suma + gasto.total, 0) };
}

// ---------------------------------------------------------------------------
// Informe de ingresos y egresos
// ---------------------------------------------------------------------------
const fechaLocal = `(p.fecha_pedido AT TIME ZONE '${ZONA}')::date`;

async function totales(desde, hasta) {
  const { rows: [ventas] } = await consultar(
    `SELECT COALESCE(SUM(p.total), 0) AS ingresos, COUNT(*) AS ventas FROM pedido p
     WHERE p.estado = ANY($1) AND ${fechaLocal} BETWEEN $2 AND $3`,
    [ESTADOS_VENTA, desde, hasta]
  );
  const { rows: [gastos] } = await consultar(
    'SELECT COALESCE(SUM(total), 0) AS egresos FROM gasto WHERE fecha BETWEEN $1 AND $2', [desde, hasta]
  );
  return { ingresos: ventas.ingresos, ventas: ventas.ventas, egresos: gastos.egresos, balance: ventas.ingresos - gastos.egresos };
}

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export async function informe(periodo, hoy) {
  const rango = calcularPeriodo(periodo, hoy);
  const { desde, hasta } = rango;
  const porMes = periodo === 'anio';
  const agrupador = porMes ? 'YYYY-MM' : 'YYYY-MM-DD';

  const [actual, anterior, serieVentas, serieGastos, porOrigen, masVendidos, gastosPorCategoria] = await Promise.all([
    totales(desde, hasta),
    totales(rango.anteriorDesde, rango.anteriorHasta),
    consultar(
      `SELECT to_char(${fechaLocal}, '${agrupador}') AS clave, SUM(p.total) AS total FROM pedido p
       WHERE p.estado = ANY($1) AND ${fechaLocal} BETWEEN $2 AND $3 GROUP BY 1`,
      [ESTADOS_VENTA, desde, hasta]
    ),
    consultar(
      `SELECT to_char(fecha, '${agrupador}') AS clave, SUM(total) AS total FROM gasto
       WHERE fecha BETWEEN $1 AND $2 GROUP BY 1`, [desde, hasta]
    ),
    consultar(
      `SELECT p.origen, COUNT(*) AS ventas, SUM(p.total) AS total FROM pedido p
       WHERE p.estado = ANY($1) AND ${fechaLocal} BETWEEN $2 AND $3 GROUP BY p.origen ORDER BY total DESC`,
      [ESTADOS_VENTA, desde, hasta]
    ),
    consultar(
      `SELECT COALESCE(pr.nombre, d.nombre_item) AS nombre, SUM(d.cantidad) AS cantidad, SUM(d.subtotal) AS ingresos
       FROM detalle_pedido d JOIN pedido p ON p.id_pedido = d.id_pedido
       LEFT JOIN producto pr ON pr.id_producto = d.id_producto
       WHERE p.estado = ANY($1) AND ${fechaLocal} BETWEEN $2 AND $3
       GROUP BY COALESCE(pr.nombre, d.nombre_item) ORDER BY cantidad DESC, ingresos DESC LIMIT 10`,
      [ESTADOS_VENTA, desde, hasta]
    ),
    consultar(
      `SELECT categoria, SUM(total) AS total, COUNT(*) AS registros FROM gasto
       WHERE fecha BETWEEN $1 AND $2 GROUP BY categoria ORDER BY total DESC`, [desde, hasta]
    )
  ]);

  // Serie con todos los días (o meses) del periodo, aunque no haya movimiento
  const claves = [];
  if (porMes) {
    for (let mes = 1; mes <= Number(hasta.slice(5, 7)); mes += 1) claves.push(`${hasta.slice(0, 4)}-${String(mes).padStart(2, '0')}`);
  } else {
    for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) claves.push(dia);
  }
  const ventasPorClave = Object.fromEntries(serieVentas.rows.map((fila) => [fila.clave, fila.total]));
  const gastosPorClave = Object.fromEntries(serieGastos.rows.map((fila) => [fila.clave, fila.total]));
  const etiqueta = (clave) => {
    if (porMes) return MESES[Number(clave.slice(5, 7)) - 1];
    if (periodo === 'semana') return DIAS[(aFecha(clave).getUTCDay() + 6) % 7];
    return String(Number(clave.slice(8, 10)));
  };

  return {
    periodo,
    ...rango,
    actual,
    anterior,
    serie: claves.map((clave) => ({ clave, etiqueta: etiqueta(clave), ingresos: ventasPorClave[clave] || 0, egresos: gastosPorClave[clave] || 0 })),
    porOrigen: porOrigen.rows,
    masVendidos: masVendidos.rows,
    gastosPorCategoria: gastosPorCategoria.rows
  };
}
