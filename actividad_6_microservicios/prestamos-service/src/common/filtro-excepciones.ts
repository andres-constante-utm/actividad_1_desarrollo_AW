import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

// Este filtro hace que TODOS los errores respondan con el mismo formato JSON de siempre:
//   { "error": "mensaje" }
// (Nest por defecto responde { statusCode, message, error }, y el frontend espera "error").
@Catch()
export class FiltroExcepciones implements ExceptionFilter {
  private readonly logger = new Logger('Errores');

  catch(excepcion: unknown, host: ArgumentsHost) {
    const respuesta = host.switchToHttp().getResponse<Response>();

    // Errores "esperados" (400, 404, 409, 502...) que lanzamos con las excepciones de Nest
    if (excepcion instanceof HttpException) {
      const cuerpo = excepcion.getResponse();
      let mensaje: string;
      if (typeof cuerpo === 'string') {
        mensaje = cuerpo;
      } else {
        // Las validaciones de class-validator traen una lista de mensajes: usamos el primero
        const m = (cuerpo as { message?: string | string[] }).message;
        mensaje = Array.isArray(m) ? m[0] : (m ?? excepcion.message);
      }
      respuesta.status(excepcion.getStatus()).json({ error: mensaje });
      return;
    }

    // Cualquier otro error es inesperado: se registra y se responde 500 sin dar detalles
    this.logger.error(excepcion instanceof Error ? excepcion.stack : String(excepcion));
    respuesta.status(500).json({ error: 'Error interno del servidor' });
  }
}
