import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';
import { CrearPrestamoDto } from './dto/crear-prestamo.dto.js';
import { Prestamo } from './prestamo.entity.js';

// Tiempo máximo de espera al llamar a otro servicio. En Render (plan gratis) un servicio
// dormido puede tardar cerca de 1 minuto en despertar, por eso es largo.
const TIEMPO_MAXIMO_MS = 60000;

// Respuesta simplificada de otro servicio: código HTTP y cuerpo JSON
interface RespuestaServicio {
  estado: number;
  datos: any;
}

@Injectable()
export class PrestamosService {
  private readonly logger = new Logger(PrestamosService.name);
  private readonly usuariosUrl: string;
  private readonly librosUrl: string;

  constructor(
    @InjectRepository(Prestamo) private readonly repositorio: Repository<Prestamo>,
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    // Direcciones de los otros servicios (variables de entorno). Se quita la "/" final si la tienen.
    this.usuariosUrl = (config.get<string>('USUARIOS_URL') ?? 'http://localhost:3001').replace(/\/$/, '');
    this.librosUrl = (config.get<string>('LIBROS_URL') ?? 'http://localhost:3002').replace(/\/$/, '');
  }

  // Llama a otro servicio. validateStatus siempre true: así axios NO lanza error con 404 o 409
  // y nosotros decidimos qué hacer con cada código. Solo lanza error si el servicio no responde.
  private async llamar(url: string, metodo: 'GET' | 'PATCH' = 'GET'): Promise<RespuestaServicio> {
    const respuesta = await firstValueFrom(
      this.http.request({ url, method: metodo, timeout: TIEMPO_MAXIMO_MS, validateStatus: () => true }),
    );
    return { estado: respuesta.status, datos: respuesta.data };
  }

  // POST /prestamos: valida contra Usuarios y Libros, reserva el libro y guarda el préstamo
  async crear(datos: CrearPrestamoDto): Promise<Prestamo> {
    const { usuario_id: usuarioId, libro_id: libroId } = datos;

    try {
      // 1) Validar contra el servicio de USUARIOS: el usuario debe existir
      const usuario = await this.llamar(`${this.usuariosUrl}/usuarios/${usuarioId}`);
      if (usuario.estado === 404) {
        throw new NotFoundException('El usuario no existe');
      }
      if (usuario.estado !== 200) {
        throw new BadGatewayException('El servicio de Usuarios respondió con un error');
      }

      // 2) Validar contra el servicio de LIBROS: el libro debe existir y estar disponible
      const libro = await this.llamar(`${this.librosUrl}/libros/${libroId}`);
      if (libro.estado === 404) {
        throw new NotFoundException('El libro no existe');
      }
      if (libro.estado !== 200) {
        throw new BadGatewayException('El servicio de Libros respondió con un error');
      }
      if (!libro.datos?.disponible) {
        throw new ConflictException('El libro no está disponible');
      }

      // 3) Reservar el libro (lo marca como no disponible). Es atómico en el servicio de Libros:
      //    si otro préstamo lo reservó antes, responde 409.
      const reserva = await this.llamar(`${this.librosUrl}/libros/${libroId}/reservar`, 'PATCH');
      if (reserva.estado === 409) {
        throw new ConflictException('El libro no está disponible');
      }
      if (reserva.estado !== 200) {
        throw new BadGatewayException('No se pudo reservar el libro');
      }

      // 4) Guardar el préstamo en nuestra propia base de datos
      try {
        const guardado = await this.repositorio.save(
          this.repositorio.create({
            usuario_id: usuarioId,
            libro_id: libroId,
            usuario_nombre: usuario.datos.nombre,
            libro_titulo: libro.datos.titulo,
            fecha_devolucion: null,
          }),
        );
        // Se vuelve a leer para devolver la fila completa (con los valores por defecto de la BD)
        return await this.repositorio.findOneByOrFail({ id: guardado.id });
      } catch (errorBd) {
        // Acción compensatoria: si falla el guardado, el libro vuelve a "disponible"
        // para no dejarlo bloqueado sin un préstamo registrado.
        this.logger.error(`No se pudo guardar el préstamo: ${(errorBd as Error).message}`);
        await this.llamar(`${this.librosUrl}/libros/${libroId}/liberar`, 'PATCH').catch(() => undefined);
        throw new InternalServerErrorException('No se pudo guardar el préstamo');
      }
    } catch (error) {
      // Los errores que ya lanzamos arriba (404, 409, 502, 500) se dejan pasar tal cual
      if (error instanceof HttpException) {
        throw error;
      }
      // Cualquier otro error significa que algún servicio no respondió (caído o muy lento)
      this.logger.error(`Fallo de comunicación: ${(error as Error).message}`);
      throw new BadGatewayException('No se pudo comunicar con los servicios de Usuarios o Libros');
    }
  }

  // GET /prestamos: historial (el más reciente primero). Con ?usuario_id=1 solo los de ese usuario.
  listar(usuarioId?: string): Promise<Prestamo[]> {
    if (usuarioId === undefined) {
      return this.repositorio.find({ order: { id: 'DESC' } });
    }
    const id = Number(usuarioId);
    if (!Number.isInteger(id)) {
      throw new BadRequestException('usuario_id debe ser un número entero');
    }
    return this.repositorio.find({ where: { usuario_id: id }, order: { id: 'DESC' } });
  }

  // POST /prestamos/:id/devolver: libera el libro en Libros y marca el préstamo como devuelto
  async devolver(id: number): Promise<Prestamo> {
    const prestamo = await this.repositorio.findOneBy({ id });
    if (!prestamo) {
      throw new NotFoundException('Préstamo no encontrado');
    }
    if (prestamo.estado === 'devuelto') {
      throw new ConflictException('Este préstamo ya fue devuelto');
    }

    try {
      // Primero se libera el libro en el servicio de Libros
      const liberacion = await this.llamar(`${this.librosUrl}/libros/${prestamo.libro_id}/liberar`, 'PATCH');
      if (liberacion.estado !== 200) {
        throw new BadGatewayException('No se pudo liberar el libro en el servicio de Libros');
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Fallo de comunicación: ${(error as Error).message}`);
      throw new BadGatewayException('No se pudo comunicar con el servicio de Libros');
    }

    prestamo.estado = 'devuelto';
    prestamo.fecha_devolucion = new Date();
    return this.repositorio.save(prestamo);
  }
}
