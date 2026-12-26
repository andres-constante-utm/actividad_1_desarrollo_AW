import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Al arrancar el servicio ejecuta db/init.sql, que crea el esquema y la tabla si no existen.
// Es idempotente (CREATE ... IF NOT EXISTS), así se puede ejecutar muchas veces sin problema.
// Se usa este script en lugar de "synchronize: true" de TypeORM, que no se recomienda en producción.
@Injectable()
export class InicializacionBdService implements OnModuleInit {
  private readonly logger = new Logger('BaseDeDatos');

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    const ruta = join(process.cwd(), 'db', 'init.sql');
    const sql = readFileSync(ruta, 'utf8');
    await this.dataSource.query(sql);
    this.logger.log('Esquema y tabla listos (db/init.sql)');
  }
}
