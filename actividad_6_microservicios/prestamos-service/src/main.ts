import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { FiltroExcepciones } from './common/filtro-excepciones.js';

async function arrancar() {
  const app = await NestFactory.create(AppModule);

  app.enableCors(); // permite que el frontend (otro dominio) llame a la API
  // Valida los DTO de todas las rutas; "whitelist" descarta campos que no estén en el DTO
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, stopAtFirstError: true }));
  app.useGlobalFilters(new FiltroExcepciones());

  const puerto = process.env.PORT ?? 3003;
  await app.listen(puerto, '0.0.0.0');
  console.log('Servicio de Préstamos en el puerto ' + puerto);
}
arrancar();
