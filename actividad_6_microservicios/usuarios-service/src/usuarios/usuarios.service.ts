import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { Usuario } from './usuario.entity.js';

@Injectable()
export class UsuariosService {
  constructor(@InjectRepository(Usuario) private readonly repositorio: Repository<Usuario>) {}

  // Registra un usuario nuevo. Si el correo ya existe responde 409.
  async crear(datos: CrearUsuarioDto): Promise<Usuario> {
    try {
      return await this.repositorio.save(this.repositorio.create(datos));
    } catch (error) {
      // 23505 = violación de la restricción UNIQUE de PostgreSQL (correo repetido)
      if (error instanceof QueryFailedError && (error as any).driverError?.code === '23505') {
        throw new ConflictException('Ya existe un usuario con ese correo');
      }
      throw error;
    }
  }

  // Devuelve todos los usuarios ordenados por id
  listar(): Promise<Usuario[]> {
    return this.repositorio.find({ order: { id: 'ASC' } });
  }

  // Busca un usuario por id (lo usa el servicio de Préstamos para validar). 404 si no existe.
  async buscarPorId(id: number): Promise<Usuario> {
    const usuario = await this.repositorio.findOneBy({ id });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return usuario;
  }
}
