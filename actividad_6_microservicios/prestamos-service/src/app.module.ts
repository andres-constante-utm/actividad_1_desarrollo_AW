import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController } from './health.controller.js';
import { InicializacionBdService } from './database/inicializacion.service.js';
import { PrestamosModule } from './prestamos/prestamos.module.js';

@Module({
  imports: [
    // Lee las variables de entorno (DATABASE_URL, DB_SSL, PORT) y las deja disponibles en todo el servicio
    ConfigModule.forRoot({ isGlobal: true }),

    // Conexión a PostgreSQL con TypeORM.
    // synchronize en false: las tablas las crea db/init.sql, no TypeORM.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        // En Supabase la conexión necesita SSL, por eso existe DB_SSL=true
        ssl: config.get<string>('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
        autoLoadEntities: true,
        synchronize: false,
        // La base de datos puede tardar en arrancar: se reintenta la conexión
        retryAttempts: 15,
        retryDelay: 3000,
      }),
    }),

    PrestamosModule,
  ],
  controllers: [HealthController],
  providers: [InicializacionBdService],
})
export class AppModule {}
