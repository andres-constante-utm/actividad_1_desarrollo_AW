import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Prestamo } from './prestamo.entity.js';
import { PrestamosController } from './prestamos.controller.js';
import { PrestamosService } from './prestamos.service.js';

@Module({
  // HttpModule da el HttpService (axios) para llamar a los servicios de Usuarios y Libros
  imports: [TypeOrmModule.forFeature([Prestamo]), HttpModule],
  controllers: [PrestamosController],
  providers: [PrestamosService],
})
export class PrestamosModule {}
