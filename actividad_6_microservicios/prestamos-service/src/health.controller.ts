import { Controller, Get } from '@nestjs/common';

// Ruta de salud: sirve para comprobar que el servicio está vivo (la usa Render).
@Controller('health')
export class HealthController {
  @Get()
  estado() {
    return { servicio: 'prestamos', estado: 'ok' };
  }
}
