// Pedidos: el servidor recalcula los precios desde la base de datos (nunca confía en el navegador)
import crypto from 'node:crypto';
import { consultar, transaccion } from '../db.js';
import { ErrorHttp, noEncontrado } from '../errores.js';
import { leerNegocio } from './catalogo.js';

export const ESTADOS = ['PENDIENTE', 'CONFIRMADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
const DESCUENTAN_STOCK = ['CONFIRMADO', 'ENVIADO', 'ENTREGADO'];

const pesos = (valor) => `$${Number(valor).toLocaleString('es-CO')}`;

function nuevoCodigo() {
  const fecha = new Date();
  const dia = [fecha.getFullYear() % 100, fecha.getMonth() + 1, fecha.getDate()].map((n) => String(n).padStart(2, '0')).join('');
  const letras = Array.from(crypto.randomBytes(4), (byte) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join('');
  return `DS-${dia}-${letras}`;
}

export function armarMensaje(pedido, lineas) {
  const partes = [
    `Hola, Divina Selva Jáshnan. Quiero hacer este pedido (${pedido.codigo}):`,
    '',
    ...lineas.map((linea) => `• ${linea.cantidad} x ${linea.nombre_item} (${linea.gramaje ? `${linea.gramaje} · ` : ''}${pesos(linea.subtotal)})`),
    '',
    `Total: ${pesos(pedido.total)}`,
    '',
    `Nombre: ${pedido.nombre_cliente}`,
    `Teléfono: ${pedido.telefono_cliente}`,
    `Ciudad: ${pedido.ciudad}`
  ];
  if (pedido.direccion) partes.push(`Dirección: ${pedido.direccion}`);
  if (pedido.notas) partes.push(`Notas: ${pedido.notas}`);
  partes.push('', 'Quedo atenta(o) para acordar el pago y el envío. ¡Gracias!');
  return partes.join('\n');
}

export async function crearPedido(datos) {
  // Se agrupan cantidades repetidas del mismo producto
  const cantidades = new Map();
  datos.items.forEach((item) => cantidades.set(item.id, (cantidades.get(item.id) || 0) + item.cantidad));

  const pedido = await transaccion(async (cliente) => {
    const { rows: productos } = await cliente.query(
      `SELECT p.id_producto, p.slug, p.nombre, p.gramaje, p.precio, p.stock FROM producto p
       JOIN categoria c ON c.id_categoria = p.id_categoria
       WHERE p.slug = ANY($1) AND p.visible AND c.activa`,
      [[...cantidades.keys()]]
    );

    const lineas = [...cantidades.entries()].map(([slug, cantidad]) => {
      const producto = productos.find((fila) => fila.slug === slug);
      if (!producto) throw new ErrorHttp(409, 'Uno de los productos ya no está disponible. Actualiza la página.');
      if (producto.precio === null) throw new ErrorHttp(409, `${producto.nombre} no tiene precio; consúltalo por WhatsApp.`);
      if (producto.stock !== null && cantidad > producto.stock) {
        throw new ErrorHttp(409, producto.stock === 0
          ? `${producto.nombre} está agotado.`
          : `De ${producto.nombre} solo quedan ${producto.stock} unidades.`);
      }
      return {
        id_producto: producto.id_producto,
        nombre_item: producto.nombre,
        gramaje: producto.gramaje,
        cantidad,
        precio_unitario: producto.precio,
        subtotal: producto.precio * cantidad
      };
    });

    const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);

    let fila;
    for (let intento = 0; !fila; intento += 1) {
      try {
        await cliente.query('SAVEPOINT codigo');
        const { rows } = await cliente.query(
          `INSERT INTO pedido (codigo, nombre_cliente, telefono_cliente, ciudad, direccion, notas, total)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [nuevoCodigo(), datos.nombre, datos.telefono, datos.ciudad, datos.direccion, datos.notas, total]
        );
        fila = rows[0];
      } catch (error) {
        await cliente.query('ROLLBACK TO SAVEPOINT codigo');
        if (error.code !== '23505' || intento >= 4) throw error; // 23505 = código repetido
      }
    }

    for (const linea of lineas) {
      await cliente.query(
        `INSERT INTO detalle_pedido (id_pedido, id_producto, nombre_item, cantidad, precio_unitario, subtotal)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [fila.id_pedido, linea.id_producto, linea.nombre_item, linea.cantidad, linea.precio_unitario, linea.subtotal]
      );
    }
    return { ...fila, lineas };
  });

  const negocio = await leerNegocio();
  const mensaje = armarMensaje(pedido, pedido.lineas);
  return {
    codigo: pedido.codigo,
    total: pedido.total,
    mensaje,
    whatsapp: negocio.whatsapp || '',
    enlace: negocio.whatsapp ? `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(mensaje)}` : null
  };
}

export async function listarPedidos({ estado, buscar, origen, desde, hasta, pagina = 1, porPagina = 20 }) {
  const condiciones = [];
  const valores = [];
  if (origen === 'MANUAL') {
    condiciones.push("origen <> 'WEB'");
  } else if (origen) {
    valores.push(origen);
    condiciones.push(`origen = $${valores.length}`);
  }
  if (desde && hasta) {
    valores.push(desde, hasta);
    condiciones.push(`(fecha_pedido AT TIME ZONE 'America/Bogota')::date BETWEEN $${valores.length - 1} AND $${valores.length}`);
  }
  if (estado) {
    valores.push(estado);
    condiciones.push(`estado = $${valores.length}`);
  }
  if (buscar) {
    valores.push(`%${buscar}%`);
    condiciones.push(`(codigo ILIKE $${valores.length} OR nombre_cliente ILIKE $${valores.length} OR telefono_cliente ILIKE $${valores.length})`);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows: [{ total }] } = await consultar(`SELECT COUNT(*) AS total FROM pedido ${donde}`, valores);
  valores.push(porPagina, (pagina - 1) * porPagina);
  const { rows } = await consultar(
    `SELECT * FROM pedido ${donde} ORDER BY fecha_pedido DESC LIMIT $${valores.length - 1} OFFSET $${valores.length}`,
    valores
  );
  return { pedidos: rows, total, pagina, paginas: Math.max(1, Math.ceil(total / porPagina)) };
}

export async function obtenerPedido(idPedido) {
  const { rows } = await consultar('SELECT * FROM pedido WHERE id_pedido = $1', [idPedido]);
  if (!rows[0]) throw noEncontrado('El pedido');
  const { rows: detalle } = await consultar(
    `SELECT d.*, p.slug, p.gramaje FROM detalle_pedido d LEFT JOIN producto p ON p.id_producto = d.id_producto
     WHERE d.id_pedido = $1 ORDER BY d.id_detalle`,
    [idPedido]
  );
  return { ...rows[0], detalle };
}

// Cambia el estado y mueve el inventario: se descuenta al confirmar y se devuelve al cancelar
export async function cambiarEstado(idPedido, estadoNuevo) {
  return transaccion(async (cliente) => {
    const { rows } = await cliente.query('SELECT * FROM pedido WHERE id_pedido = $1 FOR UPDATE', [idPedido]);
    const pedido = rows[0];
    if (!pedido) throw noEncontrado('El pedido');

    const { rows: detalle } = await cliente.query(
      'SELECT id_producto, cantidad, nombre_item FROM detalle_pedido WHERE id_pedido = $1 AND id_producto IS NOT NULL',
      [idPedido]
    );

    let stockDescontado = pedido.stock_descontado;

    if (DESCUENTAN_STOCK.includes(estadoNuevo) && !stockDescontado) {
      for (const linea of detalle) {
        const { rows: actualizados } = await cliente.query(
          `UPDATE producto SET stock = stock - $1
           WHERE id_producto = $2 AND (stock IS NULL OR stock >= $1) RETURNING id_producto`,
          [linea.cantidad, linea.id_producto]
        );
        if (actualizados.length === 0) {
          throw new ErrorHttp(409, `No hay inventario suficiente de ${linea.nombre_item} para confirmar el pedido.`);
        }
      }
      stockDescontado = true;
    }

    if (['PENDIENTE', 'CANCELADO'].includes(estadoNuevo) && stockDescontado) {
      for (const linea of detalle) {
        await cliente.query(
          'UPDATE producto SET stock = stock + $1 WHERE id_producto = $2 AND stock IS NOT NULL',
          [linea.cantidad, linea.id_producto]
        );
      }
      stockDescontado = false;
    }

    const { rows: [actualizado] } = await cliente.query(
      `UPDATE pedido SET estado = $1, stock_descontado = $2, fecha_actualizacion = NOW()
       WHERE id_pedido = $3 RETURNING *`,
      [estadoNuevo, stockDescontado, idPedido]
    );
    return actualizado;
  });
}
