import { Transform } from 'class-transformer';
import { IsInt } from 'class-validator';

const MENSAJE = 'usuario_id y libro_id deben ser números enteros';

// Convierte el valor a número (el frontend puede mandar "3" como texto, como las listas desplegables)
const aNumero = ({ value }: { value: unknown }) => Number(value);

// DTO: datos que se aceptan al registrar un préstamo (POST /prestamos)
export class CrearPrestamoDto {
  @Transform(aNumero)
  @IsInt({ message: MENSAJE })
  usuario_id: number;

  @Transform(aNumero)
  @IsInt({ message: MENSAJE })
  libro_id: number;
}
