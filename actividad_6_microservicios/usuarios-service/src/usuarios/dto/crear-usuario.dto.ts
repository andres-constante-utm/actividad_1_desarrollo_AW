import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

const MENSAJE_OBLIGATORIOS = 'El nombre y el correo son obligatorios';

// Quita espacios al inicio y al final (solo si el valor es texto)
const limpiar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// DTO: define y valida los datos que se aceptan al registrar un usuario (POST /usuarios)
export class CrearUsuarioDto {
  @Transform(limpiar)
  @IsString({ message: MENSAJE_OBLIGATORIOS })
  @IsNotEmpty({ message: MENSAJE_OBLIGATORIOS })
  nombre: string;

  // Se guarda siempre en minúsculas. Los decoradores se evalúan de abajo hacia arriba:
  // primero se revisa que no esté vacío y luego el formato.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: 'El correo no tiene un formato válido' })
  @IsNotEmpty({ message: MENSAJE_OBLIGATORIOS })
  correo: string;
}
