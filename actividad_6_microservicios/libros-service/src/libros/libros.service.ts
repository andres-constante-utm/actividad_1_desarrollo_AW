import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrearLibroDto } from './dto/crear-libro.dto.js';
import { Libro } from './libro.entity.js';

@Injectable()
export class LibrosService {
  constructor(@InjectRepository(Libro) private readonly repositorio: Repository<Libro>) {}

  // Registra un libro nuevo (empieza como disponible por el valor por defecto de la columna)
  crear(datos: CrearLibroDto): Promise<Libro> {
    return this.repositorio.save(this.repositorio.create(datos));
  }

  // Lista los libros ordenados por id. Si soloDisponibles es true, filtra los disponibles.
  listar(soloDisponibles: boolean): Promise<Libro[]> {
    return this.repositorio.find({
      where: soloDisponibles ? { disponible: true } : {},
      order: { id: 'ASC' },
    });
  }

  // Busca un libro por id (lo usa Préstamos para validar). 404 si no existe.
  async buscarPorId(id: number): Promise<Libro> {
    const libro = await this.repositorio.findOneBy({ id });
    if (!libro) {
      throw new NotFoundException('Libro no encontrado');
    }
    return libro;
  }

  // Marca el libro como NO disponible.
  // El UPDATE lleva "disponible = true" en el WHERE, así que si dos préstamos llegan al
  // mismo tiempo solo uno logra reservar el libro (la operación es atómica en PostgreSQL).
  async reservar(id: number): Promise<Libro> {
    const resultado = await this.repositorio
      .createQueryBuilder()
      .update(Libro)
      .set({ disponible: false })
      .where('id = :id AND disponible = true', { id })
      .returning('*')
      .execute();

    // Se verifica cuántas filas se actualizaron: 1 = se reservó, 0 = no existe o ya estaba prestado
    if (resultado.raw.length > 0) {
      return resultado.raw[0] as Libro;
    }

    const existe = await this.repositorio.existsBy({ id });
    if (!existe) {
      throw new NotFoundException('Libro no encontrado');
    }
    throw new ConflictException('El libro no está disponible');
  }

  // Vuelve a marcar el libro como disponible (devolución o acción compensatoria de Préstamos)
  async liberar(id: number): Promise<Libro> {
    const resultado = await this.repositorio
      .createQueryBuilder()
      .update(Libro)
      .set({ disponible: true })
      .where('id = :id', { id })
      .returning('*')
      .execute();

    if (resultado.raw.length === 0) {
      throw new NotFoundException('Libro no encontrado');
    }
    return resultado.raw[0] as Libro;
  }
}
