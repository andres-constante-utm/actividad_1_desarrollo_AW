import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { IdEnteroPipe } from '../common/id-entero.pipe.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { UsuariosService } from './usuarios.service.js';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  // POST /usuarios -> registrar un usuario nuevo (responde 201)
  @Post()
  crear(@Body() datos: CrearUsuarioDto) {
    return this.usuariosService.crear(datos);
  }

  // GET /usuarios -> consultar todos los usuarios registrados
  @Get()
  listar() {
    return this.usuariosService.listar();
  }

  // GET /usuarios/:id -> consultar un usuario
  @Get(':id')
  buscarPorId(@Param('id', IdEnteroPipe) id: number) {
    return this.usuariosService.buscarPorId(id);
  }
}
