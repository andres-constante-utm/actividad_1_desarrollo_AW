import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadGatewayException, ConflictException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of, throwError } from 'rxjs';
import { Prestamo } from './prestamo.entity.js';
import { PrestamosService } from './prestamos.service.js';

// Pruebas unitarias de PrestamosService. No usan red ni base de datos:
// el HttpService (llamadas a Usuarios y Libros) y el repositorio están simulados (mock).

// Atajo para armar la respuesta que daría axios
const respuesta = (estado: number, datos: any) => of({ status: estado, data: datos } as any);

describe('PrestamosService', () => {
  let servicio: PrestamosService;
  let http: { request: jest.Mock<(...args: any[]) => any> };
  let repositorio: Record<'create' | 'save' | 'findOneByOrFail' | 'findOneBy' | 'find', jest.Mock<(...args: any[]) => any>>;

  const usuario = { id: 1, nombre: 'Ana', correo: 'ana@utm.edu.ec' };
  const libroDisponible = { id: 7, titulo: 'Cien años de soledad', autor: 'GGM', disponible: true };

  beforeEach(async () => {
    http = { request: jest.fn<(...args: any[]) => any>() };
    repositorio = {
      create: jest.fn((x: any) => x),
      save: jest.fn(async (x: any) => ({ id: 10, ...x })),
      findOneByOrFail: jest.fn(async () => ({ id: 10, estado: 'activo' })),
      findOneBy: jest.fn<(...args: any[]) => any>(),
      find: jest.fn<(...args: any[]) => any>(),
    };

    const modulo = await Test.createTestingModule({
      providers: [
        PrestamosService,
        { provide: HttpService, useValue: http },
        { provide: getRepositoryToken(Prestamo), useValue: repositorio },
        { provide: ConfigService, useValue: { get: jest.fn<(...args: any[]) => any>() } }, // sin variables: usa las URLs por defecto
      ],
    }).compile();

    servicio = modulo.get(PrestamosService);
  });

  it('rechaza el préstamo con 404 si el usuario no existe', async () => {
    // Usuarios responde 404 a GET /usuarios/:id
    http.request.mockReturnValueOnce(respuesta(404, { error: 'Usuario no encontrado' }));

    await expect(servicio.crear({ usuario_id: 99, libro_id: 7 })).rejects.toThrow(
      new NotFoundException('El usuario no existe'),
    );
    // Si el usuario no existe ni siquiera se debe consultar el libro ni guardar nada
    expect(http.request).toHaveBeenCalledTimes(1);
    expect(repositorio.save).not.toHaveBeenCalled();
  });

  it('rechaza con 404 si el libro no existe', async () => {
    http.request
      .mockReturnValueOnce(respuesta(200, usuario))
      .mockReturnValueOnce(respuesta(404, { error: 'Libro no encontrado' }));

    await expect(servicio.crear({ usuario_id: 1, libro_id: 99 })).rejects.toThrow(
      new NotFoundException('El libro no existe'),
    );
  });

  it('rechaza con 409 si el libro no está disponible', async () => {
    http.request
      .mockReturnValueOnce(respuesta(200, usuario))
      .mockReturnValueOnce(respuesta(200, { ...libroDisponible, disponible: false }));

    await expect(servicio.crear({ usuario_id: 1, libro_id: 7 })).rejects.toThrow(
      new ConflictException('El libro no está disponible'),
    );
    expect(repositorio.save).not.toHaveBeenCalled();
  });

  it('responde 409 si otro préstamo reservó el libro justo antes (reserva falla)', async () => {
    http.request
      .mockReturnValueOnce(respuesta(200, usuario))
      .mockReturnValueOnce(respuesta(200, libroDisponible))
      .mockReturnValueOnce(respuesta(409, { error: 'El libro no está disponible' }));

    await expect(servicio.crear({ usuario_id: 1, libro_id: 7 })).rejects.toThrow(ConflictException);
    expect(repositorio.save).not.toHaveBeenCalled();
  });

  it('registra el préstamo cuando todo es válido (guarda nombre y título)', async () => {
    http.request
      .mockReturnValueOnce(respuesta(200, usuario))
      .mockReturnValueOnce(respuesta(200, libroDisponible))
      .mockReturnValueOnce(respuesta(200, { ...libroDisponible, disponible: false }));

    const resultado = await servicio.crear({ usuario_id: 1, libro_id: 7 });

    expect(resultado.id).toBe(10);
    expect(repositorio.create).toHaveBeenCalledWith(
      expect.objectContaining({ usuario_id: 1, libro_id: 7, usuario_nombre: 'Ana', libro_titulo: 'Cien años de soledad' }),
    );
  });

  it('si falla el guardado, libera el libro (acción compensatoria) y responde 500', async () => {
    http.request
      .mockReturnValueOnce(respuesta(200, usuario))
      .mockReturnValueOnce(respuesta(200, libroDisponible))
      .mockReturnValueOnce(respuesta(200, { ...libroDisponible, disponible: false }))
      .mockReturnValueOnce(respuesta(200, libroDisponible)); // respuesta de /liberar
    repositorio.save.mockRejectedValueOnce(new Error('la base de datos se cayó'));

    await expect(servicio.crear({ usuario_id: 1, libro_id: 7 })).rejects.toThrow(
      new InternalServerErrorException('No se pudo guardar el préstamo'),
    );
    // La última llamada HTTP debe ser PATCH /libros/7/liberar
    const ultima = http.request.mock.calls[http.request.mock.calls.length - 1][0];
    expect(ultima.method).toBe('PATCH');
    expect(ultima.url).toContain('/libros/7/liberar');
  });

  it('responde 502 si el servicio de Usuarios no responde', async () => {
    http.request.mockReturnValueOnce(throwError(() => new Error('ECONNREFUSED')));

    await expect(servicio.crear({ usuario_id: 1, libro_id: 7 })).rejects.toThrow(BadGatewayException);
  });
});
