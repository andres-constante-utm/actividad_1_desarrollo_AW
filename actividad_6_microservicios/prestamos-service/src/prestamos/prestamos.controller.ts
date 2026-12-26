import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { IdEnteroPipe } from '../common/id-entero.pipe.js';
import { CrearPrestamoDto } from './dto/crear-prestamo.dto.js';
import { PrestamosService } from './prestamos.service.js';

@Controller('prestamos')
export class PrestamosController {
  constructor(private readonly prestamosService: PrestamosService) {}

  // POST /prestamos -> registrar un préstamo { usuario_id, libro_id } (responde 201)
  @Post()
  crear(@Body() datos: CrearPrestamoDto) {
    return this.prestamosService.crear(datos);
  }

  // GET /prestamos -> historial de préstamos (opcional ?usuario_id=)
  @Get()
  listar(@Query('usuario_id') usuarioId?: string) {
    return this.prestamosService.listar(usuarioId);
  }

  // POST /prestamos/:id/devolver -> registrar la devolución. Responde 200 (no 201), como siempre.
  @Post(':id/devolver')
  @HttpCode(200)
  devolver(@Param('id', IdEnteroPipe) id: number) {
    return this.prestamosService.devolver(id);
  }
}
