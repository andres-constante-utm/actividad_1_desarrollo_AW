import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { IdEnteroPipe } from '../common/id-entero.pipe.js';
import { CrearLibroDto } from './dto/crear-libro.dto.js';
import { LibrosService } from './libros.service.js';

@Controller('libros')
export class LibrosController {
  constructor(private readonly librosService: LibrosService) {}

  // POST /libros -> registrar un libro nuevo (responde 201)
  @Post()
  crear(@Body() datos: CrearLibroDto) {
    return this.librosService.crear(datos);
  }

  // GET /libros -> todos los libros. Con ?disponibles=true solo los disponibles
  @Get()
  listar(@Query('disponibles') disponibles?: string) {
    return this.librosService.listar(disponibles === 'true');
  }

  // GET /libros/disponibles -> atajo para consultar solo los libros disponibles.
  // Está ANTES de ':id' para que la palabra "disponibles" no se confunda con un id.
  @Get('disponibles')
  listarDisponibles() {
    return this.librosService.listar(true);
  }

  // GET /libros/:id -> consultar un libro
  @Get(':id')
  buscarPorId(@Param('id', IdEnteroPipe) id: number) {
    return this.librosService.buscarPorId(id);
  }

  // PATCH /libros/:id/reservar -> marca el libro como no disponible (409 si ya estaba prestado)
  @Patch(':id/reservar')
  reservar(@Param('id', IdEnteroPipe) id: number) {
    return this.librosService.reservar(id);
  }

  // PATCH /libros/:id/liberar -> marca el libro como disponible otra vez
  @Patch(':id/liberar')
  liberar(@Param('id', IdEnteroPipe) id: number) {
    return this.librosService.liberar(id);
  }
}
