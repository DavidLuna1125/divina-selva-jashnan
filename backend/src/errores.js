// Error con código HTTP y mensaje para mostrar al usuario
export class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

export const noEncontrado = (que = 'El recurso') => new ErrorHttp(404, `${que} no existe.`);
