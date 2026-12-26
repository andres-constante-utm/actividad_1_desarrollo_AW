import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// Pipe que convierte el :id de la URL a número y rechaza (400) si no es un entero.
@Injectable()
export class IdEnteroPipe implements PipeTransform<string, number> {
  transform(valor: string): number {
    const numero = Number(valor);
    if (!Number.isInteger(numero)) {
      throw new BadRequestException('El id debe ser un número entero');
    }
    return numero;
  }
}
