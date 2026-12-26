import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

const MENSAJE = 'El título y el autor son obligatorios';
const limpiar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// DTO: datos que se aceptan al registrar un libro (POST /libros)
export class CrearLibroDto {
  @Transform(limpiar)
  @IsString({ message: MENSAJE })
  @IsNotEmpty({ message: MENSAJE })
  titulo: string;

  @Transform(limpiar)
  @IsString({ message: MENSAJE })
  @IsNotEmpty({ message: MENSAJE })
  autor: string;
}
